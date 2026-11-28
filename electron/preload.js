'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function readArg(prefix) {
  const hit = process.argv.find((item) => item.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  platform: process.platform,
  version: readArg('--app-version='),
  getInfo: () => ipcRenderer.invoke('app:info'),
  openLogs: () => ipcRenderer.invoke('app:open-logs'),
  logError: (message, stack) => {
    ipcRenderer.send('renderer:error', {
      message: String(message || '').slice(0, 4000),
      stack: String(stack || '').slice(0, 8000),
      at: new Date().toISOString()
    });
  },
  onMenu: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, action) => handler(action);
    ipcRenderer.on('app:menu', listener);
    return () => ipcRenderer.removeListener('app:menu', listener);
  }
});
