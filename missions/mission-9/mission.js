/* Mission 9: why can peeling an orange make it sink?
   Loads BEFORE mission-engine.js (at the end of the page, so the HTML already exists).
   1. window.MISSION_CHALLENGES: the coding challenges (Step 10).
   2. Models: float, peel, float again (Step 3), the 100 mL box (Step 4),
      the measuring cup (Step 6), the force meter (Step 7),
      and "Your code, as a picture" (Step 10). */

const MODEL_CODE = document.getElementById('mission-code').value;

function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
function runOutput(code) {
  try { return window.CTW_runPython(code).output; } catch (error) { return ''; }
}

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: Remove the peel',
    prompt: 'Change the measurements to a peeled orange: mass = 125 and volume = 115. Before you run it, predict: will the density go up or down? Will it float or sink?',
    hint: 'Change the first two lines to:\nmass = 125\nvolume = 115',
    solution: MODEL_CODE.replace('mass = 160', 'mass = 125').replace('volume = 180', 'volume = 115'),
    validate(code) {
      const v = runModel(code);
      return v.mass === 125 && v.volume === 115 && Math.abs(v.density - 125 / 115) < 1e-9;
    },
    successMessage: 'The density went UP to about 1.09. That\'s more than 1, so the peeled orange sinks, even though it\'s lighter!',
  },
  {
    title: 'Challenge 2 of 3: Design something that floats',
    prompt: 'You\'re designing a float with a mass of 200 grams. Set mass = 200, then change the volume until the program says "It floats!". What happens to the density when the volume gets bigger?',
    hint: 'Set mass = 200. For the density to be less than 1, the volume has to be MORE than the mass. Try volume = 250.',
    solution: MODEL_CODE.replace('mass = 160', 'mass = 200').replace('volume = 180', 'volume = 250'),
    validate(code) {
      const v = runModel(code);
      return v.mass === 200 && typeof v.volume === 'number' && v.density < 1 && runOutput(code).includes('It floats!');
    },
    successMessage: 'It floats! When the mass stays the same, a bigger volume means a lower density. That\'s the trick a life jacket uses.',
  },
  {
    title: 'Challenge 3 of 3 (bonus): Exactly 1',
    prompt: 'Something with a density of exactly 1 can hover in the middle of the water. Add an elif so the program prints "It hovers!" when density == 1. Then make the mass and volume the same number to test it.',
    hint: 'Put these two lines between the "if" part and the "else:" line:\nelif density == 1:\n    print("It hovers!")\nThen try mass = 150 and volume = 150.',
    solution: MODEL_CODE.replace('mass = 160', 'mass = 150').replace('volume = 180', 'volume = 150')
      .replace('else:', 'elif density == 1:\n    print("It hovers!")\nelse:'),
    validate(code) {
      const v = runModel(code);
      const out = runOutput(code);
      return /^\s*elif\s+density\s*==\s*1\s*:/m.test(code) && v.density === 1
        && !out.includes('It floats!') && !out.includes('It sinks!') && out.trim().split('\n').length >= 2;
    },
    successMessage: 'It hovers! In real life, it\'s very hard to get a density of exactly 1, so most things drift slowly up or down.',
  },
];

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = window.CTW_ANIM_SPEED || 1.25;
  const FONT = "'Baloo 2', sans-serif";
  const WATER = '#5aaee0';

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
  const easeOut = (t) => 1 - (1 - t) * (1 - t);
  const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const say = (id, s) => { document.getElementById(id).textContent = s; };
  const bg = (svg) => el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, svg);
  const fmt = (n) => String(Math.round(n * 100) / 100);

  function arrow(parent, x1, y1, x2, y2, col, sw) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const hx = x2 - 10 * Math.cos(ang), hy = y2 - 10 * Math.sin(ang);
    const px = -Math.sin(ang) * 6, py = Math.cos(ang) * 6;
    el('line', { x1, y1, x2: hx, y2: hy, stroke: col, 'stroke-width': sw || 3, 'stroke-linecap': 'round' }, parent);
    el('polygon', { points: `${x2},${y2} ${hx + px},${hy + py} ${hx - px},${hy - py}`, fill: col }, parent);
  }
  function orange(parent, cx, cy, r, peeled) {
    if (peeled) {
      el('circle', { cx, cy, r, fill: '#f6c27a', stroke: '#d99a4a', 'stroke-width': 2.5 }, parent);
      for (let k = 0; k < 8; k += 1) {
        const a = (k * Math.PI) / 4;
        el('line', { x1: cx, y1: cy, x2: cx + r * 0.92 * Math.cos(a), y2: cy + r * 0.92 * Math.sin(a), stroke: '#fbe6bf', 'stroke-width': 2 }, parent);
      }
      return;
    }
    el('circle', { cx, cy, r, fill: '#f39a2b', stroke: '#b45f10', 'stroke-width': 3 }, parent);
    for (let k = 0; k < 9; k += 1) {
      const a = k * 2.4;
      el('circle', { cx: cx + Math.cos(a) * r * 0.55, cy: cy + Math.sin(a) * r * 0.5, r: Math.max(1.2, r * 0.05), fill: '#e0861c' }, parent);
    }
    el('path', { d: `M${cx},${cy - r + 2} q${r * 0.35},${-r * 0.35} ${r * 0.6},${-r * 0.1}`, fill: '#5a9a5c', stroke: '#3f7a43', 'stroke-width': 1.5 }, parent);
  }
  function peelPile(parent, x, y) {
    [[-24, 0, 'q14,-16 30,-4'], [-6, 6, 'q18,-12 34,2'], [4, -6, 'q10,-14 26,-8']].forEach(([dx, dy, d]) => {
      const path = `M${x + dx},${y + dy} ${d}`;
      el('path', { d: path, fill: 'none', stroke: '#f39a2b', 'stroke-width': 9, 'stroke-linecap': 'round' }, parent);
      el('path', { d: path, fill: 'none', stroke: '#fff2dc', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, parent);
    });
  }
  /* A clear tank. drawInside() draws what's in it, behind the water tint. */
  function tank(parent, T, drawInside) {
    const bot = T.y + T.h;
    el('rect', { x: T.x, y: T.y, width: T.w, height: T.h, fill: '#f5fafd' }, parent);
    el('rect', { x: T.x, y: T.wt, width: T.w, height: Math.max(0, bot - T.wt), fill: '#cfe8f6' }, parent);
    if (drawInside) drawInside();
    el('rect', { x: T.x, y: T.wt, width: T.w, height: Math.max(0, bot - T.wt), fill: WATER, opacity: 0.14 }, parent);
    el('line', { x1: T.x, y1: T.wt, x2: T.x + T.w, y2: T.wt, stroke: '#4f8fbf', 'stroke-width': 2.5 }, parent);
    el('path', { d: `M${T.x},${T.y} L${T.x},${bot} L${T.x + T.w},${bot} L${T.x + T.w},${T.y}`, fill: 'none', stroke: '#22301F', 'stroke-width': 3, 'stroke-linejoin': 'round' }, parent);
  }
  /* How deep (as a fraction of its height) a floating ball sits, so the water it pushes aside weighs as much as it does. */
  function floatDepth(d) {
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k += 1) {
      const h = (lo + hi) / 2;
      if (h * h * (3 - 2 * h) < d) lo = h; else hi = h;
    }
    return lo;
  }
  const underFraction = (h) => { const c = Math.max(0, Math.min(1, h)); return c * c * (3 - 2 * c); };

  /* ---------- Step 3: float, peel, float again ---------- */
  const oSvg = document.getElementById('orange-svg');
  const OT = { x: 170, y: 30, w: 170, h: 146, wt: 70 };
  const O_BOT = OT.y + OT.h;
  const oState = { peeled: false, inWater: false, busy: false };
  function drawOrangeScene(pos) {
    oSvg.replaceChildren();
    bg(oSvg);
    el('rect', { x: 0, y: 177, width: 440, height: 13, fill: '#e8d2b0' }, oSvg);
    const r = oState.peeled ? 23 : 27;
    tank(oSvg, OT, () => { if (pos.inTank) orange(oSvg, pos.x, pos.y, r, oState.peeled); });
    if (!pos.inTank) orange(oSvg, pos.x, pos.y, r, oState.peeled);
    if (oState.peeled) { peelPile(oSvg, 398, 168); txt(oSvg, 398, 146, 'the peel', 12, '#7a5738'); }
  }
  const SIDE = () => ({ x: 84, y: 177 - (oState.peeled ? 23 : 27), inTank: false });
  function orangeReset() {
    oState.peeled = false; oState.inWater = false; oState.busy = false;
    drawOrangeScene(SIDE());
    say('orange-readout', 'An orange with its peel, and a tank of water. Press Drop it in.');
  }
  document.getElementById('orange-drop').addEventListener('click', () => {
    if (oState.busy) return;
    if (oState.inWater) { say('orange-readout', 'It\'s already in the water. Press Peel it, or Start over.'); return; }
    oState.busy = true;
    oState.inWater = true;
    const cx = OT.x + OT.w / 2;
    if (!oState.peeled) {
      const r = 27;
      const yEnd = OT.wt - r + 2 * r * floatDepth(0.89);
      tween(1300, (t) => drawOrangeScene({ x: cx, y: 4 + (yEnd - 4) * easeOutBack(t), inTank: true }), () => {
        oState.busy = false;
        say('orange-readout', 'It floats! Most of the orange is under the water, but the top pokes out.');
      });
    } else {
      const r = 23;
      const ySurf = OT.wt, yEnd = O_BOT - r - 2;
      tween(2400, (t) => {
        // falls fast through the air, then slowly sinks through the water
        const y = t < 0.25 ? 4 + (ySurf - 4) * (t / 0.25) : ySurf + (yEnd - ySurf) * easeOut((t - 0.25) / 0.75);
        drawOrangeScene({ x: cx, y, inTank: true });
      }, () => {
        oState.busy = false;
        say('orange-readout', 'It sank to the bottom! The peeled orange is lighter, but it sinks. Strange...');
      });
    }
  });
  document.getElementById('orange-peel').addEventListener('click', () => {
    if (oState.busy) return;
    if (oState.peeled) { say('orange-readout', 'It\'s already peeled! Press Drop it in, or Start over.'); return; }
    oState.peeled = true;
    oState.inWater = false;
    drawOrangeScene(SIDE());
    say('orange-readout', 'You took it out and peeled it. It\'s smaller and lighter now. Press Drop it in!');
  });
  document.getElementById('orange-reset').addEventListener('click', () => { if (!oState.busy) orangeReset(); });
  orangeReset();

  /* ---------- Step 4: the 100 mL box ---------- */
  const bSvg = document.getElementById('box-svg');
  const BT = { x: 300, y: 36, w: 120, h: 140, wt: 86 };
  const B_BOT = BT.y + BT.h;
  const MATS = {
    foam: { mass: 5, name: 'Foam' },
    wood: { mass: 60, name: 'Wood' },
    ice: { mass: 92, name: 'Ice' },
    rock: { mass: 260, name: 'Rock' },
  };
  let bMat = null;
  let bBusy = false;
  function fillBox(x, y, s, mat) {
    const fills = { foam: '#ffffff', wood: '#c89a63', ice: '#d8eef8', rock: '#8a8f96' };
    el('rect', { x, y, width: s, height: s, rx: 3, fill: mat ? fills[mat] : '#ffffff', stroke: '#22301F', 'stroke-width': s > 50 ? 3 : 2 }, bSvg);
    if (!mat) return;
    if (mat === 'foam') {
      for (let k = 0; k < 9; k += 1) el('circle', { cx: x + s * (0.2 + 0.3 * (k % 3)), cy: y + s * (0.2 + 0.3 * Math.floor(k / 3)), r: s * 0.1, fill: 'none', stroke: '#d8d0c2', 'stroke-width': 1.5 }, bSvg);
    } else if (mat === 'wood') {
      for (let k = 1; k < 4; k += 1) el('path', { d: `M${x + 2},${y + (s * k) / 4} q${s / 4},${-s * 0.08} ${s / 2},0 t${s / 2 - 4},0`, fill: 'none', stroke: '#a87a45', 'stroke-width': 1.5 }, bSvg);
    } else if (mat === 'ice') {
      el('path', { d: `M${x + s * 0.2},${y + s * 0.3} l${s * 0.25},${-s * 0.12} M${x + s * 0.55},${y + s * 0.7} l${s * 0.25},${-s * 0.12}`, stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round' }, bSvg);
    } else {
      for (let k = 0; k < 4; k += 1) el('ellipse', { cx: x + s * (0.3 + 0.4 * (k % 2)), cy: y + s * (0.3 + 0.4 * Math.floor(k / 2)), rx: s * 0.15, ry: s * 0.11, fill: '#6f747a' }, bSvg);
    }
  }
  function drawBox(miniTop) {
    bSvg.replaceChildren();
    bg(bSvg);
    txt(bSvg, 85, 26, '100 mL box', 13, '#5e6b5a');
    fillBox(40, 36, 90, bMat);
    el('rect', { x: 30, y: 134, width: 110, height: 6, rx: 3, fill: '#9aa5ad' }, bSvg);
    el('rect', { x: 36, y: 140, width: 98, height: 32, rx: 6, fill: '#5e6b5a' }, bSvg);
    el('rect', { x: 55, y: 146, width: 60, height: 20, rx: 3, fill: '#e6f1f8' }, bSvg);
    txt(bSvg, 85, 161, bMat ? `${MATS[bMat].mass} g` : '0 g', 14);
    if (bMat) {
      const m = MATS[bMat].mass;
      const d = m / 100;
      txt(bSvg, 218, 66, 'density', 14, '#5e6b5a');
      txt(bSvg, 218, 90, `= ${m} g / 100 mL`, 14, '#5e6b5a');
      txt(bSvg, 218, 118, `= ${fmt(d)} g/mL`, 18, d < 1 ? '#2c5580' : '#c1552a');
      txt(bSvg, 218, 144, d < 1 ? 'less than 1: floats' : 'more than 1: sinks', 13, d < 1 ? '#2c5580' : '#c1552a');
    } else {
      txt(bSvg, 218, 100, 'Pick something', 14, '#7a8a99');
      txt(bSvg, 218, 120, 'to fill the box', 14, '#7a8a99');
    }
    tank(bSvg, BT, () => { if (bMat && miniTop !== null) fillBox(BT.x + BT.w / 2 - 17, miniTop, 34, bMat); });
  }
  const BOX_SAY = {
    foam: 'Foam: only 5 g in 100 mL, so its density is 0.05 g/mL. Way less than 1, so it floats high on the water.',
    wood: 'Wood: 60 g in 100 mL, a density of 0.6 g/mL. Less than 1, so it floats, a bit more than halfway up.',
    ice: 'Ice: 92 g in 100 mL, a density of 0.92 g/mL. Just under 1, so it floats with most of it under water, like an iceberg!',
    rock: 'Rock: 260 g in 100 mL, a density of 2.6 g/mL. More than 1, so it sinks to the bottom.',
  };
  Object.keys(MATS).forEach((mat) => {
    document.getElementById(`box-${mat}`).addEventListener('click', () => {
      if (bBusy) return;
      bMat = mat;
      Object.keys(MATS).forEach((k) => document.getElementById(`box-${k}`).setAttribute('aria-pressed', String(k === mat)));
      const d = MATS[mat].mass / 100;
      const s = 34;
      const end = d < 1 ? BT.wt - s * (1 - d) : B_BOT - s - 1;
      bBusy = true;
      tween(d < 1 ? 1100 : 1500, (t) => drawBox(2 + (end - 2) * (d < 1 ? easeOutBack(t) : easeOut(t))), () => { bBusy = false; });
      say('box-readout', BOX_SAY[mat]);
    });
  });
  drawBox(null);
  say('box-readout', 'The box always holds 100 mL. Pick what goes in it.');

  /* ---------- Step 6: the measuring cup ---------- */
  const cSvg = document.getElementById('cup-svg');
  const yOf = (ml) => 176 - (ml - 300) * 0.3;
  let cupState = 'empty';
  let cupBusy = false;
  function drawCup(level, item, itemY) {
    cSvg.replaceChildren();
    bg(cSvg);
    const C = { x: 150, y: 24, w: 130, h: 152, wt: yOf(level) };
    tank(cSvg, C, () => {
      if (item === 'peel') {
        orange(cSvg, 215, itemY, 30, false);
      } else if (item === 'peeled') {
        orange(cSvg, 215, itemY, 26, true);
      }
    });
    if (item === 'peel') el('rect', { x: 211, y: Math.min(itemY - 30, 120) - 70, width: 8, height: 70, rx: 2, fill: '#e3a83b', stroke: '#a87a1e' }, cSvg);
    [400, 500, 600, 700].forEach((ml) => {
      el('line', { x1: 150, y1: yOf(ml), x2: 164, y2: yOf(ml), stroke: '#5e6b5a', 'stroke-width': 2 }, cSvg);
      txt(cSvg, 144, yOf(ml) + 4, `${ml}`, 11, '#5e6b5a', 'end');
    });
    txt(cSvg, 120, 16, 'mL', 11, '#5e6b5a');
    txt(cSvg, 300, 70, 'Start: 500 mL', 14, '#5e6b5a', 'start');
    txt(cSvg, 300, 96, `Now: ${Math.round(level)} mL`, 14, '#2c5580', 'start');
    if (item && Math.round(level) > 500) txt(cSvg, 300, 128, `Volume = ${Math.round(level) - 500} mL`, 16, '#c1552a', 'start');
  }
  function cupGo(item) {
    if (cupBusy) return;
    ['peel', 'peeled'].forEach((k) => document.getElementById(`cup-${k}`).setAttribute('aria-pressed', String(k === item)));
    cupState = item;
    if (!item) { drawCup(500, null, 0); say('cup-readout', 'The cup has 500 mL of water. Put in an orange and watch the level.'); return; }
    const target = item === 'peel' ? 680 : 615;
    const yEnd = item === 'peel' ? yOf(680) + 36 : 176 - 28;
    cupBusy = true;
    tween(1600, (t) => {
      const e = easeOut(t);
      drawCup(500 + (target - 500) * e, item, -20 + (yEnd + 20) * e);
    }, () => {
      cupBusy = false;
      say('cup-readout', item === 'peel'
        ? 'With its peel, the orange makes the water rise from 500 to 680 mL. Its volume is 180 mL. (It floats, so a pencil pushes it just under.)'
        : 'Peeled, the water only rises to 615 mL. Its volume is just 115 mL. The peel took up 65 mL of space!');
    });
  }
  document.getElementById('cup-peel').addEventListener('click', () => cupGo('peel'));
  document.getElementById('cup-peeled').addEventListener('click', () => cupGo('peeled'));
  document.getElementById('cup-empty').addEventListener('click', () => cupGo(null));
  cupGo(null);
  void cupState;

  /* ---------- Step 7: the force meter ---------- */
  const fSvg = document.getElementById('force-svg');
  const FT = { x: 100, y: 30, w: 190, h: 146, wt: 66 };
  const F_BOT = FT.y + FT.h;
  const OBJ = {
    ball: { d: 0.1, r: 26, name: 'beach ball' },
    orange: { d: 0.89, r: 26, name: 'orange with peel' },
    peeled: { d: 1.09, r: 22, name: 'peeled orange' },
    rock: { d: 2.6, r: 18, name: 'rock' },
  };
  const PER = 40; // pixels per "same weight as an equal volume of water"
  let fObj = null;
  let fBusy = false;
  function drawObj(key, cx, cy) {
    const o = OBJ[key];
    if (key === 'ball') {
      el('circle', { cx, cy, r: o.r, fill: '#ffffff', stroke: '#22301F', 'stroke-width': 2.5 }, fSvg);
      el('path', { d: `M${cx},${cy - o.r} A${o.r},${o.r} 0 0 1 ${cx + o.r},${cy} L${cx},${cy} Z`, fill: '#e2703a' }, fSvg);
      el('path', { d: `M${cx},${cy + o.r} A${o.r},${o.r} 0 0 1 ${cx - o.r},${cy} L${cx},${cy} Z`, fill: '#4f8fbf' }, fSvg);
      el('circle', { cx, cy, r: o.r, fill: 'none', stroke: '#22301F', 'stroke-width': 2.5 }, fSvg);
    } else if (key === 'rock') {
      el('path', { d: `M${cx - 18},${cy + 14} L${cx - 22},${cy - 4} L${cx - 6},${cy - 17} L${cx + 14},${cy - 14} L${cx + 22},${cy + 2} L${cx + 12},${cy + 16} Z`, fill: '#8a8f96', stroke: '#22301F', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, fSvg);
    } else {
      orange(fSvg, cx, cy, o.r, key === 'peeled');
    }
  }
  function drawForce(cy) {
    fSvg.replaceChildren();
    bg(fSvg);
    const cx = FT.x + FT.w / 2;
    tank(fSvg, FT, () => { if (fObj) drawObj(fObj, cx, cy); });
    // force meter
    const base = 160;
    el('line', { x1: 318, y1: base, x2: 432, y2: base, stroke: '#5e6b5a', 'stroke-width': 2 }, fSvg);
    txt(fSvg, 375, 18, 'force meter', 13, '#5e6b5a');
    if (fObj) {
      const o = OBJ[fObj];
      const under = underFraction((cy + o.r - FT.wt) / (2 * o.r));
      const g = o.d * PER;
      const b = Math.min(under, 1) * PER;
      el('rect', { x: 330, y: base - g, width: 36, height: Math.max(0, g), rx: 4, fill: '#e2703a' }, fSvg);
      el('rect', { x: 386, y: base - b, width: 36, height: Math.max(0, b), rx: 4, fill: '#4f8fbf' }, fSvg);
      arrow(fSvg, 348, Math.max(30, base - g - 22), 348, Math.max(42, base - g - 4), '#c1552a', 3);
      arrow(fSvg, 404, base - b - 4, 404, base - b - 22, '#2c5580', 3);
    }
    txt(fSvg, 348, 176, 'gravity', 12, '#c1552a');
    txt(fSvg, 404, 176, 'buoyant', 12, '#2c5580');
  }
  const FORCE_SAY = {
    ball: 'The beach ball barely dips in. Only a tiny bit has to go under before the buoyant force matches gravity, so it floats high.',
    orange: 'The orange sinks in until almost all of it is under water. Then the buoyant force matches gravity, and it floats.',
    peeled: 'Even completely under water, the buoyant force is a little smaller than gravity. So the peeled orange slowly sinks.',
    rock: 'Gravity is much bigger than the biggest buoyant force the water can give. The rock sinks fast.',
  };
  Object.keys(OBJ).forEach((key) => {
    document.getElementById(`force-${key}`).addEventListener('click', () => {
      if (fBusy) return;
      fObj = key;
      Object.keys(OBJ).forEach((k) => document.getElementById(`force-${k}`).setAttribute('aria-pressed', String(k === key)));
      const o = OBJ[key];
      const start = FT.wt - o.r - 26;
      const end = o.d < 1 ? FT.wt - o.r + 2 * o.r * floatDepth(o.d) : F_BOT - o.r - 2;
      fBusy = true;
      tween(o.d < 1 ? 1300 : (o.d > 2 ? 1300 : 2400), (t) => drawForce(start + (end - start) * (o.d < 1 ? easeOutBack(t) : easeOut(t))), () => { fBusy = false; });
      say('force-readout', FORCE_SAY[key]);
    });
  });
  drawForce(0);
  say('force-readout', 'Pick an object to drop in. The red bar is gravity pulling down. The blue bar is the buoyant force pushing up.');

  /* ---------- Step 10: your code, as a picture ---------- */
  const runSvg = document.getElementById('run-svg');
  const runScene = document.getElementById('run-scene');
  const RT = { x: 24, y: 30, w: 196, h: 146, wt: 62 };
  const R_BOT = RT.y + RT.h;
  function drawRun(v) {
    runSvg.replaceChildren();
    bg(runSvg);
    if (!v) {
      tank(runSvg, RT);
      txt(runSvg, 330, 100, 'Press Run to see your object', 14, '#7a8a99');
      return;
    }
    const d = v.mass / v.volume;
    const r = Math.max(8, Math.min(56, 4.6 * Math.cbrt(v.volume)));
    let cy;
    if (d < 1) cy = RT.wt - r + 2 * r * floatDepth(d);
    else if (d === 1) cy = Math.min(R_BOT - r - 2, Math.max(RT.wt + r + 2, (RT.wt + R_BOT) / 2));
    else cy = R_BOT - r - 2;
    const cx = RT.x + RT.w / 2;
    tank(runSvg, RT, () => {
      orange(runSvg, cx, cy, r, false);
      if (r >= 20) txt(runSvg, cx, cy + 5, `${fmt(v.mass)} g`, 13, '#22301F');
    });
    // density number line, 0 to 2
    const x0 = 250, x1 = 420, y = 116;
    const X = (dd) => x0 + (x1 - x0) * Math.min(dd, 2) / 2;
    txt(runSvg, 335, 40, 'density (g/mL)', 13, '#5e6b5a');
    el('rect', { x: x0, y: y - 30, width: X(1) - x0, height: 30, fill: '#e6f1f8' }, runSvg);
    el('rect', { x: X(1), y: y - 30, width: x1 - X(1), height: 30, fill: '#fde7e3' }, runSvg);
    txt(runSvg, (x0 + X(1)) / 2, y - 10, 'floats', 12, '#2c5580');
    txt(runSvg, (X(1) + x1) / 2, y - 10, 'sinks', 12, '#c1552a');
    el('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: '#22301F', 'stroke-width': 2.5 }, runSvg);
    [0, 0.5, 1, 1.5, 2].forEach((t) => {
      el('line', { x1: X(t), y1: y, x2: X(t), y2: y + 6, stroke: '#22301F', 'stroke-width': 2 }, runSvg);
      txt(runSvg, X(t), y + 20, String(t), 11, '#5e6b5a');
    });
    el('line', { x1: X(1), y1: y - 34, x2: X(1), y2: y, stroke: '#4f8fbf', 'stroke-width': 2, 'stroke-dasharray': '4 3' }, runSvg);
    txt(runSvg, X(1), y - 38, 'water', 11, '#2c5580');
    const mx = X(d);
    el('polygon', { points: `${mx},${y + 26} ${mx - 8},${y + 40} ${mx + 8},${y + 40}`, fill: '#e2703a' }, runSvg);
    txt(runSvg, Math.max(x0 + 20, Math.min(x1 - 20, mx)), y + 58, d > 2 ? `${fmt(d)} →` : fmt(d), 14, '#22301F');
  }
  drawRun(null);
  document.getElementById('run-code-btn').addEventListener('click', () => {
    const code = document.getElementById('mission-code').value;
    const v = runModel(code);
    const readout = document.getElementById('run-readout');
    if (typeof v.mass !== 'number' || typeof v.volume !== 'number') {
      readout.textContent = 'The picture needs numbers for mass and volume, like mass = 160 and volume = 180. Check the first two lines.';
      return;
    }
    if (v.volume <= 0 || v.mass < 0) {
      readout.textContent = 'The volume has to be more than 0, and the mass can\'t be negative. Real objects always take up some space!';
      return;
    }
    drawRun(v);
    const d = v.mass / v.volume;
    let s = `Density: ${fmt(d)} g/mL. `;
    if (d < 1) s += 'That\'s less than 1, so it floats.';
    else if (d === 1) s += 'That\'s exactly 1, so it hovers in the middle of the water.';
    else s += 'That\'s more than 1, so it sinks.';
    readout.textContent = s;
    runScene.classList.remove('is-updated');
    void runScene.offsetWidth; // restart the little "updated" flash
    runScene.classList.add('is-updated');
  });
  void runOutput;
}());
