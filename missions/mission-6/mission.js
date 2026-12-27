/* Mission 6: could plants have helped prevent the Dust Bowl?
   Loads BEFORE mission-engine.js (at the end of the page, so the HTML already exists).
   1. window.MISSION_CHALLENGES: the coding challenges (Step 11).
   2. Models: virtual runoff trays (Step 3), sand / silt / clay sizes (Step 4),
      wind vs. soil tug-of-war (Step 5), protect-your-field planner (Step 9),
      slake test (Step 7), "Your code, as a picture" (Step 11),
      and the drought simulation graph (Step 12). */

const MODEL_CODE = document.getElementById('mission-code').value;

function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
function runOutput(code) {
  try { return window.CTW_runPython(code).output; } catch (error) { return ''; }
}
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 1e-6;

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: Test another method',
    prompt: 'A different way of protecting the soil let 10 grams wash away instead of 5. Change grass_soil_loss to 10. Predict first: will the erosion reduction go up or down?',
    hint: 'Find the line "grass_soil_loss = 5" and change 5 to 10.',
    solution: MODEL_CODE.replace('grass_soil_loss = 5', 'grass_soil_loss = 10'),
    validate(code) {
      const v = runModel(code);
      return v.bare_soil_loss === 20 && v.grass_soil_loss === 10 && near(v.percent_reduction, 50);
    },
    successMessage: 'Only 50% now: this method saved less soil than the grass did. Press Run to see the cups.',
  },
  {
    title: 'Challenge 2 of 3: Be an environmental scientist',
    prompt: 'A great conservation method would cut erosion by 90%. What value of grass_soil_loss gives a 90% reduction? Try numbers until the program prints 90.',
    hint: '90% of 20 grams is saved, so only 10% is lost. What is 10% of 20? Try a small number for grass_soil_loss.',
    solution: MODEL_CODE.replace('grass_soil_loss = 5', 'grass_soil_loss = 2'),
    validate(code) {
      const v = runModel(code);
      return v.bare_soil_loss === 20 && near(v.percent_reduction, 90);
    },
    successMessage: 'Only 2 grams lost: that\'s a 90% reduction. Press Run and look how clean the grassy cup is!',
  },
  {
    title: 'Challenge 3 of 3 (bonus): Grade the method',
    prompt: 'Make the program judge the method. At the bottom, add an if / else: if percent_reduction is 75 or more, print "Great at protecting soil!" Otherwise, print "Try another method."',
    hint: 'Add these lines at the bottom. Indent the print lines with 4 spaces:\nif percent_reduction >= 75:\n    print("Great at protecting soil!")\nelse:\n    print("Try another method.")',
    solution: `${MODEL_CODE}\n\nif percent_reduction >= 75:\n    print("Great at protecting soil!")\nelse:\n    print("Try another method.")`,
    validate(code) {
      if (!/^\s*if\s+.*percent_reduction.*:\s*$/m.test(code) || !/^\s*else\s*:\s*$/m.test(code)) return false;
      // The message must depend on the numbers: a great method and a weak one should print different things.
      const last = (loss) => runOutput(code.replace(/^(\s*grass_soil_loss\s*=\s*).*$/m, `$1${loss}`)).trim().split('\n').pop();
      const good = last(1);
      const weak = last(15);
      return Boolean(good) && good !== weak;
    },
    successMessage: 'Now the program grades each method for you! Try different numbers for grass_soil_loss.',
  },
];

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = window.CTW_ANIM_SPEED || 1.25;
  const FONT = "'Baloo 2', sans-serif";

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
  function grassTuft(parent, x, y, s) {
    el('use', { href: '#art-grass', x, y: y - 20 * s, width: 26 * s, height: 22 * s }, parent);
  }
  function cup(parent, x, y, w, h) {
    // a clear cup; returns the y of its bottom so liquid can be drawn inside
    el('path', { d: `M${x},${y} L${x + w},${y} L${x + w - 6},${y + h} L${x + 6},${y + h} Z`, fill: '#eef6fb', stroke: '#22301F', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, parent);
    return y + h;
  }
  function cupFill(parent, x, y, w, h, frac, color) {
    // liquid in a cup drawn by cup(): frac 0..1 of its height
    const top = y + h - h * frac;
    const inset = (yy) => 6 * ((yy - y) / h);
    return el('path', { d: `M${x + 2 + inset(top)},${top} L${x + w - 2 - inset(top)},${top} L${x + w - 7},${y + h - 1} L${x + 7},${y + h - 1} Z`, fill: color }, parent);
  }

  /* ---------- Step 3: virtual runoff trays ---------- */
  const traySvg = document.getElementById('tray-svg');
  const TRAYS = [
    { x: 14, grass: false, name: 'Tray A: bare', muddy: '#8a5a33', silt: 0.34, water: 0.62 },
    { x: 228, grass: true, name: 'Tray B: grass', muddy: '#c7b49a', silt: 0.06, water: 0.46 },
  ];
  let trayPoured = false;
  let trayBusy = false;
  function drawTrays(t, phase) {
    traySvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, traySvg);
    TRAYS.forEach((tr) => {
      const x = tr.x;
      el('polygon', { points: `${x},40 ${x + 150},90 ${x + 150},104 ${x},54`, fill: '#e2d3bd', stroke: '#7a5738', 'stroke-width': 2 }, traySvg);
      // bare soil loses some of its top after the pour
      const lost = tr.grass ? 0 : 4 * t;
      el('polygon', { points: `${x + 3},${43 + lost} ${x + 147},${92 + lost / 2} ${x + 147},${100} ${x + 3},${51}`, fill: '#8a5a33' }, traySvg);
      if (tr.grass) for (let i = 0; i < 8; i += 1) grassTuft(traySvg, x + 4 + i * 18, 44 + (i * 18) * 50 / 150, 0.8);
      txt(traySvg, x + 75, 22, tr.name, 14, tr.grass ? '#3f7a43' : '#8f6a3c');
      // the water running down
      if (phase === 'pour') {
        const n = 5;
        for (let k = 0; k < n; k += 1) {
          const f = ((t * 3 + k / n) % 1);
          const wx = x + 10 + f * 140;
          const wy = 36 + (wx - x) * 50 / 150;
          el('ellipse', { cx: wx, cy: wy, rx: 7, ry: 3, fill: tr.grass ? '#9fc3e0' : '#9b7653', opacity: 0.9 }, traySvg);
        }
      }
      // the cup at the low end
      const cx = x + 148, cy = 108, cw = 44, ch = 56;
      cup(traySvg, cx, cy, cw, ch);
      if (t > 0) {
        cupFill(traySvg, cx, cy, cw, ch, tr.water * t, tr.muddy).setAttribute('opacity', 0.85);
        cupFill(traySvg, cx, cy, cw, ch, tr.silt * t, '#5e4630');
      }
      txt(traySvg, cx + cw / 2, 184, 'cup', 12, '#7a8a99');
    });
  }
  function pourTrays() {
    if (trayBusy) return;
    if (trayPoured) { say('tray-readout', 'Already poured! Press Start over to try again.'); return; }
    trayBusy = true;
    say('tray-readout', 'Pouring the same amount of water on both slopes...');
    tween(2400, (t) => drawTrays(t, t < 1 ? 'pour' : 'done'), () => {
      trayBusy = false;
      trayPoured = true;
      say('tray-readout', 'Tray A\'s cup is brown and muddy, with a thick layer of soil at the bottom. Tray B\'s cup is much clearer: the grass held most of its soil in place.');
    });
  }
  document.getElementById('tray-pour').addEventListener('click', pourTrays);
  document.getElementById('tray-reset').addEventListener('click', () => {
    if (trayBusy) return;
    trayPoured = false;
    drawTrays(0, 'still');
    say('tray-readout', 'Two slopes, the same soil, the same water. Only one has grass. Press Pour water.');
  });
  drawTrays(0, 'still');
  say('tray-readout', 'Two slopes, the same soil, the same water. Only one has grass. Press Pour water.');

  /* ---------- Step 4: sand, silt and clay ---------- */
  const sizeSvg = document.getElementById('size-svg');
  const SIZES = {
    sand: { r: 54, x: 100, thing: 'a beach ball', color: '#e8c993', stroke: '#b08a4f',
      text: 'Sand is the biggest. You can feel the gritty grains. Water and air drain through it fast, and its grains are heavy, so wind needs to blow hard to move them.' },
    silt: { r: 7, x: 250, thing: 'a marble', color: '#c9a06a', stroke: '#8f6a3c',
      text: 'Silt is medium-sized and feels smooth, like flour. It\'s light enough that wind and water carry it away easily. Much of the Dust Bowl\'s dust was fine particles like this.' },
    clay: { r: 1.6, x: 370, thing: 'a grain of salt', color: '#7a5738', stroke: '#5e4630',
      text: 'Clay is the tiniest. Its flat bits stick together and hold lots of water, so wet clay is sticky. When it dries out, the dust is very fine.' },
  };
  let sizePick = 'sand';
  function drawSizes() {
    sizeSvg.replaceChildren();
    txt(sizeSvg, 220, 20, 'If a sand grain were as big as a beach ball...', 14, '#4f6f8f');
    Object.entries(SIZES).forEach(([key, s]) => {
      const on = key === sizePick;
      if (on) el('rect', { x: s.x - 70, y: 30, width: 140, height: 158, rx: 14, fill: '#fff3c4', stroke: '#e2a33a', 'stroke-width': 2 }, sizeSvg);
      el('circle', { cx: s.x, cy: 92, r: s.r, fill: s.color, stroke: s.stroke, 'stroke-width': s.r > 4 ? 2.5 : 0.8 }, sizeSvg);
      if (s.r < 10) el('circle', { cx: s.x, cy: 92, r: 18, fill: 'none', stroke: '#c1552a', 'stroke-width': 2, 'stroke-dasharray': '4 4' }, sizeSvg);
      txt(sizeSvg, s.x, 164, key[0].toUpperCase() + key.slice(1), 16, s.stroke);
      txt(sizeSvg, s.x, 181, `= ${s.thing}`, 13, '#22301F');
    });
    say('size-readout', SIZES[sizePick].text);
  }
  ['sand', 'silt', 'clay'].forEach((key) => {
    document.getElementById(`size-${key}`).addEventListener('click', () => {
      sizePick = key;
      ['sand', 'silt', 'clay'].forEach((k) => document.getElementById(`size-${k}`).setAttribute('aria-pressed', String(k === key)));
      drawSizes();
    });
  });
  drawSizes();

  /* ---------- Step 5: wind vs. soil tug-of-war ---------- */
  const windSvg = document.getElementById('wind-svg');
  const slider = document.getElementById('wind-slider');
  const soil = { wet: false, grass: false };
  const GROUND_Y = 132;
  let grains = [];
  let loop = null;
  let blown = 0;
  function holdStrength() { return 2 + (soil.wet ? 3 : 0) + (soil.grass ? 5 : 0); }
  function resetGrains() {
    grains = [];
    for (let i = 0; i < 46; i += 1) grains.push({ x: 20 + i * 9 + (i % 3), y: GROUND_Y - 2 - (i % 2) * 3, vx: 0, vy: 0, flying: false, r: 2.6 + (i % 3) * 0.7 });
  }
  function drawWind() {
    windSvg.replaceChildren();
    const push = Number(slider.value);
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: push > holdStrength() ? '#e9dcc6' : '#e6f1f8' }, windSvg);
    el('rect', { x: 0, y: GROUND_Y, width: 440, height: 190 - GROUND_Y, fill: soil.wet ? '#6e4a2a' : '#c9a06a' }, windSvg);
    if (soil.grass) {
      for (let x = 0; x < 440; x += 16) grassTuft(windSvg, x, GROUND_Y + 2, 0.9);
      for (let x = 10; x < 440; x += 40) el('path', { d: `M${x},${GROUND_Y + 4} q-6,18 2,30 M${x},${GROUND_Y + 16} q10,8 14,20`, stroke: '#e9d8a6', 'stroke-width': 2, fill: 'none' }, windSvg);
    }
    grains.forEach((g) => el('circle', { cx: g.x, cy: g.y, r: g.r, fill: soil.wet ? '#5e4630' : '#a77d4a' }, windSvg));
    // wind arrows: as many as the wind is strong
    for (let i = 0; i < Math.ceil(push / 2); i += 1) {
      const y = 34 + i * 18;
      const len = 40 + push * 9;
      el('path', { d: `M14,${y} q${len / 4},-8 ${len / 2},0 t${len / 2},0`, fill: 'none', stroke: '#7a8a99', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, windSvg);
      el('polygon', { points: `${18 + len},${y} ${8 + len},${y - 6} ${8 + len},${y + 6}`, fill: '#7a8a99' }, windSvg);
    }
    // the tug-of-war meter
    const mx = 250, my = 30;
    txt(windSvg, mx, my, `Wind push: ${push}`, 14, '#4f6f8f', 'start');
    txt(windSvg, mx, my + 20, `Soil hold: ${holdStrength()}`, 14, '#3f7a43', 'start');
    txt(windSvg, mx, my + 42, push > holdStrength() ? 'Push wins: soil blows away!' : 'Hold wins: soil stays put.', 14, push > holdStrength() ? '#c1552a' : '#3f7a43', 'start');
    txt(windSvg, 430, 182, `Soil blown away: ${blown}`, 12, '#22301F', 'end');
  }
  function stepWind() {
    if (windSvg.getClientRects().length === 0) { loop = null; return; }   // step not on screen: pause
    const push = Number(slider.value);
    const blowing = push > holdStrength();
    grains.forEach((g) => {
      if (!g.flying && blowing && Math.random() < 0.02 * (push - holdStrength())) {
        g.flying = true;
        g.vx = 1.2 + push * 0.35 + Math.random();
        g.vy = -(0.6 + Math.random() * 1.2);
      }
      if (g.flying) {
        g.x += g.vx * SPEED;
        g.y += g.vy * SPEED;
        g.vy += 0.02;
        if (g.x > 445 || g.y < -5) {
          blown += 1;
          g.x = -5 - Math.random() * 40;   // a new grain drifts in from upwind, so the strip never runs out
          g.y = GROUND_Y - 2;
          g.flying = false;
        }
      }
    });
    drawWind();
    if (grains.some((g) => g.flying) || blowing) loop = requestAnimationFrame(stepWind);
    else loop = null;
  }
  function windChanged() {
    const push = Number(slider.value);
    const hold = holdStrength();
    const what = `${soil.wet ? 'wet' : 'dry'} soil${soil.grass ? ' with grass on it' : ', bare'}`;
    say('wind-readout', push > hold
      ? `The wind (${push}) is stronger than what holds this ${what} (${hold}). The soil blows away!`
      : `This ${what} holds on with a strength of ${hold}. The wind (${push}) isn't strong enough to move it.`);
    if (reduceMotion) {
      if (push > hold) grains.forEach((g, i) => { if (i % 3 === 0) { g.y = 60 + (i % 5) * 8; g.x = 120 + i * 6; } });
      else resetGrains();
      drawWind();
      return;
    }
    if (!loop) loop = requestAnimationFrame(stepWind);
  }
  slider.addEventListener('input', windChanged);
  [['wind-less', -1], ['wind-more', 1]].forEach(([id, d]) => {
    document.getElementById(id).addEventListener('click', () => {
      slider.value = Math.min(10, Math.max(0, Number(slider.value) + d));
      windChanged();
    });
  });
  [['wet', 'soil-wet'], ['grass', 'soil-grass']].forEach(([key, id]) => {
    document.getElementById(id).addEventListener('click', (e) => {
      soil[key] = !soil[key];
      e.currentTarget.setAttribute('aria-pressed', String(soil[key]));
      windChanged();
    });
  });
  resetGrains();
  drawWind();
  windChanged();

  /* ---------- Step 8: protect your field ---------- */
  const farmSvg = document.getElementById('farm-svg');
  const PRACTICES = { cover: 6, notill: 4, season: 3, trees: 4 };   // grams of soil each one saves (made-up numbers)
  const farm = { cover: false, notill: false, season: false, trees: false };
  function drawFarm() {
    farmSvg.replaceChildren();
    const loss = 20 - Object.keys(farm).reduce((sum, k) => sum + (farm[k] ? PRACTICES[k] : 0), 0);
    const dusty = loss / 20;
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: dusty > 0.5 ? '#d9c3a0' : '#e6f1f8' }, farmSvg);
    el('rect', { x: 0, y: 120, width: 440, height: 70, fill: farm.cover || farm.season ? '#7a5a33' : '#b48a58' }, farmSvg);
    if (!farm.notill) for (let y = 128; y < 190; y += 10) el('line', { x1: 0, y1: y, x2: 440, y2: y, stroke: '#8f6a3c', 'stroke-width': 2 }, farmSvg);
    else for (let x = 8; x < 440; x += 12) el('path', { d: `M${x},${126 + (x % 3) * 18} l-3,-8 M${x + 4},${126 + (x % 3) * 18} l3,-7`, stroke: '#d8c08a', 'stroke-width': 2 }, farmSvg);
    if (farm.cover) for (let x = 60; x < 440; x += 22) grassTuft(farmSvg, x, 124, 0.9);
    if (farm.season) for (let x = 70; x < 440; x += 34) grassTuft(farmSvg, x, 150, 0.7);
    if (farm.trees) for (let i = 0; i < 3; i += 1) el('use', { href: '#art-tree', x: 2 + i * 18, y: 50, width: 40, height: 72 }, farmSvg);
    // wind and the dust it lifts
    const g = el('g', { class: 'anim-drift' }, farmSvg);
    const clouds = Math.round(dusty * 6);
    for (let i = 0; i < clouds; i += 1) {
      const cx = 120 + i * 50, cy = 96 - (i % 2) * 26;
      [[0, 0, 20], [18, -8, 22], [36, 0, 18]].forEach(([dx, dy, r]) => el('circle', { cx: cx + dx, cy: cy + dy, r: r * (0.6 + dusty * 0.6), fill: '#8a6a4a', opacity: 0.75 }, g));
    }
    const windLen = farm.trees ? 40 : 90;
    [36, 58].forEach((y) => {
      el('path', { d: `M${farm.trees ? 70 : 10},${y} q${windLen / 4},-8 ${windLen / 2},0 t${windLen / 2},0`, fill: 'none', stroke: '#7a8a99', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, farmSvg);
    });
    // the dust meter
    el('rect', { x: 290, y: 12, width: 140, height: 16, rx: 8, fill: '#ffffff', stroke: '#b9b1a3' }, farmSvg);
    el('rect', { x: 290, y: 12, width: Math.max(8, 140 * dusty), height: 16, rx: 8, fill: '#a77d4a' }, farmSvg);
    txt(farmSvg, 360, 44, `Soil lost: ${loss} of 20 grams`, 13, '#22301F');
    const saved = Math.round(((20 - loss) / 20) * 100);
    say('farm-readout', loss === 20
      ? 'A bare, plowed field in strong wind: it loses all 20 grams of soil in our made-up test. Turn on some protections!'
      : `Now the field loses ${loss} of 20 grams: that's ${saved}% less erosion.${loss <= 5 ? ' Your field is well protected!' : ''}`);
  }
  Object.keys(farm).forEach((key) => {
    document.getElementById(`farm-${key}`).addEventListener('click', (e) => {
      farm[key] = !farm[key];
      e.currentTarget.setAttribute('aria-pressed', String(farm[key]));
      drawFarm();
    });
  });
  drawFarm();

  /* ---------- Step 11: your code, as a picture ---------- */
  const runSvg = document.getElementById('run-svg');
  const runScene = document.getElementById('run-scene');
  function drawRun(v) {
    runSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, runSvg);
    if (!v) {
      txt(runSvg, 220, 100, 'Press Run to see the soil from each tray', 15, '#7a8a99');
      return;
    }
    const top = Math.max(20, v.bare_soil_loss, v.grass_soil_loss);
    [[40, v.bare_soil_loss, 'Bare tray', '#8f6a3c'], [150, v.grass_soil_loss, 'Grassy tray', '#3f7a43']].forEach(([x, grams, name, col]) => {
      cup(runSvg, x, 40, 70, 100);
      if (grams > 0) cupFill(runSvg, x, 40, 70, 100, Math.min(1, grams / top) * 0.92, '#6e4a2a');
      txt(runSvg, x + 35, 30, `${grams} g`, 15, '#22301F');
      txt(runSvg, x + 35, 162, name, 13, col);
    });
    // percent bar
    const pct = Math.max(0, Math.min(100, v.percent_reduction));
    txt(runSvg, 340, 50, 'Erosion prevented', 14, '#22301F');
    el('rect', { x: 300, y: 60, width: 80, height: 100, rx: 8, fill: '#ffffff', stroke: '#b9b1a3', 'stroke-width': 2 }, runSvg);
    el('rect', { x: 300, y: 60 + 100 - pct, width: 80, height: pct, rx: 8, fill: '#6fa86f' }, runSvg);
    txt(runSvg, 340, 178, `${Math.round(v.percent_reduction * 100) / 100}%`, 18, '#3f7a43');
  }
  drawRun(null);
  document.getElementById('run-code-btn').addEventListener('click', () => {
    const v = runModel(document.getElementById('mission-code').value);
    const readout = document.getElementById('run-readout');
    if (typeof v.bare_soil_loss !== 'number' || typeof v.grass_soil_loss !== 'number' || typeof v.percent_reduction !== 'number') {
      readout.textContent = 'The picture needs numbers in bare_soil_loss, grass_soil_loss and percent_reduction. Check those lines.';
      return;
    }
    drawRun(v);
    const pct = Math.round(v.percent_reduction * 100) / 100;
    readout.textContent = pct >= 75
      ? `The grassy tray lost ${v.grass_soil_loss} g instead of ${v.bare_soil_loss} g: ${pct}% less erosion. Great protection!`
      : `The grassy tray lost ${v.grass_soil_loss} g instead of ${v.bare_soil_loss} g: ${pct}% less erosion.`;
    runScene.classList.remove('is-updated');
    void runScene.offsetWidth; // restart the little "updated" flash
    runScene.classList.add('is-updated');
  });
  /* ---------- Step 7: slake test (drop two dry crumbs into water) ---------- */
  const slakeSvg = document.getElementById('slake-svg');
  // A crumb is a little cluster of grains (fixed offsets so it looks the same every time).
  const CRUMB = [[0, 0, 6], [-9, -4, 5], [8, -6, 5.5], [-5, 8, 5], [7, 7, 5], [-13, 5, 4], [13, 1, 4], [0, -11, 4.5], [-6, -12, 3.5], [10, -13, 3.5], [3, 13, 4], [-11, -9, 3.5], [14, -5, 3]];
  const JARS = [
    { x: 40, name: 'Grassland crumb', col: '#3f7a43', breaks: false },
    { x: 250, name: 'Plowed crumb', col: '#8f6a3c', breaks: true },
  ];
  let slakeDone = false;
  let slakeBusy = false;
  function drawSlake(t) {
    slakeSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, slakeSvg);
    JARS.forEach((j) => {
      const w = 150, top = 58, bottom = 162;
      // water, then cloudiness from loose grains
      el('rect', { x: j.x, y: top + 10, width: w, height: bottom - top - 10, fill: '#cfe8f7' }, slakeSvg);
      const fallT = Math.min(1, t / 0.3);
      const breakT = Math.max(0, (t - 0.3) / 0.7);
      if (j.breaks && breakT > 0) el('rect', { x: j.x, y: top + 10, width: w, height: bottom - top - 10, fill: '#a77d4a', opacity: 0.35 * breakT }, slakeSvg);
      const cx = j.x + w / 2;
      const cy = 30 + fallT * (bottom - 16 - 30);
      CRUMB.forEach(([dx, dy, r], i) => {
        let gx = cx + dx, gy = cy + dy;
        if (j.breaks && breakT > 0) {
          // grains drift apart and settle across the bottom
          const tx = j.x + 14 + ((i * 47) % (w - 28));
          const ty = bottom - 3 - (i % 3) * 4;
          gx += (tx - gx) * breakT;
          gy += (ty - gy) * breakT;
        }
        el('circle', { cx: gx, cy: gy, r, fill: '#a77d4a', stroke: '#5e4630', 'stroke-width': 1 }, slakeSvg);
      });
      if (!j.breaks) {
        // roots and glue keep the crumb together
        el('path', { d: `M${cx - 14},${cy - 6} C${cx - 4},${cy + 6} ${cx + 4},${cy - 10} ${cx + 15},${cy + 2}`, fill: 'none', stroke: '#e9d8a6', 'stroke-width': 2 }, slakeSvg);
        el('path', { d: `M${cx - 10},${cy + 10} C${cx},${cy} ${cx + 6},${cy + 14} ${cx + 13},${cy + 6}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, slakeSvg);
      }
      // the jar
      el('path', { d: `M${j.x},${top} L${j.x},${bottom} Q${j.x},${bottom + 8} ${j.x + 10},${bottom + 8} L${j.x + w - 10},${bottom + 8} Q${j.x + w},${bottom + 8} ${j.x + w},${bottom} L${j.x + w},${top}`, fill: 'none', stroke: '#22301F', 'stroke-width': 2.5 }, slakeSvg);
      txt(slakeSvg, cx, 186, j.name, 14, j.col);
    });
  }
  function slakeIntro() {
    say('slake-readout', 'Two dry crumbs: one from grassland that was never plowed, and one from a plowed field. Press Drop them in.');
  }
  document.getElementById('slake-drop').addEventListener('click', () => {
    if (slakeBusy) return;
    if (slakeDone) { say('slake-readout', 'Already dropped! Press Start over to try again.'); return; }
    slakeBusy = true;
    say('slake-readout', 'Splash! Watch the two crumbs...');
    tween(3200, drawSlake, () => {
      slakeBusy = false;
      slakeDone = true;
      say('slake-readout', 'The grassland crumb held together: roots, fungi threads and glue kept its grains stuck. The plowed crumb fell apart and clouded the water. Loose grains like these are easy for wind and water to carry away.');
    });
  });
  document.getElementById('slake-reset').addEventListener('click', () => {
    if (slakeBusy) return;
    slakeDone = false;
    drawSlake(0);
    slakeIntro();
  });
  drawSlake(0);
  slakeIntro();

  /* ---------- Step 12: the drought simulation, as a bar graph ---------- */
  const simSvg = document.getElementById('sim-svg');
  const simScene = document.getElementById('sim-scene');
  function drawSim(rows, start) {
    simSvg.replaceChildren();
    el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, simSvg);
    if (!rows) {
      txt(simSvg, 220, 100, 'Press Run to draw the graph', 15, '#7a8a99');
      return;
    }
    const base = 158, maxH = 118;
    const top = Math.max(start, ...rows.map((r) => r.soil), 1);
    el('line', { x1: 30, y1: base, x2: 430, y2: base, stroke: '#7a5738', 'stroke-width': 2 }, simSvg);
    const n = rows.length;
    const slot = 400 / n;
    const bw = Math.min(36, slot * 0.7);
    rows.forEach((r, i) => {
      const cx = 30 + slot * (i + 0.5);
      const h = Math.max(0, r.soil) / top * maxH;
      if (h > 0) {
        el('rect', { x: cx - bw / 2, y: base - h, width: bw, height: h, rx: 4, fill: '#8a5a33' }, simSvg);
        el('rect', { x: cx - bw / 2, y: base - h, width: bw, height: Math.min(6, h), rx: 3, fill: '#6fa86f' }, simSvg);
      }
      txt(simSvg, cx, base - h - 6, `${r.soil}`, 13, r.soil <= 0 ? '#c1552a' : '#22301F');
      txt(simSvg, cx, base + 16, `${r.year}`, 12, '#5e6b5a');
    });
    txt(simSvg, 230, 186, 'Year', 13, '#5e6b5a');
    txt(simSvg, 30, 16, 'Topsoil left (cm)', 13, '#5e4630', 'start');
  }
  drawSim(null);
  document.getElementById('sim-run-btn').addEventListener('click', () => {
    const code = document.getElementById('sim-code').value;
    const out = runOutput(code);
    const startMatch = code.match(/^\s*topsoil\s*=\s*(-?\d+(?:\.\d+)?)\s*$/m);
    const start = startMatch ? Number(startMatch[1]) : 30;
    const rows = out.split('\n').map((line) => {
      const nums = line.match(/-?\d+(?:\.\d+)?/g);
      return nums && nums.length >= 2 ? { year: Number(nums[0]), soil: Number(nums[nums.length - 1]) } : null;
    }).filter(Boolean).slice(0, 12);
    const readout = document.getElementById('sim-readout');
    if (!rows.length) {
      drawSim(null);
      readout.textContent = 'The graph needs printed lines like "Year 1 topsoil: 29 cm". Check the print line.';
      return;
    }
    drawSim(rows, start);
    const last = rows[rows.length - 1];
    const goneAt = rows.find((r) => r.soil <= 0);
    if (goneAt) {
      readout.textContent = `The topsoil runs out in year ${goneAt.year}. (A negative number means the model forgot that soil can't go below zero!)`;
    } else {
      readout.textContent = `After ${rows.length} years, ${last.soil} cm of topsoil is left out of ${start} cm.`;
    }
    simScene.classList.remove('is-updated');
    void simScene.offsetWidth;
    simScene.classList.add('is-updated');
  });
})();
