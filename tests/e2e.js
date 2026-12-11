/* Real-browser end-to-end checks. Run: node tests/e2e.js
   Needs Node 22+ (global WebSocket) and Chrome, Edge or Chromium. Set CHROME_PATH to pick one.
   No dependencies: a tiny static server + the DevTools protocol. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  const c = [process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
  return c.find((p) => { try { return fs.statSync(p).isFile(); } catch (e) { return false; } });
}

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

async function launch(exe) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-e2e-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
  let pages = [];
  for (let i = 0; i < 50 && !pages.length; i++) { try { pages = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).filter((t) => t.type === 'page'); } catch (e) { /* retry */ } if (!pages.length) await sleep(100); }
  return { proc, dir, ws: pages[0].webSocketDebuggerUrl };
}

function cdp(url) {
  const ws = new WebSocket(url);
  let id = 0; const wait = new Map(); const errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && wait.has(d.id)) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value || a.description).join(' '));
  };
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; wait.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  const ready = new Promise((r) => { ws.onopen = r; });
  async function evalJs(expr) {
    const r = await send('Runtime.evaluate', { expression: '(async () => { ' + expr + ' })()', awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page: ' + (r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text));
    return r.result.value;
  }
  return { ready, send, evalJs, errors, close: () => ws.close() };
}

// Page-side helpers: answer the current item with its key (or a wrong value), like a student would.
const HELPERS = `
window.T = window.T || {};
const $ = window.$ = (s) => document.querySelector(s);
const wait = window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
T.key = (st) => { switch (st.kind) {
  case 'num': return st.db ? String(Math.round(st.answer)) : String(+st.answer.toPrecision(4));
  case 'expr': case 'eqn': return String(st.answer);
  case 'vec': return '<' + st.answer.join(',') + '>';
  case 'mat': return st.answer.map((r) => r.join(' ')).join('\\n');
  case 'set': return st.answer.join(',') || 'none';
  case 'pts': case 'basis': return st.answer.map((p) => '(' + p.join(',') + ')').join(',') || 'none';
  case 'solves': return '<' + st.particular.join(',') + '>';
  case 'text': return 'A full sentence answer that names the key idea.'; } };
T.answer = async (chips, wrong) => {
  const M = window.MOE, cur = M.UI.run.cur;
  if (cur.phase === 'triage') { $('[data-act="triage-reveal"]').click(); await wait(30); $('[data-act="triage-mark"][data-v="1"]').click(); await wait(30); }
  $('.betbtn[data-c="' + chips + '"]').click(); await wait(40);
  cur.item.steps.forEach((st, i) => {
    const el = document.querySelector('[data-step="' + i + '"][data-f="value"]');
    if (el) { el.value = wrong && st.kind === 'num' ? String(st.answer * 7 + 13) : T.key(st); el.dispatchEvent(new Event('input', { bubbles: true })); }
    const u = document.querySelector('select[data-step="' + i + '"]'); if (u && st.units) { u.value = st.units.correct; u.dispatchEvent(new Event('change', { bubbles: true })); }
    if (st.kind === 'choice') document.querySelector('.opt[data-step="' + i + '"][data-k="' + (wrong ? (st.answer + 1) % st.options.length : st.answer) + '"]').click();
    if (st.kind === 'tf') { document.querySelector('.opt[data-step="' + i + '"][data-k="' + (wrong ? !st.answer : st.answer) + '"]').click(); const r = document.querySelector('[data-step="' + i + '"][data-f="reason"]'); r.value = 'by the definition'; r.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  await wait(40); $('[data-act="submit"]').click(); await wait(80);
  if (M.UI.run && M.UI.run.cur.phase === 'self') { document.querySelectorAll('[data-act="tick"],[data-act="reasonok"]').forEach((c) => c.click()); $('[data-act="score"]').click(); await wait(80); }
  document.querySelectorAll('.spawn [data-act="closeov"]').forEach((b) => b.click());
  T.corrupted = !!wrong && cur.item.steps.some((st) => ['num', 'choice', 'tf'].includes(st.kind));
  return cur.item.kc;
};
T.fresh = async (course) => { localStorage.clear(); const M = window.MOE; M.resetAll(); M.UI.run = null; M.UI.screen = 'home'; M.state().settings.sound = false; M.state().settings.course = course; M.render(); await wait(50); };
`;

(async () => {
  const exe = findBrowser();
  if (!exe) { console.log('SKIP  no Chrome/Edge/Chromium found (set CHROME_PATH)'); process.exit(0); }
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await launch(exe);
  const c = cdp(b.ws); await c.ready;
  await c.send('Runtime.enable'); await c.send('Page.enable');
  let pass = 0, fail = 0;
  const check = (name, ok, info) => { if (ok) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (info !== undefined ? '  — ' + JSON.stringify(info) : '')); } };
  const nav = async (url) => { await c.send('Page.navigate', { url }); for (let i = 0; i < 60; i++) { await sleep(100); try { if (await c.evalJs('return !!(window.MOE && window.MOE.UI && document.querySelector("#main"))')) break; } catch (e) { /* loading */ } } await c.evalJs(HELPERS); };

  try {
    // ---- Service worker: must not delete other apps' caches on a shared origin ----
    await nav(base + 'index.html?sw');
    await c.evalJs(`await caches.open('other-app:/other/:v1'); await caches.open('moe-v3'); return true;`);
    const swState = await c.evalJs(`
      const reg = await navigator.serviceWorker.getRegistration() || await navigator.serviceWorker.register('sw.js');
      for (let i = 0; i < 80 && !(reg.active && reg.active.state === 'activated'); i++) await new Promise((r) => setTimeout(r, 100));
      await new Promise((r) => setTimeout(r, 300));
      return { state: reg.active && reg.active.state, keys: await caches.keys() };`);
    check('SW activates', swState.state === 'activated', swState);
    check('SW keeps unrelated caches on the same origin', swState.keys.includes('other-app:/other/:v1'), swState.keys);
    check('SW removes its own legacy cache', !swState.keys.includes('moe-v3'), swState.keys);
    check('SW cache name is scoped', swState.keys.some((k) => /^margin-of-error:\/:v\d+$/.test(k)), swState.keys);
    await nav(base + 'index.html');
    await c.send('Network.enable');
    await c.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await nav(base + 'index.html');
    check('works offline after first visit', await c.evalJs(`return !!document.querySelector('.hero') && !!window.MOE.packs.math231`));
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    // ---- Boot ----
    await nav(base + 'index.html');
    await c.evalJs(`await T.fresh('ae309'); return true;`);
    check('home shows the coach', await c.evalJs(`return !!document.querySelector('.coach [data-act="coach-go"]')`));

    // ---- Mock exam: nothing leaks before pencils-down ----
    for (const course of ['ae309', 'math220']) {
      const r = await c.evalJs(`
        await T.fresh('${course}'); const M = window.MOE;
        document.querySelector('[data-act="start"][data-mode="boss"]').click(); await wait(100);
        const leaks = []; let n = 0, bad = 0;
        while (M.UI.run && !M.UI.run.marking && n < 30) {
          const txt0 = document.querySelector('#main').innerText;
          await T.answer(n % 3 + 1, n % 2 === 1); n++; if (T.corrupted) bad++;
          const txt = document.querySelector('#main').innerText;
          if (M.UI.run && !M.UI.run.marking) {
            if (/Correct|Not quite|Called it|Confident miss|Key:|Reason key|Worked solution|Mark yourself/.test(txt)) leaks.push('text@' + n);
            if (document.querySelector('#ins')) leaks.push('insight@' + n);
            if (M.state().bets.length || Object.keys(M.state().kc).length || Object.keys(M.state().nemeses).length) leaks.push('state@' + n);
            if (document.querySelector('[data-act="hint"],[data-act="giveup"]')) leaks.push('assist@' + n);
          }
        }
        const marking = M.UI.run && M.UI.run.marking;
        const toMark = document.querySelectorAll('[data-act="mtick"],[data-act="mreason"]').length;
        document.querySelectorAll('[data-act="mtick"],[data-act="mreason"]').forEach((c) => c.click());
        const btn = document.querySelector('[data-act="mscore"]'); if (btn) { btn.click(); await wait(150); }
        const s = M.UI.debrief && M.UI.debrief.summary;
        return { n, bad, leaks, marking, toMark, screen: M.UI.screen, ok: s && s.ok, total: s && s.n, bets: M.state().bets.length, reviews: document.querySelectorAll('.review-item').length, next: !!document.querySelector('.foot [data-act="coach-go"]') };`);
      check(course + ' mock: no feedback, score or state change before the end', r.leaks.length === 0, r.leaks);
      check(course + ' mock: ends in marking or straight to results', r.screen === 'debrief' && r.total === r.n, r);
      check(course + ' mock: graded at the end (bets recorded, every item reviewed)', r.bets === r.n && r.reviews === r.n, r);
      check(course + ' mock: right answers right, wrong answers wrong', r.ok === r.n - r.bad, r);
      check(course + ' debrief offers the next session', r.next, r);
    }
    // ---- Mock exam: time runs out ----
    const tu = await c.evalJs(`
      await T.fresh('ae310'); const M = window.MOE;
      document.querySelector('[data-act="start"][data-mode="boss"]').click(); await wait(100);
      await T.answer(2); await T.answer(2);
      M.UI.run.started -= M.UI.run.limitMs + 1000; await wait(1400);
      if (document.querySelector('[data-act="mscore"]')) { document.querySelectorAll('[data-act="mtick"],[data-act="mreason"]').forEach((c) => c.click()); document.querySelector('[data-act="mscore"]').click(); await wait(150); }
      const s = M.UI.debrief.summary;
      return { screen: M.UI.screen, n: s.n, ok: s.ok, skipped: M.UI.debrief.run.hist.filter((h) => h.skipped).length, target: M.UI.debrief.run.target };`);
    check('mock: time-up ends the exam and zero-scores the rest', tu.screen === 'debrief' && tu.n === tu.target && tu.skipped === tu.target - 2 && tu.ok === 2, tu);

    // ---- Run: a miss comes back later as a fresh variant ----
    const rr = await c.evalJs(`
      await T.fresh('math231'); const M = window.MOE;
      document.querySelector('[data-act="start"][data-mode="run"]').click(); await wait(100);
      const first = M.UI.run.cur.item.kc;
      if (M.UI.run.cur.phase === 'triage') { $('[data-act="triage-reveal"]').click(); await wait(30); $('[data-act="triage-mark"][data-v="0"]').click(); await wait(30); }
      $('.betbtn[data-c="1"]').click(); await wait(40); $('[data-act="giveup"]').click(); await wait(80);
      const fbRetry = /returns in a few items/.test(document.querySelector('.fb').innerText);
      const seen = [];
      for (let i = 0; i < 8 && M.UI.run; i++) {
        if (M.UI.run.cur.phase === 'fb') { document.querySelector('[data-act="next"]').click(); await wait(80); }
        if (M.UI.run.cur.phase === 'gfb') { document.querySelector('[data-act="gnext"]').click(); await wait(80); }
        seen.push({ kc: M.UI.run.cur.item.kc, retry: !!M.UI.run.cur.spec.retry, i: M.UI.run.index });
        await T.answer(2);
      }
      return { first, fbRetry, seen };`);
    const back = rr.seen.find((x) => x.retry);
    check('run: wrong answer schedules a retry', rr.fbRetry, rr);
    check('run: retry arrives after a gap, same skill', back && back.kc === rr.first && back.i >= 3, rr.seen);

    // ---- Brief + last call ----
    const br = await c.evalJs(`
      const M = window.MOE; M.UI.run = null; M.UI.screen = 'brief'; M.render(); await wait(50);
      const items = document.querySelectorAll('.brief-item').length;
      const purge = document.querySelector('[data-act="start"][data-mode="purge"]');
      let purgeN = 0; if (purge) { purge.click(); await wait(100); purgeN = M.UI.run && M.UI.run.target; }
      return { items, purge: !!purge, purgeN, nem: M.activeNemeses('math231').length };`);
    check('brief lists weak skills', br.items >= 5, br);
    check('last call queues one item per active nemesis', !br.nem || (br.purge && br.purgeN === br.nem), br);

    // ---- Old saves still load ----
    const old = await c.evalJs(`
      const M = window.MOE; M.UI.run = null;
      M.importJSON(JSON.stringify({ v: 1, kc: { 'ae309.t1_lp': { n: 3, ok: 2, strength: 0.5, half: 12, last: Date.now(), lastOk: Date.now(), delayedOk: false, novelOk: false, lastCorrect: true, surfaces: ['a'], okSurfaces: ['a'], hist: [1, 0, 1] } }, nemeses: {}, bets: [{ t: 1, course: 'ae309', kc: 'ae309.t1_lp', chips: 2, ok: 1 }], runs: [], log: [], unknownErrors: [], disputes: [], settings: { sound: false } }));
      M.UI.screen = 'home'; M.render(); await wait(30);
      return { tile: M.tileState('ae309.t1_lp'), settings: Object.keys(M.state().settings).length, home: !!document.querySelector('.hero') };`);
    check('a save from the previous version imports', old.home && old.tile !== 'fog' && old.settings >= 6, old);

    // ---- Prediction check after an exam ----
    const pc = await c.evalJs(`
      const M = window.MOE; const keep = M.packs.ae309.exam; M.packs.ae309.exam = '2026-01-05T10:00:00';
      M.UI.screen = 'stats'; M.render(); await wait(30);
      const inp = document.querySelector('[data-act="actual"][data-id="ae309"]'); inp.value = '91'; inp.dispatchEvent(new Event('change', { bubbles: true })); await wait(30);
      const out = { saved: M.state().actual && M.state().actual.ae309, shown: /model (low|high) by/.test(document.querySelector('[data-act="actual"]').closest('.li').innerText) };
      M.packs.ae309.exam = keep; return out;`);
    check('prediction check stores the real score', pc.saved === 91 && pc.shown, pc);

    check('no uncaught page errors', c.errors.length === 0, c.errors.slice(0, 5));
  } catch (e) {
    fail++; console.log('FAIL  harness: ' + (e.stack || e));
  } finally {
    c.close(); b.proc.kill(); srv.close();
    setTimeout(() => { try { fs.rmSync(b.dir, { recursive: true, force: true }); } catch (e) { /* locked on Windows */ } }, 500);
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  setTimeout(() => process.exit(fail ? 1 : 0), 700);
})();
