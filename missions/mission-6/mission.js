/* Mission 6: can you see DNA without a microscope?
   Loads BEFORE mission-engine.js (at the end of the page, so the HTML already exists).
   1. window.MISSION_CHALLENGES: the coding challenges (Step 10).
   2. Models: the strawberry bag (Step 3), filter + alcohol cup (Step 4),
      salt and alcohol vs. DNA's charges (Step 6), build the other side of the ladder (Step 7),
      and "Your code, as a picture" (Step 10). */

const MODEL_CODE = document.getElementById('mission-code').value;

function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
function runOutput(code) {
  try { return window.CTW_runPython(code).output; } catch (error) { return ''; }
}
const countOf = (s, b) => String(s).split(b).length - 1;

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: A new sequence',
    prompt: 'Change the sequence to dna = "GGGCCGTA". Before you run it, predict: which base will there be the most of?',
    hint: 'Change the first line to: dna = "GGGCCGTA" (keep the quotes!)',
    solution: MODEL_CODE.replace('dna = "ATGCCGTA"', 'dna = "GGGCCGTA"'),
    validate(code) {
      const v = runModel(code);
      return v.dna === 'GGGCCGTA' && v.guanine === 4 && v.cytosine === 2;
    },
    successMessage: 'G wins with 4! Press Run to see the bars change.',
  },
  {
    title: 'Challenge 2 of 3: Write your own DNA',
    prompt: 'Make up your own DNA sequence that is at least 12 letters long, using only A, T, G and C. Predict the counts, then run it. Do the four counts add up to the length of your sequence?',
    hint: 'Change the first line to something like: dna = "ATTGCAGGCTAC" (only the letters A, T, G and C, inside quotes).',
    solution: MODEL_CODE.replace('dna = "ATGCCGTA"', 'dna = "ATTGCAGGCTACGT"'),
    validate(code) {
      const v = runModel(code);
      if (typeof v.dna !== 'string' || !/^[ATGC]{12,}$/.test(v.dna)) return false;
      return v.adenine === countOf(v.dna, 'A') && v.thymine === countOf(v.dna, 'T') && v.guanine === countOf(v.dna, 'G') && v.cytosine === countOf(v.dna, 'C');
    },
    successMessage: 'Your own DNA! The four counts always add up to the length, because every letter is one of the four bases.',
  },
  {
    title: 'Challenge 3 of 3 (bonus): Count G and C together',
    prompt: 'Scientists often count the G and C bases together. At the bottom, make a variable called gc that adds guanine and cytosine, then print it.',
    hint: 'Add these two lines at the bottom:\ngc = guanine + cytosine\nprint("G + C:", gc)',
    solution: `${MODEL_CODE}\n\ngc = guanine + cytosine\nprint("G + C:", gc)`,
    validate(code) {
      const v = runModel(code);
      return typeof v.guanine === 'number' && v.gc === v.guanine + v.cytosine && /^\s*print\(.*\bgc\b.*\)\s*$/m.test(code);
    },
    successMessage: 'Nice! This is called GC content. G and C hold on to each other a little more tightly than A and T.',
  },
];

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = window.CTW_ANIM_SPEED || 1.25;
  const FONT = "'Baloo 2', sans-serif";
  const BASE_COL = { A: '#e2703a', T: '#4f8fbf', G: '#3f7a43', C: '#e3a83b' };
  const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };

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
  const bg = (svg) => el('rect', { x: 0, y: 0, width: 440, height: 190, fill: '#faf6ee' }, svg);
  function pulp(parent, cx, cy, rx, ry) {
    el('ellipse', { cx, cy, rx, ry, fill: '#d6453a', stroke: '#a3321f', 'stroke-width': 2 }, parent);
    for (let k = 0; k < 14; k += 1) {
      el('ellipse', { cx: cx + Math.cos(k * 2.4) * rx * 0.7, cy: cy + Math.sin(k * 2.4) * ry * 0.6, rx: 1.6, ry: 2.4, fill: '#f6e4b8' }, parent);
    }
  }

  /* ---------- Step 3: crush and mix in the bag ---------- */
  const bagSvg = document.getElementById('bag-svg');
  let bagState = 0;   // 0 whole, 1 crushed, 2 mixed
  let bagBusy = false;
  function drawBag(crush, mix) {
    bagSvg.replaceChildren();
    bg(bagSvg);
    el('path', { d: 'M120,28 L320,28 L326,170 Q220,184 114,170 Z', fill: '#eef6fb', stroke: '#7a8a99', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, bagSvg);
    el('line', { x1: 120, y1: 38, x2: 320, y2: 38, stroke: '#4f8fbf', 'stroke-width': 4 }, bagSvg);
    if (mix > 0) {
      const top = 168 - 70 * mix;
      el('path', { d: `M${116 + (168 - top) * 0.04},${top} L${324 - (168 - top) * 0.04},${top} L326,170 Q220,184 114,170 Z`, fill: '#f6c9c3', opacity: 0.9 }, bagSvg);
      for (let k = 0; k < 9; k += 1) el('circle', { cx: 135 + k * 21, cy: top + 6 + (k % 3) * 8, r: 3 + (k % 2) * 2, fill: '#ffffff', stroke: '#c8d6e0' }, bagSvg);
    }
    if (crush < 1) {
      [[150, 70], [220, 76]].forEach(([x, y]) => {
        const h = 70 * (1 - crush * 0.6);
        el('use', { href: '#art-berry', x, y: y + (70 - h) + 30 * crush, width: 60 * (1 + crush * 0.4), height: h, opacity: 1 - crush * 0.7 }, bagSvg);
      });
    }
    if (crush > 0) pulp(bagSvg, 220, 150, 30 + 60 * crush, 8 + 10 * crush);
    txt(bagSvg, 220, 20, ['two whole strawberries', 'strawberry mush', 'mush + soapy salt water'][bagState], 14, '#a3471f');
  }
  function bagIntro() { say('bag-readout', 'Two strawberries in a sealed bag. Press Crush.'); }
  document.getElementById('bag-crush').addEventListener('click', () => {
    if (bagBusy) return;
    if (bagState > 0) { say('bag-readout', 'Already crushed! Now add the soapy salt water.'); return; }
    bagBusy = true;
    say('bag-readout', 'Squish, squish, squish...');
    tween(1800, (t) => drawBag(t, 0), () => {
      bagState = 1; bagBusy = false; drawBag(1, 0);
      say('bag-readout', 'Mush! Crushing tore open lots of the tough cell walls. Now add the soapy salt water.');
    });
  });
  document.getElementById('bag-mix').addEventListener('click', () => {
    if (bagBusy) return;
    if (bagState === 0) { say('bag-readout', 'Crush the strawberries first!'); return; }
    if (bagState === 2) { say('bag-readout', 'Already mixed! Press Start over to try again.'); return; }
    bagBusy = true;
    say('bag-readout', 'Pouring in the soapy salt water and gently squishing...');
    tween(1600, (t) => drawBag(1, t), () => {
      bagState = 2; bagBusy = false; drawBag(1, 1);
      say('bag-readout', 'The soap and salt get to work on the cells. Next, filter out the lumps.');
    });
  });
  document.getElementById('bag-reset').addEventListener('click', () => {
    if (bagBusy) return;
    bagState = 0; drawBag(0, 0); bagIntro();
  });
  drawBag(0, 0);
  bagIntro();

  /* ---------- Step 4: filter, pour cold alcohol, lift out the DNA ---------- */
  const cupSvg = document.getElementById('cup-svg');
  let cupState = 0;   // 0 mush in filter, 1 filtered, 2 alcohol + DNA, 3 lifted
  let cupBusy = false;
  const CUP = { x: 160, w: 120, top: 70, bot: 180 };
  function strands(parent, t, y) {
    // white, stringy DNA growing up from where the liquids meet
    for (let k = 0; k < 6; k += 1) {
      const x = CUP.x + 22 + k * 15;
      const h = (16 + (k % 3) * 8) * t;
      el('path', { d: `M${x},${y} q${-6 + (k % 2) * 12},${-h / 2} 0,${-h}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 5, 'stroke-linecap': 'round' }, parent);
      el('path', { d: `M${x},${y} q${-6 + (k % 2) * 12},${-h / 2} 0,${-h}`, fill: 'none', stroke: '#c8c8c8', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, parent);
    }
  }
  function drawCup(filterT, pourT, liftT) {
    cupSvg.replaceChildren();
    bg(cupSvg);
    const liquidTop = CUP.bot - 50 * filterT;
    if (filterT > 0) el('rect', { x: CUP.x + 3, y: liquidTop, width: CUP.w - 6, height: Math.max(0, CUP.bot - liquidTop - 2), fill: '#f3b4ae' }, cupSvg);
    if (pourT > 0) {
      const alcTop = liquidTop - 40 * pourT;
      el('rect', { x: CUP.x + 3, y: alcTop, width: CUP.w - 6, height: liquidTop - alcTop, fill: '#ffffff' }, cupSvg);
      el('line', { x1: CUP.x + 3, y1: alcTop, x2: CUP.x + CUP.w - 3, y2: alcTop, stroke: '#9db8d3', 'stroke-width': 2 }, cupSvg);
      if (liftT < 1) strands(cupSvg, Math.max(0, (pourT - 0.3) / 0.7) * (1 - liftT), liquidTop);
      txt(cupSvg, 300, alcTop + 16, 'cold alcohol', 12, '#4f6f8f', 'start');
    }
    if (filterT > 0) txt(cupSvg, 300, CUP.bot - 16, 'strawberry liquid', 12, '#c1552a', 'start');
    el('path', { d: `M${CUP.x},${CUP.top} L${CUP.x + 4},${CUP.bot} L${CUP.x + CUP.w - 4},${CUP.bot} L${CUP.x + CUP.w},${CUP.top}`, fill: 'none', stroke: '#22301F', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, cupSvg);
    if (pourT === 0) {
      // the coffee filter (a cone) sitting in the cup, with mush in it
      el('path', { d: 'M140,14 Q220,4 300,14 L232,92 L208,92 Z', fill: '#fbf3e3', stroke: '#c9a06a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, cupSvg);
      pulp(cupSvg, 220, 28 + 22 * filterT, 52 - 16 * filterT, 9);
      if (filterT > 0 && filterT < 1) [0, 1, 2].forEach((k) => {
        const f = (filterT * 4 + k / 3) % 1;
        el('ellipse', { cx: 220, cy: 96 + f * (liquidTop - 96), rx: 3, ry: 4.5, fill: '#e07f76' }, cupSvg);
      });
      txt(cupSvg, 340, 30, 'coffee filter', 12, '#a98b4f', 'start');
    }
    if (liftT > 0) {
      // the stirrer lifts a white glob out of the cup
      const y = 120 - 90 * liftT;
      el('line', { x1: 250 + 60 * liftT, y1: y - 70, x2: 222, y2: y, stroke: '#c9a06a', 'stroke-width': 6, 'stroke-linecap': 'round' }, cupSvg);
      el('path', { d: `M210,${y} q6,14 14,2 q8,16 14,-2 q4,-14 -10,-10 q-12,-6 -18,10 Z`, fill: '#ffffff', stroke: '#bdbdbd', 'stroke-width': 2 }, cupSvg);
      if (liftT === 1) txt(cupSvg, 160, y + 6, 'DNA!', 18, '#c1552a', 'end');
    } else if (pourT === 1) {
      txt(cupSvg, CUP.x - 8, 112, 'DNA!', 18, '#c1552a', 'end');
      el('line', { x1: CUP.x - 4, y1: 108, x2: CUP.x + 20, y2: 118, stroke: '#c1552a', 'stroke-width': 2 }, cupSvg);
    }
  }
  function cupIntro() { say('cup-readout', 'The strawberry mush is sitting in a coffee filter over a clear cup. Press Filter.'); }
  function cupStep(need, ms, frame, after, busyMsg) {
    if (cupBusy) return;
    if (cupState < need) { say('cup-readout', ['Press Filter first!', 'Pour in the cold alcohol first!', ''][cupState]); return; }
    if (cupState > need) { say('cup-readout', 'Already done! Press Start over to try again.'); return; }
    cupBusy = true;
    say('cup-readout', busyMsg);
    tween(ms, frame, () => { cupBusy = false; cupState = need + 1; after(); });
  }
  document.getElementById('cup-filter').addEventListener('click', () => cupStep(0, 2200, (t) => drawCup(t, 0, 0), () => {
    drawCup(1, 0, 0);
    say('cup-readout', 'The lumps stay in the filter. The pink liquid that drips through has the DNA in it, but it\'s dissolved, so you can\'t see it yet.');
  }, 'Drip, drip...'));
  document.getElementById('cup-pour').addEventListener('click', () => cupStep(1, 2600, (t) => drawCup(1, t, 0), () => {
    drawCup(1, 1, 0);
    say('cup-readout', 'Look where the two liquids meet! White, cloudy strings appear and float up into the alcohol. That\'s DNA!');
  }, 'Slowly pouring the cold alcohol down the side of the cup...'));
  document.getElementById('cup-lift').addEventListener('click', () => cupStep(2, 1800, (t) => drawCup(1, 1, t), () => {
    drawCup(1, 1, 1);
    say('cup-readout', 'Twirl the stirrer and lift: the DNA comes out as a slimy, stringy glob. You can see it with your own eyes!');
  }, 'Twirling the stirrer...'));
  document.getElementById('cup-reset').addEventListener('click', () => {
    if (cupBusy) return;
    cupState = 0; drawCup(0, 0, 0); cupIntro();
  });
  drawCup(0, 0, 0);
  cupIntro();

  /* ---------- Step 6: salt, alcohol, and DNA's negative charges ---------- */
  const clumpSvg = document.getElementById('clump-svg');
  const clump = { salt: false, alcohol: false };
  const STRANDS = [[60, 118], [120, 152], [200, 112], [270, 150], [330, 116]];
  function drawClump() {
    clumpSvg.replaceChildren();
    bg(clumpSvg);
    const top = 30, bot = 182, waterTop = clump.alcohol ? 96 : top + 8;
    el('rect', { x: 20, y: waterTop, width: 400, height: bot - waterTop, fill: '#f6d5d0' }, clumpSvg);
    if (clump.alcohol) {
      el('rect', { x: 20, y: top + 8, width: 400, height: waterTop - top - 8, fill: '#ffffff' }, clumpSvg);
      el('line', { x1: 20, y1: waterTop, x2: 420, y2: waterTop, stroke: '#9db8d3', 'stroke-width': 2 }, clumpSvg);
      txt(clumpSvg, 410, 58, 'alcohol', 12, '#4f6f8f', 'end');
    }
    txt(clumpSvg, 410, 176, 'water', 12, '#c1552a', 'end');
    const together = clump.salt && clump.alcohol;
    if (together) {
      // the strands bundle into one white clump that floats up into the alcohol
      for (let k = 0; k < 5; k += 1) el('path', { d: `M${170 + k * 6},${96} q20,${-20 - k * 4} 40,0 t40,0 t20,-10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 6, 'stroke-linecap': 'round' }, clumpSvg);
      for (let k = 0; k < 5; k += 1) el('path', { d: `M${170 + k * 6},${96} q20,${-20 - k * 4} 40,0 t40,0 t20,-10`, fill: 'none', stroke: '#b8b8b8', 'stroke-width': 1.5 }, clumpSvg);
      txt(clumpSvg, 230, 44, 'a white clump of DNA you can see!', 14, '#c1552a');
    } else {
      STRANDS.forEach(([x, y]) => {
        const yy = clump.alcohol ? y + 10 : y;
        el('path', { d: `M${x},${yy} q12,-14 24,0 t24,0 t24,0`, fill: 'none', stroke: '#9a9a9a', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.7 }, clumpSvg);
        [0, 24, 48].forEach((dx) => {
          const cx = x + dx + 6, cy = yy - 10;
          if (clump.salt) {
            el('circle', { cx, cy, r: 6, fill: '#e3a83b', stroke: '#22301F', 'stroke-width': 1 }, clumpSvg);
            txt(clumpSvg, cx, cy + 4, '+', 11, '#22301F');
          } else {
            el('circle', { cx, cy, r: 6, fill: '#ffffff', stroke: '#c1552a', 'stroke-width': 1.5 }, clumpSvg);
            txt(clumpSvg, cx, cy + 4, '−', 12, '#c1552a');
          }
        });
      });
      if (!clump.salt) {
        // the strands push each other apart
        [[150, 118], [290, 118]].forEach(([x, y]) => el('path', { d: `M${x - 16},${y} h32 M${x - 10},${y - 5} l-6,5 l6,5 M${x + 10},${y - 5} l6,5 l-6,5`, fill: 'none', stroke: '#c1552a', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, clumpSvg));
      }
    }
    // a few loose ions from the salt
    if (clump.salt) {
      [[40, 170], [180, 172], [380, 160]].forEach(([x, y]) => {
        el('circle', { cx: x, cy: y, r: 6, fill: '#6fa86f', stroke: '#22301F', 'stroke-width': 1 }, clumpSvg);
        txt(clumpSvg, x, y + 4, '−', 11, '#ffffff');
      });
    }
    let s;
    if (!clump.salt && !clump.alcohol) s = 'DNA strands are dissolved in the water, too thin to see. Their negative charges (−) push them away from each other.';
    else if (clump.salt && !clump.alcohol) s = 'Salt splits into sodium (+) and chloride (−) ions. The positive sodium ions cover DNA\'s negative charges, so the strands stop pushing apart. But the DNA is still dissolved in water.';
    else if (!clump.salt && clump.alcohol) s = 'The alcohol is there, but without salt, DNA\'s negative charges still push the strands apart. Only a little DNA clumps together.';
    else s = 'Salt covered the charges, and DNA can\'t stay dissolved in alcohol. The strands come out of the liquid and clump together: you can see them!';
    say('clump-readout', s);
  }
  [['salt', 'clump-salt'], ['alcohol', 'clump-alcohol']].forEach(([key, id]) => {
    document.getElementById(id).addEventListener('click', (e) => {
      clump[key] = !clump[key];
      e.currentTarget.setAttribute('aria-pressed', String(clump[key]));
      drawClump();
    });
  });
  drawClump();

  /* ---------- Step 7: build the other side of the ladder ---------- */
  const pairSvg = document.getElementById('pair-svg');
  const TOP = 'ATGCCGTA';
  let built = '';
  function drawPair(glowWrong) {
    pairSvg.replaceChildren();
    bg(pairSvg);
    const x0 = 44, w = 44, yTop = 44, yMid = 96, yBot = 148;
    el('line', { x1: x0 - 6, y1: yTop - 10, x2: x0 + w * TOP.length + 6, y2: yTop - 10, stroke: '#22301F', 'stroke-width': 6, 'stroke-linecap': 'round' }, pairSvg);
    el('line', { x1: x0 - 6, y1: yBot + 10, x2: x0 + w * TOP.length + 6, y2: yBot + 10, stroke: '#22301F', 'stroke-width': 6, 'stroke-linecap': 'round' }, pairSvg);
    TOP.split('').forEach((b, i) => {
      const x = x0 + w * i + w / 2;
      el('rect', { x: x - 13, y: yTop - 6, width: 26, height: yMid - yTop + 4, rx: 5, fill: BASE_COL[b] }, pairSvg);
      txt(pairSvg, x, yTop + 22, b, 18, '#ffffff');
      if (i < built.length) {
        el('rect', { x: x - 13, y: yMid + 2, width: 26, height: yBot - yMid + 4, rx: 5, fill: BASE_COL[built[i]] }, pairSvg);
        txt(pairSvg, x, yBot - 10, built[i], 18, '#ffffff');
      } else {
        el('rect', { x: x - 13, y: yMid + 2, width: 26, height: yBot - yMid + 4, rx: 5, fill: '#ffffff', stroke: i === built.length ? (glowWrong ? '#c1552a' : '#e3a83b') : '#d8d0c2', 'stroke-width': i === built.length ? 3.5 : 2, 'stroke-dasharray': '5 4' }, pairSvg);
        if (i === built.length) txt(pairSvg, x, yBot - 10, '?', 18, glowWrong ? '#c1552a' : '#c1801e');
      }
    });
    txt(pairSvg, 220, 184, built.length === TOP.length ? 'Done! Every base has its partner.' : 'A pairs with T  ·  G pairs with C', 13, '#5e6b5a');
  }
  ['A', 'T', 'G', 'C'].forEach((b) => {
    document.getElementById(`pair-${b}`).addEventListener('click', () => {
      if (built.length === TOP.length) { say('pair-readout', 'All done! Press Start over to build it again.'); return; }
      const want = PAIR[TOP[built.length]];
      if (b === want) {
        built += b;
        drawPair(false);
        say('pair-readout', built.length === TOP.length
          ? `You built the other side: ${built}. A always pairs with T, and G always pairs with C!`
          : `Yes! ${TOP[built.length - 1]} pairs with ${b}. Next one...`);
      } else {
        drawPair(true);
        say('pair-readout', `Not quite. ${b} doesn't pair with ${TOP[built.length]}. Remember: A pairs with T, and G pairs with C.`);
      }
    });
  });
  document.getElementById('pair-reset').addEventListener('click', () => {
    built = '';
    drawPair(false);
    say('pair-readout', 'The glowing spot needs a partner for the base above it. Tap A, T, G or C.');
  });
  drawPair(false);
  say('pair-readout', 'The glowing spot needs a partner for the base above it. Tap A, T, G or C.');

  /* ---------- Step 10: your code, as a picture ---------- */
  const runSvg = document.getElementById('run-svg');
  const runScene = document.getElementById('run-scene');
  function drawRun(dna, counts) {
    runSvg.replaceChildren();
    bg(runSvg);
    if (!dna) {
      txt(runSvg, 220, 100, 'Press Run to draw your DNA', 15, '#7a8a99');
      return;
    }
    // the sequence, as colored blocks
    const shown = dna.slice(0, 24);
    const per = 12, step = 30;
    shown.split('').forEach((b, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, shown.length - row * per);
      const x = 220 - (inRow * step) / 2 + (i % per) * step + 2, y = 8 + row * 32;
      el('rect', { x, y, width: 26, height: 28, rx: 5, fill: BASE_COL[b] || '#bdbdbd' }, runSvg);
      txt(runSvg, x + 13, y + 20, b, 15, '#ffffff');
    });
    if (dna.length > 24) txt(runSvg, 432, 66, '…', 18, '#5e6b5a', 'end');
    // a bar for each base
    const max = Math.max(1, ...Object.values(counts));
    ['A', 'T', 'G', 'C'].forEach((b, i) => {
      const x = 90 + i * 72, base = 168, h = (counts[b] / max) * 84;
      el('rect', { x, y: base - h, width: 46, height: Math.max(h, 1), rx: 6, fill: BASE_COL[b] }, runSvg);
      txt(runSvg, x + 23, base - h - 5, String(counts[b]), 14, '#22301F');
      txt(runSvg, x + 23, base + 16, b, 14, BASE_COL[b]);
    });
    el('line', { x1: 80, y1: 168, x2: 370, y2: 168, stroke: '#7a5738', 'stroke-width': 2 }, runSvg);
  }
  drawRun(null);
  document.getElementById('run-code-btn').addEventListener('click', () => {
    const code = document.getElementById('mission-code').value;
    const v = runModel(code);
    const readout = document.getElementById('run-readout');
    if (typeof v.dna !== 'string' || !v.dna.length) {
      readout.textContent = 'The picture needs a DNA string, like dna = "ATGCCGTA". Check the first line.';
      return;
    }
    const counts = { A: countOf(v.dna, 'A'), T: countOf(v.dna, 'T'), G: countOf(v.dna, 'G'), C: countOf(v.dna, 'C') };
    drawRun(v.dna, counts);
    const other = v.dna.length - counts.A - counts.T - counts.G - counts.C;
    const max = Math.max(counts.A, counts.T, counts.G, counts.C);
    const top = ['A', 'T', 'G', 'C'].filter((b) => counts[b] === max);
    let s = top.length > 1 ? `It's a tie! ${top.join(', ')} each appear ${max} times.` : `The most common base is ${top[0]}, with ${max}.`;
    s += ` The sequence is ${v.dna.length} letters long.`;
    if (other > 0) s += ` (${other} letter${other > 1 ? 's are' : ' is'} not A, T, G or C. Real DNA only uses those four!)`;
    readout.textContent = s;
    runScene.classList.remove('is-updated');
    void runScene.offsetWidth; // restart the little "updated" flash
    runScene.classList.add('is-updated');
  });
  void runOutput;
})();
