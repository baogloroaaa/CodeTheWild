/* Mission-specific code. Loads BEFORE mission-engine.js (at the end of the page,
   so the page's HTML already exists). Copied from Mission 3's patterns:
   1. window.MISSION_CHALLENGES: the coding challenges (Step 6).
   2. A slider model with step buttons (Step 3).
   3. A switch model (Step 5) and the "Your code, as a picture" scene (Step 6),
      both drawn by the same function so they always match.
   Replace the [bracketed] text and the example numbers with the mission's own. */

/* The starting code is read from the page, so the challenges and the page never drift apart. */
const MODEL_CODE = document.getElementById('mission-code').value;

/* Challenges RUN the student's code with the engine's small Python runner and check
   the results, so any correct way of writing it passes (not just one exact text). */
function runModel(code) {
  try { return window.CTW_runPython(code).vars; } catch (error) { return {}; }
}

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1 of 3: [Turn something off]',
    prompt: '[What if switch_a were OFF? Predict first. Then turn switch_a OFF and press Check answer.]',
    hint: 'Find the line "switch_a = True" at the top. Change True to False. Use a capital F.',
    solution: MODEL_CODE.replace('switch_a = True', 'switch_a = False'),
    validate(code) {
      const v = runModel(code);
      return v.switch_a === false && v.switch_b === false && v.amount === 5;
    },
    successMessage: '[Press Run: what changed in the picture?]',
  },
  {
    title: 'Challenge 2 of 3: [Turn both on]',
    prompt: '[Turn switch_a back ON and switch_b ON too. Predict first: lots, or only a little?]',
    hint: 'You need two changes at the top: "switch_a = True" and "switch_b = True".',
    solution: MODEL_CODE.replace('switch_b = False', 'switch_b = True'),
    validate(code) {
      const v = runModel(code);
      return v.switch_a === true && v.switch_b === true && v.amount === 6;
    },
    successMessage: '[Press Run. Why did the amount go down?]',
  },
  {
    title: 'Challenge 3 of 3 (bonus): Invent a switch',
    prompt: '[Add your own switch called switch_c, and an "if switch_c:" part that adds 1 to amount.]',
    hint: 'Copy how switch_a works. At the top add: switch_c = True. Under the other "if" parts add: if switch_c: and on the next line, after 4 spaces: amount = amount + 1',
    solution: MODEL_CODE
      .replace('switch_b = False', 'switch_b = False\nswitch_c = True')
      .replace('    amount = amount - 2', '    amount = amount - 2\nif switch_c:\n    amount = amount + 1'),
    validate(code) {
      // The new switch must really change the answer: ON adds 1 compared with OFF.
      if (!/^\s*if\s+switch_c\s*:/m.test(code) || !/^\s*switch_c\s*=\s*True\s*$/m.test(code)) return false;
      const on = runModel(code);
      const off = runModel(code.replace(/^(\s*switch_c\s*=\s*)True\s*$/m, '$1False'));
      return on.amount - off.amount === 1;
    },
    successMessage: 'You wrote a brand-new part of the model! Press Run, then try any mix of switches you like.',
  },
];

(function () {
  const UNIT = 24; // pixels per unit in the bars (10 units fill the 240px track)

  /* ---------- Step 3: slider + step buttons ---------- */
  const slider = document.getElementById('demo-slider');
  if (slider) {
    const bar = document.getElementById('demo-bar');
    const num = document.getElementById('demo-num');
    const thing = document.getElementById('demo-thing');
    const readout = document.getElementById('demo-readout');
    function paint() {
      const n = Number(slider.value);
      bar.setAttribute('width', Math.max(26, n * UNIT));
      num.textContent = n;
      const size = 60 + n * 6; // the thing grows with the amount, around its center (80, 95)
      thing.setAttribute('x', 80 - size / 2);
      thing.setAttribute('y', 95 - size / 2);
      thing.setAttribute('width', size);
      thing.setAttribute('height', size);
      readout.textContent = n < 4 ? '[A little: describe what happens.]' : n < 8 ? '[Some: describe what happens.]' : '[Lots: describe what happens.]';
    }
    slider.addEventListener('input', paint);
    slider.addEventListener('change', paint);
    [['demo-less', -1], ['demo-more', 1]].forEach(([id, step]) => {
      document.getElementById(id).addEventListener('click', () => {
        slider.value = Math.min(10, Math.max(0, Number(slider.value) + step));
        paint();
      });
    });
    paint();
  }

  /* ---------- One drawing function for the switch model and the code picture ---------- */
  function makeScene(prefix) {
    const el = (name) => document.getElementById(`${prefix}-${name}`);
    const bar = el('bar'), num = el('num'), status = el('status'), readout = el('readout');
    return function render(s) {
      bar.setAttribute('width', Math.max(26, Math.min(240, s.amount * UNIT)));
      num.textContent = s.amount;
      const lots = s.amount > 6;
      status.textContent = lots ? '[Lots!]' : '[Only a little.]';
      status.setAttribute('fill', lots ? '#c1552a' : '#4f6f8f');
      readout.textContent = `Amount: ${s.amount}. ` + (lots ? '[What lots means.]' : '[What a little means.]');
    };
  }

  /* Step 5: buttons drive the picture */
  if (document.getElementById('switch-model')) {
    const state = { a: true, b: false };
    const render = makeScene('switch');
    const show = () => render({ amount: 5 + (state.a ? 3 : 0) - (state.b ? 2 : 0) });
    [['a', 'toggle-a'], ['b', 'toggle-b']].forEach(([key, id]) => {
      const btn = document.getElementById(id);
      btn.addEventListener('click', () => {
        state[key] = !state[key];
        btn.setAttribute('aria-pressed', String(state[key]));
        show();
      });
    });
    show();
  }

  /* Step 6: the student's code drives the picture, redrawn on every Run */
  const runScene = document.getElementById('run-scene');
  const runButton = document.getElementById('run-code-btn');
  if (runScene && runButton) {
    const render = makeScene('run');
    const readout = document.getElementById('run-readout');
    runButton.addEventListener('click', () => {
      const v = runModel(document.getElementById('mission-code').value);
      if (typeof v.amount !== 'number') {
        readout.textContent = 'The picture needs a number in amount. Check that line in your code.';
        return;
      }
      render({ amount: v.amount });
      runScene.classList.remove('is-updated');
      void runScene.offsetWidth; // restart the little "updated" flash
      runScene.classList.add('is-updated');
    });
  }
})();
