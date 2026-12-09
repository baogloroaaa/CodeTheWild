/* Mission-3-specific code. Loads BEFORE mission-engine.js (at the end of the
   page, so the page's HTML already exists).
   1. The coding challenge data for the shared engine.
   2. Step 4's temperature slider: particles speed up and a thermometer rises.
   3. The energy-balance pictures: one run by buttons, one run by the student's code.
   The models still work with reduced motion: the particles just stay still. */

const MODEL_CODE = document.getElementById('mission-code').value;

/* The challenges run the student's code with the shared engine's small Python
   runner and look at the result, so any correct way of writing it passes. */
function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}
function numbersUntouched(code) {
  return /^\s*energy_made\s*=\s*6\s*$/m.test(code) && /^\s*energy_lost\s*=\s*9\s*$/m.test(code);
}

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 4: Stop shivering',
    prompt: 'What if your muscles did NOT shiver? Predict: warming up or cooling down? Then turn the shivering switch OFF and press Check answer.',
    hint: 'Find the line "shivering = True" at the top. Change True to False. Use a capital F.',
    solution: MODEL_CODE.replace('shivering = True', 'shivering = False'),
    validate(code) {
      const v = runModel(code);
      return numbersUntouched(code) && v.shivering === false && v.jacket === false && v.wind === false && v.energy_balance === -3;
    },
    successMessage: 'Shivering is OFF. Press Run: without shivering, the body only makes 6 units, so it cools down.',
  },
  {
    title: 'Challenge 2 of 4: A windy day',
    prompt: 'Turn shivering back ON. Then turn the wind ON too. Predict first: can shivering keep up with the wind?',
    hint: 'You need two changes at the top: "shivering = True" and "wind = True".',
    solution: MODEL_CODE.replace('wind = False', 'wind = True'),
    validate(code) {
      const v = runModel(code);
      return numbersUntouched(code) && v.shivering === true && v.wind === true && v.jacket === false && v.energy_balance === -2;
    },
    successMessage: 'Press Run. Even with shivering, the wind carries energy away faster than your muscles can make it!',
  },
  {
    title: 'Challenge 3 of 4: Get warm again',
    prompt: 'The wind is still blowing. Change ONE more switch so the program prints "Warming up!"',
    hint: 'What would you grab on a windy day? Turn that switch to True.',
    solution: MODEL_CODE.replace('wind = False', 'wind = True').replace('jacket = False', 'jacket = True'),
    validate(code) {
      const v = runModel(code);
      return numbersUntouched(code) && v.wind === true && v.jacket === true && v.energy_balance > 0;
    },
    successMessage: 'Press Run. A jacket keeps thermal energy from leaving, so now your body warms up.',
  },
  {
    title: 'Challenge 4 of 4 (bonus): Invent a switch',
    prompt: 'Add your own switch! A cup of hot cocoa adds 2 units of energy. Make a new switch called cocoa, and an "if cocoa:" part that adds 2 to energy_made.',
    hint: 'Copy how shivering works. At the top add: cocoa = True. Under the other "if" lines add: if cocoa: and on the next line, after 4 spaces: energy_made = energy_made + 2',
    solution: MODEL_CODE
      .replace('wind = False', 'wind = True\ncocoa = True').replace('jacket = False', 'jacket = True')
      .replace('    energy_lost = energy_lost + 3', '    energy_lost = energy_lost + 3\nif cocoa:\n    energy_made = energy_made + 2'),
    validate(code) {
      // The new switch must really change the answer: ON adds 2 compared with OFF.
      if (!/^\s*if\s+cocoa\s*:/m.test(code) || !/^\s*cocoa\s*=\s*True\s*$/m.test(code)) return false;
      const on = runModel(code);
      const off = runModel(code.replace(/^(\s*cocoa\s*=\s*)True\s*$/m, '$1False'));
      return on.energy_balance - off.energy_balance === 2;
    },
    successMessage: 'You wrote a brand-new part of the model! Press Run and look for the cocoa. Then try any mix of switches you like.',
  },
];

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The signal dots moving along nerves use SVG <animateMotion>; pause them for reduced motion.
  if (reduceMotion) {
    document.querySelectorAll('svg').forEach((svg) => { if (svg.pauseAnimations) svg.pauseAnimations(); });
  }

  function mix(a, b, t) {
    return Math.round(a + (b - a) * t);
  }
  function mixColor(c1, c2, t) {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const [a, b] = [p(c1), p(c2)];
    return `rgb(${mix(a[0], b[0], t)}, ${mix(a[1], b[1], t)}, ${mix(a[2], b[2], t)})`;
  }

  /* ---------- Temperature slider ---------- */
  const slider = document.getElementById('temp-slider');
  if (slider) {
    const box = document.getElementById('temp-box');
    const fill = document.getElementById('temp-fill');
    const bulb = document.getElementById('temp-bulb');
    const readout = document.getElementById('temp-readout');
    const degrees = document.getElementById('temp-degrees');
    const BOX = { x1: 20, y1: 20, x2: 420, y2: 210 };
    const R = 11;
    const particles = Array.from(document.querySelectorAll('#temp-particles circle')).map((el) => {
      const angle = Math.random() * Math.PI * 2;
      return { el, x: Number(el.getAttribute('cx')), y: Number(el.getAttribute('cy')), dx: Math.cos(angle), dy: Math.sin(angle) };
    });

    let t = slider.value / 100;
    function paint() {
      t = slider.value / 100;
      box.setAttribute('fill', mixColor('#eaf1f8', '#fbe2d6', t));
      box.setAttribute('stroke', mixColor('#9db8d3', '#e2703a', t));
      const color = mixColor('#4f6f8f', '#c1552a', t);
      particles.forEach((p) => p.el.setAttribute('fill', color));
      const top = 176 - t * 150; // column top: low when cold, high when hot
      fill.setAttribute('y', top.toFixed(1));
      fill.setAttribute('height', (200 - top).toFixed(1));
      const thermoColor = mixColor('#3b7dd8', '#e2703a', t);
      fill.setAttribute('fill', thermoColor);
      bulb.setAttribute('fill', thermoColor);
      degrees.textContent = `${Math.round(-5 + t * 65)}°C`;
      readout.textContent = t < 0.25 ? 'Cold: the particles move slowly, on average.'
        : t < 0.5 ? 'Cool: the particles move a bit faster.'
          : t < 0.75 ? 'Warm: the particles move faster, on average.'
            : 'Hot: the particles move very fast, on average!';
    }
    slider.addEventListener('input', paint);
    slider.addEventListener('change', paint);
    [['temp-colder', -20], ['temp-hotter', 20]].forEach(([id, step]) => {
      document.getElementById(id).addEventListener('click', () => {
        slider.value = Math.min(100, Math.max(0, Number(slider.value) + step));
        paint();
      });
    });
    paint();

    // The particles move even with reduced motion turned on: the student controls
    // this model, and the motion is the whole point of it.
    {
      const svg = box.ownerSVGElement;
      (function tick() {
        if (svg.getBoundingClientRect().height > 0) { // only while its step is showing
          const speed = 0.25 + t * 4.5;
          particles.forEach((p) => {
            p.x += p.dx * speed;
            p.y += p.dy * speed;
            if (p.x < BOX.x1 + R || p.x > BOX.x2 - R) { p.dx *= -1; p.x = Math.min(Math.max(p.x, BOX.x1 + R), BOX.x2 - R); }
            if (p.y < BOX.y1 + R || p.y > BOX.y2 - R) { p.dy *= -1; p.y = Math.min(Math.max(p.y, BOX.y1 + R), BOX.y2 - R); }
            p.el.setAttribute('cx', p.x.toFixed(1));
            p.el.setAttribute('cy', p.y.toFixed(1));
          });
        }
        requestAnimationFrame(tick);
      })();
    }
  }

  /* ---------- Cell explorer: tap a part (button or drawing) to light it up ---------- */
  const explorer = document.getElementById('cell-explorer');
  if (explorer) {
    const cellReadout = document.getElementById('cell-readout');
    const buttons = Array.from(explorer.querySelectorAll('.model-toggle'));
    const startText = cellReadout.textContent;
    function choose(part) {
      const same = explorer.dataset.active === part;
      if (same) delete explorer.dataset.active; else explorer.dataset.active = part;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(!same && b.dataset.part === part)));
      const btn = buttons.find((b) => b.dataset.part === part);
      cellReadout.textContent = same ? startText : btn.dataset.info;
    }
    buttons.forEach((b) => b.addEventListener('click', () => choose(b.dataset.part)));
    explorer.querySelectorAll('.cell-part').forEach((g) => g.addEventListener('click', () => choose(g.dataset.part)));
  }

  /* ---------- Energy balance pictures ----------
     Made-up units: usual activity makes 6, shivering adds 4; 9 are lost,
     wind adds 3 to that, a jacket removes 4. The same drawing is used twice:
     "energy" is driven by the buttons, "run" by the student's Python code. */
  function makeScene(prefix) {
    const UNIT = 25; // pixels per energy unit in the bars
    const el = (name) => document.getElementById(`${prefix}-${name}`);
    const kid = el('kid'), kidWrap = el('kid-wrap'), wind = el('wind'), cocoa = el('cocoa');
    const madeBar = el('made-bar'), lostBar = el('lost-bar'), madeNum = el('made-num'), lostNum = el('lost-num');
    const status = el('status'), readout = el('readout');
    const width = (units) => Math.max(0, Math.min(340, units * UNIT));
    return function render(s) {
      const balance = s.made - s.lost;
      madeBar.setAttribute('width', width(s.made));
      lostBar.setAttribute('width', width(s.lost));
      madeNum.textContent = s.made;
      lostNum.textContent = s.lost;
      const sign = balance > 0 ? '+' : balance < 0 ? '−' : '';
      const trend = balance > 0 ? 'warming up' : balance < 0 ? 'cooling down' : 'staying steady';
      status.textContent = `Balance: ${sign}${Math.abs(balance)} → ${trend}`;
      status.setAttribute('fill', balance > 0 ? '#c1552a' : balance < 0 ? '#4f6f8f' : '#2f6b4f');
      kid.setAttribute('href', s.jacket ? '#art-kid-jacket' : balance > 0 ? '#art-kid' : '#art-kid-cold');
      kidWrap.classList.toggle('anim-shiver', Boolean(s.shiver));
      wind.style.display = s.wind ? '' : 'none';
      if (cocoa) cocoa.style.display = s.cocoa ? '' : 'none';
      readout.textContent = `Made ${s.made}, lost ${s.lost}. `
        + (balance > 0 ? 'More energy is being made than lost.'
          : balance < 0 ? 'More energy is leaving than being made.'
            : 'Energy made and lost are equal.');
    };
  }

  if (document.getElementById('energy-model')) {
    const state = { shiver: false, jacket: false, wind: false };
    const render = makeScene('energy');
    const show = () => render({
      ...state,
      made: 6 + (state.shiver ? 4 : 0),
      lost: 9 + (state.wind ? 3 : 0) - (state.jacket ? 4 : 0),
    });
    ['shiver', 'jacket', 'wind'].forEach((key) => {
      const btn = document.getElementById(`toggle-${key}`);
      btn.addEventListener('click', () => {
        state[key] = !state[key];
        btn.setAttribute('aria-pressed', String(state[key]));
        show();
      });
    });
    show();
  }

  /* The picture under the code: every Run redraws it from the code's variables. */
  const runScene = document.getElementById('run-scene');
  const runButton = document.getElementById('run-code-btn');
  if (runScene && runButton) {
    const render = makeScene('run');
    const readout = document.getElementById('run-readout');
    const codeBox = document.getElementById('mission-code');
    runButton.addEventListener('click', () => {
      let v = {};
      try { v = window.CTW_runPython(codeBox.value).vars; } catch (error) { v = {}; }
      if (typeof v.energy_made !== 'number' || typeof v.energy_lost !== 'number') {
        readout.textContent = 'The picture needs energy_made and energy_lost. Check those lines in your code.';
        return;
      }
      render({
        shiver: v.shivering === true, jacket: v.jacket === true, wind: v.wind === true, cocoa: v.cocoa === true,
        made: v.energy_made, lost: v.energy_lost,
      });
      runScene.classList.remove('is-updated');
      void runScene.offsetWidth; // restart the little "updated" flash
      runScene.classList.add('is-updated');
    });
  }
})();
