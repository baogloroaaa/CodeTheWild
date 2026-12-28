/* Shared engine for every mission page. Reads plain data attributes out of
   the mission's own index.html, so a new mission never has to touch this file. */

(function () {
  'use strict';

  /* ---------- Page mascot ---------- */

  const pageMascotFigure = document.getElementById('page-mascot-figure');
  const pageMascotBubble = document.getElementById('page-mascot-bubble');

  function setPageMascot(pose, text) {
    if (!pageMascotFigure || typeof window.renderMascot !== 'function') return;
    pageMascotFigure.innerHTML = window.renderMascot(pose, 185);
    if (!text) {
      const wrap = document.getElementById('page-mascot');
      if (wrap) wrap.classList.remove('is-talking');
    }
    if (pageMascotBubble) {
      if (text) {
        pageMascotBubble.textContent = text;
        pageMascotBubble.classList.add('is-visible');
      } else {
        pageMascotBubble.textContent = '';
        pageMascotBubble.classList.remove('is-visible');
      }
    }
  }

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Animation speed: everything plays a little faster than it was drawn ----------
     CSS animations get a faster playback rate as they start; SVG <animate> timings are
     shortened once. animations.js reads the same number for its own animations. */
  const ANIM_SPEED = 1.25;
  window.CTW_ANIM_SPEED = ANIM_SPEED;
  function speedUp(anim) {
    if (anim.playbackRate !== ANIM_SPEED && typeof CSSAnimation !== 'undefined' && anim instanceof CSSAnimation) anim.playbackRate = ANIM_SPEED;
  }
  if (document.getAnimations) document.getAnimations().forEach(speedUp);
  document.addEventListener('animationstart', (event) => {
    if (event.target.getAnimations) event.target.getAnimations().forEach(speedUp);
  }, true);
  const scaleTime = (value) => value.replace(/(\d*\.?\d+)(ms|s)\b/g, (m, n, unit) => `${Math.round((Number(n) / ANIM_SPEED) * 1000) / 1000}${unit}`);
  document.querySelectorAll('animate, animateTransform, animateMotion, set').forEach((a) => {
    ['dur', 'begin'].forEach((attr) => {
      const v = a.getAttribute(attr);
      if (v && /^[\d.;\s-]*(ms|s)?[\d.;\sms-]*$/.test(v)) a.setAttribute(attr, scaleTime(v));
    });
  });
  const pageMascot = document.getElementById('page-mascot');
  let talkTimer = null;

  /* The hedgehog grows, says something in a big speech bubble, then shrinks back. */
  function mascotSay(pose, text) {
    setPageMascot(pose, text);
    if (!pageMascot) return;
    pageMascot.classList.add('is-talking');
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => {
      pageMascot.classList.remove('is-talking');
      setPageMascot('idle');
    }, 3200);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ---------- Sounds: a cheerful chime made in the browser (no audio files) ---------- */

  let audioCtx = null;
  let soundOn = true;
  try { soundOn = localStorage.getItem('ctw-sound') !== 'off'; } catch (e) { /* private mode */ }

  function getAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  // Browsers only allow sound after a click or key press, so wake the audio up on the first one.
  ['pointerdown', 'keydown'].forEach((type) => {
    document.addEventListener(type, () => { try { getAudio(); } catch (e) { /* ignore */ } }, { once: true });
  });

  function noiseSource(ctx, seconds) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }

  /* A gust of wind: hissing noise that swells, sweeps, and fades. */
  function whoosh() {
    if (!soundOn) return;
    try {
      const ctx = getAudio();
      if (!ctx) return;
      const t0 = ctx.currentTime;
      const src = noiseSource(ctx, 2.2);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(300, t0);
      filter.frequency.exponentialRampToValueAtTime(1300, t0 + 0.8);
      filter.frequency.exponentialRampToValueAtTime(350, t0 + 2.1);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.1);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + 2.2);
    } catch (e) { /* sound is a bonus */ }
  }
  const PANEL_SOUNDS = { wind: whoosh };

  function chime() {
    if (!soundOn) return;
    try {
      audioCtx = getAudio();
      if (!audioCtx) return;
      const t0 = audioCtx.currentTime;
      // The confetti "pop": a very short burst of noise
      const pop = noiseSource(audioCtx, 0.12);
      const popGain = audioCtx.createGain();
      popGain.gain.setValueAtTime(0.5, t0);
      popGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      pop.connect(popGain).connect(audioCtx.destination);
      pop.start(t0);
      // A quick rising "ta-da": C5, E5, G5, then a longer C6
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const start = t0 + i * 0.09;
        const length = i === 3 ? 0.5 : 0.16;
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.32, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + length + 0.05);
      });
    } catch (e) { /* sound is a bonus; never break the page over it */ }
  }

  // A small on/off switch so a whole classroom isn't chiming at once
  (function addSoundToggle() {
    if (!document.querySelector('.step-card')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sound-toggle';
    const paint = () => {
      btn.textContent = soundOn ? '\u{1F50A}' : '\u{1F507}';
      btn.setAttribute('aria-label', soundOn ? 'Sound is on. Turn sound off' : 'Sound is off. Turn sound on');
      btn.title = soundOn ? 'Sound on' : 'Sound off';
    };
    btn.addEventListener('click', () => {
      soundOn = !soundOn;
      try { localStorage.setItem('ctw-sound', soundOn ? 'on' : 'off'); } catch (e) { /* ignore */ }
      paint();
      if (soundOn) chime();
    });
    paint();
    document.body.appendChild(btn);
  })();

  /* A short burst of confetti from an element (skipped with reduced motion). */
  function confetti(fromEl) {
    chime();
    if (reduceMotion || !document.body.animate) return;
    const box = (fromEl || document.body).getBoundingClientRect();
    const x0 = box.left + box.width / 2;
    const y0 = box.top + Math.min(box.height / 2, 40);
    const colors = ['#e2703a', '#f2b544', '#3f8f5b', '#4f6f8f', '#c56bb5', '#7fc4e8'];
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    document.body.appendChild(layer);
    for (let i = 0; i < 70; i += 1) {
      const bit = document.createElement('span');
      bit.className = 'confetti-bit';
      bit.style.background = colors[i % colors.length];
      bit.style.left = `${x0}px`;
      bit.style.top = `${y0}px`;
      if (i % 3 === 0) bit.style.borderRadius = '50%';
      layer.appendChild(bit);
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
      const dist = 120 + Math.random() * 200;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      bit.animate([
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.2}px, ${dy + 260}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
      ], { duration: 1300 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    setTimeout(() => layer.remove(), 2200);
  }

  /* ---------- Vocabulary audio: a "Hear it" button on every new-word card ---------- */

  if ('speechSynthesis' in window) {
    document.querySelectorAll('.vocab-card').forEach((card) => {
      const word = card.querySelector('.vocab-word');
      if (!word || card.hasAttribute('data-no-audio')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vocab-audio';
      btn.setAttribute('aria-label', `Hear the word ${word.textContent}`);
      btn.innerHTML = '<span aria-hidden="true">&#128266;</span> Hear it';
      btn.addEventListener('click', () => {
        window.speechSynthesis.cancel();
        // data-say on the word gives the text to speak when it differs from what is written
        const u = new SpeechSynthesisUtterance(word.dataset.say || word.textContent);
        u.lang = 'en-US';
        u.rate = 0.8;
        u.onstart = () => btn.classList.add('is-playing');
        u.onend = u.onerror = () => btn.classList.remove('is-playing');
        window.speechSynthesis.speak(u);
      });
      word.insertAdjacentElement('afterend', btn);
    });
  }

  /* ---------- Step navigation / progress ---------- */

  const steps = Array.from(document.querySelectorAll('.step-card'));
  const progressLabel = document.getElementById('progress-label');
  const progressTrack = document.getElementById('progress-track');
  const progressFill = document.getElementById('progress-line-fill');
  const introCard = document.getElementById('mission-intro');
  const startMissionBtn = document.getElementById('start-mission-btn');
  let currentStep = 0;

  function goToIntro() {
    if (!introCard) return;
    steps.forEach((step) => step.classList.remove('active'));
    introCard.classList.remove('is-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function jumpToStep(index) {
    if (introCard) introCard.classList.add('is-hidden');
    currentStep = index;
    updateProgress();
    setPageMascot('idle');
  }

  if (startMissionBtn) {
    startMissionBtn.addEventListener('click', () => jumpToStep(0));
  }

  function buildProgressDots() {
    if (!progressTrack) return;
    steps.forEach((_, index) => {
      const dot = document.createElement('div');
      dot.className = 'progress-dot';
      dot.addEventListener('click', () => jumpToStep(index));
      progressTrack.appendChild(dot);
    });
  }

  function updateProgress() {
    const stepNumber = currentStep + 1;
    const percent = steps.length > 1 ? (currentStep / (steps.length - 1)) * 100 : 100;

    if (progressFill) progressFill.style.width = `calc(${percent}% - 12px)`;
    if (progressLabel) progressLabel.textContent = `Step ${stepNumber} of ${steps.length}`;

    steps.forEach((step, index) => {
      step.classList.toggle('active', index === currentStep);
    });

    if (progressTrack) {
      const dots = progressTrack.querySelectorAll('.progress-dot');
      dots.forEach((dot, index) => {
        dot.classList.toggle('is-current', index === currentStep);
        dot.classList.toggle('is-done', index < currentStep);
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('.next-btn').forEach((button) => {
    if (button.tagName === 'A') return;
    button.addEventListener('click', () => {
      if (currentStep < steps.length - 1) {
        currentStep += 1;
        updateProgress();
        setPageMascot('idle');
      }
    });
  });

  function wireStepFooters() {
    steps.forEach((card, index) => {
      const forward = card.querySelector(':scope > .next-btn, :scope > a.btn-accent');
      if (!forward) return;
      const canGoBack = index > 0 || Boolean(introCard);
      const footer = document.createElement('div');
      footer.className = 'step-footer' + (canGoBack ? '' : ' is-end');
      forward.parentNode.insertBefore(footer, forward);
      if (canGoBack) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'back-btn';
        back.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg> Back';
        back.addEventListener('click', () => {
          if (index === 0) {
            goToIntro();
            return;
          }
          if (currentStep > 0) {
            currentStep -= 1;
            updateProgress();
            setPageMascot('idle');
          }
        });
        footer.appendChild(back);
      }
      footer.appendChild(forward);
    });
  }

  /* ---------- Choice grids (ack / reveal) ---------- */

  function resetQuestionBlock(block) {
    const checkBtn = block.querySelector('.check-btn');
    const feedback = block.querySelector('.feedback-box');
    if (checkBtn) checkBtn.classList.add('is-ready');
    if (feedback) {
      feedback.classList.remove('is-correct', 'is-wrong');
      feedback.textContent = 'Pick a choice and submit.';
    }
  }

  document.querySelectorAll('.question-block .choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const grid = btn.closest('.choice-grid');
      const block = btn.closest('.question-block');
      grid.querySelectorAll('.choice-btn').forEach((b) => {
        b.classList.remove('selected', 'is-correct', 'is-wrong');
      });
      btn.classList.add('selected');
      if (block) resetQuestionBlock(block);
    });
  });

  function handleChoiceCheck(block) {
    const grid = block.querySelector('.choice-grid');
    const feedback = block.querySelector('.feedback-box');
    const selected = grid.querySelector('.choice-btn.selected');
    if (!selected || !feedback) return;

    const mode = grid.dataset.mode || 'ack';

    if (mode === 'reveal') {
      grid.querySelectorAll('.choice-btn').forEach((b) => {
        const isCorrect = b.dataset.correct === 'true';
        b.classList.toggle('is-correct', isCorrect);
        b.classList.toggle('is-wrong', b === selected && !isCorrect);
      });
      const wasCorrect = selected.dataset.correct === 'true';
      feedback.classList.toggle('is-correct', wasCorrect);
      feedback.classList.toggle('is-wrong', !wasCorrect);
      const explain = grid.dataset.explain || '';
      feedback.textContent = wasCorrect
        ? `Correct! ${explain}`.trim()
        : `Not quite — the correct answer is highlighted. ${explain}`.trim();
      if (wasCorrect) {
        confetti(selected);
        mascotSay('celebrate', pick(['Good job!', 'You got it!', 'Nice work!', 'Awesome!']));
      } else {
        mascotSay('sad', 'Nice try! The right answer is in green.');
      }
    } else {
      feedback.classList.remove('is-correct', 'is-wrong');
      feedback.textContent = grid.dataset.message || 'Nice choice!';
      confetti(selected);
      mascotSay('celebrate', pick(['Great prediction! Keep it in mind.', 'Keep your prediction! We\'ll check it later.']));
    }
  }

  /* ---------- Sequence builder (drag/tap-to-order) ---------- */

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* A locked "show the answer" button: one dot fills for every try that isn't right yet,
     and it opens once all the dots are full. It hints that help is coming without
     saying "after 5 tries", which would sound like the tries run out. Trying never stops. */
  const UNLOCK_AFTER = 5;
  function setUnlock(btn, fails, label) {
    if (fails >= UNLOCK_AFTER) {
      btn.disabled = false;
      btn.classList.remove('is-locked', 'is-hidden');
      btn.innerHTML = `&#128275; ${label}`;
      btn.removeAttribute('aria-label');
      return;
    }
    const dots = Array.from({ length: UNLOCK_AFTER }, (_, k) => `<span class="unlock-dot${k < fails ? ' is-on' : ''}"></span>`).join('');
    btn.disabled = true;
    btn.classList.add('is-locked');
    btn.classList.remove('is-hidden');
    btn.innerHTML = `&#128274; ${label} <span class="unlock-dots" aria-hidden="true">${dots}</span>`;
    btn.setAttribute('aria-label', `${label}: unlocks as you keep trying`);
  }

  function initSequenceBuilder(builder) {
    const answer = JSON.parse(builder.dataset.answer || '[]');
    const pool = builder.querySelector('.sequence-pool');
    const slotsWrap = builder.querySelector('.sequence-slots');
    const block = builder.closest('.sequence-block');
    const checkBtn = block ? block.querySelector('.check-btn') : null;
    const feedback = block ? block.querySelector('.feedback-box') : null;
    let failedAttempts = 0;

    let revealBtn = null;
    if (block) {
      revealBtn = document.createElement('button');
      revealBtn.type = 'button';
      revealBtn.className = 'reveal-btn';
      block.appendChild(revealBtn);
      setUnlock(revealBtn, 0, 'Show the answer');
    }

    function revealAnswer() {
      pool.innerHTML = '';
      Array.from(slotsWrap.children).forEach((slot, index) => {
        slot.classList.add('is-filled', 'is-correct');
        slot.classList.remove('is-incorrect');
        slot.dataset.text = answer[index];
        slot.innerHTML = '';
        const badge = document.createElement('span');
        badge.className = 'sequence-slot-index';
        badge.textContent = String(index + 1);
        slot.appendChild(badge);
        const label = document.createElement('span');
        label.textContent = answer[index];
        slot.appendChild(label);
      });
      if (checkBtn) checkBtn.classList.remove('is-ready');
      if (feedback) {
        feedback.classList.add('is-correct');
        feedback.classList.remove('is-wrong');
        feedback.textContent = "Here's the correct order.";
      }
      if (revealBtn) revealBtn.classList.add('is-hidden');
    }

    if (revealBtn) revealBtn.addEventListener('click', revealAnswer);

    slotsWrap.innerHTML = '';
    answer.forEach((_, index) => {
      const slot = document.createElement('div');
      slot.className = 'sequence-slot';
      slot.dataset.index = String(index);
      const badge = document.createElement('span');
      badge.className = 'sequence-slot-index';
      badge.textContent = String(index + 1);
      slot.appendChild(badge);
      slotsWrap.appendChild(slot);
    });

    pool.innerHTML = '';
    shuffle(answer).forEach((text) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'sequence-chip';
      chip.textContent = text;
      pool.appendChild(chip);
    });

    function syncReadyState() {
      const allFilled = Array.from(slotsWrap.children).every((s) => s.classList.contains('is-filled'));
      if (checkBtn) checkBtn.classList.toggle('is-ready', allFilled);
      if (feedback && !allFilled) {
        feedback.classList.remove('is-correct', 'is-wrong');
        feedback.textContent = 'Tap the cards to build the sequence, then submit.';
      }
      slotsWrap.querySelectorAll('.sequence-slot').forEach((s) => {
        s.classList.remove('is-correct', 'is-incorrect');
      });
    }

    pool.addEventListener('click', (event) => {
      const chip = event.target.closest('.sequence-chip');
      if (!chip) return;
      const emptySlot = Array.from(slotsWrap.children).find((s) => !s.classList.contains('is-filled'));
      if (!emptySlot) return;
      emptySlot.classList.add('is-filled');
      emptySlot.dataset.text = chip.textContent;
      const label = document.createElement('span');
      label.textContent = chip.textContent;
      emptySlot.appendChild(label);
      chip.remove();
      syncReadyState();
    });

    slotsWrap.addEventListener('click', (event) => {
      const slot = event.target.closest('.sequence-slot');
      if (!slot || !slot.classList.contains('is-filled')) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'sequence-chip';
      chip.textContent = slot.dataset.text;
      pool.appendChild(chip);
      slot.classList.remove('is-filled', 'is-correct', 'is-incorrect');
      delete slot.dataset.text;
      slot.innerHTML = '';
      const badge = document.createElement('span');
      badge.className = 'sequence-slot-index';
      badge.textContent = String(Number(slot.dataset.index) + 1);
      slot.appendChild(badge);
      syncReadyState();
    });

    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        if (!checkBtn.classList.contains('is-ready')) return;
        let correctCount = 0;
        Array.from(slotsWrap.children).forEach((slot, index) => {
          const isCorrect = slot.dataset.text === answer[index];
          slot.classList.toggle('is-correct', isCorrect);
          slot.classList.toggle('is-incorrect', !isCorrect);
          if (isCorrect) correctCount += 1;
        });
        const perfect = correctCount === answer.length;
        if (feedback) {
          feedback.classList.toggle('is-correct', perfect);
          feedback.classList.toggle('is-wrong', !perfect);
          feedback.textContent = perfect
            ? 'All in order! You solved it.'
            : `${correctCount} of ${answer.length} in the right spot — try swapping a few.`;
        }
        if (!perfect) {
          failedAttempts += 1;
          if (revealBtn) setUnlock(revealBtn, failedAttempts, 'Show the answer');
        } else {
          if (revealBtn) revealBtn.classList.add('is-hidden');
          confetti(checkBtn);
          mascotSay('celebrate', 'Perfect order! Good job!');
        }
      });
    }

    syncReadyState();
  }

  document.querySelectorAll('.sequence-builder').forEach(initSequenceBuilder);

  /* ---------- Unified Check button dispatch ---------- */

  document.querySelectorAll('.check-btn').forEach((btn) => {
    if (btn.closest('.sequence-block')) return; // handled in initSequenceBuilder
    btn.addEventListener('click', () => {
      if (!btn.classList.contains('is-ready')) return;
      const block = btn.closest('.question-block');
      if (block) handleChoiceCheck(block);
    });
  });

  /* ---------- Tabs ---------- */

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.tab-row');
      const scope = row.parentElement;
      row.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      scope.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('is-active', panel.dataset.tabPanel === btn.dataset.tab);
      });
    });
  });

  /* ---------- Generic reveal toggle ---------- */

  document.querySelectorAll('[data-reveal-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.revealTarget);
      if (!target) return;
      const nowHidden = target.classList.toggle('is-hidden');
      btn.textContent = nowHidden ? 'Reveal answer' : 'Hide answer';
    });
  });

  /* ---------- Code console ---------- */

  function escapeHtml(value) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  const TOKEN_PATTERN = /(#[^\n]*)|("[^"]*"|'[^']*')|\b(for|in|range|print|def|return|if|else|while|import|class|True|False|None)\b|\b(\d+)\b/g;

  function highlightCode(code) {
    const escaped = escapeHtml(code);
    return escaped.replace(TOKEN_PATTERN, (match, comment, string, keyword, number) => {
      if (comment) return `<span class="token-comment">${comment}</span>`;
      if (string) return `<span class="token-string">${string}</span>`;
      if (keyword) {
        const cls = keyword === 'print' ? 'token-builtin' : 'token-keyword';
        return `<span class="${cls}">${keyword}</span>`;
      }
      if (number) return `<span class="token-number">${number}</span>`;
      return match;
    });
  }

  function mountStaticCode() {
    document.querySelectorAll('[data-code-static]').forEach((el) => {
      el.innerHTML = highlightCode(el.textContent);
    });
  }

  /* A small, deliberately limited Python-subset interpreter: variable
     assignment (numbers, strings, True/False), "var + N" / "var - N"
     expressions, one or more "for var in range(N):" loops, "if / elif /
     else" chains with a bare-variable / "not var" / comparison condition,
     and print() with comma-separated args. Blocks are found by indentation
     and executed recursively, so a for-loop and an if-chain can nest
     inside each other. Deliberately not a general parser — scoped to what
     missions' code examples need, while surviving reasonable student edits. */
  function runSimplePythonCode(code) {
    const vars = {};
    const output = [];

    function evalValue(expr) {
      const trimmed = expr.trim();
      if (trimmed === 'True') return true;
      if (trimmed === 'False') return false;
      const strMatch = trimmed.match(/^["']([^"']*)["']$/);
      if (strMatch) return strMatch[1];
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
      /* Arithmetic over two or more operands, e.g. "a + b - c" or "x * 2 + 1".
         * and / bind tighter than + and -, as in Python. */
      const OPERAND = '(?:\\w+|-?\\d+(?:\\.\\d+)?)';
      if (new RegExp(`^${OPERAND}(?:\\s*[+\\-*/]\\s*${OPERAND})+$`).test(trimmed)) {
        const resolveOperand = (token) => (/^-?\d+(\.\d+)?$/.test(token) ? Number(token) : Number(vars[token] ?? 0));
        // Split into operands and operators; a "-" where an operand is expected is a negative sign.
        const tokens = [];
        let negateNext = false;
        (trimmed.match(/\d+(?:\.\d+)?|\w+|[+\-*/]/g) || []).forEach((tok) => {
          const prev = tokens[tokens.length - 1];
          const expectOperand = prev === undefined || /^[+\-*/]$/.test(prev);
          if (expectOperand && tok === '-') { negateNext = true; return; }
          tokens.push(negateNext ? `-${tok}` : tok);
          negateNext = false;
        });
        const resolveSigned = (tok) => (tok.startsWith('-') ? -resolveOperand(tok.slice(1)) : resolveOperand(tok));
        const terms = [resolveSigned(tokens[0])];
        const ops = [];
        for (let k = 1; k < tokens.length; k += 2) {
          const op = tokens[k];
          const value = resolveSigned(tokens[k + 1]);
          if (op === '*') terms[terms.length - 1] *= value;
          else if (op === '/') terms[terms.length - 1] /= value;
          else { ops.push(op); terms.push(value); }
        }
        return terms.slice(1).reduce((sum, value, k) => (ops[k] === '+' ? sum + value : sum - value), terms[0]);
      }
      /* Two tiny string helpers: name.count("A") and len(name). */
      const countMatch = trimmed.match(/^(\w+)\.count\(\s*["']([^"']*)["']\s*\)$/);
      if (countMatch) {
        const text = String(vars[countMatch[1]] ?? '');
        const needle = countMatch[2];
        return needle ? text.split(needle).length - 1 : text.length + 1;
      }
      const lenMatch = trimmed.match(/^len\(\s*(\w+)\s*\)$/);
      if (lenMatch) return String(vars[lenMatch[1]] ?? '').length;
      if (Object.prototype.hasOwnProperty.call(vars, trimmed)) return vars[trimmed];
      return trimmed;
    }

    function evalCondition(expr) {
      let trimmed = expr.trim();
      let negate = false;
      const notMatch = trimmed.match(/^not\s+(.+)$/);
      if (notMatch) {
        negate = true;
        trimmed = notMatch[1];
      }
      const cmpMatch = trimmed.match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
      let result;
      if (cmpMatch) {
        const left = evalValue(cmpMatch[1]);
        const right = evalValue(cmpMatch[3]);
        if (cmpMatch[2] === '==') result = left === right;
        else if (cmpMatch[2] === '!=') result = left !== right;
        else if (cmpMatch[2] === '>') result = left > right;
        else if (cmpMatch[2] === '<') result = left < right;
        else if (cmpMatch[2] === '>=') result = left >= right;
        else result = left <= right;
      } else {
        result = Boolean(evalValue(trimmed));
      }
      return negate ? !result : result;
    }

    function splitArgs(argsStr) {
      const parts = [];
      let current = '';
      let quote = null;
      for (const ch of argsStr) {
        if (quote) {
          current += ch;
          if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
          current += ch;
        } else if (ch === ',') {
          parts.push(current);
          current = '';
        } else {
          current += ch;
        }
      }
      if (current.trim()) parts.push(current);
      return parts;
    }

    function indentOf(line) {
      return (line.match(/^\s*/) || [''])[0].length;
    }

    function findBlockEnd(lines, bodyStart, indent, end) {
      let cursor = bodyStart;
      while (cursor < end) {
        const line = lines[cursor];
        if (line.trim() === '') {
          cursor += 1;
          continue;
        }
        if (indentOf(line) < indent) break;
        cursor += 1;
      }
      return cursor;
    }

    function runBlock(lines, start, end) {
      let i = start;
      while (i < end) {
        const line = lines[i];
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
          i += 1;
          continue;
        }

        const forMatch = trimmed.match(/^for\s+\w+\s+in\s+range\((\w+)\)\s*:$/);
        if (forMatch) {
          const bodyStart = i + 1;
          const bodyIndent = bodyStart < end ? indentOf(lines[bodyStart]) : indentOf(line) + 4;
          const bodyEnd = findBlockEnd(lines, bodyStart, bodyIndent, end);
          const arg = forMatch[1];
          const count = /^\d+$/.test(arg) ? Number(arg) : Number(vars[arg] ?? 0);
          for (let n = 0; n < count; n += 1) {
            runBlock(lines, bodyStart, bodyEnd);
          }
          i = bodyEnd;
          continue;
        }

        const ifMatch = trimmed.match(/^if\s+(.+):$/);
        if (ifMatch) {
          const headerIndent = indentOf(line);
          const branches = [];
          let cursor = i;

          let bodyStart = cursor + 1;
          let bodyIndent = bodyStart < end ? indentOf(lines[bodyStart]) : headerIndent + 4;
          let bodyEnd = findBlockEnd(lines, bodyStart, bodyIndent, end);
          branches.push({ condExpr: ifMatch[1], bodyStart, bodyEnd });
          cursor = bodyEnd;

          while (cursor < end) {
            const nextLine = lines[cursor];
            if (nextLine.trim() === '') {
              cursor += 1;
              continue;
            }
            if (indentOf(nextLine) !== headerIndent) break;
            const elifMatch = nextLine.trim().match(/^elif\s+(.+):$/);
            const elseMatch = nextLine.trim().match(/^else\s*:$/);
            if (elifMatch) {
              bodyStart = cursor + 1;
              bodyIndent = bodyStart < end ? indentOf(lines[bodyStart]) : headerIndent + 4;
              bodyEnd = findBlockEnd(lines, bodyStart, bodyIndent, end);
              branches.push({ condExpr: elifMatch[1], bodyStart, bodyEnd });
              cursor = bodyEnd;
            } else if (elseMatch) {
              bodyStart = cursor + 1;
              bodyIndent = bodyStart < end ? indentOf(lines[bodyStart]) : headerIndent + 4;
              bodyEnd = findBlockEnd(lines, bodyStart, bodyIndent, end);
              branches.push({ condExpr: null, bodyStart, bodyEnd });
              cursor = bodyEnd;
              break;
            } else {
              break;
            }
          }

          for (const branch of branches) {
            if (branch.condExpr === null || evalCondition(branch.condExpr)) {
              runBlock(lines, branch.bodyStart, branch.bodyEnd);
              break;
            }
          }
          i = cursor;
          continue;
        }

        const printMatch = trimmed.match(/^print\((.*)\)$/);
        if (printMatch) {
          const rendered = splitArgs(printMatch[1]).map((part) => {
            const strPart = part.trim().match(/^["']([^"']*)["']$/);
            if (strPart) return strPart[1];
            const val = evalValue(part);
            if (typeof val === 'boolean') return val ? 'True' : 'False';
            if (typeof val === 'number' && !Number.isInteger(val)) return String(Math.round(val * 10000) / 10000);
            return String(val);
          });
          output.push(rendered.join(' '));
          i += 1;
          continue;
        }

        const assignMatch = trimmed.match(/^(\w+)\s*=\s*(.+)$/);
        if (assignMatch) {
          vars[assignMatch[1]] = evalValue(assignMatch[2]);
          i += 1;
          continue;
        }

        i += 1;
      }
    }

    const lines = code.replace(/\r/g, '').split('\n');
    runBlock(lines, 0, lines.length);

    return { output: output.join('\n'), vars };
  }

  // Missions may run student code themselves (to check a challenge or draw a picture from it).
  window.CTW_runPython = runSimplePythonCode;

  /* Each .code-console on the page is wired up independently, so a single
     mission can have several runnable consoles (not just one shared editor).
     A console is matched by #mission-code (legacy single-console missions)
     or .mission-code-input (any number of consoles per page). */
  const consoleRefs = new Map();

  function initCodeConsole(consoleEl) {
    const ta = consoleEl.querySelector('#mission-code, .mission-code-input');
    if (!ta) return null;
    const output = consoleEl.querySelector('#code-output, .code-output');
    const runBtn = consoleEl.querySelector('#run-code-btn, .console-btn');
    const lineNumbersEl = consoleEl.querySelector('#line-numbers, .line-numbers');
    const highlightEl = consoleEl.querySelector('#code-highlight, .code-highlight');

    function updateView() {
      const value = ta.value || '';
      if (lineNumbersEl) lineNumbersEl.textContent = value.split('\n').map((_, index) => index + 1).join('\n');
      if (highlightEl) highlightEl.innerHTML = highlightCode(value);
    }

    updateView();

    if (runBtn && output) {
      runBtn.addEventListener('click', () => {
        output.textContent = 'Running...';
        output.classList.remove('has-run');
        try {
          const result = runSimplePythonCode(ta.value);
          output.textContent = result.output || 'No output yet.';
          output.classList.add('has-run');
        } catch (error) {
          output.textContent = `Error: ${error.message}`;
        }
      });
    }

    ta.addEventListener('input', updateView);
    if (highlightEl) {
      ta.addEventListener('scroll', () => {
        highlightEl.scrollTop = ta.scrollTop;
        highlightEl.scrollLeft = ta.scrollLeft;
      });
    }

    return { ta, updateView };
  }

  document.querySelectorAll('.code-console').forEach((consoleEl) => {
    const refs = initCodeConsole(consoleEl);
    if (refs) consoleRefs.set(consoleEl, refs);
  });

  /* ---------- Challenge stepper ----------
     window.MISSION_CHALLENGES, set by the mission's own mission.js, is an array of:
     { title, prompt, hint, validate(code) -> boolean, successMessage }
     The challenge box always binds to the #mission-code console (there is at
     most one challenge-box per mission page). */

  const challengeMissionCode = document.getElementById('mission-code');
  const challengeConsoleEl = challengeMissionCode ? challengeMissionCode.closest('.code-console') : null;
  const challengeConsoleRefs = challengeConsoleEl ? consoleRefs.get(challengeConsoleEl) : null;

  const challengeTitle = document.getElementById('challenge-title');
  const challengePrompt = document.getElementById('challenge-prompt');
  const challengeHint = document.getElementById('challenge-hint');
  const challengeCounter = document.getElementById('challenge-counter');
  const challengeFeedback = document.getElementById('challenge-feedback');
  const checkChallengeButton = document.getElementById('check-challenge');
  const hintButton = document.getElementById('hint-btn');
  const nextChallengeButton = document.getElementById('next-challenge');
  const revealChallengeButton = document.getElementById('reveal-challenge-btn');

  const challenges = window.MISSION_CHALLENGES || [];
  let challengeIndex = 0;
  let hintShown = false;
  const attempts = challenges.map(() => 0);
  const passed = challenges.map(() => false);

  function renderChallenge() {
    if (!challengeTitle || challenges.length === 0) return;
    const challenge = challenges[challengeIndex];

    challengeTitle.textContent = challenge.title;
    challengePrompt.textContent = challenge.prompt;
    challengeCounter.textContent = `Tries: ${attempts[challengeIndex]}`;
    challengeHint.textContent = challenge.hint;
    challengeHint.classList.toggle('is-hidden', !hintShown);

    if (passed[challengeIndex]) {
      challengeFeedback.innerHTML = `<strong>Correct!</strong> ${challenge.successMessage}`;
      challengeFeedback.classList.add('is-correct');
    } else {
      challengeFeedback.textContent = 'Edit the code and press Submit.';
      challengeFeedback.classList.remove('is-correct');
    }

    if (nextChallengeButton) {
      nextChallengeButton.classList.toggle('is-hidden', challengeIndex >= challenges.length - 1);
    }
    if (revealChallengeButton) {
      if (passed[challengeIndex] || !challenge.solution) revealChallengeButton.classList.add('is-hidden');
      else setUnlock(revealChallengeButton, attempts[challengeIndex], 'Show me the answer');
    }
  }

  if (hintButton) {
    hintButton.addEventListener('click', () => {
      hintShown = !hintShown;
      renderChallenge();
    });
  }

  if (checkChallengeButton && challengeMissionCode) {
    checkChallengeButton.addEventListener('click', () => {
      const challenge = challenges[challengeIndex];
      attempts[challengeIndex] += 1;
      challengeCounter.textContent = `Tries: ${attempts[challengeIndex]}`;

      if (challenge.validate(challengeMissionCode.value)) {
        passed[challengeIndex] = true;
        renderChallenge();
        confetti(checkChallengeButton);
        mascotSay('celebrate', pick(['You cracked the code!', 'Nice coding!', 'Challenge solved!']));
        return;
      }

      challengeFeedback.textContent = attempts[challengeIndex] >= UNLOCK_AFTER
        ? `Not yet. ${challenge.hint}`
        : 'Not yet. Give it another try.';
      challengeFeedback.classList.remove('is-correct');

      if (revealChallengeButton) {
        if (challenge.solution) setUnlock(revealChallengeButton, attempts[challengeIndex], 'Show me the answer');
      }
    });
  }

  if (revealChallengeButton && challengeMissionCode) {
    revealChallengeButton.addEventListener('click', () => {
      const challenge = challenges[challengeIndex];
      if (!challenge.solution) return;
      challengeMissionCode.value = challenge.solution;
      if (challengeConsoleRefs) challengeConsoleRefs.updateView();
      challengeFeedback.innerHTML = "<strong>Here's one way to do it</strong> &mdash; press Submit to confirm.";
      challengeFeedback.classList.remove('is-correct');
      revealChallengeButton.classList.add('is-hidden');
    });
  }

  if (nextChallengeButton) {
    nextChallengeButton.addEventListener('click', () => {
      if (challengeIndex < challenges.length - 1) {
        challengeIndex += 1;
        hintShown = false;
        renderChallenge();
      }
    });
  }

  /* ---------- Storyboards ----------
     A .storyboard holds .story-panel children (a picture + a caption). The
     engine shows one panel at a time with its own Back / Next controls, so a
     process is read one picture at a time. Without this script every panel
     simply shows, stacked. Panels restart their CSS animations when shown. */

  function initStoryboard(board) {
    const panels = Array.from(board.querySelectorAll(':scope > .story-panel'));
    if (panels.length < 2) return;
    board.classList.add('is-enhanced');

    const nav = document.createElement('div');
    nav.className = 'story-nav';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'story-btn';
    back.innerHTML = '&larr; Back';
    const dots = document.createElement('div');
    dots.className = 'story-dots';
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'story-btn story-btn-next';

    const dotEls = panels.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'story-dot';
      dot.setAttribute('aria-label', `Picture ${i + 1} of ${panels.length}`);
      dot.addEventListener('click', () => show(i, true));
      dots.appendChild(dot);
      return dot;
    });
    // "Picture 1 of 3" says where you are; the Next button just says Next.
    const middle = document.createElement('div');
    middle.className = 'story-where';
    const count = document.createElement('span');
    count.className = 'story-count';
    count.setAttribute('aria-live', 'polite');
    middle.append(count, dots);
    nav.append(back, middle, next);
    board.appendChild(nav);

    let index = 0;
    function show(i, fromClick) {
      index = i;
      panels.forEach((p, k) => p.classList.toggle('is-current', k === i));
      const sound = PANEL_SOUNDS[panels[i].dataset.sound];
      if (fromClick && sound) sound();
      dotEls.forEach((d, k) => d.classList.toggle('is-on', k <= i));
      back.disabled = i === 0;
      const last = i === panels.length - 1;
      count.textContent = `Picture ${i + 1} of ${panels.length}`;
      next.innerHTML = last ? 'See it again &#8635;' : 'Next picture &rarr;';
      next.classList.toggle('is-done', last);
    }
    back.addEventListener('click', () => { if (index > 0) show(index - 1, true); });
    next.addEventListener('click', () => show(index < panels.length - 1 ? index + 1 : 0, true));
    show(0);
  }

  document.querySelectorAll('.storyboard').forEach(initStoryboard);

  /* ---------- Init ---------- */

  buildProgressDots();
  mountStaticCode();
  updateProgress();
  if (introCard) {
    steps.forEach((step) => step.classList.remove('active'));
  }
  renderChallenge();
  wireStepFooters();
})();
