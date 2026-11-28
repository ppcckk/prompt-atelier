'use strict';
/* Electron CDP helper: navigate to a URL, evaluate, and optionally capture a full-page PNG. */
const fs = require('node:fs');
const http = require('node:http');

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (err) { reject(err); }
      });
    }).on('error', reject);
  });
}

async function main() {
  const targets = await getJson(`http://127.0.0.1:${process.env.CDP_PORT || 9333}/json/list`);
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const events = [];

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) {
      events.push(msg);
    }
  });

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  function send(method, params) {
    const callId = ++id;
    return new Promise((resolve, reject) => {
      pending.set(callId, { resolve, reject });
      ws.send(JSON.stringify({ id: callId, method, params: params || {} }));
    });
  }

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');

  const url = process.argv[2] || 'app://atelier/index.html?demo=1&instant=1';
  await send('Page.navigate', { url });
  await new Promise((r) => setTimeout(r, 2600));

  const evalResult = await send('Runtime.evaluate', {
    expression: `(function(){
      var body = document.getElementById('promptBody');
      var about = document.getElementById('aboutModal');
      return {
        title: document.title,
        href: location.href,
        bodyChars: body ? body.innerText.length : 0,
        version: (document.getElementById('appVersion')||{}).textContent || '',
        runtime: (document.getElementById('runtimeBadge')||{}).textContent || '',
        desktop: !!(window.desktop && window.desktop.isDesktop),
        workspaceHidden: (document.getElementById('workspace')||{}).hidden === true,
        aboutHidden: about ? about.hidden : null,
        scrollHeight: document.documentElement.scrollHeight,
        scrollWidth: document.documentElement.scrollWidth
      };
    })()`,
    returnByValue: true
  });

  const errors = events
    .filter((e) => e.method === 'Log.entryAdded' && e.params.entry.level === 'error')
    .map((e) => e.params.entry.text);

  let shot = null;
  const out = process.argv[3];
  if (out) {
    const metrics = await send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize || metrics.contentSize;
    const result = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 }
    });
    fs.writeFileSync(out, Buffer.from(result.data, 'base64'));
    shot = { path: out, width: Math.ceil(size.width), height: Math.ceil(size.height), bytes: fs.statSync(out).size };
  }

  console.log(JSON.stringify({ page: evalResult.result.value, errors, shot }, null, 2));
  ws.close();
}

main().catch((err) => {
  console.error(err.stack || err);
  process.exit(1);
});
