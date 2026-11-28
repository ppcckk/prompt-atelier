#!/usr/bin/env node
/* Capture store screenshots through the Chrome DevTools Protocol.
 * Usage:
 *   1) start Edge/Chrome with --remote-debugging-port=9333 --headless=new
 *   2) node release-kit/tools/capture_store_screenshots.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');

const PORT = Number(process.env.CDP_PORT || 9333);
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'release-kit', 'store-assets', 'screenshots');
const URL = process.env.APP_URL || ('file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/') + '?demo=1&instant=1&theme=dark');

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let s = '';
      res.on('data', d => s += d);
      res.on('end', () => { try { resolve(JSON.parse(s)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const targets = await getJson(`http://127.0.0.1:${PORT}/json/list`);
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('No page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return r.result && r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  const sizes = [
    [1920, 1080, '1920x1080'],
    [1280, 720, '1280x720'],
    [800, 600, '800x600']
  ];
  const states = [
    ['home', 'window.scrollTo(0,0);'],
    ['analysis', "window.scrollTo(0, document.querySelector('#analysisPanel').getBoundingClientRect().top + window.scrollY - 76);"],
    ['result', "window.scrollTo(0, document.querySelector('#resultPanel').getBoundingClientRect().top + window.scrollY - 76);"]
  ];
  for (const [w, h, tag] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: URL });
    await sleep(2600);
    for (const [name, expr] of states) {
      await evalJs(expr);
      await sleep(450);
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const file = path.join(OUT, `prompt-atelier-${name}-${tag}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log('WROTE', file);
    }
  }
  ws.close();
}

main().catch(err => { console.error(err); process.exit(1); });
