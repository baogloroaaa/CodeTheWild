/* Mission 5: soap and the water dome on a penny.
   Loads BEFORE mission-engine.js (at the end of the page, so the HTML already exists).
   1. window.MISSION_CHALLENGES: the coding challenges (Step 13).
   2. The data table (Step 3), saved in this browser so the later steps can use it.
   3. Pictures and models: results bars (Step 4), molecule pulls (Step 6),
      drop-by-drop penny (Step 7), washing a greasy shirt (Step 9),
      membrane molecules lining up and soap breaking them (Step 10),
      evening out an average (Step 11), and "Your code, as a picture" (Step 13). */

const MODEL_CODE = document.getElementById('mission-code').value;

function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
function runOutput(code) {
  try { return window.CTW_runPython(code).output; } catch (error) { return ''; }
}

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: A fourth trial',
    prompt: 'The sample group did a 4th plain-water trial, and the penny held 25 drops. Add 25 to plain_total, and change plain_average so it divides by 4. Predict first: will the average go up, go down, or stay the same?',
    hint: 'Two changes: plain_total = 24 + 27 + 24 + 25, and plain_average = plain_total / 4 (there are 4 trials now).',
    solution: MODEL_CODE
      .replace('plain_total = 24 + 27 + 24', 'plain_total = 24 + 27 + 24 + 25')
      .replace('plain_average = plain_total / 3', 'plain_average = plain_total / 4'),
    validate(code) {
      const v = runModel(code);
      return v.plain_total === 100 && v.plain_average === 25;
    },
    successMessage: 'The average stayed at 25: the new trial matched it. Press Run to see the picture.',
  },
  {
    title: 'Challenge 2 of 3: A new group\'s soapy water',
    prompt: 'Another group\'s soapy-water trials held 14, 16 and 15 drops. Put their numbers into soapy_total. Predict first: will the gap between the two liquids get bigger or smaller?',
    hint: 'Change the second line to: soapy_total = 14 + 16 + 15. Keep dividing by 3.',
    solution: MODEL_CODE.replace('soapy_total = 15 + 18 + 15', 'soapy_total = 14 + 16 + 15'),
    validate(code) {
      const v = runModel(code);
      return v.soapy_total === 45 && v.soapy_average === 15;
    },
    successMessage: 'Their soapy average is 15. Press Run: is the soapy water lower in the picture now?',
  },
  {
    title: 'Challenge 3 of 3 (bonus): Let the code decide',
    prompt: 'Make the program tell you which liquid won. At the bottom, add an if / else: if plain_average is bigger than soapy_average, print "Plain water held more drops." Otherwise, print "Soapy water held more drops."',
    hint: 'Add these lines at the bottom. Indent the print lines with 4 spaces:\nif plain_average > soapy_average:\n    print("Plain water held more drops.")\nelse:\n    print("Soapy water held more drops.")',
    solution: `${MODEL_CODE}\n\nif plain_average > soapy_average:\n    print("Plain water held more drops.")\nelse:\n    print("Soapy water held more drops.")`,
    validate(code) {
      if (!/^\s*if\s+.*(plain_average|soapy_average).*:\s*$/m.test(code) || !/^\s*else\s*:\s*$/m.test(code)) return false;
      // The message must really depend on the numbers: make plain water win, then lose, and it should change.
      const last = (total) => runOutput(code.replace(/^(\s*plain_total\s*=\s*).*$/m, `$1${total}`)).trim().split('\n').pop();
      const plainWins = last(1000);
      const plainLoses = last(0);
      return Boolean(plainWins) && plainWins !== plainLoses && /plain/i.test(plainWins) && /soap/i.test(plainLoses);
    },
    successMessage: 'Now the computer decides for you! Try your own counts with it.',
  },
];

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = window.CTW_ANIM_SPEED || 1.25;
  const PLAIN = { fill: '#a9d6f2', stroke: '#4f8fbf', name: 'plain water' };
  const SOAPY = { fill: '#c9c4f0', stroke: '#7b72c9', name: 'soapy water' };
  const SAMPLE = { plain: [24, 27, 24], soapy: [15, 18, 15] };

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.appendChild(node);
    return node;
  }
  function txt(parent, x, y, s, size, fill, anchor) {
    const t = el('text', { x, y, 'font-size': size || 14, fill: fill || '#22301F', 'text-anchor': anchor || 'middle', 'font-family': "'Baloo 2', sans-serif", 'font-weight': 800 }, parent);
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
  const ease = (t) => 1 - (1 - t) * (1 - t);

  /* A penny seen from the side, with a dome of water h tall and w wide on top. */
  function domePath(cx, y, w, h) {
    const hw = w / 2 + 1;
    const k = y - 1.33 * h;
    return `M${cx - hw},${y} C${cx - hw},${k} ${cx + hw},${k} ${cx + hw},${y} Z`;
  }
  function drawPenny(svg, cx, y, w) {
    el('rect', { x: cx - w / 2, y, width: w, height: 12, rx: 4, fill: '#c27c45', stroke: '#7a4a24', 'stroke-width': 2.5 }, svg);
  }
  function drawTable(svg, y) {
    el('rect', { x: 0, y, width: 440, height: 190 - y, fill: '#efe3cf' }, svg);
    el('line', { x1: 0, y1: y, x2: 440, y2: y, stroke: '#d8c4a4', 'stroke-width': 3 }, svg);
  }

  /* ---------- Step 3: the data table, kept in this browser ---------- */
  const KEY = 'ctw-mission5-data';
  const inputs = { plain: [1, 2, 3].map((i) => document.getElementById(`t-plain-${i}`)), soapy: [1, 2, 3].map((i) => document.getElementById(`t-soapy-${i}`)) };
  const shapes = ['plain', 'soapy'].map((k) => document.getElementById(`shape-${k}`));
  const listeners = [];
  const onData = (fn) => listeners.push(fn);

  function readCounts(key) {
    const vals = inputs[key].map((inp) => (inp.value.trim() === '' ? NaN : Math.round(Number(inp.value))));
    return vals.every((n) => Number.isFinite(n) && n >= 0) ? vals : null;
  }
  /* Which numbers the pictures use: the student's whole table, or the sample data. */
  function currentData() {
    const plain = readCounts('plain');
    const soapy = readCounts('soapy');
    if (plain && soapy) return { plain, soapy, mine: true };
    return { plain: SAMPLE.plain, soapy: SAMPLE.soapy, mine: false };
  }
  function save() {
    const data = {};
    Object.entries(inputs).forEach(([k, list]) => { data[k] = list.map((i) => i.value); });
    data.shapes = shapes.map((s) => s.value);
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: fine */ }
    listeners.forEach((fn) => fn());
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      Object.entries(inputs).forEach(([k, list]) => list.forEach((inp, i) => { inp.value = (saved[k] || [])[i] || ''; }));
      (saved.shapes || []).forEach((v, i) => { shapes[i].value = v || ''; });
    }
  } catch (e) { /* ignore a broken save */ }
  [...inputs.plain, ...inputs.soapy, ...shapes].forEach((inp) => {
    inp.addEventListener('input', save);
    inp.addEventListener('change', save);
  });
  document.getElementById('fill-sample').addEventListener('click', () => {
    ['plain', 'soapy'].forEach((k) => inputs[k].forEach((inp, i) => { inp.value = SAMPLE[k][i]; }));
    shapes[0].value = 'Tall dome';
    shapes[1].value = 'Flat puddle';
    document.getElementById('table-note').textContent = 'Sample data added. You can still change any number.';
    save();
  });

  /* ---------- Step 4: six bars from the table ---------- */
  const resultsSvg = document.getElementById('results-svg');
  function drawResults() {
    const d = currentData();
    resultsSvg.replaceChildren();
    const base = 160;
    const max = Math.max(30, ...d.plain, ...d.soapy);
    const scale = 120 / max;
    el('line', { x1: 20, y1: base, x2: 420, y2: base, stroke: '#7a5738', 'stroke-width': 2 }, resultsSvg);
    [['plain', PLAIN, 40], ['soapy', SOAPY, 240]].forEach(([key, look, x0]) => {
      d[key].forEach((n, i) => {
        const x = x0 + i * 58;
        const h = Math.max(2, n * scale);
        el('rect', { x, y: base - h, width: 44, height: h, rx: 5, fill: look.fill, stroke: look.stroke, 'stroke-width': 2 }, resultsSvg);
        txt(resultsSvg, x + 22, base - h - 6, String(n), 14, look.stroke);
      });
      txt(resultsSvg, x0 + 80, 182, key === 'plain' ? 'Plain water' : 'Soapy water', 14, look.stroke);
    });
    document.getElementById('results-readout').textContent = d.mine
      ? 'These are your counts. Taller bar = more drops held.'
      : 'These are sample counts. Fill in all six boxes in Step 3 to see your own.';
  }
  drawResults();
  onData(drawResults);

  /* ---------- Step 6: which way the neighbors pull ---------- */
  const pullSvg = document.getElementById('pull-svg');
  let pullWhere = 'inside';
  function drawPull() {
    pullSvg.replaceChildren();
    const defs = el('defs', {}, pullSvg);
    const marker = el('marker', { id: 'pull-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 Z', fill: '#c1552a' }, marker);
    txt(pullSvg, 30, 30, 'air', 15, '#7a8a99', 'start');
    el('rect', { x: 20, y: 48, width: 400, height: 142, fill: '#d8ecf8' }, pullSvg);
    el('line', { x1: 20, y1: 48, x2: 420, y2: 48, stroke: '#2c5580', 'stroke-width': 3 }, pullSvg);
    txt(pullSvg, 410, 40, 'surface', 13, '#2c5580', 'end');
    const cols = [70, 145, 220, 295, 370];
    const rows = [70, 120, 170];
    const target = pullWhere === 'inside' ? [220, 120] : [220, 70];
    cols.forEach((x) => rows.forEach((y) => {
      const me = x === target[0] && y === target[1];
      if (me) el('circle', { cx: x, cy: y, r: 23, fill: '#fff3c4', stroke: '#e2a33a', 'stroke-width': 3 }, pullSvg);
      el('use', { href: '#art-h2o', x: x - 17, y: y - 17, width: 34, height: 34 }, pullSvg);
    }));
    let n = 0;
    cols.forEach((x) => rows.forEach((y) => {
      const dx = x - target[0];
      const dy = y - target[1];
      if ((dx === 0 && dy === 0) || Math.abs(dx) > 75 || Math.abs(dy) > 50) return;
      n += 1;
      const len = Math.hypot(dx, dy);
      el('line', {
        x1: target[0] + (dx / len) * 26, y1: target[1] + (dy / len) * 26,
        x2: target[0] + (dx / len) * (len - 24), y2: target[1] + (dy / len) * (len - 24),
        stroke: '#c1552a', 'stroke-width': 3.5, 'marker-end': 'url(#pull-arrow)',
      }, pullSvg);
    }));
    if (pullWhere === 'surface') txt(pullSvg, 220, 28, 'no water above = no pull up', 14, '#c1552a');
    document.getElementById('pull-readout').textContent = pullWhere === 'inside'
      ? `Inside: ${n} neighbors pull it in every direction, so the pulls balance out.`
      : `At the surface: only ${n} neighbors, all beside or below it. It gets pulled into the drop.`;
  }
  [['inside', 'pull-inside'], ['surface', 'pull-surface']].forEach(([where, id]) => {
    document.getElementById(id).addEventListener('click', () => {
      pullWhere = where;
      document.getElementById('pull-inside').setAttribute('aria-pressed', String(where === 'inside'));
      document.getElementById('pull-surface').setAttribute('aria-pressed', String(where === 'surface'));
      drawPull();
    });
  });
  drawPull();

  /* ---------- Step 7: drop-by-drop penny ---------- */
  const LIQUIDS = {
    plain: { ...PLAIN, spreadAt: 8, holds: 25, tallest: 58 },
    soapy: { ...SOAPY, spreadAt: 5, holds: 16, tallest: 18 },
  };
  const dropSvg = document.getElementById('drop-svg');
  const dropReadout = document.getElementById('drop-readout');
  const drop = { liquid: 'plain', count: 0, spilled: false, busy: false };
  const PCX = 220, PY = 150, PW = 200;

  function shapeFor(liq, n) {
    if (n <= 0) return { w: 0, h: 0 };
    if (n < liq.spreadAt) return { w: 40 + (PW - 40) * (n / liq.spreadAt), h: 3 + 5 * (n / liq.spreadAt) };
    return { w: PW, h: 8 + (liq.tallest - 8) * ((n - liq.spreadAt) / (liq.holds - liq.spreadAt)) };
  }
  let water, fallingDrop, spillGroup, counter, status;
  function buildDrop() {
    dropSvg.replaceChildren();
    drawTable(dropSvg, 162);
    el('use', { href: '#art-dropper', x: PCX - 13, y: 6, width: 26, height: 78 }, dropSvg);
    fallingDrop = el('path', { d: 'M0,-9 C3,-3 6,0 6,4 A6,6 0 0,1 -6,4 C-6,0 -3,-3 0,-9 Z', opacity: 0 }, dropSvg);
    spillGroup = el('g', { opacity: 0 }, dropSvg);
    drawPenny(dropSvg, PCX, PY, PW);
    water = el('path', { d: '', 'stroke-width': 2.5, opacity: 0.92 }, dropSvg);
    counter = txt(dropSvg, 16, 28, '', 16, '#22301F', 'start');
    status = txt(dropSvg, 424, 28, '', 18, '#c1552a', 'end');
  }
  function paintDrop() {
    const liq = LIQUIDS[drop.liquid];
    const held = drop.spilled ? liq.holds : drop.count;
    const s = shapeFor(liq, held);
    const h = drop.spilled ? s.h * 0.75 : s.h;
    water.setAttribute('d', held > 0 ? domePath(PCX, PY, s.w, h) : '');
    water.setAttribute('fill', liq.fill);
    water.setAttribute('stroke', liq.stroke);
    fallingDrop.setAttribute('fill', liq.fill);
    fallingDrop.setAttribute('stroke', liq.stroke);
    spillGroup.replaceChildren();
    if (drop.spilled) {
      [[PCX - PW / 2 - 2, -1], [PCX + PW / 2 + 2, 1]].forEach(([x, side]) => {
        el('path', { d: `M${x},${PY + 2} Q${x + side * 6},${PY + 8} ${x + side * 4},${PY + 14}`, stroke: liq.stroke, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, spillGroup);
        el('ellipse', { cx: x + side * 22, cy: 166, rx: 28, ry: 4.5, fill: liq.fill, stroke: liq.stroke, 'stroke-width': 1.5 }, spillGroup);
      });
      spillGroup.setAttribute('opacity', 1);
    } else {
      spillGroup.setAttribute('opacity', 0);
    }
    counter.textContent = `Drops held: ${held}`;
    status.textContent = drop.spilled ? 'Spilled!' : '';
    let msg;
    if (drop.spilled) {
      msg = `Drop ${liq.holds + 1} spilled over the edge, so the penny held ${liq.holds} drops of ${liq.name}.`;
      msg += drop.liquid === 'plain' ? ' Now try soapy water.' : ' That\'s fewer than plain water, and the dome was much flatter.';
    } else if (held === 0) {
      msg = `Add drops of ${liq.name} to the penny.`;
    } else if (held < liq.spreadAt) {
      msg = `${held} ${held === 1 ? 'drop' : 'drops'}: the water is spreading across the penny.`;
    } else {
      msg = drop.liquid === 'plain'
        ? `${held} drops and still holding. Surface tension keeps the dome rising above the edge.`
        : `${held} drops. The soapy water stays low and flat.`;
    }
    dropReadout.textContent = msg;
  }
  function addDrops(k) {
    if (drop.busy) return;
    if (drop.spilled) { dropReadout.textContent = 'It already spilled! Press Start over, or pick the other liquid.'; return; }
    drop.busy = true;
    const liq = LIQUIDS[drop.liquid];
    let left = k;
    function one() {
      const s = shapeFor(liq, drop.count);
      const landY = PY - s.h - 4;
      fallingDrop.setAttribute('opacity', 1);
      tween(k > 1 ? 160 : 320, (t) => {
        fallingDrop.setAttribute('transform', `translate(${PCX} ${86 + (landY - 86) * t * t})`);
      }, () => {
        fallingDrop.setAttribute('opacity', 0);
        if (drop.count + 1 > liq.holds) drop.spilled = true; else drop.count += 1;
        paintDrop();
        left -= 1;
        if (left > 0 && !drop.spilled) one(); else drop.busy = false;
      });
    }
    one();
  }
  function setLiquid(key) {
    drop.liquid = key;
    drop.count = 0;
    drop.spilled = false;
    document.getElementById('liquid-plain').setAttribute('aria-pressed', String(key === 'plain'));
    document.getElementById('liquid-soapy').setAttribute('aria-pressed', String(key === 'soapy'));
    paintDrop();
  }
  buildDrop();
  document.getElementById('liquid-plain').addEventListener('click', () => { if (!drop.busy) setLiquid('plain'); });
  document.getElementById('liquid-soapy').addEventListener('click', () => { if (!drop.busy) setLiquid('soapy'); });
  document.getElementById('add-1').addEventListener('click', () => addDrops(1));
  document.getElementById('add-5').addEventListener('click', () => addDrops(5));
  document.getElementById('drop-reset').addEventListener('click', () => { if (!drop.busy) setLiquid(drop.liquid); });
  setLiquid('plain');

  /* ---------- Step 9: washing a greasy shirt, with or without soap ---------- */
  const washSvg = document.getElementById('wash-svg');
  const wash = { soap: false, rinsed: false, busy: false };
  const OIL_D = 'M150,146 C146,130 182,122 206,129 C228,117 274,122 288,135 C302,148 268,153 232,151 C196,155 154,155 150,146 Z';
  function soapMol(parent, x, y, towardX, towardY, sc) {
    const ang = (Math.atan2(towardY - y, towardX - x) * 180) / Math.PI - 90;
    const g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${sc})` }, parent);
    el('use', { href: '#art-soapmol', x: -15, y: -11, width: 30, height: 64 }, g);
  }
  function grease(parent, cx, cy, n) {
    el('circle', { cx, cy, r: 11, fill: '#e8c35a', stroke: '#b8902c', 'stroke-width': 2 }, parent);
    for (let i = 0; i < n; i += 1) {
      const a = (2 * Math.PI * i) / n;
      soapMol(parent, cx + 26 * Math.cos(a), cy + 26 * Math.sin(a), cx, cy, 0.36);
    }
  }
  function drawWash() {
    washSvg.replaceChildren();
    // Shirt fabric, up close: woven threads
    el('rect', { x: 20, y: 150, width: 400, height: 30, rx: 8, fill: '#9DB8D3', stroke: '#4f6f8f', 'stroke-width': 2 }, washSvg);
    for (let x = 30; x < 414; x += 14) el('line', { x1: x, y1: 154, x2: x, y2: 176, stroke: '#bcd0e3', 'stroke-width': 4, 'stroke-linecap': 'round' }, washSvg);
    [160, 170].forEach((y) => el('line', { x1: 26, y1: y, x2: 414, y2: y, stroke: '#7f9cba', 'stroke-width': 2.5, 'stroke-dasharray': '7 7' }, washSvg));
    txt(washSvg, 414, 14, 'shirt fabric, up close', 12, '#4f6f8f', 'end');
    const layer = el('g', {}, washSvg);
    if (wash.rinsed && wash.soap) {
      txt(washSvg, 220, 60, 'Clean!', 26, '#3f7a43');
    } else if (wash.soap) {
      [[190, 112], [235, 96], [280, 116]].forEach(([x, y]) => grease(layer, x, y, 8));
    } else {
      el('path', { d: OIL_D, fill: '#e8c35a', stroke: '#b8902c', 'stroke-width': 2.5 }, layer);
      txt(layer, 220, 112, 'grease', 15, '#8a6a1c');
    }
    return layer;
  }
  function rinse() {
    if (wash.busy) return;
    wash.busy = true;
    const layer = drawWash();
    const water = el('g', {}, washSvg);
    const drops = [140, 190, 240, 290].map((x) => el('path', { d: 'M0,-9 C3,-3 6,0 6,4 A6,6 0 0,1 -6,4 C-6,0 -3,-3 0,-9 Z', fill: '#a9d6f2', stroke: '#4f8fbf', 'stroke-width': 2, transform: `translate(${x} 10)` }, water));
    tween(700, (t) => {
      drops.forEach((d, i) => d.setAttribute('transform', `translate(${140 + i * 50 + t * 150} ${10 + t * 120})`));
      if (wash.soap) layer.setAttribute('transform', `translate(${t * t * 260} 0)`);
      layer.setAttribute('opacity', wash.soap ? 1 - t : 1);
    }, () => {
      water.remove();
      wash.rinsed = true;
      wash.busy = false;
      drawWash();
      document.getElementById('wash-readout').textContent = wash.soap
        ? 'Clean shirt! The soap tails grabbed the grease and wrapped it into tiny balls. Their heads like water, so the rinse carried them away.'
        : 'The water slid right over the grease. Oil and water don\'t mix, so the grease is still there. Try adding soap.';
    });
  }
  function setSoap(on) {
    wash.soap = on;
    wash.rinsed = false;
    document.getElementById('wash-soap').setAttribute('aria-pressed', String(on));
    drawWash();
    document.getElementById('wash-readout').textContent = on
      ? 'Soap added and scrubbed: the tails dug into the grease and broke it into tiny balls. Now rinse.'
      : 'A greasy stain on a shirt. Try rinsing it with plain water first.';
  }
  document.getElementById('wash-soap').addEventListener('click', () => { if (!wash.busy) setSoap(!wash.soap); });
  document.getElementById('wash-rinse').addEventListener('click', rinse);
  document.getElementById('wash-reset').addEventListener('click', () => { if (!wash.busy) setSoap(false); });
  setSoap(false);

  /* ---------- Step 10: membrane molecules line up in water, then soap breaks them apart ---------- */
  const memSvg = document.getElementById('membrane-svg');
  if (memSvg) {
    const COLS = 15;
    const MID = 100;
    const SC = 0.42;
    // The membrane: two rows, heads out, tails touching in the middle.
    const layer = [];
    for (let i = 0; i < COLS; i += 1) {
      const x = 52 + i * 24;
      layer.push({ x, y: MID - 22, ang: 0 });     // top row: head up, tails down
      layer.push({ x, y: MID + 22, ang: 180 });   // bottom row: head down, tails up
    }
    const SOAP_N = 10;
    // Soap breaks the membrane into small balls: heads out, tails in.
    const BALLS = [[78, 62], [176, 126], [266, 60], [356, 128]];
    const ballSpots = [];
    const total = layer.length + SOAP_N;
    for (let k = 0; k < total; k += 1) {
      const b = BALLS[k % BALLS.length];
      const slot = Math.floor(k / BALLS.length);
      const perBall = Math.ceil(total / BALLS.length);
      const a = (2 * Math.PI * slot) / perBall;
      const x = b[0] + 26 * Math.cos(a);
      const y = b[1] + 26 * Math.sin(a);
      const ang = (Math.atan2(b[1] - y, b[0] - x) * 180) / Math.PI - 90;  // tail points to the middle of the ball
      ballSpots.push({ x, y, ang });
    }
    let lipids = [];
    let soaps = [];
    let now = [];      // where every molecule is drawn right now (lipids first, then soap)
    let stage = 'mixed';
    let busy = false;
    const rand = () => ({ x: 40 + Math.random() * 360, y: 30 + Math.random() * 140, ang: Math.random() * 360 });
    function place(g, p) { g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.ang.toFixed(1)}) scale(${SC})`); }
    function build() {
      memSvg.replaceChildren();
      el('rect', { x: 0, y: 0, width: 440, height: 190, rx: 12, fill: '#d8ecf8' }, memSvg);
      txt(memSvg, 12, 20, 'water', 13, '#2c5580', 'start');
      txt(memSvg, 12, 182, 'water', 13, '#2c5580', 'start');
      const make = (href) => { const g = el('g', {}, memSvg); el('use', { href, x: -15, y: -11, width: 30, height: 64 }, g); return g; };
      lipids = layer.map(() => make('#art-lipid'));
      soaps = Array.from({ length: SOAP_N }, () => make('#art-soapmol'));
    }
    function draw() {
      lipids.forEach((g, i) => place(g, now[i]));
      soaps.forEach((g, i) => {
        const p = now[lipids.length + i];
        g.setAttribute('opacity', p ? 1 : 0);
        if (p) place(g, p);
      });
    }
    function moveTo(targets, ms, done) {
      const from = now.map((p) => ({ ...p }));
      busy = true;
      tween(ms, (t) => {
        const e = ease(t);
        now = targets.map((tg, i) => {
          const f = from[i] || tg;
          const turn = ((((tg.ang - f.ang) % 360) + 540) % 360) - 180;  // turn the short way round
          return { x: f.x + (tg.x - f.x) * e, y: f.y + (tg.y - f.y) * e, ang: f.ang + turn * e };
        });
        draw();
      }, () => { busy = false; if (done) done(); });
    }
    const say = (s) => { document.getElementById('membrane-readout').textContent = s; };
    function mix() {
      if (busy) return;
      stage = 'mixed';
      now = layer.map(rand);
      draw();
      say('Membrane molecules, all mixed up. What will they do in water?');
    }
    function line_up() {
      if (busy) return;
      if (stage === 'membrane') return;
      if (stage === 'broken') { say('The soap already broke it apart. Press Start over to build a new membrane.'); return; }
      moveTo(layer, 1400, () => {
        stage = 'membrane';
        say('They lined up all by themselves: heads facing the water on both sides, oily tails packed together in the middle. That\'s a membrane! Now try adding soap.');
      });
    }
    function addSoap() {
      if (busy) return;
      if (stage === 'mixed') { say('Build the membrane first: press "Drop them in water".'); return; }
      if (stage === 'broken') { say('The soap already broke it apart. Press Start over to try again.'); return; }
      // 1) soap arrives from above and wedges its tails into the membrane
      now = now.concat(Array.from({ length: SOAP_N }, (_, i) => ({ x: 60 + i * 34, y: -30, ang: 0 })));
      const wedge = layer.concat(Array.from({ length: SOAP_N }, (_, i) => ({ x: 64 + i * 34, y: MID - 30, ang: 0 })));
      say('Soap molecules arrive and wedge their oily tails into the oily middle of the membrane...');
      moveTo(wedge, 1100, () => {
        // 2) the membrane can't hold together: it breaks into small soap-wrapped balls
        moveTo(ballSpots, 1500, () => {
          stage = 'broken';
          say('The membrane broke apart into tiny balls, each wrapped with heads facing the water. A real cell would spill its insides out!');
        });
      });
    }
    build();
    mix();
    document.getElementById('membrane-go').addEventListener('click', line_up);
    document.getElementById('membrane-soap').addEventListener('click', addSoap);
    document.getElementById('membrane-mix').addEventListener('click', mix);
  }

  /* ---------- Step 11: evening out three trials ---------- */
  const avgSvg = document.getElementById('avg-svg');
  const avgState = { liquid: 'plain', even: false, shown: null };
  const AVG_BASE = 160, AVG_X = [70, 160, 250];
  function avgScale(d) { return 120 / Math.max(30, ...d.plain, ...d.soapy); }
  function drawAvg(animate) {
    const d = currentData();
    const vals = d[avgState.liquid];
    const look = avgState.liquid === 'plain' ? PLAIN : SOAPY;
    const total = vals.reduce((a, b) => a + b, 0);
    const avg = Math.round((total / 3) * 100) / 100;
    const scale = avgScale(d);
    const target = avgState.even ? [avg, avg, avg] : vals.slice();
    const from = animate && avgState.shown ? avgState.shown.slice() : target.slice();
    avgSvg.replaceChildren();
    el('line', { x1: 40, y1: AVG_BASE, x2: 330, y2: AVG_BASE, stroke: '#7a5738', 'stroke-width': 2 }, avgSvg);
    const bars = AVG_X.map((x, i) => {
      const r = el('rect', { x, y: AVG_BASE, width: 60, height: 0, rx: 6, fill: look.fill, stroke: look.stroke, 'stroke-width': 2 }, avgSvg);
      const t = txt(avgSvg, x + 30, AVG_BASE, '', 15, look.stroke);
      txt(avgSvg, x + 30, 180, `Trial ${i + 1}`, 13, '#7a5738');
      return { r, t };
    });
    const line = el('line', { x1: 50, x2: 330, stroke: '#c1552a', 'stroke-width': 2.5, 'stroke-dasharray': '7 6', opacity: avgState.even ? 1 : 0 }, avgSvg);
    const lineLabel = txt(avgSvg, 340, 0, `average: ${avg}`, 15, '#c1552a', 'start');
    lineLabel.setAttribute('opacity', avgState.even ? 1 : 0);
    function paint(t) {
      const now = from.map((f, i) => f + (target[i] - f) * ease(t));
      now.forEach((v, i) => {
        const h = Math.max(2, v * scale);
        bars[i].r.setAttribute('y', AVG_BASE - h);
        bars[i].r.setAttribute('height', h);
        bars[i].t.setAttribute('y', AVG_BASE - h - 6);
        bars[i].t.textContent = String(Math.round(v * 100) / 100);
      });
      const ly = AVG_BASE - avg * scale;
      line.setAttribute('y1', ly);
      line.setAttribute('y2', ly);
      lineLabel.setAttribute('y', ly + 5);
      avgState.shown = now;
    }
    tween(animate ? 700 : 0, paint);
    const src = d.mine ? 'your' : 'the sample';
    document.getElementById('avg-readout').textContent = avgState.even
      ? `${vals.join(' + ')} = ${total} drops. Shared evenly over 3 trials: ${total} ÷ 3 = ${avg} drops each. That's the average.`
      : `Using ${src} ${look.name} trials: ${vals.join(', ')} drops. Press "Even them out".`;
  }
  function setAvg(changes, animate) {
    Object.assign(avgState, changes);
    document.getElementById('avg-plain').setAttribute('aria-pressed', String(avgState.liquid === 'plain'));
    document.getElementById('avg-soapy').setAttribute('aria-pressed', String(avgState.liquid === 'soapy'));
    const evenBtn = document.getElementById('avg-even');
    evenBtn.setAttribute('aria-pressed', String(avgState.even));
    evenBtn.textContent = avgState.even ? '↩ Show the trials' : '⚖️ Even them out';
    drawAvg(animate);
  }
  document.getElementById('avg-plain').addEventListener('click', () => setAvg({ liquid: 'plain', even: false, shown: null }, false));
  document.getElementById('avg-soapy').addEventListener('click', () => setAvg({ liquid: 'soapy', even: false, shown: null }, false));
  document.getElementById('avg-even').addEventListener('click', () => setAvg({ even: !avgState.even }, true));
  setAvg({}, false);
  onData(() => setAvg({ shown: null }, false));

  /* ---------- Step 13: put the table's counts into the code ---------- */
  const codeBox = document.getElementById('mission-code');
  document.getElementById('use-my-data').addEventListener('click', () => {
    const note = document.getElementById('use-my-data-note');
    const plain = readCounts('plain');
    const soapy = readCounts('soapy');
    if (!plain || !soapy) {
      note.textContent = 'Fill in all six boxes in the Step 3 table first.';
      return;
    }
    let code = codeBox.value;
    code = code.replace(/^(\s*plain_total\s*=\s*).*$/m, `$1${plain.join(' + ')}`);
    code = code.replace(/^(\s*soapy_total\s*=\s*).*$/m, `$1${soapy.join(' + ')}`);
    codeBox.value = code;
    codeBox.dispatchEvent(new Event('input', { bubbles: true }));
    note.textContent = 'Done! Your counts are in the first two lines. Press Run.';
  });

  /* ---------- Step 13: your code, as a picture ---------- */
  const runSvg = document.getElementById('run-svg');
  const runScene = document.getElementById('run-scene');
  function drawRun(plainAvg, soapyAvg) {
    runSvg.replaceChildren();
    drawTable(runSvg, 162);
    const top = Math.max(30, plainAvg || 0, soapyAvg || 0);
    [[110, plainAvg, PLAIN, 'Plain'], [330, soapyAvg, SOAPY, 'Soapy']].forEach(([cx, avg, look, name]) => {
      drawPenny(runSvg, cx, 150, 150);
      if (typeof avg === 'number' && avg > 0) {
        const h = Math.min(80, (avg / top) * 80);
        el('path', { d: domePath(cx, 150, 150, h), fill: look.fill, stroke: look.stroke, 'stroke-width': 2.5, opacity: 0.92 }, runSvg);
        txt(runSvg, cx, 150 - h - 10, `${Math.round(avg * 100) / 100} drops`, 15, look.stroke);
      }
      txt(runSvg, cx, 184, `${name} water average`, 14, '#7a5738');
    });
  }
  drawRun(null, null);
  const runButton = document.getElementById('run-code-btn');
  runButton.addEventListener('click', () => {
    const v = runModel(codeBox.value);
    const readout = document.getElementById('run-readout');
    if (typeof v.plain_average !== 'number' || typeof v.soapy_average !== 'number') {
      readout.textContent = 'The picture needs numbers in plain_average and soapy_average. Check those lines.';
      return;
    }
    drawRun(v.plain_average, v.soapy_average);
    const gap = Math.round(Math.abs(v.plain_average - v.soapy_average) * 100) / 100;
    readout.textContent = v.plain_average === v.soapy_average
      ? 'Both liquids held the same number of drops on average.'
      : `${v.plain_average > v.soapy_average ? 'Plain' : 'Soapy'} water held ${gap} more drops on average.`;
    runScene.classList.remove('is-updated');
    void runScene.offsetWidth; // restart the little "updated" flash
    runScene.classList.add('is-updated');
  });
})();
