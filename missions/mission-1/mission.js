/* Mission-1-specific code. Loads BEFORE mission-engine.js (at the end of the
   page, so the page's HTML already exists).
   1. The "Your turn" coding challenge for the shared engine (Step 16).
   2. Step 6's proton counter: the number of protons picks the element.
   3. Step 14's salty cup: add salt and water, watch the ions spread. */

window.MISSION_CHALLENGES = [
  {
    title: 'Challenge 1',
    prompt: 'Change "salt_grams = 5" to "salt_grams = 10", keeping "water_mL = 100". Then press Check answer and run the code.',
    hint: 'Find the line that says "salt_grams = 5" and change the 5 to 10.',
    solution: 'salt_grams = 10\nwater_mL = 100\n\nconcentration = salt_grams / water_mL\n\nprint("Salt:", salt_grams, "grams")\nprint("Water:", water_mL, "mL")\nprint("Concentration:", concentration, "grams per mL")',
    validate(code) {
      return /salt_grams\s*=\s*10\b/.test(code) && /water_mL\s*=\s*100\b/.test(code);
    },
    successMessage: 'salt_grams is now 10 — press Run above to see the concentration increase.',
  },
];

(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The electron jumping and the clock hand use SVG <animate...>; pause them for reduced motion.
  if (reduceMotion) {
    document.querySelectorAll('svg').forEach((svg) => { if (svg.pauseAnimations) svg.pauseAnimations(); });
  }

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (parent) parent.appendChild(el);
    return el;
  }

  /* ---------- Proton counter (Step 5) ---------- */
  const ELEMENTS = [
    ['H', 'Hydrogen'], ['He', 'Helium'], ['Li', 'Lithium'], ['Be', 'Beryllium'], ['B', 'Boron'],
    ['C', 'Carbon'], ['N', 'Nitrogen'], ['O', 'Oxygen'], ['F', 'Fluorine'], ['Ne', 'Neon'],
    ['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminum'], ['Si', 'Silicon'], ['P', 'Phosphorus'],
    ['S', 'Sulfur'], ['Cl', 'Chlorine'],
  ];
  const protonModel = document.getElementById('proton-model');
  if (protonModel) {
    const CX = 120;
    const CY = 112;
    const nucleus = document.getElementById('proton-nucleus');
    const electrons = document.getElementById('proton-electrons');
    const shells = [1, 2, 3].map((n) => document.getElementById(`proton-shell-${n}`));
    const RADII = [44, 68, 92];
    const CAP = [2, 8, 8];
    const readout = document.getElementById('proton-readout');
    let protons = 1;

    function draw() {
      nucleus.textContent = '';
      for (let i = 0; i < protons; i += 1) {
        const r = protons === 1 ? 0 : 5.6 * Math.sqrt(i + 0.5);
        const a = i * 2.39996;
        const x = CX + Math.cos(a) * r;
        const y = CY + Math.sin(a) * r;
        svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 7.5, fill: '#e2703a', stroke: '#c1552a', 'stroke-width': 1.5 }, nucleus);
        const plus = svgEl('text', { x: x.toFixed(1), y: (y + 3.5).toFixed(1), 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#ffffff' }, nucleus);
        plus.textContent = '+';
      }
      electrons.textContent = '';
      let left = protons;
      shells.forEach((shell, s) => {
        const n = Math.min(left, CAP[s]);
        left -= n;
        shell.style.display = n > 0 ? '' : 'none';
        for (let k = 0; k < n; k += 1) {
          const a = -Math.PI / 2 + (k * Math.PI * 2) / n;
          svgEl('circle', { cx: (CX + Math.cos(a) * RADII[s]).toFixed(1), cy: (CY + Math.sin(a) * RADII[s]).toFixed(1), r: 5.5 }, electrons);
        }
      });
      const [symbol, name] = ELEMENTS[protons - 1];
      document.getElementById('proton-num').textContent = protons;
      document.getElementById('proton-symbol').textContent = symbol;
      document.getElementById('proton-name').textContent = name;
      protonModel.querySelectorAll('.proton-tile').forEach((t) => t.classList.toggle('is-on', Number(t.dataset.z) === protons));
      readout.textContent = `${protons} proton${protons === 1 ? '' : 's'}: this atom is ${name.toLowerCase()} (${symbol}).`
        + (protons === 11 ? ' That\'s the sodium in salt!' : protons === 17 ? ' That\'s the chlorine in salt!' : '');
    }
    document.getElementById('proton-less').addEventListener('click', () => { protons = Math.max(1, protons - 1); draw(); });
    document.getElementById('proton-more').addEventListener('click', () => { protons = Math.min(ELEMENTS.length, protons + 1); draw(); });
    draw();
  }

  /* ---------- The salty cup ----------
     Glass inside: top y=30, bottom y=212; the walls lean in by 14 px over that height.
     500 mL fills it to y=42. Every 5 grams of salt is drawn as 3 Na+ and 3 Cl- ions.
     The same drawing is used twice: "cup" is driven by buttons, "run" by the student's code. */
  const BOTTOM = 212;
  const wallLeft = (y) => 52 + ((y - 30) * 14) / 182;
  const wallRight = (y) => 228 - ((y - 30) * 14) / 182;
  const waterTop = (mL) => BOTTOM - (Math.min(Math.max(mL, 0), 500) / 500) * 170;

  function saltiness(conc) {
    if (conc === 0) return { text: 'Just plain water.', color: '#4f6f8f', face: '\u{1F4A7}' };
    if (conc > 0.05) return { text: 'Very salty!', color: '#c1552a', face: '\u{1F616}' };
    return { text: 'A little salty.', color: '#c1801e', face: '\u{1F60B}' };
  }
  const fmt = (n) => String(Math.round(n * 1000) / 1000);

  function makeCup(prefix) {
    const el = (name) => document.getElementById(`${prefix}-${name}`);
    const waterRect = el('water');
    const surface = el('surface');
    const ionLayer = el('ions');
    const spoonRow = el('spoons');
    const ions = [];
    let top = waterTop(200);

    function spot() {
      const y = top + 9 + Math.random() * (BOTTOM - top - 16);
      const x = wallLeft(y) + 9 + Math.random() * (wallRight(y) - wallLeft(y) - 18);
      return [x, y];
    }
    const place = (ion, [x, y]) => { ion.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };

    return function render(s) {
      // water
      top = waterTop(s.water);
      waterRect.setAttribute('y', top.toFixed(1));
      waterRect.setAttribute('height', (BOTTOM + 10 - top).toFixed(1));
      surface.setAttribute('y1', top.toFixed(1));
      surface.setAttribute('y2', top.toFixed(1));
      surface.setAttribute('x1', (wallLeft(top) + 2).toFixed(1));
      surface.setAttribute('x2', (wallRight(top) - 2).toFixed(1));
      surface.style.display = s.water > 0 ? '' : 'none';

      // ions: new ones start as a little heap on the bottom, then spread out
      const want = s.water > 0 ? Math.min(60, Math.round((s.salt * 6) / 5)) : 0;
      while (ions.length > want) ionLayer.removeChild(ions.pop());
      const fresh = [];
      while (ions.length < want) {
        const isNa = ions.length % 2 === 0;
        const g = svgEl('g', { class: 'm1-ion' }, ionLayer);
        svgEl('circle', { r: isNa ? 5 : 6.5, fill: isNa ? '#e3a83b' : '#2f6b4f', stroke: isNa ? '#c1801e' : '#1e4a35', 'stroke-width': 1.5 }, g);
        place(g, [140 + (Math.random() - 0.5) * 30, BOTTOM - 6 - Math.random() * 8]);
        ions.push(g);
        fresh.push(g);
      }
      const moveAll = () => ions.forEach((g) => place(g, spot()));
      if (fresh.length && !reduceMotion) {
        void ionLayer.getBoundingClientRect(); // let the heap show before it spreads
        requestAnimationFrame(() => requestAnimationFrame(moveAll));
      } else {
        moveAll();
      }

      // spoons row
      spoonRow.textContent = '';
      const shown = Math.min(Math.max(0, Math.floor(s.spoons || 0)), 6);
      for (let i = 0; i < shown; i += 1) {
        svgEl('use', { href: '#art-spoon-salt', x: 280 + i * 44, y: 36, width: 40, height: 13 }, spoonRow);
      }
      if ((s.spoons || 0) > 6) {
        const more = svgEl('text', { x: 280 + 6 * 44, y: 48, 'font-size': 14, 'font-weight': 800, fill: '#5e6b5a' }, spoonRow);
        more.textContent = `+${s.spoons - 6}`;
      }
      el('spoon-label').textContent = s.spoonLabel;
      el('line1').textContent = s.line1;
      el('line2').textContent = s.line2;

      // concentration bar: 0 to 0.15 grams per mL
      const level = saltiness(s.conc);
      const bar = el('bar');
      bar.setAttribute('width', (Math.min(Math.max(s.conc, 0), 0.15) / 0.15 * 260).toFixed(1));
      bar.setAttribute('fill', level.color);
      el('num').textContent = `${fmt(s.conc)} g`;
      el('num').setAttribute('fill', s.conc > 0.015 ? '#ffffff' : '#5e6b5a');
      const status = el('status');
      status.textContent = level.text;
      status.setAttribute('fill', level.color);
      el('face').textContent = level.face;
      return level;
    };
  }

  const cupModel = document.getElementById('cup-model');
  if (cupModel) {
    const render = makeCup('cup');
    const readout = document.getElementById('cup-readout');
    const state = { spoons: 2, water: 200 };
    const show = () => {
      const salt = state.spoons * 5;
      const conc = salt / state.water;
      const level = render({
        spoons: state.spoons, salt, water: state.water, conc,
        spoonLabel: '', line1: `Salt: ${salt} g`, line2: `Water: ${state.water} mL`,
      });
      readout.textContent = `${salt} g of salt ÷ ${state.water} mL of water = ${fmt(conc)} g per mL`;
      void level;
    };
    [['cup-salt-more', 'spoons', 1, 0, 6], ['cup-salt-less', 'spoons', -1, 0, 6],
      ['cup-water-more', 'water', 100, 100, 500], ['cup-water-less', 'water', -100, 100, 500]].forEach(([id, key, step, min, max]) => {
      document.getElementById(id).addEventListener('click', () => {
        state[key] = Math.min(max, Math.max(min, state[key] + step));
        show();
      });
    });
    show();
  }

})();
