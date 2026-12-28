/* Mission 8: why does a straw look bent in water?
   Loads BEFORE mission-engine.js (at the end of the page, so the HTML already exists).
   1. window.MISSION_CHALLENGES: the coding challenges (Step 11).
   2. Models: the virtual straw in a glass (Step 3), the disappearing coin (Step 4),
      a laser shining into water or glass (Step 7), the light race (Step 8),
      and "Your code, as a picture" (Step 11). */

const MODEL_CODE = document.getElementById('mission-code').value;

function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-6;
const round2 = (x) => Math.round(x * 100) / 100;

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: Explore different depths',
    prompt: 'Change actual_depth to 10, then 30, then 100, and press Run each time. What happens to the gap between the real depth and how deep it looks? Finish on 100, then press Check answer.',
    hint: 'Find the line "actual_depth = 20" and change 20 to 10, then 30, then 100.',
    solution: MODEL_CODE.replace('actual_depth = 20', 'actual_depth = 100'),
    validate(code) {
      const v = runModel(code);
      return v.actual_depth === 100 && near(v.refractive_index, 1.33) && near(v.apparent_depth, 100 / 1.33);
    },
    successMessage: 'At 100 cm deep, the coin looks only about 75 cm deep: 25 cm closer! The deeper something is, the bigger the gap.',
  },
  {
    title: 'Challenge 2 of 3: Try a different material',
    prompt: 'Imagine the coin is inside a block of glass instead of water. Change refractive_index to 1.5. Predict first: will the coin look deeper or shallower than it did in water?',
    hint: 'Find the line "refractive_index = 1.33" and change 1.33 to 1.5.',
    solution: MODEL_CODE.replace('refractive_index = 1.33', 'refractive_index = 1.5'),
    validate(code) {
      const v = runModel(code);
      return near(v.refractive_index, 1.5) && typeof v.actual_depth === 'number' && near(v.apparent_depth, v.actual_depth / 1.5);
    },
    successMessage: 'Glass slows light more than water, so it bends light more, and the coin looks even shallower. Press Run to see it.',
  },
  {
    title: 'Challenge 3 of 3 (bonus): How much closer?',
    prompt: 'Make the program work out how much closer the coin looks. At the bottom, make a new variable called difference that is actual_depth minus apparent_depth, then print it.',
    hint: 'Add these two lines at the bottom:\ndifference = actual_depth - apparent_depth\nprint("Looks closer by:", difference, "cm")',
    solution: `${MODEL_CODE}\n\ndifference = actual_depth - apparent_depth\nprint("Looks closer by:", difference, "cm")`,
    validate(code) {
      const v = runModel(code);
      return typeof v.apparent_depth === 'number' && near(v.difference, v.actual_depth - v.apparent_depth) && /^\s*print\(.*\bdifference\b.*\)\s*$/m.test(code);
    },
    successMessage: 'Now the program tells you how far off your eyes are. Try changing actual_depth again and watch the difference grow.',
  },
];

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = window.CTW_ANIM_SPEED || 1.25;
  const FONT = "'Baloo 2', sans-serif";
  const RAY = '#f2a33a';
  const WATER = '#cfe8f7';

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.appendChild(node);
    return node;
  }
  function txt(parent, x, y, s, size, fill, anchor) {
    const t = el('text', { x, y, 'font-size': size || 14, fill: fill || '#22301F', 'text-anchor': anchor || 'middle', 'font-family': FONT, 'font-weight': 800 }, parent);
    t.textContent = s;
    return t;
  }
  function tween(ms, onFrame, done) {
    if (reduceMotion || ms <= 0) { onFrame(1); if (done) done(); return; }
    const total = ms / SPEED;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / total);
      onFrame(t);
      if (t < 1) requestAnimationFrame(frame); else if (done) done();
    }
    requestAnimationFrame(frame);
  }
  const say = (id, s) => { document.getElementById(id).textContent = s; };
  function eye(parent, cx, cy, w) {
    const h = w * 0.6;
    el('use', { href: '#art-eye', x: cx - w / 2, y: cy - h / 2, width: w, height: h }, parent);
  }
  function dashed(parent, x1, y1, x2, y2, color, w) {
    el('line', { x1, y1, x2, y2, stroke: color || '#7a8a99', 'stroke-width': w || 2.5, 'stroke-dasharray': '6 6' }, parent);
  }
  function straw(parent, x1, y1, x2, y2, w) {
    el('line', { x1, y1, x2, y2, stroke: '#e2703a', 'stroke-width': w || 10, 'stroke-linecap': 'round' }, parent);
    el('line', { x1, y1, x2, y2, stroke: '#ffffff', 'stroke-width': (w || 10) - 1, 'stroke-dasharray': '5 9', opacity: 0.75 }, parent);
  }
  function arrowHead(parent, x1, y1, x2, y2, color) {
    // a small arrowhead in the middle of the segment, pointing from (x1,y1) to (x2,y2)
    const a = Math.atan2(y2 - y1, x2 - x1);
    const mx = x1 + (x2 - x1) * 0.55;
    const my = y1 + (y2 - y1) * 0.55;
    const pt = (r, da) => `${mx + r * Math.cos(a + da)},${my + r * Math.sin(a + da)}`;
    el('polygon', { points: `${pt(9, 0)} ${pt(9, 2.5)} ${pt(9, -2.5)}`, fill: color || RAY }, parent);
  }
  function beam(parent, pts, cls) {
    el('path', { d: `M${pts.map((p) => p.join(',')).join(' L')}`, fill: 'none', stroke: RAY, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: cls || '' }, parent);
    for (let i = 1; i < pts.length; i += 1) arrowHead(parent, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  }
  function setPressed(ids, on) {
    ids.forEach((id) => document.getElementById(id).setAttribute('aria-pressed', String(id === on)));
  }

  /* ---------- Step 3: the virtual straw in a glass ---------- */
  const strawSvg = document.getElementById('straw-svg');
  const strawState = { view: 'side', water: true };
  const SURF = 92;
  const STRAW_TOP = [290, 8];
  const STRAW_IN = [240, SURF];      // where the real straw meets the water
  const STRAW_TIP = [195, 168];      // the real bottom tip
  const VIEWS = {
    side: { name: 'the side', under: [[252, SURF], [207, 168]], width: 13,
      eye: [60, 130], sight: [84, 130, 166, 130],
      text: 'From the side, the straw looks broken at the waterline: the part under water seems to jump sideways and look wider.' },
    slant: { name: 'a slant', under: [STRAW_IN, [186, 126]], width: 10,
      eye: [60, 24], sight: [84, 32, 234, 88],
      text: 'From a slant, the bend is the biggest. The part under water seems to rise up toward the surface.' },
    above: { name: 'above', under: [STRAW_IN, [198, 150]], width: 10,
      eye: [212, 18], sight: [212, 32, 212, 86],
      text: 'Looking straight down, the straw only looks a little bent, and the bottom looks closer than it really is.' },
  };
  function drawStraw() {
    strawSvg.replaceChildren();
    const v = VIEWS[strawState.view];
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, strawSvg);
    el('rect', { x: 0, y: 178, width: 440, height: 12, fill: '#c9a06a' }, strawSvg);
    const gx = 170, top = 40, w = 130, bot = 176;
    if (strawState.water) {
      const f = (SURF - top) / (bot - top);
      el('polygon', { points: `${gx + 6 * f + 2},${SURF} ${gx + w - 6 * f - 2},${SURF} ${gx + w - 8},${bot - 2} ${gx + 8},${bot - 2}`, fill: WATER, opacity: 0.9 }, strawSvg);
      el('line', { x1: gx + 6 * f + 2, y1: SURF, x2: gx + w - 6 * f - 2, y2: SURF, stroke: '#4f8fbf', 'stroke-width': 2.5 }, strawSvg);
    }
    // the straw: straight without water, bent with water
    if (strawState.water) {
      straw(strawSvg, STRAW_TOP[0], STRAW_TOP[1], STRAW_IN[0], STRAW_IN[1]);
      straw(strawSvg, v.under[0][0], v.under[0][1], v.under[1][0], v.under[1][1], v.width);
    } else {
      straw(strawSvg, STRAW_TOP[0], STRAW_TOP[1], STRAW_TIP[0], STRAW_TIP[1]);
    }
    el('path', { d: `M${gx},${top} L${gx + 6},${bot} L${gx + w - 6},${bot} L${gx + w},${top}`, fill: 'none', stroke: '#6b8fa8', 'stroke-width': 3, 'stroke-linejoin': 'round' }, strawSvg);
    // the eye and where it looks
    dashed(strawSvg, ...v.sight);
    eye(strawSvg, v.eye[0], v.eye[1], 44);
    txt(strawSvg, 318, 130, 'Looking from:', 13, '#5e6b5a', 'start');
    txt(strawSvg, 318, 148, v.name, 16, '#4f6f8f', 'start');
    txt(strawSvg, 318, 170, strawState.water ? 'Water: in' : 'Water: out', 13, strawState.water ? '#2c5580' : '#8f6a3c', 'start');
    say('straw-readout', strawState.water ? v.text : 'No water, no bend. The straw looks straight from every direction.');
  }
  ['side', 'slant', 'above'].forEach((key) => {
    document.getElementById(`view-${key}`).addEventListener('click', () => {
      strawState.view = key;
      setPressed(['view-side', 'view-slant', 'view-above'], `view-${key}`);
      drawStraw();
    });
  });
  document.getElementById('straw-water').addEventListener('click', (e) => {
    strawState.water = !strawState.water;
    e.currentTarget.setAttribute('aria-pressed', String(strawState.water));
    e.currentTarget.innerHTML = strawState.water ? '&#128167; Water in' : '&#128167; Water out';
    drawStraw();
  });
  drawStraw();

  /* ---------- Step 4: the disappearing coin ---------- */
  const coinSvg = document.getElementById('coin-svg');
  const EYE = [40, 28];
  const RIM = [180, 70];
  const COIN = [345, 157];
  const FULL = 101;                // the water level that lets the eye see the coin
  const EXIT = [286, FULL];        // where the coin's light leaves the water
  const GHOST = [345, 118.6];      // where the coin seems to be
  let coinBusy = false;
  let coinPoured = false;
  function drawCoin(level, seen) {
    coinSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, coinSvg);
    el('rect', { x: 180, y: 70, width: 180, height: 90, fill: '#f3ead8' }, coinSvg);   // inside of the cup
    if (level < 160) {
      el('rect', { x: 180, y: level, width: 180, height: 160 - level, fill: WATER, opacity: 0.9 }, coinSvg);
      el('line', { x1: 180, y1: level, x2: 360, y2: level, stroke: '#4f8fbf', 'stroke-width': 2.5 }, coinSvg);
    }
    el('ellipse', { cx: COIN[0], cy: COIN[1], rx: 12, ry: 4, fill: '#e3a83b', stroke: '#a8761f', 'stroke-width': 1.5 }, coinSvg);
    // the cup's walls, cut open so we can see inside
    el('rect', { x: 172, y: 66, width: 8, height: 102, fill: '#c1552a', stroke: '#22301F', 'stroke-width': 1.5 }, coinSvg);
    el('rect', { x: 360, y: 66, width: 8, height: 102, fill: '#c1552a', stroke: '#22301F', 'stroke-width': 1.5 }, coinSvg);
    el('rect', { x: 172, y: 160, width: 196, height: 8, fill: '#c1552a', stroke: '#22301F', 'stroke-width': 1.5 }, coinSvg);
    txt(coinSvg, 300, 50, 'cup, cut open to see inside', 12, '#a3471f');
    txt(coinSvg, COIN[0], 184, 'coin', 13, '#a8761f');
    eye(coinSvg, EYE[0], EYE[1], 44);
    if (!seen) {
      // the eye's line of sight just clears the rim and hits the far wall
      dashed(coinSvg, EYE[0] + 20, EYE[1] + 6, 358, 123);
      el('path', { d: 'M348,116 l12,12 M360,116 l-12,12', stroke: '#c1552a', 'stroke-width': 3, 'stroke-linecap': 'round' }, coinSvg);
      txt(coinSvg, 110, 120, 'The eye sees', 12, '#5e6b5a');
      txt(coinSvg, 110, 136, 'the wall, not the coin', 12, '#5e6b5a');
    } else {
      dashed(coinSvg, EXIT[0], 86, EXIT[0], 140, '#7a8a99', 2);
      dashed(coinSvg, EXIT[0], EXIT[1], GHOST[0] - 8, GHOST[1] - 2, '#c1552a', 2.5);
      el('ellipse', { cx: GHOST[0], cy: GHOST[1], rx: 12, ry: 4, fill: '#e3a83b', opacity: 0.45, stroke: '#c1552a', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, coinSvg);
      beam(coinSvg, [[COIN[0] - 4, COIN[1] - 3], EXIT, [EYE[0] + 20, EYE[1] + 6]], 'anim-flow');
      txt(coinSvg, 374, 112, 'you see', 12, '#c1552a', 'start');
      txt(coinSvg, 374, 126, 'it here!', 12, '#c1552a', 'start');
      txt(coinSvg, 110, 120, 'Light from the coin', 12, '#a3471f');
      txt(coinSvg, 110, 136, 'bends over the rim', 12, '#a3471f');
    }
  }
  function coinIntro() {
    say('coin-readout', 'The rim of the cup blocks the eye\'s view. It can see the far wall, but not the coin. Press Pour water.');
  }
  document.getElementById('coin-pour').addEventListener('click', () => {
    if (coinBusy) return;
    if (coinPoured) { say('coin-readout', 'Already poured! Press Start over to try again.'); return; }
    coinBusy = true;
    say('coin-readout', 'Pouring... keep the eye still!');
    tween(2200, (t) => drawCoin(160 - (160 - FULL) * t, false), () => {
      drawCoin(FULL, true);
      coinBusy = false;
      coinPoured = true;
      say('coin-readout', 'The coin appears, and it never moved! Light from the coin now bends at the water\'s surface, so it gets over the rim and into the eye. The coin also looks higher than it really is.');
    });
  });
  document.getElementById('coin-reset').addEventListener('click', () => {
    if (coinBusy) return;
    coinPoured = false;
    drawCoin(160, false);
    coinIntro();
  });
  drawCoin(160, false);
  coinIntro();

  /* ---------- Step 7: a laser into water or glass ---------- */
  const raySvg = document.getElementById('ray-svg');
  const MATS = { water: { n: 1.33, name: 'water', fill: '#9fc3e0', col: '#2c5580' }, glass: { n: 1.5, name: 'glass', fill: '#bfe3dc', col: '#2f6b5f' } };
  const rayState = { angle: 30, mat: 'water' };
  const ANGLES = { 0: 0, 30: 40, 60: 70 };
  /* A tiny car rides the beam. Each front wheel follows its own edge of the beam and slows
     down once it is in the water, so at a slant one wheel slows first and the car turns. */
  let rayGeo = null;
  let carLayer = null;
  let rayT = 0;
  let rayLoop = null;
  const HALF = 13;           // half the car's width (wheel to wheel)
  const V = 40;              // speed in air, in picture units per second
  function wheelAt(side, t) {
    const g = rayGeo;
    const d1 = [Math.sin(g.th), Math.cos(g.th)];
    const d2 = [Math.sin(g.ph), Math.cos(g.ph)];
    const u = [Math.cos(g.th), -Math.sin(g.th)];
    const s0 = [g.start[0] + 10 * d1[0] + side * HALF * u[0], g.start[1] + 10 * d1[1] + side * HALF * u[1]];
    const toSurface = (g.sy - s0[1]) / d1[1];
    const dist = t * V;
    if (dist <= toSurface) return [s0[0] + d1[0] * dist, s0[1] + d1[1] * dist];
    const hit = [s0[0] + d1[0] * toSurface, g.sy];
    const w = (dist - toSurface) / g.n;   // slower in the water
    return [hit[0] + d2[0] * w, hit[1] + d2[1] * w];
  }
  function drawRayCar(t) {
    if (!carLayer || !rayGeo) return;
    carLayer.replaceChildren();
    const a = wheelAt(-1, t);
    const b = wheelAt(1, t);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const heading = Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI;   // at right angles to the axle
    const g = el('g', { transform: `translate(${mid[0]} ${mid[1]}) rotate(${heading})` }, carLayer);
    [[-8, -HALF], [8, -HALF], [-8, HALF], [8, HALF]].forEach(([x, y]) => el('rect', { x: x - 5, y: y - 2.5, width: 10, height: 5, rx: 1.5, fill: '#22301F' }, g));
    el('rect', { x: -14, y: -10, width: 28, height: 20, rx: 6, fill: '#e3a83b', stroke: '#22301F', 'stroke-width': 1.8 }, g);
    el('rect', { x: 1, y: -7, width: 7, height: 14, rx: 2, fill: '#cfe8f7', stroke: '#22301F', 'stroke-width': 1 }, g);
    return mid;
  }
  function rayTick(now) {
    if (raySvg.getClientRects().length === 0) { rayLoop = null; return; }   // step not on screen: pause
    if (rayTick.last == null) rayTick.last = now;
    rayT += ((now - rayTick.last) / 1000) * SPEED;
    rayTick.last = now;
    const mid = drawRayCar(rayT);
    if (mid && (mid[1] > 200 || mid[0] > 450)) rayT = -0.6;   // off the bottom: start again from the laser
    rayLoop = requestAnimationFrame(rayTick);
  }
  function startRayCar() {
    if (reduceMotion) { rayT = 2.2; drawRayCar(rayT); return; }
    rayT = -0.3;
    if (!rayLoop) { rayTick.last = null; rayLoop = requestAnimationFrame(rayTick); }
  }
  // restart the loop whenever the step comes back on screen
  new IntersectionObserver((entries) => { if (entries[0].isIntersecting) startRayCar(); }).observe(raySvg);   // button -> how slanted the laser is (degrees from straight down)
  function drawRay() {
    raySvg.replaceChildren();
    const m = MATS[rayState.mat];
    const sx = 200, sy = 84;
    const deg = ANGLES[rayState.angle];
    const th = deg * Math.PI / 180;
    const ph = Math.asin(Math.sin(th) / m.n);
    el('rect', { x: 0, y: 0, width: 440, height: sy, fill: '#e6f1f8' }, raySvg);
    el('rect', { x: 0, y: sy, width: 440, height: 190 - sy, fill: m.fill }, raySvg);
    el('line', { x1: 0, y1: sy, x2: 440, y2: sy, stroke: '#4f8fbf', 'stroke-width': 2.5 }, raySvg);
    txt(raySvg, 14, 24, 'air', 16, '#4f6f8f', 'start');
    txt(raySvg, 14, 178, m.name, 16, m.col, 'start');
    const L = 62;
    const start = [sx - L * Math.sin(th), sy - L * Math.cos(th)];
    const end = [sx + 110 * Math.sin(ph), sy + 110 * Math.cos(ph)];
    if (deg > 0) {
      // where the beam would have gone without bending
      const gx = sx + 110 * Math.sin(th), gy = sy + 110 * Math.cos(th);
      dashed(raySvg, sx, sy, gx, gy, '#ffffff', 2.5);
      txt(raySvg, Math.min(gx + 6, 360), Math.min(gy, 150) + 4, 'without bending', 12, '#ffffff', 'start');
    }
    // the laser pointer and its beam
    const rot = Math.atan2(sy - start[1], sx - start[0]) * 180 / Math.PI;
    el('rect', { x: start[0] - 22, y: start[1] - 8, width: 22, height: 16, rx: 4, fill: '#4f6f8f', stroke: '#22301F', 'stroke-width': 2, transform: `rotate(${rot} ${start[0]} ${start[1]})` }, raySvg);
    [[start, [sx, sy]], [[sx, sy], end]].forEach(([p1, p2]) => {
      el('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#f6b3a8', 'stroke-width': 10, 'stroke-linecap': 'round', opacity: 0.6 }, raySvg);
      el('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#e0533d', 'stroke-width': 4, 'stroke-linecap': 'round' }, raySvg);
      arrowHead(raySvg, p1[0], p1[1], p2[0], p2[1], '#e0533d');
    });
    if (deg > 0) {
      el('circle', { cx: sx, cy: sy, r: 13, fill: 'none', stroke: '#c1552a', 'stroke-width': 3 }, raySvg);
      txt(raySvg, sx + 18, sy - 10, 'bends here!', 14, '#c1552a', 'start');
    } else {
      txt(raySvg, sx + 14, sy - 10, 'no bend', 14, '#c1552a', 'start');
    }
    rayGeo = { start, sx, sy, th, ph, n: m.n };
    carLayer = el('g', {}, raySvg);
    drawRayCar(rayT);
    if (deg === 0) {
      say('ray-readout', `Straight in: both wheels reach the ${m.name} at the same time and slow down together, so the car (and the light) keeps going the same way. No bend!`);
    } else {
      say('ray-readout', `Watch the car: one wheel reaches the ${m.name} first and slows down, so the car turns, just like the beam. The more slanted the beam, the bigger the bend.${rayState.mat === 'glass' ? ' Glass slows light more than water, so it bends a bit more.' : ''}`);
    }
  }
  [0, 30, 60].forEach((a) => {
    document.getElementById(`ray-${a}`).addEventListener('click', () => {
      rayState.angle = a;
      setPressed(['ray-0', 'ray-30', 'ray-60'], `ray-${a}`);
      drawRay();
      startRayCar();
    });
  });
  ['water', 'glass'].forEach((m) => {
    document.getElementById(`mat-${m}`).addEventListener('click', () => {
      rayState.mat = m;
      setPressed(['mat-water', 'mat-glass'], `mat-${m}`);
      drawRay();
      startRayCar();
    });
  });
  drawRay();

  /* ---------- Step 8: the light race ---------- */
  const raceSvg = document.getElementById('race-svg');
  const LANES = [
    { name: 'Air', n: 1.0, y: 46, fill: '#eef4f9', col: '#4f6f8f' },
    { name: 'Water', n: 1.33, y: 100, fill: '#cfe8f7', col: '#2c5580' },
    { name: 'Glass', n: 1.5, y: 154, fill: '#d6efe9', col: '#2f6b5f' },
  ];
  const X0 = 110, X1 = 410;
  let raceBusy = false;
  let raceDone = false;
  function drawRace(t) {
    raceSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, raceSvg);
    txt(raceSvg, X1, 16, 'finish', 12, '#5e6b5a');
    LANES.forEach((lane) => {
      el('rect', { x: X0 - 6, y: lane.y - 20, width: X1 - X0 + 12, height: 40, rx: 10, fill: lane.fill, stroke: '#d8d0c2' }, raceSvg);
      txt(raceSvg, 12, lane.y - 2, lane.name, 15, lane.col, 'start');
      txt(raceSvg, 12, lane.y + 14, lane.n.toFixed(2), 12, '#5e6b5a', 'start');
      const frac = Math.min(1, (t * 1.5) / lane.n);
      const x = X0 + (X1 - X0) * frac;
      el('line', { x1: X0, y1: lane.y, x2: x, y2: lane.y, stroke: '#f6c453', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.6 }, raceSvg);
      el('circle', { cx: x, cy: lane.y, r: 12, fill: '#f6c453', opacity: 0.4 }, raceSvg);
      el('circle', { cx: x, cy: lane.y, r: 7, fill: '#f2a33a' }, raceSvg);
    });
    dashed(raceSvg, X1, 22, X1, 180, '#22301F', 2);
    // where the others were when air finished
    if (t * 1.5 >= 1) {
      LANES.slice(1).forEach((lane) => {
        const x = X0 + (X1 - X0) / lane.n;
        el('line', { x1: x, y1: lane.y - 18, x2: x, y2: lane.y + 18, stroke: '#c1552a', 'stroke-width': 2.5 }, raceSvg);
        txt(raceSvg, x - 6, lane.y + 5, `${Math.round(100 / lane.n)}%`, 12, '#c1552a', 'end');
      });
    }
  }
  function raceIntro() {
    say('race-readout', 'Three beams of light start together. Each lane is the same length. Press Race!');
  }
  document.getElementById('race-go').addEventListener('click', () => {
    if (raceBusy) return;
    if (raceDone) { say('race-readout', 'Race over! Press Start over to race again.'); return; }
    raceBusy = true;
    say('race-readout', 'And they\'re off! (This is super slow motion. Real light would cross this screen in less than a billionth of a second.)');
    tween(3600, drawRace, () => {
      raceBusy = false;
      raceDone = true;
      say('race-readout', 'Air wins! When the air beam finished, the water beam was only 75% of the way there, and the glass beam 67%. The bigger the refractive index, the slower the light.');
    });
  });
  document.getElementById('race-reset').addEventListener('click', () => {
    if (raceBusy) return;
    raceDone = false;
    drawRace(0);
    raceIntro();
  });
  drawRace(0);
  raceIntro();

  /* ---------- Step 11: your code, as a picture ---------- */
  const runSvg = document.getElementById('run-svg');
  const runScene = document.getElementById('run-scene');
  function drawRun(v) {
    runSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#e6f1f8' }, runSvg);
    const surf = 42, bottom = 180;
    el('rect', { x: 60, y: surf, width: 360, height: bottom - surf, fill: '#9fc3e0' }, runSvg);
    el('line', { x1: 60, y1: surf, x2: 420, y2: surf, stroke: '#4f8fbf', 'stroke-width': 2.5 }, runSvg);
    eye(runSvg, 200, 18, 40);
    if (!v) {
      txt(runSvg, 240, 116, 'Press Run to drop in the coin', 15, '#2c5580');
      return;
    }
    const deepest = Math.max(v.actual_depth, v.apparent_depth) * 1.2;
    const maxD = deepest <= 30 ? 30 : deepest <= 60 ? 60 : Math.ceil(deepest / 50) * 50;   // the pool's depth on the ruler
    const px = (bottom - 4 - surf) / maxD;
    const yReal = surf + v.actual_depth * px;
    const yLook = surf + v.apparent_depth * px;
    // a depth ruler on the left
    el('line', { x1: 40, y1: surf, x2: 40, y2: bottom - 4, stroke: '#22301F', 'stroke-width': 2 }, runSvg);
    txt(runSvg, 34, surf + 4, '0', 12, '#22301F', 'end');
    [[yReal, `${round2(v.actual_depth)}`, '#a8761f'], [yLook, `${round2(v.apparent_depth)}`, '#c1552a']].forEach(([y, s, c]) => {
      el('line', { x1: 34, y1: y, x2: 46, y2: y, stroke: c, 'stroke-width': 2.5 }, runSvg);
    });
    txt(runSvg, 34, bottom - 4 - 0, `${maxD}`, 12, '#22301F', 'end');
    txt(runSvg, 50, 188, 'cm', 11, '#22301F');
    // the line of sight, the ghost coin and the real coin
    dashed(runSvg, 200, 32, 200, yLook - 6, '#c1552a', 2);
    el('ellipse', { cx: 200, cy: yLook, rx: 18, ry: 6, fill: '#e3a83b', opacity: 0.45, stroke: '#c1552a', 'stroke-width': 2, 'stroke-dasharray': '4 3' }, runSvg);
    el('ellipse', { cx: 200, cy: yReal, rx: 18, ry: 6, fill: '#e3a83b', stroke: '#a8761f', 'stroke-width': 2 }, runSvg);
    const close = Math.abs(yReal - yLook) < 22;
    txt(runSvg, 228, yLook + (close && yLook < yReal ? -4 : 5), `looks ${round2(v.apparent_depth)} cm deep`, 13, '#c1552a', 'start');
    txt(runSvg, 228, yReal + (close && yLook < yReal ? 14 : 5), `really ${round2(v.actual_depth)} cm deep`, 13, '#7a5738', 'start');
  }
  drawRun(null);
  document.getElementById('run-code-btn').addEventListener('click', () => {
    const v = runModel(document.getElementById('mission-code').value);
    const readout = document.getElementById('run-readout');
    if (typeof v.actual_depth !== 'number' || typeof v.apparent_depth !== 'number' || v.actual_depth < 0) {
      readout.textContent = 'The picture needs numbers in actual_depth and apparent_depth. Check those lines.';
      return;
    }
    drawRun(v);
    const gap = round2(v.actual_depth - v.apparent_depth);
    readout.textContent = gap > 0
      ? `The coin is really ${round2(v.actual_depth)} cm deep, but it looks only ${round2(v.apparent_depth)} cm deep: ${gap} cm closer than it is.`
      : `The coin is ${round2(v.actual_depth)} cm deep and looks ${round2(v.apparent_depth)} cm deep.`;
    runScene.classList.remove('is-updated');
    void runScene.offsetWidth; // restart the little "updated" flash
    runScene.classList.add('is-updated');
  });
})();
