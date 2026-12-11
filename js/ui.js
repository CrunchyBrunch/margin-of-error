/* Margin of Error — UI: screens, encounter flow, feedback, nemeses, debrief. */
(function (G) {
  'use strict';
  const M = G.MOE;
  const { esc, fmtDur, HOUR } = M;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const UI = { screen: 'home', run: null, modal: null };
  M.UI = UI;
  const RUN_KEY = 'margin-of-error.run';

  // ---------- helpers ----------
  const S = () => M.state();
  const pack = (id) => M.packs[id];
  function selCourse() {
    const s = S().settings.course;
    if (s && M.packs[s]) return s;
    const n = M.nextExam();
    return n ? n.id : M.packOrder[0];
  }
  function setHue(course) { const p = pack(course); document.body.style.setProperty('--hue', p ? p.hue : 172); }
  function countdown(course, now) {
    const ms = M.examTime(course) - (now || Date.now());
    if (ms <= 0) return { past: true, txt: 'done', big: '0', unit: '' };
    const h = ms / HOUR;
    if (h < 48) return { big: Math.floor(h) + '', unit: 'hours', txt: fmtDur(ms) };
    return { big: Math.floor(h / 24) + '', unit: 'days ' + Math.floor(h % 24) + 'h', txt: fmtDur(ms) };
  }
  function examLabel(course) {
    const d = new Date(pack(course).exam);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  function ring(v, hue, label) {
    const r = 18, C = 2 * Math.PI * r, f = Math.max(0, Math.min(1, v));
    return '<svg class="ring" viewBox="0 0 44 44" style="--h:' + hue + '"><circle class="bg" cx="22" cy="22" r="' + r + '"/><circle class="fg" cx="22" cy="22" r="' + r + '" stroke-dasharray="' + (C * f).toFixed(1) + ' ' + C.toFixed(1) + '"/><text x="22" y="26" text-anchor="middle">' + (label != null ? label : Math.round(f * 100)) + '</text></svg>';
  }
  function toast(msg, ms) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2200);
  }
  function floatText(txt, cls, el) {
    const r = (el || $('.fb .verdict') || $('.enc') || document.body).getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'float ' + cls; f.textContent = txt;
    f.style.left = Math.min(innerWidth - 120, r.left + r.width / 2 - 40) + 'px'; f.style.top = Math.max(70, Math.min(innerHeight - 80, r.top)) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
  }
  // Score flies from the verdict into the HUD Insight counter (falls back to a simple float)
  function flyDelta(txt, cls) {
    const from = $('.fb .verdict .delta'), to = $('#ins');
    if (!from || !to || !M.motionOn()) return floatText(txt, cls);
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'fly ' + cls; f.textContent = txt;
    f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
    f.style.setProperty('--dx', (b.right - a.right).toFixed(0) + 'px'); f.style.setProperty('--dy', (b.top - a.top).toFixed(0) + 'px');
    document.body.appendChild(f); setTimeout(() => f.remove(), 950);
  }
  // In-page dialog (prompt/confirm are blocked in sandboxed frames and ugly on phones)
  function dialog(o) {
    return new Promise((resolve) => {
      const el = document.createElement('div'); el.className = 'modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.innerHTML = '<div class="card pad"><h3 style="margin-bottom:8px">' + esc(o.title) + '</h3>' + (o.body ? '<div class="dim" style="font-size:14px;margin-bottom:10px">' + o.body + '</div>' : '') +
        (o.input ? '<textarea class="inp" rows="' + (o.rows || 3) + '" placeholder="' + esc(o.placeholder || '') + '" style="width:100%">' + esc(o.value || '') + '</textarea>' : '') +
        '<div class="foot"><button class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-d="ok">' + esc(o.ok || 'OK') + '</button>' + (o.cancel === false ? '' : '<button class="btn ghost" data-d="cancel">' + esc(o.cancel || 'Cancel') + '</button>') + '</div></div>';
      document.body.appendChild(el);
      const ta = el.querySelector('textarea'); (ta || el.querySelector('[data-d=ok]')).focus();
      const done = (v) => { el.remove(); resolve(v); };
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) done(b.dataset.d === 'ok' ? (ta ? ta.value : true) : null); else if (e.target === el) done(null); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); e.stopPropagation(); });
    });
  }
  M.dialog = dialog;
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11 12 4l9 7M5 10v10h14V10"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    beasts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3l2.6 13.5L4 8.5h16L9.4 16.5z"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    sound: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  };

  // ---------- shell ----------
  function shell(content) {
    const nav = [['home', 'Home'], ['map', 'Map'], ['beasts', 'Nemeses'], ['stats', 'Stats']];
    const on = (k) => (UI.screen === k || (k === 'home' && /^(run|debrief|brief|help)$/.test(UI.screen)) ? 'on' : '');
    return '<header class="top"><button class="brand" data-act="go" data-to="home" aria-label="Home"><b>Margin <i>of</i> Error</b><small>— know whether you know</small></button>' +
      '<nav>' + nav.map(([k, l]) => '<button class="' + on(k) + '" data-act="go" data-to="' + k + '">' + l + '</button>').join('') + '</nav>' +
      '<div class="audiowrap"><button class="iconbtn" id="soundbtn" data-act="audio-menu" aria-label="Sound settings" aria-expanded="' + !!UI.audioOpen + '" title="Sound (M mutes music)">' + soundIcon() + '</button>' + audioPanel() + '</div></header>' +
      '<main id="main">' + content + '</main>' +
      '<nav class="tabs" aria-label="Sections">' + nav.map(([k, l]) => '<button class="' + on(k) + '" data-act="go" data-to="' + k + '">' + ICON[k] + l + '</button>').join('') + '</nav>';
  }
  function soundIcon() { const st = S().settings; return st.sound ? ICON.sound : ICON.mute; }
  function audioControls() {
    const st = S().settings;
    const sl = (k, v, label, dis) => '<input type="range" min="0" max="100" step="1" value="' + Math.round(v * 100) + '" style="--v:' + Math.round(v * 100) + '%" data-act="vol" data-k="' + k + '" aria-label="' + label + ' volume" ' + (dis ? 'disabled' : '') + '>';
    return '<label class="sw"><input type="checkbox" data-act="set" data-k="sound" ' + (st.sound ? 'checked' : '') + '><span>Sound</span></label>' +
      '<div class="vol"><label class="sw"><input type="checkbox" data-act="set" data-k="music" ' + (st.music ? 'checked' : '') + ' ' + (st.sound ? '' : 'disabled') + '><span>Music</span></label>' + sl('musicVol', st.musicVol, 'Music', !st.sound || !st.music) + '</div>' +
      '<div class="vol"><span class="sw"><span>Effects</span></span>' + sl('sfxVol', st.sfxVol, 'Effects', !st.sound) + '</div>';
  }
  function audioPanel() {
    return '<div class="audiopop card" id="audiopop" role="group" aria-label="Sound settings" ' + (UI.audioOpen ? '' : 'hidden') + '>' + audioControls() +
      '<p class="muted">While you solve, the score drops to a steady pad: no melody to compete with your working memory. Mock exams stay near-silent. <span class="kbd">M</span> mutes music.</p></div>';
  }
  function syncAudioUI() {
    $$('.audiopop, .audioset').forEach((el) => { el.innerHTML = el.classList.contains('audiopop') ? audioPanel().replace(/^<div[^>]*>|<\/div>$/g, '') : audioControls(); });
    const b = $('#soundbtn'); if (b) b.innerHTML = soundIcon();
  }
  function enterKey() {
    if (UI.screen === 'run' && UI.run) return 'run:' + UI.run.started + ':' + UI.run.index + ':' + (UI.run.cur && UI.run.cur.phase === 'gfb' ? 'g' : '');
    if (UI.screen === 'debrief') return 'debrief:' + (UI.debrief ? UI.debrief.summary.end : '');
    return UI.screen + ':' + selCourse();
  }
  function render() {
    const app = $('#app');
    let html;
    switch (UI.screen) {
      case 'run': html = renderRun(); break;
      case 'debrief': html = renderDebrief(); break;
      case 'map': html = renderMap(); break;
      case 'beasts': html = renderBeasts(); break;
      case 'stats': html = renderStats(); break;
      case 'help': html = renderHelp(); break;
      case 'brief': html = renderBrief(); break;
      default: html = renderHome();
    }
    const key = enterKey(), entering = key !== UI.lastKey;
    UI.lastKey = key;
    app.innerHTML = shell(html);
    afterRender(entering);
  }
  M.render = render;
  function go(screen) { UI.screen = screen; render(); scrollTo({ top: 0 }); }

  // ---------- COACH: which course and which mode, right now ----------
  // Share of the final course grade (PLAN.md). AE 309's weight was unclear; 0.2 is a middle estimate.
  const STAKES = { ae309: 0.2, ae310: 0.15, ae311: 0.15, math220: 0.25, math231: 0.35 };
  const MODE_NAME = { run: 'run', boss: 'mock exam', drill: 'drill', purge: 'last call' };
  function lastMock(course) { const r = S().runs.filter((x) => x.course === course && x.mode === 'boss'); return r.length ? r[r.length - 1].end : 0; }
  function coachPlan(now) {
    const list = M.packOrder.map((id) => {
      const h = (M.examTime(id) - now) / HOUR;
      if (h <= 0) return null;
      const r = M.courseReadiness(id, now);
      const due = M.dueNemeses(id, now).length, active = M.activeNemeses(id).length;
      const urgency = h < 20 ? 3 : h < 44 ? 1.6 : 1 / (1 + (h - 44) / 48);
      const score = (STAKES[id] || 0.2) * (0.25 + (1 - r.mean)) * urgency + 0.04 * due;
      let mode = 'run', why = [];
      if (h < 20) why.push('exam in ' + Math.floor(h) + ' h');
      else if (h < 44) why.push('exam ' + (h < 30 ? 'tomorrow' : 'in under 2 days'));
      if ((STAKES[id] || 0) >= 0.25) why.push(Math.round(STAKES[id] * 100) + '% of the grade');
      if (r.coverage < 0.5) why.push(r.coverage === 0 ? 'not yet measured' : 'only ' + Math.round(r.coverage * 100) + '% of topics seen');
      else why.push('readiness ' + Math.round(r.mean * 100) + '%');
      if (due) why.push(due + ' nemes' + (due > 1 ? 'es' : 'is') + ' due');
      if (h < 30 && r.coverage >= 0.6 && now - lastMock(id) > 10 * HOUR) mode = 'boss';
      else if (h < 14 && active >= 2) mode = 'purge';
      return { id, h, r, due, active, score, mode, why };
    }).filter(Boolean).sort((a, b) => b.score - a.score);
    return list;
  }
  function renderCoach(now) {
    const plan = coachPlan(now);
    if (!plan.length) return '';
    const top = plan[0], alt = plan[1];
    const hr = new Date(now).getHours();
    const soon = plan.filter((x) => x.h < 14).sort((a, b) => a.h - b.h)[0];
    let note = '';
    if (soon && (hr >= 23 || hr < 6)) note = '<div class="coach-note">🌙 ' + pack(soon.id).code + ' starts in ' + fmtDur(soon.h * HOUR) + '. Sleep now protects what you practised today: memories consolidate overnight, and a tired brain makes the slips your nemeses feed on. One short run, then bed.</div>';
    else if (soon && soon.h < 3) note = '<div class="coach-note">⏱ ' + pack(soon.id).code + ' starts in ' + fmtDur(soon.h * HOUR) + '. Read your brief, warm up with a few easy wins, then stop. No new topics now.</div>';
    return '<section class="card coach" style="--h:' + pack(top.id).hue + '" aria-label="Coach"><div class="coach-main"><div class="kicker">Coach · best use of the next 25 min</div>' +
      '<div class="coach-pick"><b>' + pack(top.id).code + ' ' + MODE_NAME[top.mode] + '</b><span class="muted"> — ' + esc(top.why.join(' · ')) + '</span></div>' +
      (alt ? '<div class="muted" style="font-size:12.5px;margin-top:2px">Then: ' + pack(alt.id).code + ' (' + esc(alt.why.slice(0, 2).join(', ')) + ')</div>' : '') + '</div>' +
      '<div class="coach-act"><button class="btn primary" data-act="coach-go" data-id="' + top.id + '" data-mode="' + top.mode + '">Start</button></div>' + note + '</section>';
  }

  // ---------- BRIEF: printable pre-exam review built from YOUR errors ----------
  function renderBrief() {
    const c = selCourse(); setHue(c);
    const p = pack(c), now = Date.now();
    const st = S();
    const nem = Object.values(st.nemeses).filter((n) => n.course === c);
    const active = nem.filter((n) => n.status !== 'defeated').sort((a, b) => b.captures - a.captures);
    const beaten = nem.filter((n) => n.status === 'defeated');
    const weak = p.kcs.map((k) => ({ k, m: M.mastery(k.id, now), s: st.kc[k.id], t: M.tileState(k.id, now) }))
      .filter((x) => x.t !== 'proven').sort((a, b) => (b.k.weight * (1 - b.m)) - (a.k.weight * (1 - a.m))).slice(0, 8);
    const bets = st.bets.filter((b) => b.course === c);
    const cal = M.calibrationTable(bets);
    const cd = countdown(c, now);
    const principle = (kcId) => { try { for (let s = 1; s < 6; s++) { const it = M.makeItem(kcId, s * 101); if (it.triage) return it.triage.a; } } catch (e) { /* ignore */ } return ''; };
    let h = '<div class="row noprint"><div><div class="kicker">Pre-exam brief</div><h2 style="margin-top:4px">' + p.code + ' · ' + esc(p.title) + '</h2></div><span class="spacer"></span>' +
      '<select class="sel" data-act="course-sel" aria-label="Course">' + M.packOrder.map((id) => '<option value="' + id + '" ' + (id === c ? 'selected' : '') + '>' + pack(id).code + '</option>').join('') + '</select>' +
      '<button class="btn small" data-act="print">Print</button></div>';
    h += '<div class="printonly"><h2>' + p.code + ' — pre-exam brief</h2></div>';
    h += '<p class="dim" style="font-size:14px">' + esc(examLabel(c)) + (cd.past ? '' : ' · in ' + cd.txt) + '. ' + esc(p.format) + '</p>';
    h += '<div class="section-h"><h3>Errors you actually made</h3>' + (active.length ? '<span class="spacer"></span><button class="btn small noprint" data-act="start" data-mode="purge">Last call: face all ' + active.length + '</button>' : '') + '</div>';
    if (!nem.length) h += '<div class="empty">No recorded errors yet. Play a run first: this list is built from your own mistakes.</div>';
    else h += '<div class="brief-list">' + active.concat(beaten).map((n) => { const m = M.getMisc(n.course, n.id) || { name: n.id, tell: '', fix: '' }; return '<div class="brief-item ' + (n.status === 'defeated' ? 'done' : '') + '"><div class="row"><b>' + esc(m.name) + '</b><span class="spacer"></span><span class="chip ' + (n.status === 'defeated' ? '' : 'nem') + '">' + (n.status === 'defeated' ? 'defeated' : 'caught you ×' + n.captures) + '</span></div><div class="dim" style="font-size:13.5px">' + esc(m.tell) + '</div><div style="font-size:13.5px;margin-top:3px"><b>Fix:</b> ' + esc(m.fix) + '</div></div>'; }).join('') + '</div>';
    h += '<div class="section-h"><h3>Weakest, weighted by exam value</h3></div><div class="brief-list">' + weak.map((x) => {
      const pr = principle(x.k.id);
      return '<div class="brief-item"><div class="row"><b>' + esc(x.k.name) + '</b><span class="spacer"></span><span class="chip">' + x.t + '</span><button class="btn small ghost noprint" data-act="drill" data-kc="' + x.k.id + '">Drill</button></div>' + (pr ? '<div class="dim" style="font-size:13.5px">' + esc(pr) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    const c3 = cal[2], c1 = cal[0];
    const calTxt = bets.length < 8 ? 'Not enough bets yet to judge your confidence.' :
      c3.n >= 3 && c3.acc < 0.85 ? 'Your “Certain” answers were right ' + Math.round(c3.acc * 100) + '% of the time. On the exam, re-check the answers you feel surest about: that is where your points leak.' :
      c1.n >= 4 && c1.acc > 0.8 ? 'Your hunches were right ' + Math.round(c1.acc * 100) + '% of the time. Trust your first method and keep moving.' : 'Your confidence tracks your accuracy. Use it to triage: do sure items first, return to hunches.';
    const tags = st.unknownErrors.filter((e) => e.tag && (e.course === c || (e.kc || '').split('.')[0] === c));
    if (tags.length >= 3) {
      const cnt = {}; tags.forEach((e) => { cnt[e.tag] = (cnt[e.tag] || 0) + 1; });
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
      const ADV = { slip: 'Most of your unexplained misses are arithmetic slips. On the exam, redo each final calculation once, in a different order.', formula: 'Most of your unexplained misses are method choices. Before calculating, write the principle in one line (the triage habit).', units: 'Most of your unexplained misses are units. Carry units through every line and convert once, at the start.', misread: 'Most of your unexplained misses are misreads. Underline what is asked and the given values before you start.', blank: 'Most of your unexplained misses are gaps in knowledge. Drill the weakest skills below rather than taking more mocks.' };
      h += '<div class="section-h"><h3>How your other errors happen</h3></div><div class="card pad"><p class="dim" style="font-size:14px;margin:0 0 6px">' + esc(ADV[top[0][0]]) + '</p><p class="muted" style="font-size:12.5px;margin:0">' + top.map(([k, n]) => esc(ERR_TAGS.find((x) => x[0] === k)[1]) + ' ' + n).join(' · ') + '</p></div>';
    }
    h += '<div class="section-h"><h3>Your confidence</h3></div><div class="card pad"><p class="dim" style="font-size:14px;margin:0">' + esc(calTxt) + '</p></div>';
    if (p.sheet) h += '<details class="sol card pad" style="margin-top:14px"><summary>Formula sheet (as provided on the exam)</summary>' + p.sheet + '</details>';
    return h;
  }

  // ---------- HOME ----------
  function renderHome() {
    const c = selCourse(); setHue(c);
    const p = pack(c), now = Date.now();
    const cd = countdown(c, now);
    const rd = M.courseReadiness(c, now);
    const due = M.dueNemeses(c, now), active = M.activeNemeses(c);
    const order = M.packOrder.slice().sort((a, b) => M.examTime(a) - M.examTime(b));
    const pending = (G.MOE_PENDING || []).filter((x) => !M.packs[x.id]);
    const rail = order.map((id) => {
      const q = pack(id), r = M.courseReadiness(id, now), d = countdown(id, now);
      const nd = M.dueNemeses(id, now).length;
      return '<button class="exam ' + (id === c ? 'sel ' : '') + (d.past ? 'past' : '') + '" style="--h:' + q.hue + '" data-act="course" data-id="' + id + '">' + ring(r.mean, q.hue) +
        '<div><div class="name">' + q.code + (nd ? ' <span class="chip nem">' + nd + ' due</span>' : '') + '</div><div class="sub">' + esc(q.title) + '</div></div>' +
        '<div class="when"><b>' + (d.past ? 'done' : d.txt) + '</b>' + examLabel(id).split(' · ')[0] + '</div></button>';
    }).join('') + pending.map((x) => '<div class="exam past" style="--h:' + x.hue + '">' + ring(0, x.hue, '–') + '<div><div class="name">' + x.code + '</div><div class="sub">Pack in progress</div></div><div class="when">' + x.when + '</div></div>').join('');
    const beasts = due.length ? '<div class="nem-strip">' + due.map((n) => { const m = M.getMisc(n.course, n.id) || { name: n.id }; return '<div class="nem-mini">' + M.sigil(n.key, 54) + '<div><div class="nm">' + esc(m.name) + '</div><div class="st">Due now · HP ' + n.hp + '/' + n.maxHp + '</div></div></div>'; }).join('') + '</div>'
      : active.length ? '<div class="empty">' + active.length + ' nemes' + (active.length > 1 ? 'es are' : 'is is') + ' lurking. Next returns in ' + fmtDur(Math.min(...active.map((n) => n.due)) - now) + '.</div>'
      : '<div class="empty">No nemeses yet. Your first confident mistake will give one a name.</div>';
    const saved = loadSavedRun();
    return renderCoach(now) + '<section class="hero"><div class="card lead">' +
      '<div class="kicker">' + (cd.past ? 'Exam finished' : 'Next up') + ' · ' + esc(examLabel(c)) + (p.place ? ' · ' + esc(p.place) : '') + '</div>' +
      '<h1>' + p.code + '<br><span class="serif" style="font-size:.5em">' + esc(p.title) + '</span></h1>' +
      '<div class="countdown"><span class="big">' + cd.big + '</span><span class="unit">' + cd.unit + '</span></div>' +
      '<div class="row" style="margin:6px 0 2px"><span class="chip c">' + (rd.coverage > 0 ? 'Readiness ' + Math.round(rd.lo * 100) + '–' + Math.round(rd.hi * 100) + '%' : 'Readiness: not yet measured') + '</span><span class="chip">Coverage ' + Math.round(rd.coverage * 100) + '%</span>' + (due.length ? '<span class="chip nem">' + due.length + ' nemes' + (due.length > 1 ? 'es' : 'is') + ' due</span>' : '') + '</div>' +
      '<p class="muted" style="font-size:12.5px;margin:6px 0 0">Readiness is a model estimate, not yet validated against a real exam.</p>' +
      '<div class="actions">' + (saved ? '<button class="btn primary" data-act="resume">Resume ' + pack(saved.course).code + ' ' + (MODE_NAME[saved.mode] || saved.mode) + ' · ' + Math.min(saved.index + 1, saved.target) + '/' + saved.target + '</button>' + (saved.course !== c ? '<button class="btn" data-act="start" data-mode="run">New ' + p.code + ' run</button>' : '') : '<button class="btn primary" data-act="start" data-mode="run">Begin run · ~25 min</button>') +
      '<button class="btn" data-act="start" data-mode="boss">Mock exam</button><button class="btn" data-act="go" data-to="brief">Pre-exam brief</button><button class="btn" data-act="go" data-to="map">Blueprint map</button></div>' +
      '</div><div class="exam-rail">' + rail + '</div></section>' +
      '<div class="section-h"><h3>Nemeses</h3><span class="spacer"></span><button class="btn small ghost" data-act="go" data-to="beasts">Bestiary</button></div>' + beasts +
      '<div class="section-h"><h3>How a run works</h3><span class="spacer"></span><button class="btn small ghost" data-act="go" data-to="help">Rules</button></div>' +
      '<div class="card pad why"><ol style="margin:0;padding-left:18px">' +
      '<li><b>Work on paper.</b> ' + esc(p.format) + '</li>' +
      '<li><b>Bet before you answer:</b> 1 chip = hunch, 2 = sure, 3 = certain. Insight rewards knowing whether you know: a confident miss costs 330.</li>' +
      '<li><b>Your mistakes come back.</b> A recognized error spawns a named nemesis. Defeat it twice: after ≥3 h, then on a new surface.</li>' +
      '<li><b>Mastery is earned with delay.</b> Tiles turn <span style="color:var(--ok)">proven</span> only after a delayed, novel, unassisted success.</li></ol></div>';
  }

  // ---------- RUN state ----------
  function saveRun() { try { if (UI.run) localStorage.setItem(RUN_KEY, JSON.stringify(UI.run)); else localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } }
  function loadSavedRun() { try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return r && r.v === 1 ? r : null; } catch (e) { return null; } }

  function startRun(course, mode, opts) {
    opts = opts || {};
    const p = pack(course);
    const run = { v: 1, course, mode, started: Date.now(), index: 0, insight: 0, recent: [], cats: [], facedNemeses: [], hist: [], queue: [], cur: null, events: [], before: {} };
    p.kcs.forEach((k) => { run.before[k.id] = M.mastery(k.id); });
    if (mode === 'drill') { run.target = opts.n || 5; run.filterKc = opts.kc; }
    else if (mode === 'boss') {
      run.target = p.boss ? p.boss.n : 10;
      run.limitMs = (p.boss ? p.boss.min : 30) * 60000;
      run.queue = bossQueue(p);
      run.target = run.queue.length;
    } else if (mode === 'purge') {
      run.queue = M.activeNemeses(course).sort(() => Math.random() - 0.5).map((n) => {
        const m = p.misconceptions[n.id];
        const kcs = (m && m.kcs && m.kcs.length ? m.kcs : [n.kc]).filter((id) => p.kcIndex[id]);
        return { kc: kcs[Math.floor(Math.random() * kcs.length)] || n.kc, nemesis: n.key, armed: n.id };
      }).filter((x) => p.kcIndex[x.kc]);
      if (!run.queue.length) { toast('No active nemeses in ' + p.code + '.'); return; }
      run.target = run.queue.length;
    } else { run.target = 15; }
    UI.run = run;
    nextEncounter();
    UI.screen = 'run'; render(); scrollTo({ top: 0 });
  }
  function bossQueue(p) {
    // blueprint-weighted selection without feedback
    const bp = p.blueprint || { C: 0.34, S: 0.33, L: 0.33 };
    const n = p.boss ? p.boss.n : 10;
    const want = { C: Math.round(n * bp.C), S: Math.round(n * bp.S), L: Math.round(n * bp.L) };
    const q = [];
    Object.entries(want).forEach(([cat, k]) => {
      // Weighted sampling without replacement: heavily tested topics show up as often as on the real exam.
      let pool = p.kcs.filter((x) => (x.cat || 'S') === cat && !x.disabled);
      for (let i = 0; i < k && pool.length; i++) {
        let r = Math.random() * pool.reduce((s, x) => s + x.weight, 0), j = 0;
        while (j < pool.length - 1 && (r -= pool[j].weight) > 0) j++;
        q.push({ kc: pool[j].id });
        pool = pool.filter((_, t) => t !== j);
        if (!pool.length) pool = p.kcs.filter((x) => (x.cat || 'S') === cat && !x.disabled);
      }
    });
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    return q;
  }

  function nextEncounter() {
    const run = UI.run, p = pack(run.course);
    let spec = null;
    const later = run.later || [];
    const dueLater = later.findIndex((x) => x.at <= run.index || run.target - run.index <= later.length);
    if (run.queue.length) spec = run.queue.shift();
    else if (run.mode === 'run' && p.gauntlets && p.gauntlets.length && (run.index === 5 || run.index === 11) && !run.gauntlet && run.target - run.index >= 3) {
      const gnt = p.gauntlets[Math.floor(Math.random() * p.gauntlets.length)];
      const kcs = gnt.kcs.slice().sort(() => Math.random() - 0.5).slice(0, 3).filter((id) => M.getKC(id));
      run.gauntlet = { name: gnt.name, n: kcs.length, pos: 0, res: [] };
      run.gauntletIntro = true;
      kcs.slice(1).forEach((kc) => run.queue.push({ kc, gauntlet: true }));
      spec = { kc: kcs[0], gauntlet: true };
    } else if (dueLater >= 0) spec = later.splice(dueLater, 1)[0];
    else if (run.mode === 'drill') spec = { kc: run.filterKc };
    else spec = M.pickNext(run.course, { recent: run.recent, cats: run.cats, facedNemeses: run.facedNemeses, index: run.index });
    const item = M.makeItem(spec.kc, null, { armed: spec.armed });
    const st = M.state().kc[spec.kc];
    const showTriage = !!item.triage && run.mode !== 'boss' && !spec.gauntlet && (item.cat === 'L' || !st || st.n < 2 || Math.random() < 0.35);
    run.cur = { item, spec, phase: showTriage ? 'triage' : 'bet', chips: spec.redeem ? spec.redeem.chips : 0, inputs: item.steps.map(() => ({})), triage: null, assisted: false, t0: Date.now() };
    if (spec.nemesis) run.facedNemeses.push(spec.nemesis);
    saveRun();
  }

  // ---------- RUN render ----------
  function renderRun() {
    const run = UI.run; if (!run) return renderHome();
    const p = pack(run.course); setHue(run.course);
    if (run.marking) return '<div class="hud"><span class="chip c">' + p.code + '</span><span class="chip">Mock exam · ' + (run.sealed || []).length + '/' + run.target + ' handed in</span><span class="spacer"></span></div>' + renderMarking();
    const cur = run.cur, it = cur.item;
    const kc = M.getKC(it.kc);
    const elapsed = Date.now() - run.started;
    const pct = Math.min(100, (run.index / run.target) * 100);
    const same = UI.hud && UI.hud.started === run.started;
    const shownPct = same ? UI.hud.pct : pct, shownIns = same ? UI.hud.ins : run.insight;
    const catName = { C: 'Conceptual', S: 'Short numerical', L: 'Long numerical' }[it.cat] || it.cat;
    const nem = cur.spec.nemesis && M.state().nemeses[cur.spec.nemesis];
    const nemMisc = nem && M.getMisc(nem.course, nem.id);
    let html = '<div class="hud"><span class="chip c hide-sm">' + p.code + '</span><span class="chip">' + (run.mode === 'boss' ? 'Mock exam' : run.mode === 'drill' ? 'Drill' : run.mode === 'purge' ? 'Last call' : 'Run') + ' ' + Math.min(run.index + 1, run.target) + '/' + run.target + '</span>' +
      '<div class="prog"><i id="progbar" style="width:' + shownPct + '%" data-to="' + pct + '"></i></div><span class="timer' + (run.limitMs && run.limitMs - elapsed < 5 * 60000 ? ' warn' : '') + '" id="timer">' + (run.limitMs ? fmtClock(run.limitMs - elapsed) : fmtClock(elapsed)) + '</span>' +
      (run.mode === 'boss' ? '<div class="insight" title="Bets are sealed until the end"><small>Sealed</small><span>' + (run.sealed || []).length + '</span></div>' : '<div class="insight"><small>Insight</small><span id="ins" data-to="' + Math.round(run.insight) + '">' + Math.round(shownIns) + '</span></div>') + (p.sheet ? '<button class="btn small" data-act="sheet" title="Formula sheet (F)">Sheet</button>' : '') + '<button class="btn small ghost" data-act="endrun">End</button></div>';
    if (run.gauntlet && (cur.spec.gauntlet || cur.phase === 'gfb')) {
      html += '<div class="gauntlet-banner"><b>Gauntlet · ' + esc(run.gauntlet.name) + '</b><span class="muted" style="font-size:13px">Three look-alikes. No feedback until all three are in.</span><span class="spacer"></span><span class="pips">' + Array.from({ length: run.gauntlet.n }, (_, i) => '<i class="' + (i < run.gauntlet.res.length ? 'f' : '') + (i === run.gauntlet.res.length - 1 ? ' new' : '') + '"></i>').join('') + '</span></div>';
    }
    if (cur.phase === 'gfb') return html + renderGauntletFeedback();
    html += '<article class="card enc split ' + (nem ? 'ambush' : '') + '" id="enc"><div class="enc-q">';
    html += '<div class="meta"><span class="chip">' + esc(catName) + '</span><span class="chip">' + esc((p.topics && p.topics[kc.topic]) || kc.topic) + '</span><span class="chip">' + esc(kc.name) + '</span>' +
      (nem ? '<span class="chip nem">Ambush · ' + esc(nemMisc ? nemMisc.name : nem.id) + '</span>' : '') +
      (cur.spec.redeem ? '<span class="chip amber">Redemption · win back ' + Math.round(cur.spec.redeem.refund) + '</span>' : '') +
      (cur.spec.retry ? '<span class="chip amber">Second look · new numbers</span>' : '') +
      (it.source ? '<span class="chip ok" title="Matches instructor material">' + esc(it.source) + '</span>' : '') + '</div>';
    if (nem) html += '<div class="flavor">' + esc(nemMisc ? nemMisc.name : '') + ' is back. Last time: “' + esc(nemMisc ? nemMisc.tell : '') + '” Don’t feed it.</div>';
    html += '<div class="prompt">' + it.prompt + '</div></div><div class="enc-a">';
    // triage
    if (it.triage && cur.phase === 'triage') {
      html += '<div class="triage"><div class="q">Triage — ' + esc(it.triage.q) + '</div><p class="muted" style="font-size:13px;margin:6px 0 10px">Commit on paper before you reveal. Free recall beats a menu.</p>' +
        (cur.triage === 'shown' ? '<div class="a fresh">' + esc(it.triage.a) + '</div><div class="row" style="margin-top:10px"><button class="btn small" data-act="triage-mark" data-v="1">I had it</button><button class="btn small ghost" data-act="triage-mark" data-v="0">I missed it</button></div>'
          : '<button class="btn small course" data-act="triage-reveal">Reveal</button>') + '</div>';
    } else if (it.triage && cur.triage && cur.triage !== 'shown') {
      html += '<div class="triage"><div class="q">' + (cur.triage === 'hit' ? 'Triage ✓' : cur.triage === 'miss' ? 'Triage ✗' : 'Hint') + '</div><div class="a">' + esc(it.triage.a) + '</div></div>';
    }
    if (cur.phase !== 'triage') html += renderBet(cur);
    if (cur.phase === 'answer' || cur.phase === 'self' || cur.phase === 'fb') html += renderSteps(cur);
    if (cur.phase === 'answer') {
      html += '<div class="foot"><button class="btn primary" data-act="submit">' + (run.mode === 'boss' ? 'Hand in' : 'Submit') + ' <span class="kbd">Enter</span></button>' +
        (it.triage && !cur.triage && run.mode !== 'boss' ? '<button class="btn small ghost" data-act="hint">Hint (counts as assisted)</button>' : '') +
        (run.mode !== 'boss' ? '<button class="btn small ghost" data-act="giveup">Show solution</button>' : '') + '</div>';
    }
    if (cur.phase === 'self') html += renderSelfMark(cur);
    if (cur.phase === 'fb') html += renderFeedback(cur);
    html += '</div></article>';
    if (p.sheet) html += '<div class="drawer" id="drawer"><div class="grab"></div>' + p.sheet + '<div class="row" style="margin-top:12px"><button class="btn small" data-act="sheet">Close</button></div></div>';
    return html;
  }
  function fmtClock(ms) { const neg = ms < 0; ms = Math.abs(ms); const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000); return (neg ? '−' : '') + m + ':' + String(s).padStart(2, '0'); }

  function renderBet(cur) {
    const locked = cur.phase !== 'bet' && cur.phase !== 'answer';
    return '<div class="bet"><div class="kicker">' + (cur.phase === 'bet' ? 'Bet your confidence — before you answer' : 'Your bet') + '</div><div class="chips">' +
      [1, 2, 3].map((c) => { const C = M.CHIPS[c]; return '<button class="betbtn ' + (cur.chips === c ? 'on' + (cur.betAnim ? ' pop' : '') : '') + '" data-act="bet" data-c="' + c + '" ' + (locked ? 'disabled' : '') + ' aria-pressed="' + (cur.chips === c) + '"><span class="stack">' + '<i></i>'.repeat(c) + '</span><span class="lbl">' + C.name + '</span><span class="odds">+' + C.win + ' / ' + C.lose + '</span></button>'; }).join('') +
      '</div></div>';
  }

  function stepInput(step, i, inp, cur) {
    const done = cur.phase !== 'answer';
    const dis = done ? 'disabled' : '';
    const res = cur.results && cur.results[i];
    const cls = res ? (res.correct ? 'ok' : 'bad') : '';
    const label = step.label ? '<label class="sl" for="in' + i + '">' + esc(step.label) + '</label>' : '';
    const unitSel = step.units ? '<select class="sel" data-step="' + i + '" data-f="unit" ' + dis + ' aria-label="Units"><option value="">units…</option>' + shuffleStable(step.units.options, cur.item.seed + i).map((u) => '<option ' + (inp.unit === u ? 'selected' : '') + '>' + esc(u) + '</option>').join('') + '</select>' : '';
    switch (step.kind) {
      case 'eqn':
        return '<div class="step">' + label + '<input class="inp ' + cls + '" id="in' + i + '" data-step="' + i + '" data-f="value" value="' + esc(inp.value || '') + '" placeholder="' + esc(step.placeholder || 'e.g. 2x - y + 3z = 7') + '" autocomplete="off" autocapitalize="off" spellcheck="false" ' + dis + '><div class="preview" id="pv' + i + '"></div></div>';
      case 'num': case 'expr': {
        const ph = step.kind === 'num' ? (step.db ? 'whole dB, e.g. 80' : 'e.g. 6.31e-3 or 6.31*10^-3') : (step.placeholder || (step.vars && step.vars.length ? 'expression in ' + step.vars.join(', ') : 'exact, e.g. 3/4, sqrt(2)/2, pi/3'));
        return '<div class="step">' + label + '<div class="inrow"><input class="inp ' + cls + '" id="in' + i + '" data-step="' + i + '" data-f="value" value="' + esc(inp.value || '') + '" placeholder="' + esc(ph) + '" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="' + (step.kind === 'num' ? 'decimal' : 'text') + '" ' + dis + '>' + unitSel + '</div><div class="preview" id="pv' + i + '"></div></div>';
      }
      case 'basis': case 'solves':
        return '<div class="step">' + label + '<input class="inp ' + cls + '" id="in' + i + '" data-step="' + i + '" data-f="value" value="' + esc(inp.value || '') + '" placeholder="' + esc(step.placeholder || (step.kind === 'basis' ? '(1, 0, 2), (0, 1, -1)   or  none' : '(1, -2, 0)')) + '" autocomplete="off" spellcheck="false" ' + dis + '><div class="preview" id="pv' + i + '"></div></div>';
      case 'vec': case 'set': case 'pts':
        return '<div class="step">' + label + '<input class="inp ' + cls + '" id="in' + i + '" data-step="' + i + '" data-f="value" value="' + esc(inp.value || '') + '" placeholder="' + esc(step.placeholder || (step.kind === 'vec' ? '<1, -2, 3>' : step.kind === 'set' ? '-1, 2, 5' : '(0,0), (1,-2)')) + '" autocomplete="off" spellcheck="false" ' + dis + '><div class="preview" id="pv' + i + '"></div></div>';
      case 'mat':
        return '<div class="step">' + label + '<textarea class="inp ' + cls + '" id="in' + i + '" data-step="' + i + '" data-f="value" rows="3" placeholder="one row per line, e.g.&#10;1 0 2&#10;0 1 -1" spellcheck="false" ' + dis + ' style="font-family:var(--f-mono)">' + esc(inp.value || '') + '</textarea><div class="preview" id="pv' + i + '"></div></div>';
      case 'choice':
        return '<div class="step">' + label + '<div class="opts' + (step.options.every((o) => String(o).replace(/<[^>]+>/g, '').length <= 14) ? ' compact' : '') + '">' + step.options.map((o, k) => {
          let c = inp.choice === k ? 'on' : '';
          if (res) { if (k === step.answer) c = 'right'; else if (inp.choice === k) c = 'wrong'; }
          return '<button class="opt ' + c + '" data-act="choose" data-step="' + i + '" data-k="' + k + '" ' + dis + '><span class="k">' + 'ABCDEFGH'[k] + '</span>' + o + '</button>';
        }).join('') + '</div></div>';
      case 'tf': {
        const b = (v, l) => { let c = inp.choice === v ? 'on' : ''; if (res) { if (v === step.answer) c = 'right'; else if (inp.choice === v) c = 'wrong'; } return '<button class="opt ' + c + '" data-act="choose" data-step="' + i + '" data-k="' + v + '" ' + dis + '>' + l + '</button>'; };
        return '<div class="step">' + label + '<div class="tf">' + b(true, 'True — always') + b(false, 'False — not always') + '</div><textarea class="inp" data-step="' + i + '" data-f="reason" rows="2" placeholder="One-line reason or counterexample (required on the exam)" ' + dis + '>' + esc(inp.reason || '') + '</textarea></div>';
      }
      case 'text':
        return '<div class="step">' + label + '<textarea class="inp" id="in' + i + '" data-step="' + i + '" data-f="value" rows="5" placeholder="Answer like on the exam: 2–4 sentences, key terms, a sketch description if needed." ' + dis + '>' + esc(inp.value || '') + '</textarea></div>';
    }
    return '';
  }
  function shuffleStable(arr, seed) { const r = M.makeRng((seed >>> 0) + 7); return r.shuffle(arr); }
  function renderSteps(cur) {
    if (cur.phase === 'bet') return '';
    return '<div class="steps">' + cur.item.steps.map((s, i) => stepInput(s, i, cur.inputs[i], cur)).join('') + '</div>';
  }
  function renderSelfMark(cur) {
    // text steps: tick ideas; tf steps: confirm reason
    let h = '<div class="fb"><div class="kicker">Mark yourself honestly — the game checks your wording</div>';
    cur.item.steps.forEach((s, i) => {
      const inp = cur.inputs[i];
      if (s.kind === 'text') {
        h += '<div class="ideas">' + s.ideas.map((idea, k) => {
          const mention = M.ideaMentioned(inp.value, idea);
          const ticked = inp.ticks && inp.ticks[k];
          const flag = ticked && mention === false ? '<span class="flag">⚠ Your answer doesn’t use the expected wording. Sure you covered it?</span>' : '';
          return '<label class="idea ' + (mention ? 'has' : '') + '"><input type="checkbox" data-act="tick" data-step="' + i + '" data-k="' + k + '" ' + (ticked ? 'checked' : '') + '><span>' + esc(idea.text) + flag + '</span></label>';
        }).join('') + '</div><div class="model">' + esc(s.model) + '</div>';
      }
      if (s.kind === 'tf') {
        h += '<div class="model"><b>Reason key:</b> ' + s.reason + '</div><label class="idea"><input type="checkbox" data-act="reasonok" data-step="' + i + '" ' + (inp.reasonOk ? 'checked' : '') + '><span>My reason makes the same point (or gives a valid counterexample).</span></label>';
      }
    });
    h += '<div class="foot"><button class="btn primary" data-act="score">Score it <span class="kbd">Enter</span></button></div></div>';
    return h;
  }

  function fmtAns(step) {
    switch (step.kind) {
      case 'num': return (step.db ? Math.round(step.answer) : M.sig(step.answer, 3)) + (step.units ? ' ' + step.units.correct : '');
      case 'expr': return step.display || String(step.answer);
      case 'eqn': return step.display || String(step.answer);
      case 'vec': return step.display || '⟨' + step.answer.map((x) => M.trimNum(x, 4)).join(', ') + '⟩' + (step.parallel ? ' (any nonzero multiple)' : '');
      case 'mat': return step.display || step.answer.map((r) => '[' + r.map((x) => M.trimNum(x, 4)).join(' ') + ']').join(' ');
      case 'basis': return step.display || (step.answer.length ? step.answer.map((v) => '(' + v.map((x) => M.trimNum(x, 4)).join(', ') + ')').join(', ') : 'none') + ' (any basis of the same space)';
      case 'solves': return step.display || 'any vector with Ax = b';
      case 'set': return step.display || (step.answer.length ? step.answer.map((x) => M.trimNum(x, 4)).join(', ') : 'none');
      case 'pts': return step.display || (step.answer.length ? step.answer.map((p) => '(' + p.map((x) => M.trimNum(x, 4)).join(', ') + ')').join(', ') : 'none');
      case 'choice': return step.options[step.answer];
      case 'tf': return step.answer ? 'True' : 'False';
      case 'text': return '';
    }
    return '';
  }

  function renderFeedback(cur) {
    const r = cur.outcome; if (!r) return '';
    const it = cur.item;
    let h = '<div class="fb ' + (r.ok ? 'win' : 'loss') + '" role="status" aria-live="polite"><div class="verdict"><h2>' + (r.revealed ? 'Revealed' : r.ok ? (cur.chips === 3 ? 'Called it' : 'Correct') : cur.chips === 3 ? 'Confident miss' : 'Not quite') + '</h2>' +
      '<span class="delta ' + (r.delta >= 0 ? 'pos' : 'neg') + '">' + (r.delta >= 0 ? '+' : '') + Math.round(r.delta) + '</span>' +
      (r.refund ? '<span class="chip amber">+' + Math.round(r.refund) + ' redeemed</span>' : '') +
      '<span class="spacer"></span><span class="chip">Exam pts ' + r.pts.toFixed(1) + '/' + it.points + '</span></div>';
    // per-step
    h += '<div>' + it.steps.map((s, i) => {
      const res = cur.results[i]; if (!res) return '';
      const rub = res.parts.map((p) => '<span class="rb ' + (p.ok ? 'y' : p.minor ? 'm' : 'n') + '">' + esc(p.name) + (p.ok ? ' ✓' : ' ✗') + '</span>').join('');
      const you = s.kind === 'choice' ? (cur.inputs[i].choice != null ? s.options[cur.inputs[i].choice] : '—') : s.kind === 'tf' ? (cur.inputs[i].choice == null ? '—' : cur.inputs[i].choice ? 'True' : 'False') : s.kind === 'text' ? '' : esc(cur.inputs[i].value || '—') + (cur.inputs[i].unit ? ' ' + esc(cur.inputs[i].unit) : '');
      const notes = res.parts.filter((p) => p.note).map((p) => '<div class="muted" style="font-size:12.5px">' + esc(p.note) + '</div>').join('') + (res.note ? '<div class="muted" style="font-size:12.5px">' + esc(res.note) + '</div>' : '');
      return '<div class="stepres"><div class="row"><b style="font-size:13px">' + esc(s.label || 'Answer') + '</b><span class="spacer"></span>' + rub + '</div>' +
        (s.kind !== 'text' ? '<div class="you">You: ' + you + '</div>' + (!res.correct ? '<div class="ans">Key: ' + fmtAns(s) + '</div>' : '') : '') + notes + '</div>';
    }).join('') + '</div>';
    // diagnosis
    if (r.trap) {
      const m = M.getMisc(it.course, r.trap.id);
      if (m) h += '<div class="diag">' + M.sigil(M.nemesisKey(it.course, r.trap.id), 60) + '<div><div class="t">' + esc(m.name) + '</div><div class="x">Your answer matches this error exactly: ' + esc(m.tell) + '</div><div class="x" style="margin-top:6px;color:#fff">Fix: ' + esc(m.fix) + '</div></div></div>';
    } else if (!r.ok && !r.revealed && it.steps.some((s) => s.kind !== 'text')) {
      const tag = cur.errTag;
      h += '<div class="errtag"><div class="muted" style="font-size:13px">Not a known trap. Compare your paper with the solution, then name what went wrong:</div><div class="row" role="group" aria-label="What went wrong">' +
        ERR_TAGS.map(([k, l]) => '<button class="btn small ' + (tag === k ? 'on' : 'ghost') + '" data-act="errtag" data-v="' + k + '" aria-pressed="' + (tag === k) + '">' + l + '</button>').join('') + '</div></div>';
    }
    if (r.hyper) h += '<div class="hyper"><b>Hypercorrection</b> — a confident error is the best moment to fix a belief. Study the contrast below. A fresh variant returns in a few problems — after a short gap, so you must recall the fix, not copy it. Solve it and win back ' + Math.round(r.hyper) + '.</div>';
    else if (r.retry) h += '<p class="dim" style="font-size:13.5px">↻ A new version of this problem returns in a few items. Getting it right after a gap is what makes the fix stick.</p>';
    (r.events || []).forEach((e) => { h += '<p class="dim" style="font-size:13.5px">' + e + '</p>'; });
    h += '<details class="sol" ' + (!r.ok || r.revealed ? 'open' : '') + '><summary>Worked solution</summary>' + it.solution + '</details>';
    h += '<div class="foot"><button class="btn primary" data-act="next" id="nextbtn">' + (UI.run.index + 1 >= UI.run.target && !UI.run.queue.length ? 'Debrief' : 'Next') + ' <span class="kbd">Enter</span></button><button class="btn small ghost" data-act="dispute">Dispute this item</button></div></div>';
    return h;
  }

  function renderGauntletFeedback() {
    const g = UI.run.gauntlet;
    const all = g.res.every((x) => x.ok);
    let h = '<article class="card enc"><div class="kicker">Gauntlet resolved</div><h2 style="margin:6px 0 12px">' + (all ? 'Clean sweep' : g.res.filter((x) => x.ok).length + ' of ' + g.res.length + ' confirmed') + '</h2>';
    g.res.forEach((x, i) => {
      h += '<div class="stepres"><div class="row"><b>' + (i + 1) + '. ' + esc(M.getKC(x.kc).name) + '</b><span class="spacer"></span><span class="delta ' + (x.delta >= 0 ? 'pos' : 'neg') + '" style="font-size:15px">' + (x.delta >= 0 ? '+' : '') + Math.round(x.delta) + '</span><span class="rb ' + (x.ok ? 'y' : 'n') + '">' + (x.ok ? '✓' : '✗') + '</span></div><div class="dim" style="font-size:14px">' + x.prompt + '</div>' +
        (x.trap ? '<div class="muted" style="font-size:12.5px;color:#ff8fa3">Matched: ' + esc((M.getMisc(UI.run.course, x.trap) || {}).name || x.trap) + '</div>' : '') +
        '<details class="sol" ' + (x.ok ? '' : 'open') + '><summary>Solution</summary>' + x.solution + '</details></div>';
    });
    if (all) h += '<div class="hyper"><b>Sweep bonus +60</b> — you separated three look-alikes without per-item feedback.</div>';
    h += '<div class="foot"><button class="btn primary" data-act="gnext" id="nextbtn">Continue <span class="kbd">Enter</span></button></div></article>';
    return h;
  }

  // Self-classified errors: naming the error is itself useful, and the brief turns the tally into exam advice.
  const ERR_TAGS = [['slip', 'Arithmetic slip'], ['formula', 'Wrong formula/method'], ['units', 'Units or conversion'], ['misread', 'Misread the question'], ['blank', 'Didn’t know how']];
  // ---------- grading & resolution ----------
  function collectInputs() {
    const cur = UI.run.cur;
    $$('[data-step][data-f]').forEach((el) => { const i = +el.dataset.step; cur.inputs[i][el.dataset.f] = el.value; });
  }
  function submit() {
    const run = UI.run, cur = run.cur;
    collectInputs();
    // validation: every step answered
    const missing = cur.item.steps.findIndex((s, i) => {
      const inp = cur.inputs[i];
      if (s.kind === 'choice') return inp.choice == null;
      if (s.kind === 'tf') return inp.choice == null || !(inp.reason || '').trim();
      if (s.kind === 'text') return !(inp.value || '').trim() || (inp.value || '').trim().length < 12;
      if (s.kind === 'num' && s.units && !inp.unit) return true;
      return !(inp.value || '').trim();
    });
    if (missing >= 0) { M.sfx('nope'); const s = cur.item.steps[missing]; toast(s.kind === 'text' ? 'Write a real answer first (a sentence or two).' : s.kind === 'tf' ? 'Pick True/False and give a reason.' : s.units && !cur.inputs[missing].unit && (cur.inputs[missing].value || '').trim() ? 'Choose units for "' + (s.label || 'answer') + '".' : 'Answer "' + (s.label || 'the question') + '" first.'); const el = $('#in' + missing); if (el) el.focus(); return; }
    // syntax check for math inputs
    for (let i = 0; i < cur.item.steps.length; i++) {
      const s = cur.item.steps[i];
      if (['expr', 'vec', 'mat', 'set', 'pts', 'num', 'eqn', 'basis', 'solves'].includes(s.kind)) {
        const r = M.gradeStep(s, cur.inputs[i]);
        if (r.parseError) { M.sfx('nope'); toast('Can’t read "' + (s.label || 'answer') + '": ' + r.note); const el = $('#in' + i); if (el) el.focus(); return; }
      }
    }
    M.sfx('submit');
    if (run.mode === 'boss') { sealMock(); return; }
    if (cur.item.steps.some((s) => s.kind === 'text' || s.kind === 'tf')) {
      cur.item.steps.forEach((s, i) => { if (s.kind === 'text' && !cur.inputs[i].ticks) cur.inputs[i].ticks = s.ideas.map((idea) => false); });
      cur.phase = 'self'; saveRun(); render(); return;
    }
    resolve(false);
  }
  // What the student entered, as text, for review screens.
  function youText(s, inp) {
    if (s.kind === 'choice') return inp.choice != null ? s.options[inp.choice] : '—';
    if (s.kind === 'tf') return (inp.choice == null ? '—' : inp.choice ? 'True' : 'False') + (inp.reason ? ' — ' + esc(inp.reason) : '');
    if (s.kind === 'text') return esc(inp.value || '—');
    return esc(inp.value || '—') + (inp.unit ? ' ' + esc(inp.unit) : '');
  }
  // Grade one item and apply every model update (mastery, bets, nemeses). Used by runs and by mock-exam scoring.
  function gradeAndRecord(run, cur, revealed) {
    const it = cur.item;
    cur.results = it.steps.map((s, i) => (revealed ? { correct: false, parts: [], kind: s.kind } : M.gradeStep(s, cur.inputs[i])));
    const ok = !revealed && cur.results.every((r) => r.correct);
    const nStep = it.steps.length;
    const pts = revealed ? 0 : cur.results.reduce((s, r) => {
      if (!r.parts.length) return s;
      const core = r.parts.filter((p) => !p.minor);
      const frac = core.length ? core.filter((p) => p.ok).length / core.length : r.correct ? 1 : 0;
      const minor = r.parts.some((p) => p.minor && !p.ok) ? 0.1 : 0;
      return s + Math.max(0, frac * (it.points / nStep) - minor);
    }, 0);
    const trapRes = cur.results.find((r) => r.trap && M.getMisc(it.course, r.trap.id));
    const trap = trapRes ? trapRes.trap : null;
    const C = M.CHIPS[cur.chips || 1];
    let delta = revealed ? 0 : ok ? C.win : C.lose;
    if (cur.assisted && ok) delta = Math.round(delta * 0.5);
    const refund = ok && cur.spec.redeem ? cur.spec.redeem.refund : 0;
    const outcome = { ok, revealed, delta, refund, pts, trap, events: [] };
    run.insight += delta + refund;
    const ev = M.recordAttempt(it.kc, { correct: ok, chips: cur.chips, assisted: cur.assisted, revealed, surface: it.surface });
    if (!revealed) M.recordBet(it.course, it.kc, cur.chips || 1, ok);
    if (ev.delayed && ok) outcome.events.push('Delayed success — this counts fully toward mastery.');
    if (ev.novel && ok) outcome.events.push('Novel surface solved — transfer evidence logged.');
    let overlay = null;
    if (!ok && trap && !revealed) {
      const r = M.spawnOrFeedNemesis(it.course, trap.id, it.kc, it.surface);
      if (r.event === 'spawn' || r.event === 'reborn') overlay = { kind: 'spawn', n: r.nemesis };
      else outcome.events.push('<b style="color:#ff8fa3">' + esc(M.getMisc(it.course, trap.id).name) + '</b> feeds on the repeat — its HP is restored. It returns in 3 h.');
    }
    if (ok) {
      const armedIds = new Set();
      it.steps.forEach((s) => (s.traps || []).forEach((t) => armedIds.add(t.id)));
      M.activeNemeses(it.course).forEach((n) => {
        if (!armedIds.has(n.id) && n.key !== cur.spec.nemesis) return;
        const r = M.woundNemesis(n.key, it.surface);
        if (!r) return;
        const name = esc((M.getMisc(n.course, n.id) || {}).name || n.id);
        if (r.event === 'defeat') overlay = { kind: 'defeat', n: r.nemesis };
        else if (r.event === 'wound') outcome.events.push('<b style="color:var(--amber)">' + name + '</b> is wounded (HP ' + r.nemesis.hp + '/' + r.nemesis.maxHp + '). Finish it on a different surface after ' + fmtDur(r.nemesis.due - Date.now()) + '.');
        else if (r.event === 'parry' && n.key === cur.spec.nemesis) outcome.events.push(name + ' parried: too soon to count. Spacing matters — it returns in ' + fmtDur(r.wait) + '.');
        else if (r.event === 'parry-surface') outcome.events.push(name + ' needs a different surface to finish. It will come back disguised.');
      });
    }
    if (!ok && !revealed && !trap) {
      M.state().unknownErrors.push({ t: Date.now(), kc: it.kc, seed: it.seed, inputs: cur.inputs });
      if (M.state().unknownErrors.length > 300) M.state().unknownErrors.shift();
    }
    const review = it.steps.map((s, i) => ({ label: s.label || 'Answer', you: s.kind === 'text' ? '' : youText(s, cur.inputs[i]), key: s.kind === 'text' ? '' : fmtAns(s), ok: !!(cur.results[i] && cur.results[i].correct) }));
    run.hist.push({ kc: it.kc, cat: it.cat, ok, chips: cur.chips, delta: delta + refund, pts, max: it.points, trap: trap && trap.id, revealed, prompt: it.prompt, solution: it.solution, surface: it.surface, gauntlet: !!cur.spec.gauntlet, nemesis: cur.spec.nemesis, retry: !!(cur.spec.retry || cur.spec.redeem), review });
    run.recent.push(it.kc); run.cats.push(it.cat);
    return { outcome, overlay, delta, refund, trap, ok };
  }

  function resolve(revealed) {
    const run = UI.run, cur = run.cur, it = cur.item;
    if (run.mode === 'boss') { sealMock(); return; } // mock exams are graded only at the end (also rescues a mock saved mid-self-mark by an older version)
    const g = gradeAndRecord(run, cur, revealed);
    const { outcome, delta, refund, trap, ok } = g;
    let overlay = g.overlay;
    // Get it wrong → it comes back later this run (successive relearning). Confident errors win chips back.
    if (!ok && !cur.spec.gauntlet && run.mode !== 'drill') {
      run.later = run.later || [];
      if (!revealed && (cur.chips === 3 || (cur.chips === 2 && trap))) {
        const refundAmt = Math.abs(delta) * 0.7;
        outcome.hyper = refundAmt;
        run.later.push({ kc: it.kc, redeem: { refund: refundAmt, chips: 0 }, at: run.index + 3 });
      } else if (!cur.spec.retry && !cur.spec.redeem) {
        outcome.retry = true;
        run.later.push({ kc: it.kc, retry: true, at: run.index + 4 });
      }
    }
    cur.outcome = outcome;
    M.save();
    // gauntlet: hide feedback until batch complete
    if (cur.spec.gauntlet && run.gauntlet) {
      run.gauntlet.res.push({ kc: it.kc, ok, delta, trap: trap && trap.id, prompt: it.prompt, solution: it.solution });
      M.sfx('pip', run.gauntlet.res.length - 1);
      if (overlay) run.pendingOverlays = (run.pendingOverlays || []).concat([overlay]);
      advanceIndex();
      if (run.gauntlet.res.length >= run.gauntlet.n) {
        if (run.gauntlet.res.every((x) => x.ok)) run.insight += 60;
        cur.phase = 'gfb';
        run.gauntletReveal = true;
      } else { nextEncounter(); }
      saveRun(); render(); return;
    }
    cur.phase = 'fb';
    saveRun();
    resolveFx(cur, outcome, overlay, revealed, ok, trap, refund);
  }
  // ---------- mock exam: sealed answers, graded only after pencils-down ----------
  function sealMock() {
    const run = UI.run, cur = run.cur;
    run.sealed = run.sealed || [];
    run.sealed.push({ item: cur.item, spec: cur.spec, chips: cur.chips || 1, inputs: cur.inputs, assisted: false });
    advanceIndex();
    if (run.index >= run.target) { startMarking('done'); return; }
    nextEncounter(); saveRun(); render(); scrollTo({ top: 0 }); focusFirst();
  }
  function startMarking(why) {
    const run = UI.run; if (!run || run.mode !== 'boss' || run.marking) return;
    run.sealed = run.sealed || [];
    // Anything not handed in scores zero, like a real exam.
    const left = [];
    if (run.cur && run.cur.phase !== 'mark' && run.sealed.length < run.target) left.push(run.cur.item);
    run.queue.forEach((sp) => { try { left.push(M.makeItem(sp.kc)); } catch (e) { /* ignore */ } });
    run.queue = [];
    run.unanswered = left.map((it) => ({ kc: it.kc, cat: it.cat, points: it.points, prompt: it.prompt, solution: it.solution }));
    run.marking = why || 'done';
    run.cur = { phase: 'mark', item: null, spec: {}, inputs: [] };
    const needsMarking = run.sealed.some((c) => c.item.steps.some((st) => st.kind === 'text' || st.kind === 'tf'));
    if (!needsMarking) { scoreMock(); return; }
    saveRun(); UI.screen = 'run'; render(); scrollTo({ top: 0 });
    if (why === 'time') { M.sfx('chime'); toast('Time. Pencils down.', 2400); }
  }
  function ideaList(s, inp, attrs) {
    return '<div class="ideas">' + s.ideas.map((idea, k) => {
      const mention = M.ideaMentioned(inp.value, idea);
      const ticked = inp.ticks && inp.ticks[k];
      const flag = ticked && mention === false ? '<span class="flag">⚠ Your answer doesn’t use the expected wording. Sure you covered it?</span>' : '';
      return '<label class="idea ' + (mention ? 'has' : '') + '"><input type="checkbox" ' + attrs + ' data-step="' + s._i + '" data-k="' + k + '" ' + (ticked ? 'checked' : '') + '><span>' + esc(idea.text) + flag + '</span></label>';
    }).join('') + '</div>';
  }
  function renderMarking() {
    const run = UI.run;
    let h = '<article class="card enc"><div class="kicker">' + (run.marking === 'time' ? 'Time is up' : 'Pencils down') + ' · self-marking</div><h2 style="margin:6px 0 8px">Mark your written answers</h2>' +
      '<p class="muted" style="font-size:13.5px;margin:0 0 12px">Numbers are graded automatically. For each written answer, tick only the ideas you actually wrote. A ⚠ appears when your wording does not back a tick. Nothing is scored until you press Score exam.</p>';
    run.sealed.forEach((c, si) => {
      if (!c.item.steps.some((st) => st.kind === 'text' || st.kind === 'tf')) return;
      h += '<div class="stepres"><div class="dim" style="font-size:14px;margin-bottom:6px"><b>' + (si + 1) + '.</b> ' + c.item.prompt + '</div>';
      c.item.steps.forEach((st, i) => {
        const inp = c.inputs[i] || (c.inputs[i] = {});
        if (st.kind === 'text') {
          if (!inp.ticks) inp.ticks = st.ideas.map(() => false);
          h += '<div class="you">You wrote: ' + esc(inp.value || '—') + '</div>' + ideaList(Object.assign({ _i: i }, st), inp, 'data-act="mtick" data-s="' + si + '"') + '<div class="model">' + esc(st.model) + '</div>';
        } else if (st.kind === 'tf') {
          h += '<div class="you">You: ' + youText(st, inp) + '</div><div class="model"><b>Key: ' + (st.answer ? 'True' : 'False') + '.</b> ' + st.reason + '</div><label class="idea"><input type="checkbox" data-act="mreason" data-s="' + si + '" data-step="' + i + '" ' + (inp.reasonOk ? 'checked' : '') + '><span>My reason makes the same point (or gives a valid counterexample).</span></label>';
        }
      });
      h += '</div>';
    });
    h += '<div class="foot"><button class="btn primary" data-act="mscore">Score exam</button></div></article>';
    return h;
  }
  function scoreMock() {
    const run = UI.run;
    (run.sealed || []).forEach((c) => gradeAndRecord(run, { item: c.item, spec: c.spec || {}, chips: c.chips, inputs: c.inputs, assisted: false }, false));
    (run.unanswered || []).forEach((u) => run.hist.push({ kc: u.kc, cat: u.cat, ok: false, chips: 0, delta: 0, pts: 0, max: u.points, revealed: true, skipped: true, prompt: u.prompt, solution: u.solution, review: [] }));
    M.save();
    finishRun();
  }

  function resolveFx(cur, outcome, overlay, revealed, ok, trap, refund) {
    render();
    const big = cur.chips === 3;
    M.sfx(revealed ? 'reveal' : ok ? (big ? 'win3' : 'win') : big || trap ? 'lose3' : 'lose', cur.chips);
    const fbEl = $('.fb'); let settle = 0;
    if (fbEl) {
      const r = fbEl.getBoundingClientRect();
      if (r.top > innerHeight * 0.55) { scrollBy({ top: r.top - Math.max(150, innerHeight * 0.22), behavior: M.motionOn() ? 'smooth' : 'auto' }); settle = 420; }
    }
    if (!revealed) setTimeout(() => flyDelta((outcome.delta + refund >= 0 ? '+' : '') + Math.round(outcome.delta + refund), outcome.delta + refund >= 0 ? 'delta pos' : 'delta neg'), settle + 150);
    const vh = $('.fb .verdict h2');
    if (vh && !revealed) {
      const r = vh.getBoundingClientRect();
      if (ok) {
        M.burst(r.left + Math.min(r.width, 160) / 2, r.top + r.height / 2, { n: 6 + 5 * (cur.chips || 1), spread: 50 + 22 * (cur.chips || 1), colors: ['var(--ok)', 'var(--amber)', '#ffffff', 'var(--course)'], ring: big });
        if (big) M.flash('win');
      } else if (big || trap) M.flash('loss');
    }
    if (!ok && !revealed && (big || trap) && M.motionOn()) { const e = $('#enc'); if (e) { e.classList.add('shake'); } }
    if (outcome.events.some((x) => /is wounded/.test(x)) && !overlay) setTimeout(() => M.sfx('wound'), 450);
    if (overlay) setTimeout(() => showOverlay(overlay), 350);
    const nb = $('#nextbtn'); if (nb) nb.focus({ preventScroll: true });
  }
  function advanceIndex() { UI.run.index++; }

  function showOverlay(o) {
    const m = M.getMisc(o.n.course, o.n.id) || { name: o.n.id, tell: '' };
    const el = document.createElement('div');
    el.className = 'spawn' + (o.kind === 'defeat' ? ' defeat' : '');
    el.innerHTML = '<div class="box"><div class="sig"><span class="rings" aria-hidden="true"><i></i><i></i><i></i></span>' + M.sigil(o.n.key, 170, { dead: false }) + '</div><div class="k">' + (o.kind === 'defeat' ? 'Nemesis defeated' : o.n.reborn ? 'A nemesis returns' : 'A nemesis is born') + '</div><h2>' + esc(m.name) + '</h2><p>' + (o.kind === 'defeat' ? 'Two spaced, varied wins. This error no longer fools you.' : esc(m.tell) + ' It will return in 3 hours, in a new disguise.') + '</p><button class="btn ' + (o.kind === 'defeat' ? 'course' : 'primary') + '" data-act="closeov" style="margin-top:12px">' + (o.kind === 'defeat' ? 'Onward' : 'I’ll be ready') + '</button></div>';
    document.body.appendChild(el);
    M.sfx(o.kind === 'defeat' ? 'defeat' : 'spawn');
    el.querySelector('button').focus();
    if (o.kind === 'defeat') setTimeout(() => { const sg = el.querySelector('.sig'); if (!sg || !el.isConnected) return; const r = sg.getBoundingClientRect(); M.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 30, spread: 150, colors: ['var(--ok)', '#d8fff0', 'var(--amber)'], ring: true }); }, 420);
    else if (M.motionOn()) setTimeout(() => { if (el.isConnected) { el.classList.add('quake'); } }, 1000);
    el.addEventListener('click', (e) => { if (e.target.closest('[data-act="closeov"]') || e.target === el) { el.remove(); const nb = $('#nextbtn'); if (nb) nb.focus({ preventScroll: true }); } });
  }

  function proceed() {
    const run = UI.run;
    if (run.index + 1 >= run.target && !run.queue.length) { advanceIndex(); finishRun(); return; }
    advanceIndex();
    nextEncounter(); saveRun(); render(); scrollTo({ top: 0, behavior: 'smooth' });
    focusFirst();
  }
  function focusFirst() { setTimeout(() => { const b = $('.betbtn:not([disabled])') || $('[data-act="triage-reveal"]'); if (b && innerWidth > 720) b.focus({ preventScroll: true }); }, 30); }

  function finishRun() {
    const run = UI.run;
    run.ended = Date.now();
    const summary = { t: run.started, end: run.ended, course: run.course, mode: run.mode, n: run.hist.length, ok: run.hist.filter((h) => h.ok).length, insight: Math.round(run.insight), pts: run.hist.reduce((s, h) => s + h.pts, 0), max: run.hist.reduce((s, h) => s + h.max, 0), brier: M.brier(run.hist.filter((h) => !h.revealed && h.chips).map((h) => ({ chips: h.chips || 1, ok: h.ok ? 1 : 0 }))) };
    S().runs.push(summary); M.save();
    UI.debrief = { run, summary };
    UI.run = null; saveRun();
    UI.screen = 'debrief'; render(); scrollTo({ top: 0 });
    setTimeout(() => M.sfx('debrief'), 120);
  }

  // ---------- DEBRIEF ----------
  function calibSvg(rows) {
    const W = 300, H = 180, L = 36, B = 28, T = 10, R = 10;
    const x = (i) => L + 42 + i * ((W - L - R - 84) / 2);
    const y = (v) => T + (1 - v) * (H - T - B);
    let g = '<line class="axis" x1="' + L + '" y1="' + y(0) + '" x2="' + (W - R) + '" y2="' + y(0) + '"/><line class="axis" x1="' + L + '" y1="' + y(0) + '" x2="' + L + '" y2="' + y(1) + '"/>';
    [0, 0.5, 1].forEach((v) => { g += '<text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v * 100) + '%</text>'; });
    rows.forEach((r, i) => {
      const bw = 34;
      if (r.acc != null) g += '<rect class="bar" x="' + (x(i) - bw / 2) + '" y="' + y(r.acc) + '" width="' + bw + '" height="' + (y(0) - y(r.acc)) + '" rx="4" opacity=".85"/>';
      g += '<line class="tgt" x1="' + (x(i) - bw / 2 - 6) + '" x2="' + (x(i) + bw / 2 + 6) + '" y1="' + y(r.p) + '" y2="' + y(r.p) + '"/>';
      g += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle">' + M.CHIPS[r.chips].name + ' (' + r.n + ')</text>';
    });
    return '<svg class="calib" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
  }
  function renderDebrief() {
    const d = UI.debrief; if (!d) return renderHome();
    const { run, summary } = d; setHue(run.course);
    const p = pack(run.course);
    const mins = Math.round((summary.end - summary.t) / 60000);
    const bets = run.hist.filter((h) => !h.revealed && h.chips).map((h) => ({ chips: h.chips || 1, ok: h.ok ? 1 : 0 }));
    const cal = M.calibrationTable(bets);
    const allB = M.brier(S().bets.filter((b) => b.course === run.course));
    const touched = Array.from(new Set(run.hist.map((h) => h.kc)));
    const now = Date.now();
    const changes = touched.map((id) => ({ id, a: run.before[id] || 0, b: M.mastery(id, now), st: M.tileState(id, now) })).sort((x, y) => (y.b - y.a) - (x.b - x.a));
    const traps = run.hist.filter((h) => h.trap);
    const rd = M.courseReadiness(run.course, now);
    const active = M.activeNemeses(run.course);
    const nextDue = active.length ? Math.min(...active.map((n) => n.due)) : null;
    const overconf = cal[2].n >= 2 && cal[2].acc != null && cal[2].acc < 0.8;
    const underconf = cal[0].n >= 3 && cal[0].acc != null && cal[0].acc > 0.85;
    let advice = mins >= 22 ? 'Good stopping point. Take a real break — spacing works only if there is space.' : 'Short run. Another one now is fine; mixing in a different course is better.';
    if (overconf) advice = 'Your “Certain” bets hit ' + Math.round(cal[2].acc * 100) + '%. Certain should mean ≥ 91%. Slow down on the step you skip.';
    else if (underconf) advice = 'Your hunches hit ' + Math.round(cal[0].acc * 100) + '% — you know more than you bet. Trust yourself with 2 chips.';
    let h = '<div class="kicker">' + (run.mode === 'boss' ? 'Mock exam results' : 'Debrief') + ' · ' + p.code + '</div><h1 style="margin:6px 0 16px">' + (run.mode === 'boss' ? '<span data-count="' + Math.round((summary.pts / Math.max(1, summary.max)) * 100) + '">' + Math.round((summary.pts / Math.max(1, summary.max)) * 100) + '</span><span class="serif" style="font-size:.4em"> % of exam points</span>' : '<span data-count="' + summary.insight + '">' + summary.insight + '</span><span class="serif" style="font-size:.4em"> insight</span>') + '</h1>';
    h += '<div class="kpis"><div class="card kpi"><div class="l">Correct</div><div class="v">' + summary.ok + '/' + summary.n + '</div><div class="s">' + mins + ' min</div></div>' +
      '<div class="card kpi"><div class="l">Exam points</div><div class="v" data-count="' + summary.pts.toFixed(1) + '" data-dec="1">' + summary.pts.toFixed(1) + '</div><div class="s">of ' + summary.max + ' possible</div></div>' +
      '<div class="card kpi"><div class="l">Brier (run)</div><div class="v">' + (summary.brier == null ? '–' : summary.brier.toFixed(2)) + '</div><div class="s">course avg ' + (allB == null ? '–' : allB.toFixed(2)) + ' · lower is better</div></div>' +
      '<div class="card kpi"><div class="l">Readiness</div><div class="v"><span data-count="' + Math.round(rd.mean * 100) + '">' + Math.round(rd.mean * 100) + '</span>%</div><div class="s">range ' + Math.round(rd.lo * 100) + '–' + Math.round(rd.hi * 100) + '% · unvalidated</div></div></div>';
    h += '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">';
    h += '<div class="card pad"><h3>Calibration</h3><p class="muted" style="font-size:13px;margin:4px 0">Bars: how often you were right. Lines: what each bet claims.</p>' + calibSvg(cal) + '<p class="dim" style="font-size:14px">' + esc(advice) + '</p></div>';
    h += '<div class="card pad"><h3>Mastery moved</h3><div class="list" style="margin-top:8px">' + changes.slice(0, 8).map((c) => { const dlt = c.b - c.a; return '<div class="li"><span class="grow">' + esc(M.getKC(c.id).name) + '</span><span class="chip">' + c.st + '</span><span class="' + (dlt >= 0 ? 'tag-up' : 'tag-down') + '">' + (dlt >= 0 ? '+' : '') + Math.round(dlt * 100) + '</span></div>'; }).join('') + '</div></div>';
    h += '</div>';
    if (traps.length || active.length) {
      h += '<div class="section-h"><h3>Nemeses</h3></div><div class="card pad">' + (traps.length ? '<p>Errors recognized this run: ' + traps.map((t) => '<b style="color:#ffd1da">' + esc((M.getMisc(run.course, t.trap) || {}).name || t.trap) + '</b>').join(', ') + '.</p>' : '') +
        (nextDue ? '<p class="dim">Next ambush: ' + (nextDue <= now ? 'ready now' : 'in ' + fmtDur(nextDue - now)) + '. Sleep counts — morning rechecks are the strongest evidence.</p>' : '') + '</div>';
    }
    if (run.mode === 'boss') {
      const unanswered = run.hist.filter((x) => x.skipped).length;
      h += '<div class="section-h"><h3>Review every item</h3>' + (unanswered ? '<span class="chip nem">' + unanswered + ' not handed in</span>' : '') + '</div>' + run.hist.map((x, i) => '<div class="card pad review-item" style="margin-bottom:10px"><div class="row"><b>' + (i + 1) + '. ' + esc(M.getKC(x.kc).name) + '</b><span class="spacer"></span>' + (x.skipped ? '<span class="chip">not reached</span>' : '<span class="chip">' + M.CHIPS[x.chips || 1].name + '</span>') + '<span class="chip">' + x.pts.toFixed(1) + '/' + x.max + '</span><span class="rb ' + (x.ok ? 'y' : 'n') + '">' + (x.ok ? '✓' : '✗') + '</span></div><div class="dim" style="font-size:14px;margin-top:6px">' + x.prompt + '</div>' +
        (x.review || []).filter((r) => r.you || r.key).map((r) => '<div class="stepres"><div class="row"><b style="font-size:13px">' + esc(r.label) + '</b><span class="spacer"></span><span class="rb ' + (r.ok ? 'y' : 'n') + '">' + (r.ok ? '✓' : '✗') + '</span></div><div class="you">You: ' + r.you + '</div>' + (r.ok ? '' : '<div class="ans">Key: ' + r.key + '</div>') + '</div>').join('') +
        (x.trap ? '<div class="muted" style="font-size:12.5px;color:#ff8fa3">Matched a known error: ' + esc((M.getMisc(run.course, x.trap) || {}).name || x.trap) + '</div>' : '') +
        '<details class="sol" ' + (x.ok ? '' : 'open') + '><summary>Worked solution</summary>' + x.solution + '</details></div>').join('');
    }
    // Next session: after a full session, switch course (interleaving across exams); otherwise follow the coach.
    const plan = coachPlan(now).filter((x) => !(mins >= 20 && x.id === run.course));
    const nx = plan[0];
    h += '<div class="foot">' + (nx ? '<button class="btn primary" data-act="coach-go" data-id="' + nx.id + '" data-mode="' + nx.mode + '">Next: ' + pack(nx.id).code + ' ' + MODE_NAME[nx.mode] + '</button><button class="btn" data-act="start" data-mode="run">Another ' + p.code + ' run</button>' : '<button class="btn primary" data-act="start" data-mode="run">Another run</button>') + '<button class="btn" data-act="go" data-to="home">Home</button><button class="btn ghost" data-act="go" data-to="map">Map</button></div>';
    if (nx && mins >= 20) h += '<p class="muted" style="font-size:12.5px">Take a 5–10 minute break first. Switching course after a full session interleaves your exams.</p>';
    return h;
  }

  // ---------- MAP ----------
  function renderMap() {
    const c = selCourse(); setHue(c);
    const p = pack(c), now = Date.now();
    const nemKcs = new Set(M.activeNemeses(c).flatMap((n) => { const m = M.getMisc(c, n.id); return (m && m.kcs) || [n.kc]; }));
    const byTopic = {};
    p.kcs.forEach((k) => { (byTopic[k.topic] = byTopic[k.topic] || []).push(k); });
    const counts = { fog: 0, seen: 0, fragile: 0, solid: 0, proven: 0 };
    p.kcs.forEach((k) => counts[M.tileState(k.id, now)]++);
    let h = '<div class="row"><div><div class="kicker">Blueprint map</div><h2 style="margin-top:4px">' + p.code + ' · ' + esc(p.title) + '</h2></div><span class="spacer"></span>' +
      '<select class="sel" data-act="course-sel" aria-label="Course">' + M.packOrder.map((id) => '<option value="' + id + '" ' + (id === c ? 'selected' : '') + '>' + pack(id).code + '</option>').join('') + '</select></div>';
    h += '<div class="legend">' + [['fog', 'Fog', 'repeating-linear-gradient(135deg,#0c1118 0 3px,#1a2533 3px 6px)'], ['seen', 'Seen', '#6f8094'], ['fragile', 'Fragile', 'var(--warn)'], ['solid', 'Solid', 'var(--course)'], ['proven', 'Proven', 'var(--ok)']].map(([k, l, bg]) => '<span><i style="background:' + bg + '"></i>' + l + ' ' + counts[k] + '</span>').join('') + '<span><i style="background:var(--nem);border-radius:50%"></i>Nemesis lurks</span></div>';
    h += '<p class="muted" style="font-size:13px;margin-top:-4px">Tap a tile to drill it (5 items). Letters: C conceptual, S short, L long numerical.</p>';
    Object.entries(byTopic).forEach(([t, ks]) => {
      h += '<div class="topic"><h3>' + esc((p.topics && p.topics[t]) || t) + '</h3><div class="tiles">' + ks.map((k) => {
        const st = M.tileState(k.id, now), m = M.mastery(k.id, now);
        return '<button class="tile ' + st + '" data-act="drill" data-kc="' + k.id + '"><span class="cat">' + (k.cat || 'S') + '</span>' + (nemKcs.has(k.id) ? '<span class="nemdot" title="Nemesis lurks"></span>' : '') + '<span class="tn">' + esc(k.name) + '</span><span class="bar"><i style="width:' + Math.round(m * 100) + '%"></i></span></button>';
      }).join('') + '</div></div>';
    });
    return h;
  }

  // ---------- BESTIARY ----------
  function renderBeasts() {
    const all = Object.values(S().nemeses).sort((a, b) => (a.status === 'defeated') - (b.status === 'defeated') || a.due - b.due);
    const now = Date.now();
    let h = '<div class="kicker">Bestiary</div><h2 style="margin:4px 0 6px">Your nemeses</h2><p class="muted" style="font-size:13.5px;margin:0 0 14px">Each one is an error you actually made. Two spaced wins defeat it: the first after ≥ 3 h, the second on a different surface. Repeat the error and it heals.</p>';
    if (!all.length) return h + '<div class="empty">Empty. Nemeses spawn when your wrong answer matches a known error exactly.</div>';
    h += '<div class="bestiary">' + all.map((n) => {
      const m = M.getMisc(n.course, n.id) || { name: n.id, tell: '', fix: '' };
      const dead = n.status === 'defeated';
      return '<div class="card beast ' + (dead ? 'defeated' : '') + '">' + M.sigil(n.key, 76, { dead }) + '<div><div class="nm">' + esc(m.name) + '</div><div class="row" style="gap:6px;margin:4px 0"><span class="chip c" style="--hue:' + pack(n.course).hue + '">' + pack(n.course).code + '</span><span class="chip">' + (dead ? 'defeated' : n.due <= now ? 'due now' : 'returns ' + fmtDur(n.due - now)) + '</span>' + (n.captures > 1 ? '<span class="chip nem">fed ×' + n.captures + '</span>' : '') + '</div>' +
        '<div class="hp">' + Array.from({ length: n.maxHp }, (_, i) => '<i class="' + (i < n.hp ? '' : 'x') + '"></i>').join('') + '</div><div class="tell">' + esc(m.tell) + '</div><details class="sol"><summary>Counter-spell</summary><p style="font-size:13.5px">' + esc(m.fix) + '</p></details></div></div>';
    }).join('') + '</div>';
    return h;
  }

  // ---------- STATS ----------
  function renderStats() {
    const st = S(), now = Date.now();
    const B = M.brier(st.bets);
    const cal = M.calibrationTable(st.bets);
    const mins = st.runs.reduce((s, r) => s + (r.end - r.t), 0) / 60000;
    const recent = st.bets.slice(-40), older = st.bets.slice(-80, -40);
    const bR = M.brier(recent), bO = M.brier(older);
    let h = '<div class="kicker">Evidence</div><h2 style="margin:4px 0 14px">Is this working?</h2>';
    h += '<div class="kpis"><div class="card kpi"><div class="l">Study time</div><div class="v">' + Math.round(mins) + 'm</div><div class="s">' + st.runs.length + ' runs</div></div>' +
      '<div class="card kpi"><div class="l">Attempts</div><div class="v">' + st.bets.length + '</div><div class="s">' + Math.round((st.bets.filter((b) => b.ok).length / Math.max(1, st.bets.length)) * 100) + '% correct</div></div>' +
      '<div class="card kpi"><div class="l">Brier score</div><div class="v">' + (B == null ? '–' : B.toFixed(3)) + '</div><div class="s">' + (bR != null && bO != null ? 'last 40: ' + bR.toFixed(3) + ' vs prior ' + bO.toFixed(3) : 'lower = better calibrated') + '</div></div>' +
      '<div class="card kpi"><div class="l">Nemeses</div><div class="v">' + Object.values(st.nemeses).filter((n) => n.status === 'defeated').length + '/' + Object.keys(st.nemeses).length + '</div><div class="s">defeated / met</div></div></div>';
    h += '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px"><div class="card pad"><h3>Calibration, all courses</h3>' + calibSvg(cal) + '</div>';
    h += '<div class="card pad"><h3>Readiness by course</h3><div class="list" style="margin-top:8px">' + M.packOrder.map((id) => { const r = M.courseReadiness(id, now); return '<div class="li" style="--h:' + pack(id).hue + '">' + ring(r.mean, pack(id).hue) + '<span class="grow"><b>' + pack(id).code + '</b><br><span class="muted" style="font-size:12.5px">' + Math.round(r.lo * 100) + '–' + Math.round(r.hi * 100) + '% · coverage ' + Math.round(r.coverage * 100) + '%</span></span><span class="mono muted">' + countdown(id, now).txt + '</span></div>'; }).join('') + '</div><p class="muted" style="font-size:12.5px">Unvalidated until real exam scores come back. After each exam, compare.</p></div></div>';
    // Prediction check: readiness at exam time vs the real score. This is the only external test of the model.
    const past = M.packOrder.filter((id) => M.examTime(id) < now);
    if (past.length) {
      st.actual = st.actual || {};
      h += '<div class="section-h"><h3>Prediction check</h3></div><div class="card pad"><p class="muted" style="font-size:13px;margin-top:0">When a grade comes back, enter it. If the model was off for one exam, trust its readiness less for the next.</p><div class="list">' + past.map((id) => {
        const pr = M.courseReadiness(id, M.examTime(id)), a = st.actual[id];
        const gap = a != null ? a - Math.round(pr.mean * 100) : null;
        return '<div class="li"><span class="grow"><b>' + pack(id).code + '</b> <span class="muted" style="font-size:12.5px">model said ' + Math.round(pr.lo * 100) + '–' + Math.round(pr.hi * 100) + '%</span>' + (gap != null ? ' <span class="' + (Math.abs(gap) <= 10 ? 'tag-up' : 'tag-down') + '">' + (gap >= 0 ? 'model low by ' : 'model high by ') + Math.abs(gap) + '</span>' : '') + '</span><label class="sr" for="act-' + id + '">' + pack(id).code + ' real score in percent</label><input class="inp" id="act-' + id + '" data-act="actual" data-id="' + id + '" inputmode="decimal" placeholder="score %" value="' + (a != null ? a : '') + '" style="width:110px"></div>';
      }).join('') + '</div></div>';
    }
    h += '<div class="section-h"><h3>Settings & data</h3></div><div class="card pad"><div class="row">' +
      '<div class="audioset">' + audioControls() + '</div>' +
      '<label class="sw"><input type="checkbox" data-act="set" data-k="motion" ' + (st.settings.motion ? 'checked' : '') + '><span>Motion & shake</span></label></div>' +
      '<p class="muted" style="font-size:13px">Progress lives in this browser only. Export to move it between laptop and phone.</p><div class="row">' +
      '<button class="btn small" data-act="export">Export save</button><label class="btn small">Import file<input type="file" accept=".json,application/json" data-act="import" hidden></label><button class="btn small" data-act="paste-save">Paste save</button>' +
      '<button class="btn small" data-act="copy-unknown">Copy error log (' + st.unknownErrors.length + ' unknown, ' + st.disputes.length + ' disputes)</button><span class="spacer"></span><button class="btn small danger" data-act="reset">Reset all</button></div></div>';
    return h;
  }

  function renderHelp() {
    return '<div class="kicker">Rules</div><h2 style="margin:4px 0 14px">How Margin of Error scores you</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">' +
      '<div class="card pad"><h3>Insight (confidence bets)</h3><table class="mini"><tr><th>Bet</th><th>Claims</th><th>Right</th><th>Wrong</th></tr>' + [1, 2, 3].map((c) => '<tr><td>' + M.CHIPS[c].name + '</td><td>' + Math.round(M.CHIPS[c].p * 100) + '%</td><td>+' + M.CHIPS[c].win + '</td><td>' + M.CHIPS[c].lose + '</td></tr>').join('') + '</table><p class="dim" style="font-size:14px">This is a proper scoring rule: you maximize Insight only by betting what you truly believe. Bet 2 when you are above ~71% sure, 3 only above ~91%.</p></div>' +
      '<div class="card pad"><h3>Nemeses</h3><p class="dim" style="font-size:14px">Every numeric item knows the answers that common mistakes produce. If yours matches one exactly, that error becomes a named nemesis. It ambushes you after 3 hours. Beat it once after the delay, then again on a different kind of problem. Fall for it again and it heals.</p></div>' +
      '<div class="card pad"><h3>Mastery tiles</h3><p class="dim" style="font-size:14px">Fog → seen → fragile → solid → <b style="color:var(--ok)">proven</b>. Same-session wins count half. A win after ≥ 3 h counts fully and lengthens memory. A win on a new surface counts 1.2×. Hints count 0.3; revealing the solution counts 0. Proven requires a delayed win, a novel-surface win, and your latest attempt correct.</p></div>' +
      '<div class="card pad"><h3>Exam conditions</h3><p class="dim" style="font-size:14px">Work on paper; enter only values and choices. AE 309: the formula-sheet drawer matches what the exam provides. Math: no calculator — enter exact forms like 3/4, sqrt(2)/2, pi/3. Concept answers are self-marked against key ideas; the game flags ideas you tick without the words to back them.</p></div>' +
      '<div class="card pad"><h3>Gauntlets & mock exams</h3><p class="dim" style="font-size:14px">Gauntlets are three look-alike problems with feedback held until all three are in, so guessing doesn’t pay. Mock exams follow the course blueprint and reveal nothing until pencils-down: no Insight, no hints, no self-marking mid-exam. When time runs out, unanswered items score zero. Then you mark your written answers and review every item against the key.</p></div>' +
      '<div class="card pad"><h3>Second looks</h3><p class="dim" style="font-size:14px">Miss a problem and a new version of it returns a few items later. Recalling the fix after a short gap, not straight away, is what makes it stick (successive relearning).</p></div>' +
      '<div class="card pad"><h3>Coach & brief</h3><p class="dim" style="font-size:14px">The coach ranks your five exams by how soon they are, how much of the grade they carry, your readiness and nemeses due. The pre-exam brief prints the errors you actually made, with fixes, and your weakest skills. Read it the morning of the exam.</p></div>' +
      '<div class="card pad"><h3>Keyboard</h3><p class="dim" style="font-size:14px"><span class="kbd">1</span> <span class="kbd">2</span> <span class="kbd">3</span> bet · <span class="kbd">Enter</span> submit / next · <span class="kbd">A</span>–<span class="kbd">D</span> choose · <span class="kbd">F</span> formula sheet · <span class="kbd">M</span> mute music</p></div>' +
      '<div class="card pad"><h3>Sound</h3><p class="dim" style="font-size:14px">The score is generated live in each course\'s own key. While you solve it holds a steady pad with no melody, because changing background sound competes with working memory. Melody returns between problems. Effects are tuned to the chord that is playing. Mock exams stay near-silent, like the exam room.</p></div></div>';
  }

  // ---------- events ----------
  // acts that make their own sound (or none)
  const QUIET = new Set(['actual', 'coach-go', 'bet', 'choose', 'submit', 'score', 'giveup', 'start', 'resume', 'course', 'sheet', 'triage-reveal', 'set', 'vol', 'tick', 'reasonok', 'course-sel', 'import', 'triage-mark', 'drill']);
  function onClick(e) {
    if (UI.audioOpen && !e.target.closest('.audiowrap')) { UI.audioOpen = false; const pop = $('#audiopop'); if (pop) pop.hidden = true; const sb = $('#soundbtn'); if (sb) sb.setAttribute('aria-expanded', 'false'); }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const run = UI.run;
    if (!QUIET.has(act)) M.sfx('ui');
    switch (act) {
      case 'audio-menu': {
        UI.audioOpen = !UI.audioOpen;
        const pop = $('#audiopop'); if (pop) pop.hidden = !UI.audioOpen;
        el.setAttribute('aria-expanded', UI.audioOpen);
        break;
      }
      case 'go': if (el.dataset.to === 'home' && UI.screen === 'run') { go('home'); return; } go(el.dataset.to); break;
      case 'course': S().settings.course = el.dataset.id; M.save(); render(); M.sfx('select', M.packOrder.indexOf(el.dataset.id)); break;
      case 'start': M.sfx('start'); startRun(UI.debrief && UI.screen === 'debrief' ? UI.debrief.run.course : selCourse(), el.dataset.mode); break;
      case 'resume': M.sfx('start'); UI.run = loadSavedRun(); if (UI.run) { S().settings.course = UI.run.course; UI.screen = 'run'; } render(); break;
      case 'drill': M.sfx('start'); startRun(selCourse(), 'drill', { kc: el.dataset.kc, n: 5 }); break;
      case 'endrun':
        if (run && run.mode === 'boss' && !run.marking && (run.sealed || []).length) {
          dialog({ title: 'Hand in the exam now?', body: 'Items you have not handed in score zero. You then mark your written answers and see your results.', ok: 'Hand in' }).then((v) => { if (v) startMarking('early'); });
        } else if (run && run.mode === 'boss' && run.marking) scoreMock();
        else if (run && run.hist.length) finishRun(); else { UI.run = null; saveRun(); go('home'); }
        break;
      case 'triage-reveal': run.cur.triage = 'shown'; M.sfx('reveal'); saveRun(); render(); break;
      case 'triage-mark': M.sfx(el.dataset.v === '1' ? 'pip' : 'ui', 2); run.cur.triage = el.dataset.v === '1' ? 'hit' : 'miss'; run.cur.phase = 'bet'; saveRun(); render(); focusFirst(); break;
      case 'bet': {
        if (run.cur.phase !== 'bet' && run.cur.phase !== 'answer') return;
        if (run.cur.phase === 'answer') collectInputs();
        run.cur.chips = +el.dataset.c; run.cur.betAnim = true; const first = run.cur.phase === 'bet'; run.cur.phase = 'answer'; M.sfx('chip', run.cur.chips); saveRun(); render();
        { const b = $('.betbtn[data-c="' + run.cur.chips + '"] .stack'); if (b) { const r = b.getBoundingClientRect(); M.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 3 + 2 * run.cur.chips, spread: 26 + 6 * run.cur.chips, colors: ['var(--amber)', '#ffe0a8'] }); } }
        if (first) setTimeout(() => { const i = $('#in0') || $('.opt'); if (i) i.focus({ preventScroll: innerWidth < 720 }); }, 20);
        break;
      }
      case 'choose': { collectInputs(); const i = +el.dataset.step; const k = el.dataset.k; run.cur.inputs[i].choice = k === 'true' ? true : k === 'false' ? false : +k; M.sfx('select', k === 'true' ? 4 : k === 'false' ? 1 : +k); saveRun(); render(); break; }
      case 'submit': submit(); break;
      case 'hint': collectInputs(); run.cur.assisted = true; run.cur.triage = 'shown-hint'; saveRun(); render(); toast('Hint shown — a correct answer now counts as assisted.'); break;
      case 'giveup': collectInputs(); resolve(true); break;
      case 'tick': {
        const i = +el.dataset.step, k = +el.dataset.k; run.cur.inputs[i].ticks[k] = el.checked; saveRun();
        const lab = el.closest('.idea'); const idea = run.cur.item.steps[i].ideas[k];
        let fl = lab.querySelector('.flag'); const warn = el.checked && M.ideaMentioned(run.cur.inputs[i].value, idea) === false;
        if (warn && !fl) { fl = document.createElement('span'); fl.className = 'flag'; fl.textContent = '⚠ Your answer doesn’t use the expected wording. Sure you covered it?'; lab.lastElementChild.appendChild(fl); }
        if (!warn && fl) fl.remove();
        break;
      }
      case 'mtick': {
        const c = run.sealed[+el.dataset.s], i = +el.dataset.step, k = +el.dataset.k;
        c.inputs[i].ticks[k] = el.checked; saveRun();
        const lab = el.closest('.idea'); const idea = c.item.steps[i].ideas[k];
        let fl = lab.querySelector('.flag'); const warn = el.checked && M.ideaMentioned(c.inputs[i].value, idea) === false;
        if (warn && !fl) { fl = document.createElement('span'); fl.className = 'flag'; fl.textContent = '⚠ Your answer doesn’t use the expected wording. Sure you covered it?'; lab.lastElementChild.appendChild(fl); }
        if (!warn && fl) fl.remove();
        break;
      }
      case 'mreason': { const c = run.sealed[+el.dataset.s]; c.inputs[+el.dataset.step].reasonOk = el.checked; saveRun(); break; }
      case 'mscore': M.sfx('submit'); scoreMock(); break;
      case 'errtag': {
        const cur = run.cur, v = el.dataset.v; cur.errTag = v;
        const log = S().unknownErrors; const e = log.slice().reverse().find((x) => x.seed === cur.item.seed && x.kc === cur.item.kc);
        if (e) { e.tag = v; e.course = cur.item.course; M.save(); }
        $$('[data-act="errtag"]').forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.classList.toggle('ghost', !on); b.setAttribute('aria-pressed', on); });
        saveRun(); break;
      }
      case 'coach-go': S().settings.course = el.dataset.id; M.save(); M.sfx('start'); startRun(el.dataset.id, el.dataset.mode); break;
      case 'print': $$('details').forEach((d) => { d.open = true; }); window.print(); break;
      case 'reasonok': { const i = +el.dataset.step; run.cur.inputs[i].reasonOk = el.checked; saveRun(); break; }
      case 'score': resolve(false); break;
      case 'next': proceed(); break;
      case 'gnext': {
        const ovs = run.pendingOverlays || []; run.pendingOverlays = [];
        run.gauntlet = null;
        if (run.index >= run.target) { finishRun(); return; }
        nextEncounter(); saveRun(); render(); scrollTo({ top: 0 });
        ovs.forEach((o, i) => setTimeout(() => showOverlay(o), 300 + i * 1400));
        break;
      }
      case 'dispute': {
        const it = run.cur.item;
        dialog({ title: 'Dispute this item', body: 'What looks wrong? It is saved with the item\'s seed so it can be reproduced and fixed.', input: true, placeholder: 'e.g. the key says 37 dB but the instructor rounds…', ok: 'Log dispute' }).then((note) => {
          if (note && note.trim()) { S().disputes.push({ t: Date.now(), kc: it.kc, seed: it.seed, surface: it.surface, note: note.trim(), inputs: run.cur.inputs }); M.save(); toast('Dispute logged.'); }
        });
        break;
      }
      case 'sheet': { const d = $('#drawer'); if (d) { d.classList.toggle('open'); M.sfx('drawer'); } break; }
      case 'export': {
        try {
          const blob = new Blob([M.exportJSON()], { type: 'application/json' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'margin-of-error-save-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        } catch (e) { /* sandboxed: fall through to copy */ }
        dialog({ title: 'Your save', body: 'If no file downloaded, copy this text and paste it into "Paste save" on the other device.', input: true, rows: 6, value: M.exportJSON(), ok: 'Copy', cancel: 'Close' }).then((v) => { if (v != null && navigator.clipboard) navigator.clipboard.writeText(v).then(() => toast('Copied.'), () => toast('Select the text and copy it manually.')); });
        break;
      }
      case 'paste-save': {
        dialog({ title: 'Paste save', body: 'Paste the text from "Export save" on your other device. This replaces progress on this device.', input: true, rows: 6, ok: 'Import', danger: true }).then((v) => {
          if (!v) return; try { M.importJSON(v); toast('Save imported.'); render(); } catch (err) { toast('Import failed: ' + err.message); }
        });
        break;
      }
      case 'copy-unknown': {
        const txt = JSON.stringify({ unknownErrors: S().unknownErrors, disputes: S().disputes }, null, 1);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied. Paste it to Claude for batch diagnosis.'), () => toast('Copy failed — use Export instead.'));
        break;
      }
      case 'reset': dialog({ title: 'Erase all progress?', body: 'This deletes all mastery, nemeses and history on this device. It cannot be undone (export first if unsure).', ok: 'Erase everything', danger: true }).then((v) => { if (v) { M.resetAll(); UI.run = null; saveRun(); toast('Reset.'); go('home'); } }); break;
    }
  }
  function onChange(e) {
    const el = e.target;
    if (el.dataset.act === 'course-sel') { S().settings.course = el.value; M.save(); render(); return; }
    if (el.dataset.act === 'actual') { const v = parseFloat(el.value); S().actual = S().actual || {}; if (Number.isFinite(v) && v >= 0 && v <= 110) S().actual[el.dataset.id] = v; else delete S().actual[el.dataset.id]; M.save(); render(); return; }
    if (el.dataset.act === 'set') {
      S().settings[el.dataset.k] = el.checked; M.save(); applySettings();
      if (el.dataset.k === 'sound' || el.dataset.k === 'music') { if (M.audio) M.audio.apply(); syncAudioUI(); M.sfx('ui'); }
      return;
    }
    if (el.dataset.act === 'vol') { M.save(); if (el.dataset.k === 'sfxVol') M.sfx('win', 1); return; }
    if (el.dataset.act === 'import' && el.files && el.files[0]) {
      const r = new FileReader();
      r.onload = () => { try { M.importJSON(r.result); toast('Save imported.'); render(); } catch (err) { toast('Import failed: ' + err.message); } };
      r.readAsText(el.files[0]); return;
    }
    if (el.dataset.f === 'unit' && UI.run) { UI.run.cur.inputs[+el.dataset.step].unit = el.value; saveRun(); }
  }
  function onInput(e) {
    const el = e.target;
    if (el.dataset.act === 'vol') { S().settings[el.dataset.k] = (+el.value) / 100; el.style.setProperty('--v', el.value + '%'); if (M.audio) M.audio.apply(); return; }
    if (!UI.run || el.dataset.step == null || !el.dataset.f) return;
    const i = +el.dataset.step; const cur = UI.run.cur;
    cur.inputs[i][el.dataset.f] = el.value;
    const step = cur.item.steps[i];
    const pv = $('#pv' + i);
    if (pv && el.dataset.f === 'value') {
      let txt = '';
      try {
        const v = el.value.trim();
        if (v) {
          if (step.kind === 'num' || (step.kind === 'expr' && !(step.vars && step.vars.length))) { const x = M.evalExpr(v.replace(/x\s*10\^/gi, '*10^')); txt = '= ' + (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toExponential(4) : M.trimNum(x, 6)); }
          else if (step.kind === 'expr') { M.parse(v); txt = 'reads OK'; }
          else if (step.kind === 'eqn') { v.split('=').forEach((x) => M.parse(x)); txt = v.includes('=') ? 'reads OK' : 'reads OK (taken as … = 0)'; }
          else if (step.kind === 'basis') { const L = M.parseVecList(v); txt = L.length ? L.length + ' vector' + (L.length > 1 ? 's' : '') + ': ' + L.map((p) => '(' + p.map((x) => M.trimNum(x, 4)).join(', ') + ')').join(' ') : 'no vectors (zero space)'; }
          else if (step.kind === 'solves') txt = '(' + M.parseVector(v).map((x) => M.trimNum(x, 4)).join(', ') + ')';
          else if (step.kind === 'vec') txt = '⟨' + M.parseVector(v).map((x) => M.trimNum(x, 4)).join(', ') + '⟩';
          else if (step.kind === 'set') txt = '{' + M.parseNumList(v).map((x) => M.trimNum(x, 4)).join(', ') + '}';
          else if (step.kind === 'pts') txt = M.parsePointList(v).map((p) => '(' + p.map((x) => M.trimNum(x, 4)).join(', ') + ')').join(' ');
          else if (step.kind === 'mat') txt = M.parseMatrix(v).map((r) => '[' + r.map((x) => M.trimNum(x, 4)).join('  ') + ']').join(' ');
        }
      } catch (err) { txt = '… ' + err.message; }
      pv.textContent = txt;
    }
    clearTimeout(onInput._t); onInput._t = setTimeout(saveRun, 400);
  }
  function onKey(e) {
    if (document.querySelector('.modal')) return;
    const typingAny = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && document.activeElement.type !== 'range';
    if (e.key === 'Escape' && UI.audioOpen) { UI.audioOpen = false; const pop = $('#audiopop'); if (pop) pop.hidden = true; return; }
    if (!typingAny && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'm' || e.key === 'M')) {
      const st = S().settings;
      if (!st.sound) { st.sound = true; st.music = true; } else st.music = !st.music;
      M.save(); if (M.audio) M.audio.apply(); syncAudioUI();
      toast(st.music ? 'Music on' : 'Music muted', 1200); return;
    }
    if (UI.screen !== 'run' || !UI.run) return;
    const cur = UI.run.cur;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
    if (document.querySelector('.spawn')) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); document.querySelector('.spawn [data-act="closeov"]').click(); } return; }
    if (!typing && (cur.phase === 'bet' || cur.phase === 'answer') && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); const b = $('.betbtn[data-c="' + e.key + '"]'); if (b) b.click(); return; }
    if (!typing && (e.key === 'f' || e.key === 'F') && $('#drawer')) { $('#drawer').classList.toggle('open'); M.sfx('drawer'); return; }
    if (!typing && cur.phase === 'answer' && /^[a-hA-H]$/.test(e.key)) {
      const ci = cur.item.steps.findIndex((s) => s.kind === 'choice' && cur.inputs[cur.item.steps.indexOf(s)].choice == null);
      const idx = ci >= 0 ? ci : cur.item.steps.findIndex((s) => s.kind === 'choice');
      if (idx >= 0) { const b = $('.opt[data-step="' + idx + '"][data-k="' + ('abcdefgh'.indexOf(e.key.toLowerCase())) + '"]'); if (b) { b.click(); return; } }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      if (document.activeElement && document.activeElement.tagName === 'TEXTAREA' && !e.ctrlKey && !e.metaKey) return;
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && !document.activeElement.matches('#nextbtn')) return;
      e.preventDefault();
      if (cur.phase === 'answer') submit();
      else if (cur.phase === 'self') resolve(false);
      else if (cur.phase === 'fb') proceed();
      else if (cur.phase === 'gfb') $('[data-act="gnext"]').click();
      else if (cur.phase === 'triage') { const b = $('[data-act="triage-reveal"]') || $('[data-act="triage-mark"][data-v="1"]'); if (b) b.click(); }
    }
  }
  function applySettings() { document.body.classList.toggle('nomotion', !S().settings.motion); }
  function countTo(el, from, to, ms, dec) {
    if (!M.motionOn() || from === to) { el.textContent = dec ? to.toFixed(dec) : Math.round(to); return; }
    const t0 = performance.now();
    const stepF = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3), v = from + (to - from) * e;
      el.textContent = dec ? v.toFixed(dec) : Math.round(v);
      if (k < 1 && el.isConnected) requestAnimationFrame(stepF);
    };
    requestAnimationFrame(stepF);
  }
  function updateMood() {
    let scene = 'home', course = selCourse(), ambush = false;
    if (UI.screen === 'run' && UI.run) {
      const run = UI.run, ph = run.cur.phase;
      course = run.course;
      if (ph === 'fb' || ph === 'gfb') scene = 'feedback';
      else { scene = run.mode === 'boss' ? 'boss' : 'solve'; ambush = !!run.cur.spec.nemesis; }
    } else if (UI.screen === 'debrief' && UI.debrief) { scene = 'debrief'; course = UI.debrief.run.course; }
    M.scopeCalm = scene === 'solve' || scene === 'boss';
    if (M.audio) M.audio.setMood({ scene, course, ambush });
  }
  function afterRender(entering) {
    applySettings();
    if (UI.run && UI.run.cur) UI.run.cur.betAnim = false;
    $$('[data-step][data-f="value"]').forEach((el) => { if (el.value) el.dispatchEvent(new Event('input', { bubbles: true })); });
    const main = $('#main');
    if (entering && main) {
      main.classList.add('enter');
      Array.from(main.children).forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
      $$('.tile', main).forEach((t, i) => t.style.setProperty('--t', Math.min(i, 40)));
      $$('[data-count]', main).forEach((el) => countTo(el, 0, +el.dataset.count, 900, +(el.dataset.dec || 0)));
    }
    if (UI.screen === 'run' && UI.run) {
      const run = UI.run, ph = run.cur.phase;
      const justFb = !entering && UI.lastPhase !== ph && ph === 'fb';
      if (!entering && UI.lastPhase && UI.lastPhase !== ph) {
        if (ph === 'answer') { const s = $('.steps'); if (s) s.classList.add('appear'); }
        if (ph === 'bet') { const b = $('.bet'); if (b) b.classList.add('appear'); }
      }
      UI.lastPhase = ph;
      const pb = $('#progbar'); if (pb) requestAnimationFrame(() => requestAnimationFrame(() => { pb.style.width = pb.dataset.to + '%'; }));
      const ins = $('#ins');
      if (ins) {
        const from = +ins.textContent, to = +ins.dataset.to;
        if (from !== to) {
          const go = () => { if (!ins.isConnected) return; countTo(ins, from, to, 650); const box = ins.parentNode; box.classList.remove('up', 'down'); void box.offsetWidth; box.classList.add(to > from ? 'up' : 'down'); };
          if (justFb && M.motionOn()) setTimeout(go, 1150); else go();
        }
      }
      UI.hud = { started: run.started, ins: run.insight, pct: Math.min(100, (run.index / run.target) * 100) };
      if (run.gauntletIntro && entering) { run.gauntletIntro = false; setTimeout(() => M.sfx('gauntlet'), 60); }
      if (run.gauntletReveal) {
        run.gauntletReveal = false;
        const all = run.gauntlet && run.gauntlet.res.every((x) => x.ok);
        setTimeout(() => {
          M.sfx(all ? 'win3' : run.gauntlet && run.gauntlet.res.some((x) => x.ok) ? 'win' : 'lose', 2);
          const h = $('.enc h2');
          if (all && h) { const r = h.getBoundingClientRect(); M.burst(r.left + 90, r.top + r.height / 2, { n: 22, spread: 110, colors: ['var(--amber)', 'var(--ok)', '#fff'], ring: true }); M.flash('win'); }
        }, 80);
      }
    } else UI.lastPhase = null;
    updateMood();
  }
  let timerHandle = null;
  function tickTimer() {
    const t = $('#timer'); if (!t || !UI.run) return;
    const el = Date.now() - UI.run.started;
    t.textContent = UI.run.limitMs ? fmtClock(UI.run.limitMs - el) : fmtClock(el);
    if (UI.run.limitMs) {
      const left = UI.run.limitMs - el;
      if (left < 5 * 60000) t.classList.add('warn');
      if (left <= 0) { t.style.color = 'var(--bad)'; if (UI.screen === 'run' && !UI.run.marking && UI.run.mode === 'boss') { startMarking('time'); return; } }
      const marks = UI.run.chimes || (UI.run.chimes = {});
      [[5 * 60000, '5'], [60000, '1'], [0, '0']].forEach(([ms, k]) => { if (left <= ms && left > ms - 5000 && !marks[k]) { marks[k] = 1; M.sfx('chime'); if (k !== '0') toast(k + ' minute' + (k === '1' ? '' : 's') + ' left', 1800); } });
    }
  }

  M.boot = function () {
    M.load();
    applySettings();
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey);
    timerHandle = setInterval(tickTimer, 1000);
    const cv = $('#scope'); if (cv) M.startScope(cv);
    const params = new URLSearchParams(location.search);
    if (params.get('course') && M.packs[params.get('course')]) S().settings.course = params.get('course');
    render();
  };
})(typeof window !== 'undefined' ? window : globalThis);
