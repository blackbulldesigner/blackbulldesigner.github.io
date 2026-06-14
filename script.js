/* ==========================================
   SmoothMotion - Interactive Demo Engine
   ========================================== */

// ─────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────
function demoToast(msg) {
  const t = document.getElementById('demo-toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => t.classList.remove('show'), 2800);
}

// ─────────────────────────────────────────
// HEADER SCROLL
// ─────────────────────────────────────────
window.addEventListener('scroll', () => {
  const h = document.getElementById('main-header');
  if (window.scrollY > 40) {
    h.style.background = 'rgba(15,17,23,.95)';
    h.style.boxShadow = '0 4px 20px rgba(0,0,0,.3)';
  } else {
    h.style.background = 'rgba(15,17,23,.75)';
    h.style.boxShadow = 'none';
  }
});

// ─────────────────────────────────────────
// SMOOTH SCROLL
// ─────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const el = document.querySelector(a.getAttribute('href'));
    if (el) window.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
  });
});

// ─────────────────────────────────────────
// SCROLL REVEAL
// ─────────────────────────────────────────
function reveal() {
  document.querySelectorAll('.reveal').forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight - 80) el.classList.add('active');
  });
}
window.addEventListener('scroll', reveal);
reveal();

// ─────────────────────────────────────────
// DEMO MODULE TABS
// ─────────────────────────────────────────
document.querySelectorAll('.demo-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.demo-nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.demo-module').forEach(m => m.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('mod-' + btn.dataset.module).classList.add('active');
    if (btn.dataset.module === 'curves') setTimeout(redrawMain, 50);
  });
});

// ─────────────────────────────────────────
// SMOOTHTOOLS SUBNAV
// ─────────────────────────────────────────
document.querySelectorAll('.tools-subnav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tools-subnav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tools-page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tools-page-' + btn.dataset.toolsTab).classList.add('active');
  });
});

// ─────────────────────────────────────────
// SMOOTHCURVES ENGINE
// ─────────────────────────────────────────
const PRESETS = [
  { name: 'Linear',       cat: 'ease',      curve: [0,0,1,1] },
  { name: 'Ease',         cat: 'ease',      curve: [0.25,0.1,0.25,1] },
  { name: 'Ease In',      cat: 'ease',      curve: [0.42,0,1,1] },
  { name: 'Ease Out',     cat: 'ease',      curve: [0,0,0.58,1] },
  { name: 'Ease InOut',   cat: 'ease',      curve: [0.42,0,0.58,1] },
  { name: 'Smooth',       cat: 'ease',      curve: [0.45,0,0.55,1] },
  { name: 'Quad In',      cat: 'power',     curve: [0.55,0.085,0.68,0.53] },
  { name: 'Quad Out',     cat: 'power',     curve: [0.25,0.46,0.45,0.94] },
  { name: 'Cubic In',     cat: 'power',     curve: [0.55,0.055,0.675,0.19] },
  { name: 'Cubic Out',    cat: 'power',     curve: [0.215,0.61,0.355,1] },
  { name: 'Quart In',     cat: 'power',     curve: [0.895,0.03,0.685,0.22] },
  { name: 'Quart Out',    cat: 'power',     curve: [0.165,0.84,0.44,1] },
  { name: 'Back In',      cat: 'back',      curve: [0.6,-0.28,0.735,0.045] },
  { name: 'Back Out',     cat: 'back',      curve: [0.175,0.885,0.32,1.275] },
  { name: 'Back InOut',   cat: 'back',      curve: [0.68,-0.55,0.265,1.55] },
  { name: 'Anticipate',   cat: 'back',      curve: [0.36,0,0.66,-0.56] },
  { name: 'Film Enter',   cat: 'cinematic', curve: [0.76,0,0.24,1] },
  { name: 'Film Exit',    cat: 'cinematic', curve: [0.24,1,0.76,0] },
];

let cp = { x1: 0.42, y1: 0, x2: 0.58, y2: 1 };
let currentCat = 'all';
let previewAnim = null;
let heroCurveAnim = null;
let currentMode = 'ease';

// ── Curve evaluators ──
function evalElastic(t) {
  if (t === 0 || t === 1) return t;
  const p = 0.4, s = p / 4;
  return Math.pow(2, -10 * t) * Math.sin((t - s) * (2 * Math.PI) / p) + 1;
}
function evalBounce(t) {
  const n1 = 7.5625, d1 = 2.75;
  if (t < 1 / d1)       return n1 * t * t;
  if (t < 2 / d1)       return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1)     return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}
function evalSpeed(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cubicBezier(x1, y1, x2, y2, t) {
  let lo = 0, hi = 1, mt = t;
  for (let i = 0; i < 14; i++) {
    mt = (lo + hi) / 2;
    const x = 3 * x1 * (1 - mt) * (1 - mt) * mt + 3 * x2 * (1 - mt) * mt * mt + mt * mt * mt;
    if (Math.abs(x - t) < 1e-5) break;
    x < t ? lo = mt : hi = mt;
  }
  return 3 * y1 * (1 - mt) * (1 - mt) * mt + 3 * y2 * (1 - mt) * mt * mt + mt * mt * mt;
}

function getYforT(t) {
  if (currentMode === 'elastic') return evalElastic(t);
  if (currentMode === 'bounce')  return evalBounce(t);
  if (currentMode === 'speed')   return evalSpeed(t);
  return cubicBezier(cp.x1, cp.y1, cp.x2, cp.y2, t);
}

// ── Compute the actual Y range for adaptive scaling ──
function getCurveRange(x1, y1, x2, y2, mode) {
  const steps = 120;
  let minY = 0, maxY = 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let yv;
    if (mode === 'elastic') yv = evalElastic(t);
    else if (mode === 'bounce') yv = evalBounce(t);
    else if (mode === 'speed') yv = evalSpeed(t);
    else yv = cubicBezier(x1, y1, x2, y2, t);
    if (yv < minY) minY = yv;
    if (yv > maxY) maxY = yv;
  }
  // Add 12% margin so the curve is never touching the edge
  const margin = (maxY - minY) * 0.14;
  return { minY: minY - margin, maxY: maxY + margin };
}

// ── Draw curve on any canvas ──
function drawCurve(canvas, x1, y1, x2, y2, mode, small) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = small ? 5 : 18;

  // Get adaptive range so elastic/bounce always fits
  const { minY, maxY } = getCurveRange(x1, y1, x2, y2, mode);
  const yRange = maxY - minY;

  const toCanvasY = (yv) => H - pad - ((yv - minY) / yRange) * (H - pad * 2);
  const toCanvasX = (xv) => pad + xv * (W - pad * 2);

  ctx.clearRect(0, 0, W, H);

  // Draw grid
  ctx.strokeStyle = 'rgba(45,52,72,0.55)';
  ctx.lineWidth = 0.5;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(toCanvasX(i / 4), pad); ctx.lineTo(toCanvasX(i / 4), H - pad); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, H - pad - (i / 4) * (H - pad * 2)); ctx.lineTo(W - pad, H - pad - (i / 4) * (H - pad * 2)); ctx.stroke();
  }

  // Draw y=0 and y=1 reference lines (only when range extends outside [0,1])
  if (minY < -0.01 || maxY > 1.01) {
    ctx.strokeStyle = 'rgba(56,189,248,0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    // y = 0 line
    const y0 = toCanvasY(0);
    ctx.beginPath(); ctx.moveTo(pad, y0); ctx.lineTo(W - pad, y0); ctx.stroke();
    // y = 1 line
    const y1c = toCanvasY(1);
    ctx.beginPath(); ctx.moveTo(pad, y1c); ctx.lineTo(W - pad, y1c); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Control-point lines (ease mode only, full canvas)
  if (!small && mode === 'ease') {
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toCanvasX(0), toCanvasY(0));
    ctx.lineTo(toCanvasX(x1), toCanvasY(y1));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toCanvasX(1), toCanvasY(1));
    ctx.lineTo(toCanvasX(x2), toCanvasY(y2));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Curve path
  ctx.beginPath();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = small ? 1.5 : 2.5;
  ctx.shadowColor = 'rgba(59,130,246,0.55)';
  ctx.shadowBlur = small ? 4 : 10;
  const steps = 100;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let yv;
    if (mode === 'elastic') yv = evalElastic(t);
    else if (mode === 'bounce') yv = evalBounce(t);
    else if (mode === 'speed') yv = evalSpeed(t);
    else yv = cubicBezier(x1, y1, x2, y2, t);
    const px = toCanvasX(t);
    const py = toCanvasY(yv);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// ── Position control handles on wrapper ──
function updateHandles() {
  const wrap = document.getElementById('canvas-wrapper');
  if (!wrap) return;
  const W = wrap.offsetWidth, H = wrap.offsetHeight;
  const pad = 18;
  const { minY, maxY } = getCurveRange(cp.x1, cp.y1, cp.x2, cp.y2, currentMode);
  const yRange = maxY - minY;

  const toX = (xv) => pad + xv * (W - pad * 2);
  const toY = (yv) => H - pad - ((yv - minY) / yRange) * (H - pad * 2);

  const h1 = document.getElementById('cp1');
  const h2 = document.getElementById('cp2');
  h1.style.left = toX(cp.x1) + 'px';
  h1.style.top  = toY(cp.y1) + 'px';
  h2.style.left = toX(cp.x2) + 'px';
  h2.style.top  = toY(cp.y2) + 'px';
  h1.style.display = (currentMode === 'ease') ? 'block' : 'none';
  h2.style.display = (currentMode === 'ease') ? 'block' : 'none';
}

function redrawMain() {
  const canvas = document.getElementById('main-canvas');
  if (!canvas) return;
  const wrap = document.getElementById('canvas-wrapper');
  canvas.width  = wrap.offsetWidth;
  canvas.height = wrap.offsetHeight;
  drawCurve(canvas, cp.x1, cp.y1, cp.x2, cp.y2, currentMode, false);
  updateHandles();
  document.getElementById('bezier-display').textContent =
    `${cp.x1.toFixed(2)}, ${cp.y1.toFixed(2)}, ${cp.x2.toFixed(2)}, ${cp.y2.toFixed(2)}`;
}

// ── Draggable control points ──
function makeDraggable(handle, which) {
  let dragging = false;
  handle.addEventListener('pointerdown', e => { dragging = true; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener('pointermove', e => {
    if (!dragging) return;
    const wrap = document.getElementById('canvas-wrapper');
    const rect = wrap.getBoundingClientRect();
    const pad = 18;
    let x = (e.clientX - rect.left - pad) / (rect.width - pad * 2);
    let y = 1 - (e.clientY - rect.top  - pad) / (rect.height - pad * 2);
    x = Math.max(0, Math.min(1, x));
    y = Math.max(-0.5, Math.min(1.5, y));
    if (which === 1) { cp.x1 = x; cp.y1 = y; }
    else             { cp.x2 = x; cp.y2 = y; }
    redrawMain();
  });
  handle.addEventListener('pointerup', () => { dragging = false; });
}

// ── Build preset mini canvas ──
function buildPresetMiniCanvas(preset) {
  const c = document.createElement('canvas');
  c.width = 50; c.height = 38;
  c.style.cssText = 'width:50px;height:38px;';
  drawCurve(c, preset.curve[0], preset.curve[1], preset.curve[2], preset.curve[3], 'ease', true);
  return c;
}

function renderPresets(filter = 'all', search = '') {
  const grid = document.getElementById('presets-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const list = PRESETS.filter(p =>
    (filter === 'all' || p.cat === filter) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );
  list.forEach(p => {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.appendChild(buildPresetMiniCanvas(p));
    const lbl = document.createElement('span');
    lbl.textContent = p.name;
    btn.appendChild(lbl);
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      cp.x1 = p.curve[0]; cp.y1 = p.curve[1];
      cp.x2 = p.curve[2]; cp.y2 = p.curve[3];
      currentMode = 'ease';
      document.querySelectorAll('.gm-btn').forEach(g => g.classList.remove('active'));
      document.querySelector('.gm-btn').classList.add('active');
      document.querySelector('input[name="gMode"][value="ease"]').checked = true;
      redrawMain();
      runPreview();
    });
    grid.appendChild(btn);
  });
}

// ── Preview animation ──
function runPreview() {
  if (previewAnim) cancelAnimationFrame(previewAnim);
  const ball  = document.getElementById('preview-ball');
  const track = ball.parentElement;
  const maxX  = track.offsetWidth - 28;
  const start = performance.now();
  const duration = 1400;
  function step(now) {
    let t = Math.min((now - start) / duration, 1);
    // Clamp Y to [0,1] for the preview bar (visual representation)
    const y = Math.max(0, Math.min(1, getYforT(t)));
    ball.style.left = (14 + y * maxX) + 'px';
    if (t < 1) previewAnim = requestAnimationFrame(step);
    else setTimeout(() => runPreview(), 350);
  }
  previewAnim = requestAnimationFrame(step);
}

// ── Init curves ──
function initCurves() {
  document.querySelectorAll('input[name="gMode"]').forEach(radio => {
    radio.addEventListener('change', function () {
      currentMode = this.value;
      document.querySelectorAll('.gm-btn').forEach(g => g.classList.remove('active'));
      this.parentElement.classList.add('active');
      redrawMain();
      runPreview();
    });
  });

  makeDraggable(document.getElementById('cp1'), 1);
  makeDraggable(document.getElementById('cp2'), 2);

  document.getElementById('btn-invert-curve').addEventListener('click', () => {
    [cp.x1, cp.x2] = [1 - cp.x2, 1 - cp.x1];
    [cp.y1, cp.y2] = [1 - cp.y2, 1 - cp.y1];
    redrawMain(); runPreview();
  });

  document.getElementById('btn-rand-curve').addEventListener('click', () => {
    cp.x1 = +Math.random().toFixed(2); cp.y1 = +(Math.random() * 1.2 - 0.1).toFixed(2);
    cp.x2 = +Math.random().toFixed(2); cp.y2 = +(Math.random() * 1.2 - 0.1).toFixed(2);
    currentMode = 'ease';
    document.querySelectorAll('.gm-btn').forEach(g => g.classList.remove('active'));
    document.querySelector('.gm-btn').classList.add('active');
    document.querySelector('input[name="gMode"][value="ease"]').checked = true;
    redrawMain(); runPreview();
    demoToast('Curva aleatoria generada ✓');
  });

  document.getElementById('btn-apply-curve').addEventListener('click', () => {
    demoToast(`Curva aplicada: ${cp.x1}, ${cp.y1}, ${cp.x2}, ${cp.y2} ✓`);
    runPreview();
  });

  document.getElementById('preset-search').addEventListener('input', e => {
    renderPresets(currentCat, e.target.value);
  });

  document.querySelectorAll('.cat-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCat = btn.dataset.cat;
      renderPresets(currentCat, document.getElementById('preset-search').value);
    });
  });

  renderPresets();
  setTimeout(() => { redrawMain(); runPreview(); }, 120);
  window.addEventListener('resize', redrawMain);
}

// ─────────────────────────────────────────
// HERO MINI CURVES
// ─────────────────────────────────────────
function initHeroCurves() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  canvas.width  = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  drawCurve(canvas, 0.42, 0, 0.58, 1, 'ease', false);

  if (heroCurveAnim) cancelAnimationFrame(heroCurveAnim);
  const ball  = document.getElementById('hero-ball');
  const track = ball.parentElement;
  const start = performance.now();
  const duration = 1600;
  function step(now) {
    let t = Math.min((now - start) / duration, 1);
    const y = cubicBezier(0.42, 0, 0.58, 1, t);
    ball.style.left = (y * (track.offsetWidth - 16)) + 'px';
    if (t < 1) heroCurveAnim = requestAnimationFrame(step);
    else setTimeout(() => initHeroCurves(), 500);
  }
  heroCurveAnim = requestAnimationFrame(step);
}

// Hero panel tabs
document.querySelectorAll('.plugin-nav-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.plugin-nav-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.hero-tab-content').forEach(c => c.classList.add('hidden'));
    item.classList.add('active');
    document.getElementById('hero-tab-' + item.dataset.heroTab).classList.remove('hidden');
    if (item.dataset.heroTab === 'curves') setTimeout(initHeroCurves, 50);
  });
});

// ─────────────────────────────────────────
// HERO FX SHAKE
// ─────────────────────────────────────────
function triggerHeroShake() {
  const box = document.getElementById('hero-shake-box');
  let i = 0;
  const interval = setInterval(() => {
    const x = (Math.random() - 0.5) * 16;
    const y = (Math.random() - 0.5) * 10;
    box.style.transform = `translate(${x}px, ${y}px)`;
    if (++i >= 22) { clearInterval(interval); box.style.transform = ''; }
  }, 40);
}

function triggerHeroWiggle() {
  const box = document.getElementById('hero-shake-box');
  let t = 0;
  const anim = setInterval(() => {
    box.style.transform = `translate(${Math.sin(t * 0.8) * 10}px, ${Math.cos(t * 1.2) * 6}px)`;
    if (++t > 42) { clearInterval(anim); box.style.transform = ''; }
  }, 30);
}

// ─────────────────────────────────────────
// SMOOTHTOOLS — SCRIPTS MODULE
// ─────────────────────────────────────────

// SVG icon definitions
const ICONS = {
  animation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 17 C6 17 8 5 12 5 S18 17 21 17"/></svg>`,
  loop:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  layers:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  align:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/></svg>`,
  camera:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  null:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><line x1="4.22" y1="4.22" x2="19.78" y2="19.78"/></svg>`,
  precomp:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`,
  expr:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  key:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  shake:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  text:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
  export:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
};

const SCRIPTS = [
  // ANIMATION
  { name: 'Bounce Rig',        cat: 'animation', icon: 'animation', fav: false },
  { name: 'Motion Trail',      cat: 'animation', icon: 'loop',      fav: false },
  { name: 'Ease Keyframes',    cat: 'animation', icon: 'key',       fav: true  },
  { name: 'Text Animator',     cat: 'animation', icon: 'text',      fav: false },
  // CAMERAS
  { name: 'Handheld Cam',      cat: 'cameras',   icon: 'camera',    fav: false },
  { name: 'Camera Rig 3D',     cat: 'cameras',   icon: 'camera',    fav: false },
  { name: 'Dof Setup',         cat: 'cameras',   icon: 'null',      fav: false },
  // LAYERS
  { name: 'Align in Comp',     cat: 'layers',    icon: 'align',     fav: true  },
  { name: 'Group to Null',     cat: 'layers',    icon: 'null',      fav: false },
  { name: 'Smart Precomp',     cat: 'layers',    icon: 'precomp',   fav: false },
  { name: 'Distribute Keys',   cat: 'layers',    icon: 'key',       fav: false },
  { name: 'Copy to All Comp',  cat: 'layers',    icon: 'layers',    fav: false },
  // UTILITIES
  { name: 'Clean Expressions', cat: 'utilities', icon: 'expr',      fav: false },
  { name: 'Project Stats',     cat: 'utilities', icon: 'export',    fav: false },
  { name: 'Expr to Keyframes', cat: 'utilities', icon: 'key',       fav: false },
  { name: 'Camera Shake FX',   cat: 'utilities', icon: 'shake',     fav: true  },
];

let selectedScript = null;
let scrFilter = 'all';
let scrSearch  = '';

function renderScripts() {
  const grid = document.getElementById('scr-gridView');
  if (!grid) return;
  grid.innerHTML = '';

  const list = SCRIPTS.filter(s => {
    const matchCat = scrFilter === 'all' || scrFilter === 'favorites'
      ? (scrFilter === 'favorites' ? s.fav : true)
      : s.cat === scrFilter;
    const matchSearch = s.name.toLowerCase().includes(scrSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  list.forEach(s => {
    const card = document.createElement('div');
    card.className = 'scr-card' + (selectedScript === s.name ? ' selected' : '');

    const starEl = document.createElement('div');
    starEl.className = 'scr-card-star' + (s.fav ? ' active' : '');
    starEl.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="${s.fav ? '#f2c94c' : 'none'}" stroke="${s.fav ? '#f2c94c' : 'currentColor'}" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
    starEl.addEventListener('click', e => {
      e.stopPropagation();
      s.fav = !s.fav;
      renderScripts();
    });

    const iconEl = document.createElement('div');
    iconEl.className = 'scr-card-icon';
    iconEl.innerHTML = ICONS[s.icon] || ICONS.expr;

    const titleEl = document.createElement('div');
    titleEl.className = 'scr-card-title';
    titleEl.textContent = s.name;

    card.appendChild(starEl);
    card.appendChild(iconEl);
    card.appendChild(titleEl);

    card.addEventListener('click', () => {
      selectedScript = s.name;
      renderScripts();
    });

    grid.appendChild(card);
  });
}

// Scripts tab + search
document.querySelectorAll('.scr-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.scr-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    scrFilter = tab.dataset.scrFilter;
    renderScripts();
  });
});

document.getElementById('scr-search')?.addEventListener('input', e => {
  scrSearch = e.target.value;
  renderScripts();
});

document.getElementById('scr-btnExecute')?.addEventListener('click', () => {
  if (selectedScript) demoToast(`Ejecutando: ${selectedScript} ✓`);
  else demoToast('Selecciona un script primero');
});

// ─────────────────────────────────────────
// SMOOTHTOOLS — QUICK TOOLS
// ─────────────────────────────────────────
const toolLayers = [
  { name: 'BG_Gradient',      type: 'SOLID', color: '#3b82f6', selected: true  },
  { name: 'Title_Main',       type: 'TXT',   color: '#f59e0b', selected: true  },
  { name: 'Logo_Final',       type: 'IMG',   color: '#22c55e', selected: false },
  { name: 'Null_Controller',  type: 'NULL',  color: '#94a3b8', selected: true  },
  { name: 'Shape_Circle',     type: 'SHAPE', color: '#ec4899', selected: false },
  { name: 'Footage_Clip',     type: 'IMG',   color: '#8b5cf6', selected: true  },
];

function renderToolLayers() {
  const list = document.getElementById('tool-layers');
  if (!list) return;
  list.innerHTML = '';
  toolLayers.forEach((l, i) => {
    const row = document.createElement('div');
    row.className = 'layer-item' + (l.selected ? ' selected' : '');
    row.innerHTML = `<div class="layer-color" style="background:${l.color}"></div>
      <span class="layer-name">${l.name}</span>
      <span class="layer-type">${l.type}</span>`;
    row.addEventListener('click', () => { toolLayers[i].selected = !toolLayers[i].selected; renderToolLayers(); });
    list.appendChild(row);
  });
}

function applyRename() {
  const find   = document.getElementById('tk-find').value;
  const replace= document.getElementById('tk-replace').value;
  const prefix = document.getElementById('tk-prefix').value;
  const suffix = document.getElementById('tk-suffix').value;
  const number = document.getElementById('tk-number').checked;
  let count = 0;
  toolLayers.forEach(l => {
    if (!l.selected) return;
    let name = l.name;
    if (find) name = name.replaceAll(find, replace);
    if (prefix) name = prefix + name;
    if (suffix) name = name + suffix;
    if (number) name = name + '_' + String(++count).padStart(2, '0');
    l.name = name;
  });
  renderToolLayers();
  demoToast('Capas renombradas ✓');
}

// ─────────────────────────────────────────
// SMOOTHCOMP
// ─────────────────────────────────────────
const compLayers = [
  { name: 'BG_Gradient_v2',        type: 'solid',   color: '#3b82f6', hasK: true,  hasFx: true  },
  { name: 'Title_Hero_FINAL',       type: 'text',    color: '#f59e0b', hasK: true,  hasFx: false },
  { name: 'Subtitle_Description',   type: 'text',    color: '#f59e0b', hasK: false, hasFx: false },
  { name: 'Null_Camera_Controller', type: 'null',    color: '#94a3b8', hasK: true,  hasFx: true  },
  { name: 'Shape_Circle_01',        type: 'shape',   color: '#ec4899', hasK: true,  hasFx: false },
  { name: 'Shape_Lines_BG',         type: 'shape',   color: '#8b5cf6', hasK: false, hasFx: false },
  { name: 'Footage_Main_Clip.mp4',  type: 'footage', color: '#22c55e', hasK: true,  hasFx: true  },
  { name: 'Solid_Overlay_Dark',     type: 'solid',   color: '#475569', hasK: false, hasFx: false },
  { name: 'Null_Position_Rig',      type: 'null',    color: '#94a3b8', hasK: true,  hasFx: false },
  { name: 'Logo_Final.png',         type: 'footage', color: '#60a5fa', hasK: false, hasFx: false },
];

function renderComp(filter = 'all', search = '') {
  const list = document.getElementById('comp-list');
  if (!list) return;
  list.innerHTML = '';
  compLayers
    .filter(l => (filter === 'all' || l.type === filter) && l.name.toLowerCase().includes(search.toLowerCase()))
    .forEach(l => {
      const row = document.createElement('div');
      row.className = 'comp-row';
      row.innerHTML = `<div class="comp-dot" style="background:${l.color}"></div>
        <span class="comp-name">${l.name}</span>
        <div class="comp-badges">
          ${l.hasK ? '<span class="comp-badge badge-k">K</span>' : ''}
          ${l.hasFx ? '<span class="comp-badge badge-fx">fx</span>' : ''}
          <span class="comp-badge badge-type">${l.type.slice(0,3).toUpperCase()}</span>
        </div>`;
      list.appendChild(row);
    });
}

function refreshComp() { renderComp(); demoToast('Composición actualizada ✓'); }

function autoLabel() {
  const colors = { solid:'#3b82f6', text:'#f59e0b', null:'#94a3b8', shape:'#ec4899', footage:'#22c55e' };
  compLayers.forEach(l => l.color = colors[l.type] || '#475569');
  renderComp();
  demoToast('Colores asignados por tipo ✓');
}

document.querySelectorAll('.comp-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.comp-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    renderComp(chip.dataset.filter, document.getElementById('comp-search')?.value || '');
  });
});
document.getElementById('comp-search')?.addEventListener('input', e => {
  const active = document.querySelector('.comp-chip.active');
  renderComp(active ? active.dataset.filter : 'all', e.target.value);
});

// ─────────────────────────────────────────
// SMOOTHFX
// ─────────────────────────────────────────
let fxAnimId = null;

function clearFxAnim() {
  if (fxAnimId) { cancelAnimationFrame(fxAnimId); fxAnimId = null; }
  const obj = document.getElementById('fx-object');
  if (obj) { obj.style.transform = ''; obj.style.opacity = ''; }
}

function applyShake() {
  clearFxAnim();
  const obj    = document.getElementById('fx-object');
  const amount = parseFloat(document.getElementById('fx-shake-amount').value) || 20;
  const freq   = parseFloat(document.getElementById('fx-shake-freq').value) || 3;
  document.getElementById('fx-active-tag').textContent = 'Camera Shake';
  document.getElementById('fx-code').textContent =
    `wiggle(${freq}, ${amount})\n// Aplicado al nulo de control.\n// Parenta tus capas al nulo.`;
  let t = 0;
  (function step() {
    obj.style.transform = `translate(${Math.sin(t * freq * 0.5) * amount * (Math.random() * .5 + .75)}px, ${Math.cos(t * freq * .7) * amount * .5 * (Math.random() * .5 + .75)}px)`;
    t += 0.15;
    fxAnimId = requestAnimationFrame(step);
  })();
  demoToast('Camera Shake aplicado ✓');
}

function applyWiggle() {
  clearFxAnim();
  const obj    = document.getElementById('fx-object');
  const amount = parseFloat(document.getElementById('fx-wiggle-amount').value) || 30;
  const freq   = parseFloat(document.getElementById('fx-wiggle-freq').value) || 2;
  document.getElementById('fx-active-tag').textContent = 'Wiggle';
  document.getElementById('fx-code').textContent =
    `wiggle(${freq}, ${amount})\n// Expresión aplicada a la\n// propiedad de Posición.`;
  let t = 0;
  (function step() {
    obj.style.transform = `translate(${Math.sin(t * freq * .4) * amount}px, ${Math.cos(t * freq * .6) * amount}px)`;
    t += 0.08;
    fxAnimId = requestAnimationFrame(step);
  })();
  demoToast('Wiggle aplicado ✓');
}

function applyLoop(type) {
  clearFxAnim();
  const obj   = document.getElementById('fx-object');
  const stage = document.getElementById('fx-stage');
  const maxX  = stage.offsetWidth / 2 - 40;
  const exprMap = { cycle:'loopOut("cycle")', pingpong:'loopOut("pingpong")', continue:'loopOut("continue")' };
  document.getElementById('fx-active-tag').textContent = `Loop · ${type}`;
  document.getElementById('fx-code').textContent =
    `${exprMap[type]}\n// Keyframes base:\n// t=0 → -${maxX}px, t=1 → ${maxX}px`;
  let t = 0;
  (function step() {
    let x;
    if (type === 'cycle')    x = ((t % 1) * 2 - 1) * maxX;
    if (type === 'pingpong') x = Math.sin(t * Math.PI) * maxX;
    if (type === 'continue') x = ((t * .5) % 1) * maxX * 2 - maxX;
    obj.style.transform = `translateX(${x}px)`;
    t += 0.012;
    fxAnimId = requestAnimationFrame(step);
  })();
  demoToast(`Loop ${type} aplicado ✓`);
}

function applyFade() {
  clearFxAnim();
  const obj     = document.getElementById('fx-object');
  const fadeIn  = parseInt(document.getElementById('fx-fade-in').value) || 12;
  const fadeOut = parseInt(document.getElementById('fx-fade-out').value) || 12;
  document.getElementById('fx-active-tag').textContent = 'Fade In/Out';
  document.getElementById('fx-code').textContent =
    `// Fade In: ${fadeIn} frames\n// Fade Out: ${fadeOut} frames\n// Keyframes en Opacidad: 0% → 100% → 0%`;
  let t = 0;
  const total = 1.5;
  const frac  = Math.min(fadeIn / (fadeIn + fadeOut + 36), 0.35);
  (function step() {
    const p = (t % total) / total;
    obj.style.opacity = p < frac ? p / frac : p > 1 - frac ? (1 - p) / frac : 1;
    t += 0.016;
    fxAnimId = requestAnimationFrame(step);
  })();
  demoToast(`Fade In/Out (${fadeIn}f / ${fadeOut}f) aplicado ✓`);
}

// ─────────────────────────────────────────
// SMOOTHCOLOR
// ─────────────────────────────────────────
const defaultSwatches = [
  '#ffffff','#0f1117','#ef4444','#f97316','#f59e0b','#eab308',
  '#22c55e','#10b981','#06b6d4','#3b82f6','#6366f1','#8b5cf6','#ec4899','#f43f5e'
];
let userSwatches = [...defaultSwatches];
let currentColor  = '#3b82f6';

function renderSwatches() {
  const grid = document.getElementById('col-swatches');
  if (!grid) return;
  grid.innerHTML = '';
  userSwatches.forEach(hex => {
    const sw = document.createElement('div');
    sw.className = 'swatch'; sw.style.background = hex; sw.title = hex;
    sw.addEventListener('click', () => {
      currentColor = hex;
      document.getElementById('col-picker').value = hex;
      document.getElementById('col-hex-input').value = hex;
      document.getElementById('solid-layer').style.background = hex;
    });
    grid.appendChild(sw);
  });
}

function initHeroSwatches() {
  const grid = document.getElementById('hero-swatches');
  if (!grid) return;
  grid.innerHTML = '';
  defaultSwatches.slice(0, 10).forEach(hex => {
    const sw = document.createElement('div');
    sw.className = 'mini-swatch'; sw.style.background = hex;
    sw.addEventListener('click', () => { document.getElementById('hero-color-preview').style.background = hex; });
    grid.appendChild(sw);
  });
}

function addSwatch() {
  if (!userSwatches.includes(currentColor)) { userSwatches.push(currentColor); renderSwatches(); demoToast('Color añadido ✓'); }
  else demoToast('Este color ya está en la paleta');
}

function createSolid() {
  document.getElementById('solid-layer').style.background = currentColor;
  document.getElementById('solid-label').textContent = `Sólido: ${currentColor}`;
  demoToast(`Sólido creado con ${currentColor} ✓`);
}

function applyFill()    { demoToast(`Fill aplicado con ${currentColor} ✓`); }
function createControl(){ demoToast(`Control de color creado ✓`); }

document.getElementById('col-picker')?.addEventListener('input', e => {
  currentColor = e.target.value;
  document.getElementById('col-hex-input').value = currentColor;
  document.getElementById('solid-layer').style.background = currentColor;
});

document.getElementById('col-hex-input')?.addEventListener('input', e => {
  if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
    currentColor = e.target.value;
    document.getElementById('col-picker').value = currentColor;
    document.getElementById('solid-layer').style.background = currentColor;
  }
});

// ─────────────────────────────────────────
// INIT
// ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initCurves();
  setTimeout(initHeroCurves, 200);
  renderToolLayers();
  renderScripts();
  renderComp();
  renderSwatches();
  initHeroSwatches();
});
