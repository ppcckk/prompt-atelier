'use strict';

const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  shell,
  ipcMain,
  protocol,
  session,
  screen
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');

const APP_ID = 'com.promptatelier.app';
const ROOT = path.join(__dirname, '..');
const IS_SMOKE = process.argv.includes('--smoke-test');
const IS_MAC = process.platform === 'darwin';

if (process.argv.includes('--version')) {
  process.stdout.write(app.getVersion() + '\n');
  app.exit(0);
}

// A closed stdout pipe (common when a launcher detaches the process) must
// never surface as an application crash or poison the smoke-test result.
for (const stream of [process.stdout, process.stderr]) {
  stream.on('error', (err) => {
    if (err && err.code === 'EPIPE') return;
  });
}

let mainWindow = null;
let logFile = null;
let smokeTimer = null;

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

/* ------------------------------------------------------------------ */
/* logging                                                             */
/* ------------------------------------------------------------------ */

function ensureLogFile() {
  if (logFile) return logFile;
  try {
    const dir = path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(dir, { recursive: true });
    logFile = path.join(dir, 'main.log');
    try {
      const stat = fs.statSync(logFile);
      if (stat.size > 2 * 1024 * 1024) {
        fs.renameSync(logFile, path.join(dir, 'main.old.log'));
      }
    } catch (_) { /* first run */ }
  } catch (err) {
    console.error('[log] cannot create log file:', err);
  }
  return logFile;
}

function log(level, message, extra) {
  const line = [
    new Date().toISOString(),
    level.toUpperCase(),
    message,
    extra === undefined ? '' : typeof extra === 'string' ? extra : JSON.stringify(extra)
  ].filter(Boolean).join(' ');
  if (level === 'error') console.error(line);
  else console.log(line);
  const file = ensureLogFile();
  if (!file) return;
  try {
    fs.appendFileSync(file, line + '\n');
  } catch (_) { /* logging must never crash the app */ }
}

function logError(context, err) {
  let detail;
  if (err === undefined || err === null) detail = 'unknown';
  else if (typeof err === 'string') detail = err;
  else if (err.stack) detail = err.stack;
  else {
    try { detail = JSON.stringify(err); } catch (_) { detail = String(err); }
  }
  log('error', context, detail);
}

process.on('uncaughtException', (err) => logError('uncaughtException', err));
process.on('unhandledRejection', (reason) => logError('unhandledRejection', reason));

/* ------------------------------------------------------------------ */
/* window state                                                        */
/* ------------------------------------------------------------------ */

function statePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  const fallback = { width: 1320, height: 880 };
  try {
    const raw = JSON.parse(fs.readFileSync(statePath(), 'utf8'));
    const width = Math.max(880, Math.min(2400, Math.round(Number(raw.width))));
    const height = Math.max(620, Math.min(1600, Math.round(Number(raw.height))));
    if (!Number.isFinite(width) || !Number.isFinite(height)) return fallback;
    let x = Number.isFinite(raw.x) ? Math.round(raw.x) : undefined;
    let y = Number.isFinite(raw.y) ? Math.round(raw.y) : undefined;
    if (x !== undefined && y !== undefined) {
      const visible = screen.getAllDisplays().some((display) => {
        const area = display.workArea;
        return x + width > area.x + 80 && x < area.x + area.width - 80 &&
          y + height > area.y + 80 && y < area.y + area.height - 80;
      });
      if (!visible) { x = undefined; y = undefined; }
    }
    return { width, height, x, y, maximized: !!raw.maximized };
  } catch (_) {
    return fallback;
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const bounds = win.isMaximized() ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(statePath(), JSON.stringify({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      maximized: win.isMaximized()
    }, null, 2));
  } catch (err) {
    logError('saveWindowState', err);
  }
}

/* ------------------------------------------------------------------ */
/* custom app:// protocol                                              */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

async function serveAppProtocol(request) {
  try {
    const url = new URL(request.url);
    let pathname = decodeURIComponent(url.pathname || '/');
    if (pathname === '/' || pathname === '') pathname = '/index.html';
    const target = path.normalize(path.join(ROOT, pathname));
    const rootPrefix = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
    if (!target.startsWith(rootPrefix)) {
      return new Response('Forbidden', { status: 403 });
    }
    const data = await fsp.readFile(target);
    const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': type,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (err) {
    if (err && err.code !== 'ENOENT') logError('serveAppProtocol', err);
    return new Response('Not found', { status: 404 });
  }
}

/* ------------------------------------------------------------------ */
/* menu                                                                */
/* ------------------------------------------------------------------ */

function sendToRenderer(channel) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app:menu', channel);
  }
}

function showAbout() {
  if (!mainWindow) return;
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: '关于提示词工坊',
    message: `提示词工坊 · Prompt Atelier ${app.getVersion()}`,
    detail: [
      '把口语化需求拆成目标、范围、受众、约束与输出格式，',
      '并生成结构清晰、可直接执行的提示词。',
      '',
      '本地优先：不联网、不上传原文、无账号、无广告。',
      '解析与生成全部在本机完成；历史记录仅保存在本机。',
      '',
      `Electron ${process.versions.electron} · Chromium ${process.versions.chrome}`,
      '许可：MIT'
    ].join('\n'),
    buttons: ['确定', '打开日志目录'],
    defaultId: 0,
    cancelId: 0,
    noLink: true
  }).then((result) => {
    if (result.response === 1) openLogsFolder();
  }).catch((err) => logError('showAbout', err));
}

async function openLogsFolder() {
  const dir = path.join(app.getPath('userData'), 'logs');
  try {
    fs.mkdirSync(dir, { recursive: true });
    const error = await shell.openPath(dir);
    if (error) log('warn', 'openLogsFolder failed', error);
  } catch (err) {
    logError('openLogsFolder', err);
  }
}

function buildMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '新建提示词', accelerator: 'CmdOrCtrl+N', click: () => sendToRenderer('new') },
        { type: 'separator' },
        IS_MAC ? { role: 'close', label: '关闭窗口' } : { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' },
        ...(app.isPackaged ? [] : [
          { type: 'separator' },
          { role: 'toggleDevTools', label: '开发者工具' }
        ])
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '隐私与数据说明', click: () => sendToRenderer('privacy') },
        { label: '打开日志目录', click: openLogsFolder },
        { type: 'separator' },
        { label: '关于提示词工坊', click: showAbout }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ------------------------------------------------------------------ */
/* downloads                                                           */
/* ------------------------------------------------------------------ */

function bindDownloads() {
  session.defaultSession.on('will-download', (event, item, webContents) => {
    const win = BrowserWindow.fromWebContents(webContents) || mainWindow;
    const suggested = item.getFilename() || 'prompt-atelier-export.txt';
    item.pause();
    dialog.showSaveDialog(win, {
      title: '保存导出文件',
      defaultPath: path.join(app.getPath('downloads'), suggested),
      buttonLabel: '保存',
      filters: [
        { name: 'Markdown', extensions: ['md'] },
        { name: 'JSON', extensions: ['json'] },
        { name: '文本', extensions: ['txt'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    }).then((result) => {
      if (result.canceled || !result.filePath) {
        item.cancel();
        return;
      }
      item.setSavePath(result.filePath);
      item.resume();
      item.once('done', (_event, state) => {
        log('info', 'download finished', { state, file: result.filePath });
      });
    }).catch((err) => {
      logError('will-download', err);
      item.cancel();
    });
  });
}

/* ------------------------------------------------------------------ */
/* window                                                              */
/* ------------------------------------------------------------------ */

function createWindow() {
  const state = loadWindowState();
  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 880,
    minHeight: 620,
    show: false,
    title: '提示词工坊 · Prompt Atelier',
    backgroundColor: '#07090d',
    icon: path.join(ROOT, 'assets', 'icon.ico'),
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      additionalArguments: ['--app-version=' + app.getVersion()]
    }
  });

  mainWindow.loadURL(IS_SMOKE
    ? 'app://atelier/index.html?demo=1&instant=1'
    : 'app://atelier/index.html');

  mainWindow.once('ready-to-show', () => {
    if (IS_SMOKE) return;
    if (state.maximized) mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('close', () => saveWindowState(mainWindow));
  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url).catch((err) => logError('openExternal', err));
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://atelier/')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url).catch((err) => logError('openExternal', err));
    }
  });

  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    logError('render-process-gone', details);
    if (IS_SMOKE) { app.exit(1); return; }
    dialog.showMessageBox(mainWindow, {
      type: 'error',
      title: '界面进程异常',
      message: '提示词工坊的界面进程已停止。',
      detail: `原因：${details.reason || 'unknown'}\n日志：${path.join(app.getPath('userData'), 'logs', 'main.log')}`,
      buttons: ['重新加载', '退出'],
      defaultId: 0,
      cancelId: 1,
      noLink: true
    }).then((result) => {
      if (result.response === 0 && mainWindow) mainWindow.reload();
      else app.quit();
    }).catch(() => app.quit());
  });

  mainWindow.webContents.on('unresponsive', () => {
    log('warn', 'window unresponsive');
  });

  mainWindow.webContents.on('console-message', (event, level, message) => {
    if (typeof level === 'number' && level >= 2) {
      log('warn', 'renderer console', String(message).slice(0, 2000));
    }
  });

  if (IS_SMOKE) runSmokeTest(mainWindow);
}

async function runSmokeTest(win) {
  const timeout = setTimeout(() => {
    log('error', 'smoke test timed out');
    finishSmoke({ ok: false, error: 'timeout' });
  }, 30000);

  win.webContents.once('did-finish-load', async () => {
    try {
      await new Promise((resolve) => setTimeout(resolve, 1600));
      const result = await win.webContents.executeJavaScript(`(function () {
        var body = document.getElementById('promptBody');
        var version = document.getElementById('appVersion');
        return {
          ok: !!(window.PromptEngine && body && body.innerText.length > 200),
          title: document.title,
          version: version ? version.textContent.trim() : '',
          desktop: !!(window.desktop && window.desktop.isDesktop),
          promptChars: body ? body.innerText.length : 0,
          hasDemo: document.getElementById('workspace') ? !document.getElementById('workspace').hidden : false
        };
      })()`, true);
      result.electron = process.versions.electron;
      result.packaged = app.isPackaged;
      clearTimeout(timeout);
      finishSmoke(result);
    } catch (err) {
      clearTimeout(timeout);
      logError('smoke test', err);
      finishSmoke({ ok: false, error: String(err) });
    }
  });
}

function finishSmoke(result) {
  const payload = JSON.stringify(result);
  try {
    fs.writeFileSync(path.join(app.getPath('temp'), 'prompt-atelier-smoke.json'), payload, 'utf8');
  } catch (_) { /* ignore */ }
  try {
    process.stdout.write('SMOKE_RESULT ' + payload + '\n');
  } catch (_) { /* detached console */ }
  setTimeout(() => app.exit(result.ok ? 0 : 1), 120);
}

/* ------------------------------------------------------------------ */
/* app lifecycle                                                       */
/* ------------------------------------------------------------------ */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId(APP_ID);
    ensureLogFile();
    log('info', 'app ready', {
      version: app.getVersion(),
      electron: process.versions.electron,
      chromium: process.versions.chrome,
      packaged: app.isPackaged
    });

    protocol.handle('app', serveAppProtocol);
    bindDownloads();
    buildMenu();

    // The renderer only needs clipboard write (copy buttons). Deny camera,
    // microphone, geolocation, notifications, Bluetooth, USB and every other
    // permission so the privacy statement is enforced by the runtime.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(permission === 'clipboard-sanitized-write');
    });
    session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
      return permission === 'clipboard-sanitized-write';
    });

    ipcMain.handle('app:info', () => ({
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch,
      packaged: app.isPackaged,
      userData: app.getPath('userData'),
      logs: path.join(app.getPath('userData'), 'logs')
    }));
    ipcMain.handle('app:open-logs', () => { openLogsFolder(); return true; });
    ipcMain.on('renderer:error', (_event, payload) => {
      log('error', 'renderer reported', payload);
    });

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  }).catch((err) => {
    logError('app.whenReady', err);
    app.exit(1);
  });

  app.on('window-all-closed', () => {
    if (!IS_MAC) app.quit();
  });

  app.on('before-quit', () => {
    if (smokeTimer) clearTimeout(smokeTimer);
    if (mainWindow) saveWindowState(mainWindow);
    log('info', 'app quitting');
  });
}
