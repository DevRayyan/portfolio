(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ================= Data: lines and stations ================= */
  const LINES = [
    { id: 'ai',   name: 'AI',        color: '#e37400' },
    { id: 'int',  name: 'Interface', color: '#1a73e8' },
    { id: 'api',  name: 'API',       color: '#d93025' },
    { id: 'data', name: 'Data',      color: '#188038' },
    { id: 'ship', name: 'Ship',      color: '#00796b' },
  ];
  const STATIONS = [
    { id: 'wa',          label: 'WhatsApp AI',            lines: ['ai'] },
    { id: 'oss',         label: 'Open-source\ntools',     lines: ['ai', 'int'] },
    { id: 'switchboard', label: 'Switchboard',            lines: ['ai', 'int', 'api', 'data'] },
    { id: 'tasks',       label: 'Task\nManager',          lines: ['ai', 'int', 'api', 'data'] },
    { id: 'whisper',     label: 'Whisper',                lines: ['ai', 'int', 'api', 'data'] },
    { id: 'sites',       label: 'Client\nwebsites',       lines: ['int', 'api'] },
    { id: 'legacy',      label: 'PHP\nrebuilds',          lines: ['int', 'api', 'data'] },
    { id: 'easypos',     label: 'Easy POS',               lines: ['int', 'api', 'data', 'ship'] },
    { id: 'flowsend',    label: 'FlowSend',               lines: ['int', 'api', 'data', 'ship'] },
    { id: 'erp',         label: 'Marine\nsafety ERP',     lines: ['int', 'api', 'data', 'ship'] },
  ];
  const nameOf = id => STATIONS.find(s => s.id === id).label.replace('\n', ' ');
  const lineIdx = id => LINES.findIndex(l => l.id === id);

  /* ================= The map ================= */
  const mapHost = document.getElementById('map');
  const netmap = mapHost.closest('.netmap');
  let layout = null;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function drawMap() {
    const w = Math.round(mapHost.clientWidth);
    const vertical = w < 640;
    const next = vertical ? 'v' : 'h';
    if (layout === next + w) return;
    layout = next + w;
    mapHost.textContent = '';

    const svg = el('svg', { role: 'presentation' });
    const gLines = el('g', {}, svg), gTerms = el('g', {}, svg), gStns = el('g', {}, svg);
    const pos = {}; // station id -> {x, y} along the main axis
    let H, W = w;

    if (!vertical) {
      const gap = 30, top = 58, padL = 96, padR = 40;
      const step = (W - padL - padR) / (STATIONS.length - 1);
      H = top + gap * (LINES.length - 1) + 58;
      const rowY = i => top + i * gap;
      STATIONS.forEach((s, i) => { pos[s.id] = padL + i * step; });

      LINES.forEach((l, li) => {
        const on = STATIONS.filter(s => s.lines.includes(l.id));
        const x1 = pos[on[0].id] - 26, x2 = pos[on[on.length - 1].id] + 26, y = rowY(li);
        const p = el('path', { d: `M${x1} ${y} H${x2}`, class: 'mp-line', stroke: l.color, 'data-line': l.id }, gLines);
        p.style.setProperty('--len', x2 - x1);
        p.style.setProperty('--d', (li * 0.12) + 's');
        // terminus badge at the line's start
        const g = el('g', { class: 'mp-term-g', 'data-line': l.id }, gTerms);
        g.style.setProperty('--d', (li * 0.12) + 's');
        const tw = l.name.length * 7 + 18;
        el('rect', { class: 'mp-term-bg', x: x1 - tw - 6, y: y - 10, width: tw, height: 20, rx: 10, fill: l.color }, g);
        const t = el('text', { class: 'mp-term', x: x1 - tw / 2 - 6, y: y + 4, 'text-anchor': 'middle' }, g);
        t.textContent = l.name;
      });

      STATIONS.forEach((s, i) => {
        const rows = s.lines.map(lineIdx);
        const y1 = rowY(Math.min(...rows)) - 12, y2 = rowY(Math.max(...rows)) + 12, x = pos[s.id];
        const g = stationGroup(s, gStns);
        g.style.setProperty('--d', (0.2 + i * 0.05) + 's');
        el('rect', { x: x - 12, y: y1, width: 24, height: y2 - y1, rx: 12 }, g);
        const above = i % 2 === 0;
        const parts = s.label.split('\n');
        const baseY = above ? rowY(0) - 26 - (parts.length - 1) * 16 : rowY(LINES.length - 1) + 36;
        const t = el('text', { x, y: baseY, 'text-anchor': 'middle' }, g);
        parts.forEach((p, k) => { const ts = el('tspan', { x, dy: k ? 16 : 0 }, t); ts.textContent = p; });
      });
    } else {
      const gap = 24, left = 22, step = 50, top = 24;
      H = top + step * (STATIONS.length - 1) + 30;
      const colX = i => left + i * gap;
      STATIONS.forEach((s, i) => { pos[s.id] = top + i * step; });
      LINES.forEach((l, li) => {
        const on = STATIONS.filter(s => s.lines.includes(l.id));
        const y1 = pos[on[0].id] - 20, y2 = pos[on[on.length - 1].id] + 20, x = colX(li);
        const p = el('path', { d: `M${x} ${y1} V${y2}`, class: 'mp-line', stroke: l.color, 'data-line': l.id }, gLines);
        p.style.setProperty('--len', y2 - y1);
        p.style.setProperty('--d', (li * 0.1) + 's');
      });
      STATIONS.forEach((s, i) => {
        const cols = s.lines.map(lineIdx);
        const x1 = colX(Math.min(...cols)) - 12, x2 = colX(Math.max(...cols)) + 12, y = pos[s.id];
        const g = stationGroup(s, gStns);
        g.style.setProperty('--d', (0.2 + i * 0.05) + 's');
        el('rect', { x: x1, y: y - 12, width: x2 - x1, height: 24, rx: 12 }, g);
        const t = el('text', { x: colX(LINES.length - 1) + 30, y: y + 5 }, g);
        t.textContent = s.label.replace('\n', ' ');
        t.style.fontSize = '15px';
      });
    }

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    mapHost.appendChild(svg);
    applyFilter();
    if (reduce) mapHost.classList.add('is-drawn');
    else requestAnimationFrame(() => requestAnimationFrame(() => mapHost.classList.add('is-drawn')));
  }

  function stationGroup(s, parent) {
    const g = el('g', { class: 'mp-stn', tabindex: '0', role: 'link', 'data-id': s.id,
      'aria-label': `${s.label.replace('\n', ' ')}: lines ${s.lines.map(id => LINES[lineIdx(id)].name).join(', ')}` }, parent);
    const go = () => document.getElementById('st-' + s.id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    return g;
  }

  /* line filter */
  const lineBtns = document.querySelectorAll('.line-btn');
  const mapStatus = document.getElementById('map-status');
  const defaultStatus = mapStatus.textContent;
  let activeLine = null;

  function applyFilter() {
    netmap.classList.toggle('is-filtered', !!activeLine);
    mapHost.querySelectorAll('.mp-line, .mp-term-g').forEach(n => n.classList.toggle('is-on', n.dataset.line === activeLine));
    mapHost.querySelectorAll('.mp-stn').forEach(n => {
      const s = STATIONS.find(x => x.id === n.dataset.id);
      n.classList.toggle('is-on', !!activeLine && s.lines.includes(activeLine));
    });
  }
  lineBtns.forEach(b => b.addEventListener('click', () => {
    activeLine = activeLine === b.dataset.line ? null : b.dataset.line;
    lineBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.line === activeLine)));
    applyFilter();
    if (!activeLine) { mapStatus.textContent = defaultStatus; return; }
    const on = STATIONS.filter(s => s.lines.includes(activeLine)).map(s => nameOf(s.id));
    mapStatus.textContent = `${b.textContent.trim()}: ${on.length} projects, ${on.join(', ')}.`;
  }));

  drawMap();
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawMap, 120); });
  if (document.fonts) document.fonts.ready.then(() => { layout = null; drawMap(); });

  /* ================= Skills → projects ================= */
  const CLIENT = 'I use it in client work at Bharmal Systems; no public project on this page shows it yet.';
  const SKILLS = {
    'React': ['easypos', 'erp', 'flowsend', 'tasks', 'whisper', 'legacy', 'sites', 'oss'],
    'Next.js': null,
    'Vue 3': ['switchboard', 'easypos', 'sites'],
    'TypeScript': ['easypos', 'oss', 'sites'],
    'JavaScript': 'every', 'HTML and CSS': 'every',
    'jQuery': ['legacy'],
    'Tailwind CSS': ['easypos', 'flowsend', 'tasks', 'sites'],
    'Laravel': ['switchboard', 'easypos', 'whisper', 'legacy', 'sites'],
    'Lumen': ['erp', 'flowsend', 'tasks'],
    'PHP': ['switchboard', 'easypos', 'erp', 'flowsend', 'tasks', 'whisper', 'legacy', 'sites'],
    'Node.js': null, 'Express': null, 'PostgreSQL': null, 'MongoDB': null, 'AWS': null,
    'MySQL': ['switchboard', 'easypos', 'erp', 'flowsend', 'tasks', 'whisper', 'legacy'],
    'SQLite': ['erp'],
    'LLMs and RAG': ['switchboard', 'tasks', 'whisper', 'oss', 'wa'],
    'n8n': ['wa'], 'WhatsApp API': ['switchboard', 'wa'],
    'Docker': ['wa'], 'CI/CD': ['easypos'],
    'Electron': ['erp'], 'Capacitor': ['easypos'],
  };
  const out = document.getElementById('skill-out');
  const stops = document.querySelectorAll('.stop');
  stops.forEach(b => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const was = b.getAttribute('aria-pressed') === 'true';
      stops.forEach(x => x.setAttribute('aria-pressed', 'false'));
      out.textContent = '';
      if (was) { out.textContent = 'No skill picked yet.'; return; }
      b.setAttribute('aria-pressed', 'true');
      const skill = b.dataset.skill, used = SKILLS[skill];
      const head = document.createElement('b'); head.textContent = skill + ': ';
      out.append(head);
      if (used === 'every') out.append('every project on this page, and this page itself, written by hand.');
      else if (!used) out.append(CLIENT);
      else used.forEach((id, i) => {
        const a = document.createElement('a'); a.href = '#st-' + id; a.textContent = nameOf(id);
        out.append(a, i < used.length - 1 ? ', ' : '.');
      });
    });
  });

  /* ================= Nav ================= */
  const nav = document.getElementById('nav'), menu = document.getElementById('menu');
  const toggle = nav.querySelector('.nav__toggle'), tlabel = toggle.querySelector('.sr');
  const setMenu = open => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    tlabel.textContent = open ? 'Close menu' : 'Open menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main > section[id]').forEach(s => spy.observe(s));

  /* ================= Switchboard: one conversation, played when seen ================= */
  const msgs = document.getElementById('msgs');
  const SCRIPT = [
    { t: 'in', who: 'Hamza', text: 'Assalam o alaikum, kal 4 baje cleaning ka slot mil sakta hai?' },
    { t: 'typing' },
    { t: 'out', who: 'AI agent', text: 'Walaikum assalam. Kal 4:00 PM available hai. Booking kar doon?' },
    { t: 'in', who: 'Hamza', text: 'Ji kar dein. Fee kitni hai?' },
    { t: 'typing' },
    { t: 'out', who: 'AI agent', text: 'Scaling aur polishing Rs 4,500. Aap ki booking kal 4:00 PM confirm hai.' },
    { t: 'event', cls: 'is-lead', text: 'Lead saved · appointment booked' },
    { t: 'in', who: 'Hamza', text: 'Insurance claim ka kya process hai?' },
    { t: 'event', text: 'Handed to a person' },
    { t: 'human', who: 'Front desk', text: 'Main check kar ke batati hoon.' },
  ];
  function bubble(s) {
    const d = document.createElement('div');
    if (s.t === 'typing') { d.className = 'msg msg--typing'; d.innerHTML = '<i></i><i></i><i></i>'; }
    else if (s.t === 'event') { d.className = 'msg msg--event ' + (s.cls || ''); d.textContent = s.text; }
    else {
      d.className = 'msg msg--' + s.t;
      const sm = document.createElement('small'); sm.textContent = s.who;
      d.append(sm, s.text);
    }
    msgs.append(d);
    while (msgs.children.length > 6) msgs.firstElementChild.remove();
    return d;
  }
  let playing = false, run = 0;
  async function play() {
    const my = ++run; playing = true; msgs.textContent = '';
    for (const s of SCRIPT) {
      if (my !== run) return;
      if (s.t === 'typing') { const d = bubble(s); await sleep(900); d.remove(); continue; }
      bubble(s); await sleep(s.t === 'in' ? 1300 : 1100);
    }
    playing = false;
  }
  // Start from the finished conversation, so the inbox is never empty; replay it when it comes into view.
  SCRIPT.filter(s => s.t !== 'typing').slice(-6).forEach(bubble);
  if (!reduce) new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting && !playing) play();
    if (!en.isIntersecting) { run++; playing = false; }
  }), { threshold: .4 }).observe(msgs);

  /* ================= Easy POS: an online order arrives when seen ================= */
  const toast = document.getElementById('pos-toast');
  if (reduce) toast.classList.add('is-on');
  else new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    setTimeout(() => toast.classList.add('is-on'), 500);
    setTimeout(() => toast.classList.remove('is-on'), 3600);
  }), { threshold: .5 }).observe(toast.parentElement);

  /* ================= Copy email ================= */
  const copyBtn = document.getElementById('copy-email');
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copyBtn.dataset.email); copyBtn.textContent = 'Copied'; }
    catch { copyBtn.textContent = 'Select the address and copy it'; }
    setTimeout(() => (copyBtn.textContent = 'Copy email address'), 2200);
  });
})();
