/* Mission-4-specific code. Loads BEFORE mission-engine.js (at the end of the
   page, so the page's HTML already exists).
   1. The coding challenge data for the shared engine: one tiny "now you try"
      challenge at the end of the coding section (edit the shaded side's daily growth rate).
   2. Step 8's hands-on model: move the lamp, grow one day at a time.
   3. Step 11's "Your code, as a picture": redrawn from the code's variables on every Run.
   Both pictures use the same plant drawing. */

window.MISSION_CHALLENGES = [
  {
    title: 'Now you try',
    prompt: "Change how much the shaded side grows each day — edit \"shaded_side = shaded_side + 2\" so it grows by 3 units a day instead of 2. Then press Check answer.",
    hint: 'Find the line that starts with "shaded_side = shaded_side +" and change the number after the plus sign to 3.',
    solution: 'shaded_side = 1\nlight_side = 1\n\nfor day in range(5):\n    shaded_side = shaded_side + 3\n    light_side = light_side + 1\n\nprint("Shaded side:", shaded_side)\nprint("Light side:", light_side)',
    validate(code) {
      return /shaded_side\s*=\s*shaded_side\s*\+\s*3\b/.test(code);
    },
    successMessage: "That's it — the shaded side now grows 3 units a day. Press Run above to see how much longer it gets after 5 days.",
  },
];

(function () {
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Step 1's bending plant and calendar use SVG <animate>; pause them for reduced motion.
  if (reduceMotion) {
    document.querySelectorAll('svg').forEach((svg) => { if (svg.pauseAnimations) svg.pauseAnimations(); });
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (id) => document.getElementById(id);

  /* ---------- One plant drawing, used by both pictures ----------
     lean: how far the tip leans (negative = left, positive = right, in "lean units")
     height: stem height in pixels; shaded: -1 auxin on the left, 1 on the right, 0 both sides */
  function makePlant(prefix) {
    const BX = 280;
    const BY = 188;
    const stem = el(`${prefix}-stem`);
    const leaves = [1, 2, 3, 4].map((n) => el(`${prefix}-leaf-${n}`));
    const dots = Array.from(el(`${prefix}-auxin`).querySelectorAll('circle'));

    function pointAt(len, f) {
      const p = stem.getPointAtLength(len * f);
      const q = stem.getPointAtLength(Math.min(len, len * f + 1));
      const r = stem.getPointAtLength(Math.max(0, len * f - 1));
      const a = Math.atan2(q.y - r.y, q.x - r.x);
      return { x: p.x, y: p.y, a };
    }

    return function draw({ lean, height, shaded }) {
      const dx = clamp(lean * 13, -100, 100);
      const tipX = BX + dx;
      const tipY = BY - height + Math.abs(dx) * 0.3;
      stem.setAttribute('d', `M${BX},${BY} C${BX},${(BY - height * 0.45).toFixed(1)} ${(BX + dx * 0.2).toFixed(1)},${(BY - height * 0.8).toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)}`);
      const len = stem.getTotalLength();
      const deg = (rad) => (rad * 180) / Math.PI;
      // Two side leaves, then two small leaves at the tip.
      [[0.4, -1, 1], [0.62, 1, 1], [1, -1, 0.75], [1, 1, 0.75]].forEach(([f, side, scale], i) => {
        const p = pointAt(len, f);
        const angle = p.a + side * (i < 2 ? 1.2 : 0.65);
        leaves[i].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg(angle).toFixed(1)}) scale(${scale})`);
      });
      // Auxin dots near the tip, sitting on the shaded side of the stem.
      dots.forEach((dot, i) => {
        const p = pointAt(len, 0.62 + i * 0.1);
        const side = shaded === 0 ? (i % 2 ? 1 : -1) : shaded;
        // "Left" of an upward stem is the tangent turned a quarter turn counter-clockwise.
        const nx = Math.sin(p.a);
        const ny = -Math.cos(p.a);
        dot.setAttribute('cx', (p.x - side * nx * 7).toFixed(1));
        dot.setAttribute('cy', (p.y - side * ny * 7).toFixed(1));
      });
    };
  }

  function showLamp(prefix, light) {
    ['left', 'top', 'right'].forEach((spot) => {
      el(`${prefix}-lamp-${spot}`).classList.toggle('is-off', spot !== light);
      el(`${prefix}-rays-${spot}`).style.display = spot === light ? '' : 'none';
    });
  }

  // Smoothly move from one drawing to the next (instant with reduced motion).
  function tween(draw, from, to, shaded, ms = 650) {
    if (reduceMotion) { draw({ ...to, shaded }); return; }
    const start = performance.now();
    (function frame(now) {
      const k = Math.min(1, (now - start) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      draw({ lean: from.lean + (to.lean - from.lean) * e, height: from.height + (to.height - from.height) * e, shaded });
      if (k < 1) requestAnimationFrame(frame);
    })(start);
  }

  const shadedFor = (light) => (light === 'right' ? -1 : light === 'left' ? 1 : 0);
  const leanWords = (lean) => (lean > 0 ? 'leans right' : lean < 0 ? 'leans left' : 'stands straight up');

  /* ---------- Step 8: move the lamp, grow one day at a time ---------- */
  if (el('lamp-model')) {
    const draw = makePlant('model');
    const MAX_DAY = 8;
    const state = { light: 'right', lean: 0, day: 0 };
    const height = (day) => 70 + day * 7;
    const readout = el('lamp-readout');
    const dayText = el('model-day');
    const lampButtons = { left: el('lamp-left'), top: el('lamp-top'), right: el('lamp-right') };
    const where = { left: 'on the left', top: 'on top', right: 'on the right' };

    function setLamp(light) {
      state.light = light;
      Object.entries(lampButtons).forEach(([spot, btn]) => btn.setAttribute('aria-pressed', String(spot === light)));
      showLamp('model', light);
    }
    function redraw() {
      draw({ lean: state.lean, height: height(state.day), shaded: shadedFor(state.light) });
      dayText.textContent = `Day ${state.day}`;
    }

    Object.entries(lampButtons).forEach(([spot, btn]) => btn.addEventListener('click', () => {
      setLamp(spot);
      redraw();
      readout.textContent = `You moved the lamp ${where[spot]}. Watch the auxin dots, then press Grow 1 day.`;
    }));

    el('lamp-grow').addEventListener('click', () => {
      if (state.day >= MAX_DAY) {
        readout.textContent = `Day ${MAX_DAY} is the end of this test. Press Start over to try again.`;
        return;
      }
      const from = { lean: state.lean, height: height(state.day) };
      state.day += 1;
      if (state.light === 'right') state.lean = Math.min(6, state.lean + 1);
      else if (state.light === 'left') state.lean = Math.max(-6, state.lean - 1);
      else state.lean -= Math.sign(state.lean); // light from above: the tip slowly straightens up
      tween(draw, from, { lean: state.lean, height: height(state.day) }, shadedFor(state.light));
      dayText.textContent = `Day ${state.day}`;
      if (state.light === 'top') {
        readout.textContent = `Day ${state.day}: light from above. Both sides grow the same, so the new growth points up. The plant ${leanWords(state.lean)}.`;
      } else {
        const shade = state.light === 'right' ? 'LEFT' : 'RIGHT';
        readout.textContent = `Day ${state.day}: the lamp is ${where[state.light]}, so auxin goes to the ${shade} (shaded) side. That side grows more. The plant ${leanWords(state.lean)}.`;
      }
    });

    el('lamp-reset').addEventListener('click', () => {
      state.lean = 0;
      state.day = 0;
      setLamp('right');
      redraw();
      readout.textContent = 'Day 0. The lamp is on the right. Press Grow 1 day.';
    });

    setLamp('right');
    redraw();
  }

  /* ---------- Step 11: the picture under the code, redrawn on every Run ----------
     The code's light comes from the right, so the shaded side is the left side. */
  const runScene = el('run-scene');
  const runButton = el('run-code-btn');
  if (runScene && runButton) {
    const draw = makePlant('run');
    const readout = el('run-readout');
    const codeBox = el('mission-code');
    const height = (a, b) => clamp(60 + ((a + b) / 2) * 6, 60, 140);
    showLamp('run', 'right');
    draw({ lean: 0, height: 60, shaded: -1 });

    runButton.addEventListener('click', () => {
      let v = {};
      try { v = window.CTW_runPython(codeBox.value).vars; } catch (error) { v = {}; }
      if (typeof v.shaded_side !== 'number' || typeof v.light_side !== 'number') {
        readout.textContent = 'The picture needs shaded_side and light_side. Check those lines in your code.';
        return;
      }
      const lean = v.shaded_side - v.light_side;
      el('run-shaded-num').textContent = v.shaded_side;
      el('run-light-num').textContent = v.light_side;
      tween(draw, { lean: 0, height: 60 }, { lean, height: height(v.shaded_side, v.light_side) }, -1, 900);
      readout.textContent = `Shaded side ${v.shaded_side}, light side ${v.light_side}. `
        + (lean > 0 ? 'The shaded side grew longer, so the stem bends toward the light.'
          : lean < 0 ? 'The light side grew longer, so the stem bends away from the light.'
            : 'Both sides are the same length, so the stem grows straight up.');
      runScene.classList.remove('is-updated');
      void runScene.offsetWidth; // restart the little "updated" flash
      runScene.classList.add('is-updated');
    });
  }
})();
