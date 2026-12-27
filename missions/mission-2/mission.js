/* Mission-2-specific code. Loads BEFORE mission-engine.js (at the end of the
   page, so the page's HTML already exists).
   1. The challenge data for the shared engine: flip lemon_juice to True to model Apple C.
   2. Step 8's hands-on apple slice: toggles (cut, air, lemon juice, fridge) and a
      time slider. Made-up "brown points": 4 per minute; no cut or no air = 0;
      lemon juice divides by 4; the fridge by 2. */

window.MISSION_CHALLENGES = [
  {
    title: 'Now you try',
    prompt: 'Change "lemon_juice = False" to "lemon_juice = True" so the code models Apple C. Then press Check answer.',
    hint: 'Find the line that says "lemon_juice = False" and change False to True.',
    solution: 'oxygen = True\nlemon_juice = True\n\nif lemon_juice:\n    print("The apple browns slowly.")\nelif oxygen:\n    print("The apple browns quickly!")\nelse:\n    print("The apple stays fresh.")',
    validate(code) {
      return /lemon_juice\s*=\s*True\b/.test(code);
    },
    successMessage: "That's it — lemon_juice is now True. Press Run above to see \"The apple browns slowly.\" print out.",
  },
];

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FULL = 40; // brown points that count as "fully brown" in the picture

  const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));
  function message(b) {
    if (b >= 30) return 'Very brown. Yuck!';
    if (b >= 15) return 'Turning brown.';
    if (b > 0) return 'Just a little brown.';
    return 'Still fresh and pale!';
  }
  function speedOf(s) {
    let speed = 4;
    if (!s.cut || !s.air) speed = 0;
    if (s.lemon) speed /= 4;
    if (s.fridge) speed /= 2;
    return speed;
  }
  function explain(s, b) {
    const start = `After ${s.minutes} minute${s.minutes === 1 ? '' : 's'}: ${fmt(b)} brown points. `;
    if (!s.cut) return `${start}A whole apple's cells are sealed, so nothing browns.`;
    if (!s.air) return `${start}Covered: no oxygen reaches the cut, so the enzyme can't make brown pigment.`;
    const slowers = [s.lemon && 'lemon juice', s.fridge && 'the cold'].filter(Boolean);
    return start + (slowers.length
      ? `${slowers.join(' and ')} slow${slowers.length > 1 ? '' : 's'} the enzyme down.`.replace(/^./, (c) => c.toUpperCase())
      : 'Nothing is slowing the enzyme down.');
  }

  /* One drawing of the apple slice, used twice: "slice" is driven by the
     buttons, "run" by the student's Python code. */
  function makeScene(prefix) {
    const el = (name) => document.getElementById(`${prefix}-${name}`);
    const p = {
      fridge: el('fridge'), air: el('air'), cut: el('cut'), whole: el('whole'), lemon: el('lemon'), cover: el('cover'),
      brown: el('brown'), clock: el('clock'), bar: el('bar'), num: el('num'), status: el('status'),
    };
    const readout = el('readout');
    return function render(s, quiet) {
      const b = Math.max(0, s.browning);
      p.fridge.style.display = s.fridge ? '' : 'none';
      p.air.style.display = s.air ? '' : 'none';
      p.cover.style.display = s.air ? 'none' : '';
      p.cut.style.display = s.cut ? '' : 'none';
      p.whole.style.display = s.cut ? 'none' : '';
      p.lemon.style.display = s.lemon ? '' : 'none';
      p.brown.setAttribute('opacity', Math.min(1, b / FULL).toFixed(2));
      p.clock.textContent = `\u23F1\uFE0F ${s.minutes} minute${s.minutes === 1 ? '' : 's'}`;
      p.bar.setAttribute('width', ((Math.min(b, FULL) / FULL) * 190).toFixed(1));
      p.num.textContent = `${fmt(b)} points`;
      p.status.textContent = message(b);
      p.status.setAttribute('fill', b >= 15 ? '#8b5a2b' : b > 0 ? '#c1801e' : '#2f6b4f');
      if (readout && !quiet) readout.textContent = explain(s, b);
    };
  }

  /* ---------- Step 8: the hands-on apple slice ---------- */
  if (document.getElementById('slice-model')) {
    const render = makeScene('slice');
    const state = { cut: true, air: true, lemon: false, fridge: false };
    const slider = document.getElementById('slice-time');
    let timer = null;
    const show = () => {
      const minutes = Number(slider.value);
      render({ ...state, minutes, browning: speedOf(state) * minutes });
    };
    ['cut', 'air', 'lemon', 'fridge'].forEach((key) => {
      const btn = document.getElementById(`slice-toggle-${key}`);
      btn.addEventListener('click', () => {
        state[key] = !state[key];
        btn.setAttribute('aria-pressed', String(state[key]));
        show();
      });
    });
    const stop = () => { clearInterval(timer); timer = null; };
    slider.addEventListener('input', () => { stop(); show(); });
    [['slice-less', -5], ['slice-more', 5]].forEach(([id, step]) => {
      document.getElementById(id).addEventListener('click', () => {
        stop();
        slider.value = Math.min(30, Math.max(0, Number(slider.value) + step));
        show();
      });
    });
    // Play: a time-lapse from the moment of cutting to 30 minutes.
    document.getElementById('slice-play').addEventListener('click', () => {
      stop();
      slider.value = 0;
      show();
      timer = setInterval(() => {
        slider.value = Number(slider.value) + 1;
        show();
        if (Number(slider.value) >= 30) stop();
      }, reduceMotion ? 20 : 140);
    });
    show();
  }

})();
