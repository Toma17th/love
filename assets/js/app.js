/* ============================================================
   НАСТЯ · САЙТ-ПРИЗНАНИЕ — логика и интерактив
   ============================================================ */
(function () {
  'use strict';

  /* ---------- ХЕЛПЕРЫ ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pad2 = (n) => String(n).padStart(2, '0');
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;
  const motionCallbacks = [];

  motionQuery.addEventListener && motionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    motionCallbacks.forEach((fn) => { try { fn(reducedMotion); } catch (err) { /* noop */ } });
  });

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /* ---------- ДАННЫЕ ИЗ CONFIG.JS ---------- */
  const CFG = window.SITE_CONFIG || {};
  const herName = (CFG.herName || 'Настя').trim() || 'Настя';
  const fromName = (CFG.fromName || '').trim();

  const DATA = {
    reasons: (Array.isArray(CFG.reasons) && CFG.reasons.length)
      ? CFG.reasons
      : [{ tag: 'просто так', text: 'За то, что ты есть. И за то, что я есть рядом с тобой.' }],
    stats: (Array.isArray(CFG.stats) && CFG.stats.length)
      ? CFG.stats
      : [{ value: '∞', title: 'причин любить тебя', note: 'и каждая — правда' }],
    timeline: (Array.isArray(CFG.timeline) && CFG.timeline.length)
      ? CFG.timeline
      : [{ tag: 'глава первая', title: 'Ты', text: 'Всё самое важное началось с тебя.' }],
    letter: Object.assign({
      greeting: herName + ', привет.',
      paragraphs: [
        'Я долго думал, как сказать всё то, что чувствую. Но слова всё равно кажутся меньше того, что происходит у меня внутри, когда ты рядом.',
        'Спасибо, что ты есть. За твою улыбку, за твоё тепло и за то, что с тобой даже обычные дни становятся любимыми.',
        'Я люблю тебя просто потому, что ты — это ты. И это самое настоящее, что есть в моей жизни.',
        'Ты — моё самое любимое место на земле.'
      ],
      signature: 'Твой. Навсегда.',
      ps: 'Если вдруг забудешь, как сильно я тебя люблю, — просто открой эту страницу снова.'
    }, CFG.letter || {})
  };

  /* ---------- НАПОЛНЕНИЕ БЛОКОВ ---------- */
  function renderContent() {
    // Статистика
    const statsRoot = $('#stats');
    if (statsRoot) {
      statsRoot.innerHTML = '';
      statsRoot.style.setProperty('--cols', String(DATA.stats.length));
      DATA.stats.forEach((item) => {
        const card = el('div', 'stat-card');
        card.append(
          el('span', 'stat-card__value', item.value),
          el('span', 'stat-card__title', item.title),
          el('span', 'stat-card__note', item.note)
        );
        statsRoot.append(card);
      });
    }

    // Главы истории
    const stepsRoot = $('#timelineSteps');
    if (stepsRoot) {
      stepsRoot.innerHTML = '';
      stepsRoot.style.setProperty('--cols', String(DATA.timeline.length));
      DATA.timeline.forEach((item, i) => {
        const step = el('article', 'story-step reveal');
        step.style.setProperty('--delay', (i * 0.08) + 's');
        step.dataset.step = String(i);

        const dot = el('span', 'story-step__dot', pad2(i + 1));
        dot.setAttribute('aria-hidden', 'true');

        const card = el('div', 'story-step__card');
        card.append(
          el('span', 'story-step__tag', item.tag || ('глава ' + pad2(i + 1))),
          el('h3', 'story-step__title', item.title || ''),
          el('p', 'story-step__text', item.text || '')
        );

        step.append(dot, card);
        stepsRoot.append(step);
      });
    }

    // Письмо
    const letter = DATA.letter;
    const greeting = $('#letterGreeting');
    if (greeting) greeting.textContent = letter.greeting || (herName + ', привет.');

    const body = $('#letterBody');
    if (body) {
      body.innerHTML = '';
      (Array.isArray(letter.paragraphs) ? letter.paragraphs : []).forEach((text) => {
        body.append(el('p', null, text));
      });
    }

    let signature = letter.signature || 'Твой. Навсегда.';
    if (fromName) signature = 'Твой, ' + fromName + '. Навсегда.';
    const sigEl = $('#letterSignature');
    if (sigEl) sigEl.textContent = signature;

    const psEl = $('#letterPs');
    if (psEl) psEl.textContent = letter.ps ? ('P.S. ' + letter.ps) : '';

    const seal = $('#envelopeSeal');
    if (seal) seal.textContent = herName.charAt(0).toUpperCase() || 'Н';
    const peek = $('#envelopePeekName');
    if (peek && herName !== 'Настя') peek.textContent = herName;

    // Прогресс причин
    const progress = $('#reasonProgress');
    if (progress) {
      progress.innerHTML = '';
      DATA.reasons.forEach(() => progress.append(el('span')));
    }
    const total = $('#reasonTotal');
    if (total) total.textContent = pad2(DATA.reasons.length);
  }

  /* ---------- ПОЯВЛЕНИЕ ПРИ СКРОЛЛЕ ---------- */
  function revealAll() {
    $$('.reveal').forEach((node) => node.classList.add('is-visible'));
  }

  function initReveal() {
    // Элементы с data-reveal тоже получают плавное появление
    $$('[data-reveal]').forEach((node) => node.classList.add('reveal'));
    const nodes = $$('.reveal');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    nodes.forEach((node) => io.observe(node));
    motionCallbacks.push((isReduced) => { if (isReduced) revealAll(); });
  }

  /* ---------- СКРОЛЛ: ШАПКА, ПРОГРЕСС, АКТИВНЫЙ ПУНКТ ---------- */
  function initScrollUI() {
    const nav = $('#nav');
    const bar = $('#scrollProgress');
    const sectionIds = ['reasons', 'feelings', 'story', 'letter'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    const navLinks = $$('.nav__links a');
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      if (nav) nav.classList.toggle('is-scrolled', y > 24);

      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (bar) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';

      const marker = window.innerHeight * 0.45;
      let currentId = null;
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) currentId = section.id;
      });
      navLinks.forEach((link) => link.classList.toggle('is-current', link.dataset.nav === currentId));

      if (typeof updateTimeline === 'function') updateTimeline();
    };

    const request = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
  }

  /* ---------- СВЕЧЕНИЕ ЗА КУРСОРОМ ---------- */
  function initCursorGlow() {
    const glow = $('#cursorGlow');
    if (!glow) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let shown = false;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let raf = null;

    const render = () => {
      raf = null;
      x = lerp(x, tx, 0.16);
      y = lerp(y, ty, 0.16);
      glow.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0)';
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) raf = requestAnimationFrame(render);
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!shown) {
        shown = true;
        x = e.clientX;
        y = e.clientY;
        glow.classList.add('is-on');
      }
      tx = e.clientX;
      ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(render);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      shown = false;
      glow.classList.remove('is-on');
    });
    window.addEventListener('blur', () => {
      shown = false;
      glow.classList.remove('is-on');
    });
  }

  /* ---------- ПЫЛИНКИ НА ФОНЕ ---------- */
  function initDust() {
    const canvas = $('#dust');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = [[255, 150, 160], [255, 205, 160], [215, 160, 255], [255, 240, 225]];
    let w = 0, h = 0, dpr = 1, motes = [], raf = null;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.round((w * h) / 30000), 22, 68);
      motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: rand(0.7, 2.1),
          a: rand(0.14, 0.46),
          c: pick(colors),
          vx: rand(-4, 4),
          vy: rand(-10, -2),
          ph: rand(0, Math.PI * 2),
          sp: rand(0.4, 1.2)
        });
      }
    }

    function draw(time) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const twinkle = 0.55 + 0.45 * Math.sin(time * 0.001 * m.sp + m.ph);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + m.c[0] + ',' + m.c[1] + ',' + m.c[2] + ',' + (m.a * twinkle).toFixed(3) + ')';
        ctx.fill();
      }
    }

    let last = 0;
    function frame(now) {
      raf = null;
      if (document.hidden || reducedMotion) return;
      const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
      last = now;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -8) { m.y = h + 8; m.x = Math.random() * w; }
        if (m.x < -8) m.x = w + 8;
        if (m.x > w + 8) m.x = -8;
      }
      draw(now);
      raf = requestAnimationFrame(frame);
    }

    function ensure() {
      if (reducedMotion || document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        draw(performance.now());
        return;
      }
      if (!raf) raf = requestAnimationFrame(frame);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { build(); ensure(); }, 140);
    });
    document.addEventListener('visibilitychange', ensure);
    motionCallbacks.push(() => { last = 0; ensure(); });

    build();
    ensure();
  }

  /* ---------- СЕРДЕЧКИ-КОНФЕТТИ ---------- */
  const CONFETTI_COLORS = ['#ff7d99', '#ffb0a0', '#ffd6a3', '#d59cff', '#fff1e6', '#ff4f7c'];
  const CONFETTI_GLYPHS = ['♥', '♥', '♥', '♡', '✦', '✧'];

  function getConfettiLayer() {
    let layer = document.getElementById('confettiLayer');
    if (!layer) {
      layer = el('div', 'confetti-layer');
      layer.id = 'confettiLayer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
    }
    return layer;
  }

  function burstHearts(x, y, options) {
    if (reducedMotion) return;
    const opts = options || {};
    const layer = getConfettiLayer();
    const count = opts.count || 28;
    const power = opts.power || 1;
    const lift = opts.lift === undefined ? 1 : opts.lift;
    const spread = opts.spread === undefined ? 1 : opts.spread;
    const fullCircle = !!opts.fullCircle;

    for (let i = 0; i < count; i++) {
      const piece = el('span', 'confetti-piece', pick(CONFETTI_GLYPHS));
      const angle = fullCircle
        ? rand(0, Math.PI * 2)
        : -Math.PI / 2 + (Math.random() - 0.5) * 2.2 * spread;
      const dist = rand(80, 330) * power;
      let dx = Math.cos(angle) * dist;
      let dy = Math.sin(angle) * dist * 0.9;
      dy -= rand(10, 55) * lift;
      const fall = rand(30, 95) * lift;
      const liftPx = rand(16, 70) * lift;
      const fx = dx;
      const fy = dy + fall;
      const rot = rand(-460, 460);
      piece.style.left = x + 'px';
      piece.style.top = y + 'px';
      piece.style.color = pick(CONFETTI_COLORS);
      piece.style.fontSize = rand(13, 31) * (opts.scale || 1) + 'px';
      piece.style.setProperty('--mx', (dx * 0.76).toFixed(1) + 'px');
      piece.style.setProperty('--my', (dy * 0.76 - liftPx).toFixed(1) + 'px');
      piece.style.setProperty('--fx', fx.toFixed(1) + 'px');
      piece.style.setProperty('--fy', fy.toFixed(1) + 'px');
      piece.style.setProperty('--rm', (rot * 0.6).toFixed(0) + 'deg');
      piece.style.setProperty('--rot', rot.toFixed(0) + 'deg');
      piece.style.setProperty('--dur', rand(1.35, 2.25).toFixed(2) + 's');
      piece.style.setProperty('--delay', rand(0, 0.16).toFixed(2) + 's');
      piece.addEventListener('animationend', () => piece.remove(), { once: true });
      layer.append(piece);
    }
  }

  /* ---------- НЕЖНАЯ ФОНОВАЯ МЕЛОДИЯ (WEB AUDIO) ---------- */
  class LoveAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.bus = null;
      this.playing = false;
      this.timer = null;
      this.nextBar = 0;
      this.bar = 0;
      this.barLen = 6.6;
      // Аккорды в ре мажоре: Dmaj9 → Bm9 → Gmaj9 → Aadd9
      this.chords = [
        [50, 57, 61, 64, 66, 69],
        [47, 54, 57, 61, 62, 66],
        [43, 50, 54, 57, 59, 62],
        [45, 52, 57, 61, 64, 71]
      ];
      this.pattern = [2, 3, 4, 5, 3, 4, 5, 4, 3, 4];
    }

    get supported() {
      return !!(window.AudioContext || window.webkitAudioContext);
    }

    setup() {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(ctx.destination);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2500;
      lowpass.Q.value = 0.4;
      lowpass.connect(this.master);
      this.bus = lowpass;

      // Мягкое эхо для «музыкальной шкатулки»
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.37;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      const wet = ctx.createGain();
      wet.gain.value = 0.26;
      this.bus.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(this.master);
    }

    async start() {
      if (!this.supported) throw new Error('Web Audio is not supported');
      if (!this.ctx) this.setup();
      if (this.ctx.state === 'suspended') await this.ctx.resume();

      this.playing = true;
      const now = this.ctx.currentTime;
      const g = this.master.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(g.value, 0.0001), now);
      g.linearRampToValueAtTime(0.62, now + 1.8);

      this.nextBar = now + 0.16;
      this.bar = 0;
      this.schedule();
      clearInterval(this.timer);
      this.timer = setInterval(() => this.schedule(), 240);
    }

    stop() {
      this.playing = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.ctx) {
        const now = this.ctx.currentTime;
        const g = this.master.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(g.value, 0.0001), now);
        g.linearRampToValueAtTime(0.0001, now + 0.7);
      }
    }

    async toggle() {
      if (this.playing) {
        this.stop();
        return false;
      }
      await this.start();
      return true;
    }

    schedule() {
      if (!this.playing || !this.ctx) return;
      const horizon = this.ctx.currentTime + 0.9;
      let safety = 0;
      while (this.nextBar < horizon && safety < 4) {
        this.scheduleBar(this.nextBar, this.bar);
        this.nextBar += this.barLen;
        this.bar++;
        safety++;
      }
    }

    scheduleBar(t, index) {
      const chord = this.chords[index % this.chords.length];

      // Тёплые «подушки»-аккорды
      for (let i = 0; i < chord.length; i++) {
        this.pad(chord[i], t + i * 0.055, this.barLen + 0.8, i === 0 ? 0.036 : 0.024);
      }

      // Перебор, как на музыкальной шкатулке
      for (let s = 0; s < this.pattern.length; s++) {
        if (s === 3 && index % 2 === 1) continue;
        if (Math.random() < 0.07) continue;
        const note = chord[this.pattern[s] % chord.length] + 12 + ((s === 5 || s === 9) ? 12 : 0);
        this.pluck(note, t + 0.45 + s * 0.57 + rand(-0.012, 0.012), rand(0.034, 0.05), 1.9);
      }

      // Редкая искорка сверху
      if (index % 2 === 0) {
        this.pluck(chord[4] + 24, t + 3.35, 0.03, 2.4);
      }
    }

    pad(midi, t, dur, gain) {
      const ctx = this.ctx;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain, t + 1.6);
      env.gain.setValueAtTime(gain, t + dur - 2.2);
      env.gain.linearRampToValueAtTime(0.0001, t + dur);
      env.connect(this.bus);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = freq;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = freq;
      osc2.detune.value = rand(5, 9);
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.value = 0.16;

      osc1.connect(env);
      osc2.connect(osc2Gain);
      osc2Gain.connect(env);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.06);
      osc2.stop(t + dur + 0.06);
      osc1.onended = () => {
        try { osc1.disconnect(); osc2.disconnect(); osc2Gain.disconnect(); env.disconnect(); } catch (err) { /* noop */ }
      };
    }

    pluck(midi, t, gain, dur) {
      if (!this.ctx || !this.bus) return;
      const ctx = this.ctx;
      const start = Math.max(t, ctx.currentTime + 0.005);
      const freq = 440 * Math.pow(2, (midi - 69) / 12);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.value = freq * 2.002;
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.16;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(this.bus);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.06);
      overtone.stop(start + dur + 0.06);
      osc.onended = () => {
        try { osc.disconnect(); overtone.disconnect(); overtoneGain.disconnect(); env.disconnect(); } catch (err) { /* noop */ }
      };
    }

    chime(notes) {
      if (!this.playing || !this.ctx) return;
      const list = notes || [78, 81, 86];
      const now = this.ctx.currentTime + 0.02;
      list.forEach((midi, i) => this.pluck(midi, now + i * 0.085, 0.05, 1.9));
    }
  }

  /* ---------- СЕРДЦЕ ИЗ ЧАСТИЦ В HERO ---------- */
  class HeartField {
    constructor(canvas) {
      this.canvas = canvas;
      this.stage = canvas.closest('.heart-stage') || canvas.parentElement;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) return;

      this.colors = [
        { rgb: [255, 107, 139] },  // роза
        { rgb: [255, 160, 168] },  // розовый
        { rgb: [255, 177, 140] },  // персик
        { rgb: [255, 214, 163] },  // золото
        { rgb: [199, 155, 255] },  // сирень
        { rgb: [255, 242, 230] }   // тёплый белый
      ];
      this.sprites = this.makeSprites();

      this.particles = [];
      this.motes = [];
      this.w = 0; this.h = 0; this.dpr = 1;
      this.scale = 10; this.cx = 0; this.cy = 0;
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false };
      this.running = false;
      this.raf = null;
      this.visible = true;
      this.lastDraw = 0;
      this.resizeTimer = null;

      this.boundTick = this.tick.bind(this);
      this.resize(true);
      this.bind();

      if ('IntersectionObserver' in window) {
        this.io = new IntersectionObserver((entries) => {
          this.visible = entries[0].isIntersecting;
          this.sync();
        }, { threshold: 0.04 });
        this.io.observe(this.stage);
      }
      document.addEventListener('visibilitychange', () => this.sync());

      motionCallbacks.push((isReduced) => {
        if (isReduced) { this.stop(); this.draw(0); } else { this.sync(); }
      });

      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => {
          if (this.resizeTimer) cancelAnimationFrame(this.resizeTimer);
          this.resizeTimer = requestAnimationFrame(() => {
            this.resizeTimer = null;
            this.resize();
          });
        });
        this.ro.observe(this.stage);
      } else {
        window.addEventListener('resize', () => {
          clearTimeout(this.resizeTimer);
          this.resizeTimer = setTimeout(() => this.resize(), 120);
        });
      }

      this.sync();
    }

    makeSprites() {
      return this.colors.map((color) => {
        const size = 64;
        const cv = document.createElement('canvas');
        cv.width = cv.height = size;
        const c = cv.getContext('2d');
        const rgb = color.rgb;
        const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.96)');
        g.addColorStop(0.18, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.92)');
        g.addColorStop(0.46, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.34)');
        g.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
        return cv;
      });
    }

    // Точка параметрического сердца; координаты уже отцентрированы
    heartPoint(t) {
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 2.4;
      return [x, y];
    }

    heartWave(time) {
      const t = ((time / 1000) % 1.4) / 1.4;
      const g = (x, m, s) => Math.exp(-0.5 * Math.pow((x - m) / s, 2));
      return 0.075 * g(t, 0.08, 0.045) + 0.042 * g(t, 0.25, 0.06);
    }

    resize(force) {
      const rect = this.stage.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height || rect.width;
      if (!w || !h) return;
      if (!force && Math.abs(w - this.w) < 1 && Math.abs(h - this.h) < 1) return;

      this.w = w; this.h = h;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.round(w * this.dpr));
      this.canvas.height = Math.max(1, Math.round(h * this.dpr));
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.cx = w / 2;
      this.cy = h * 0.485;
      this.scale = Math.min(w, h) * 0.0208;
      if (!this.pointer.active) {
        this.pointer.x = this.pointer.tx = this.cx;
        this.pointer.y = this.pointer.ty = this.cy;
      }
      this.build();
      if (!this.running) this.draw(0);
    }

    build() {
      const w = this.w, h = this.h;
      const count = clamp(Math.round((w * h) / 560), 260, 680);
      const edgeCount = Math.round(count * 0.58);
      const edgeColors = [0, 0, 1, 1, 1, 2, 3, 5];
      const innerColors = [0, 0, 1, 2, 3, 4, 5, 4];

      this.particles = [];
      for (let i = 0; i < count; i++) {
        const edge = i < edgeCount;
        const t = rand(0, Math.PI * 2);
        const r = edge ? rand(0.975, 1.032) : Math.pow(Math.random(), 0.58) * 0.93;
        const pt = this.heartPoint(t);
        this.particles.push({
          bx: pt[0] * r,
          by: pt[1] * r,
          r: r,
          edge: edge,
          colorIdx: pick(edge ? edgeColors : innerColors),
          size: edge ? rand(1.55, 2.9) : rand(0.85, 2.15),
          alpha: edge ? rand(0.58, 0.96) : rand(0.2, 0.58),
          tw: rand(0.6, 2.2),
          ph: rand(0, Math.PI * 2),
          depth: rand(0.55, 1.2),
          ox: 0, oy: 0, vx: 0, vy: 0
        });
      }

      const moteCount = w < 430 ? 16 : 28;
      this.motes = [];
      for (let i = 0; i < moteCount; i++) {
        const ang = rand(0, Math.PI * 2);
        const rad = rand(0.38, 0.57) * Math.min(w, h);
        this.motes.push({
          mx: this.cx + Math.cos(ang) * rad,
          my: this.cy + Math.sin(ang) * rad * 0.92,
          colorIdx: pick([0, 1, 2, 3, 4, 5]),
          size: rand(1.3, 3.3),
          alpha: rand(0.16, 0.48),
          tw: rand(0.5, 1.4),
          ph: rand(0, Math.PI * 2),
          drift: rand(4, 12),
          driftSpeed: rand(0.25, 0.7)
        });
      }
    }

    bind() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (reducedMotion) return;
        this.burst(e.clientX, e.clientY);
        burstHearts(e.clientX, e.clientY, { count: 7, power: 0.62, lift: 0.65, spread: 1.1, scale: 0.85 });
      });

      const move = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        this.pointer.tx = (e.clientX - rect.left) * (this.w / rect.width);
        this.pointer.ty = (e.clientY - rect.top) * (this.h / rect.height);
        this.pointer.active = true;
      };
      const reset = () => {
        this.pointer.active = false;
        this.pointer.tx = this.cx;
        this.pointer.ty = this.cy;
      };

      this.stage.addEventListener('pointermove', move, { passive: true });
      this.stage.addEventListener('pointerleave', reset);
      this.stage.addEventListener('pointercancel', reset);
      this.stage.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') reset(); });
    }

    burst(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (clientX - rect.left) * (this.w / rect.width);
      const y = (clientY - rect.top) * (this.h / rect.height);
      const clickRadius = this.w * 0.55;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const px = this.cx + p.bx * this.scale;
        const py = this.cy + p.by * this.scale;
        const dx = px - x;
        const dy = py - y;
        const dist = Math.hypot(dx, dy) || 1;
        const force = clamp(1 - dist / clickRadius, 0, 1);
        const rad = Math.hypot(p.bx, p.by) || 1;
        const nx = p.bx / rad;
        const ny = p.by / rad;
        const speed = rand(35, 120) * (p.edge ? 1 : 0.75) + force * rand(150, 520);
        p.vx += (nx * 0.5 + (dx / dist) * 0.95 * force) * speed;
        p.vy += (ny * 0.5 + (dy / dist) * 0.95 * force) * speed;
      }
    }

    tick(time) {
      this.raf = null;
      if (!this.running) return;
      if (this.visible && !document.hidden && !reducedMotion) {
        this.draw(time);
        this.raf = requestAnimationFrame(this.boundTick);
      } else {
        this.running = false;
      }
    }

    sync() {
      if (reducedMotion) {
        this.stop();
        this.draw(0);
        return;
      }
      const should = this.visible && !document.hidden;
      if (should && !this.running) {
        this.running = true;
        this.lastDraw = 0;
        this.raf = requestAnimationFrame(this.boundTick);
      } else if (!should) {
        this.stop();
      }
    }

    stop() {
      this.running = false;
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = null;
      }
    }

    traceHeart(ctx, scale) {
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const pt = this.heartPoint((i / 72) * Math.PI * 2);
        const x = this.cx + pt[0] * scale;
        const y = this.cy + pt[1] * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    draw(time) {
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const cx = this.cx, cy = this.cy;
      const pointer = this.pointer;
      const s = this.scale;

      ctx.clearRect(0, 0, w, h);

      if (!reducedMotion) {
        pointer.x = lerp(pointer.x, pointer.tx, 0.08);
        pointer.y = lerp(pointer.y, pointer.ty, 0.08);
      } else {
        pointer.x = pointer.tx = cx;
        pointer.y = pointer.ty = cy;
      }
      const dxp = clamp((pointer.x - cx) / (w * 0.5), -1.2, 1.2);
      const dyp = clamp((pointer.y - cy) / (h * 0.5), -1.2, 1.2);

      const beat = reducedMotion ? 0.025 : this.heartWave(time);
      const pulse = 1 + beat;

      // Мягкое свечение позади сердца
      ctx.globalCompositeOperation = 'source-over';
      const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 20);
      aura.addColorStop(0, 'rgba(255, 84, 126, ' + (0.17 + beat * 1.6).toFixed(3) + ')');
      aura.addColorStop(0.55, 'rgba(255, 112, 150, ' + (0.06 + beat * 0.6).toFixed(3) + ')');
      aura.addColorStop(1, 'rgba(255, 112, 150, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Полупрозрачная основа сердца
      ctx.save();
      this.traceHeart(ctx, s * pulse);
      const fill = ctx.createRadialGradient(cx, cy + s * 1.5, s * 1.5, cx, cy, s * 15);
      fill.addColorStop(0, 'rgba(255, 108, 146, 0.24)');
      fill.addColorStop(0.55, 'rgba(255, 82, 130, 0.08)');
      fill.addColorStop(1, 'rgba(255, 82, 130, 0)');
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 155, 175, ' + (0.17 + beat * 0.8).toFixed(3) + ')';
      ctx.shadowColor = 'rgba(255, 92, 140, 0.7)';
      ctx.shadowBlur = 26;
      ctx.stroke();
      ctx.restore();

      // Светящиеся пылинки вокруг
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const a = time * 0.001 * m.driftSpeed + m.ph;
        const mx = m.mx + Math.cos(a) * m.drift + dxp * 6;
        const my = m.my + Math.sin(a * 1.3) * m.drift * 0.7 + dyp * 5;
        const tw = 0.5 + 0.5 * Math.sin(time * 0.001 * m.tw + m.ph);
        const d = m.size * (2.2 + tw * 1.8);
        ctx.globalAlpha = m.alpha * (0.45 + tw * 0.55);
        ctx.drawImage(this.sprites[m.colorIdx], mx - d / 2, my - d / 2, d, d);
      }

      // Частицы сердца
      const now = time || 1;
      const dt = clamp((now - (this.lastDraw || now - 16)) / 1000, 0.001, 0.033);
      this.lastDraw = now;
      const damping = Math.exp(-4.2 * dt);
      const baseScale = s * pulse;
      const px = cx + dxp * 6;
      const py = cy + dyp * 5;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];

        if (!reducedMotion) {
          p.vx += -p.ox * 34 * dt;
          p.vy += -p.oy * 34 * dt;
          p.vx *= damping;
          p.vy *= damping;
          p.ox += p.vx * dt;
          p.oy += p.vy * dt;
        }

        const tw = 0.72 + 0.28 * Math.sin(time * 0.001 * p.tw + p.ph);
        const shimmer = 1 + 0.011 * Math.sin(time * 0.001 * p.tw * 0.55 + p.ph);
        const x = px + p.bx * baseScale * shimmer + p.ox + dxp * 12 * p.depth;
        const y = py + p.by * baseScale * shimmer + p.oy + dyp * 9 * p.depth;

        const size = p.size * (0.86 + 0.3 * tw);
        const d = size * 3.9;
        ctx.globalAlpha = clamp(p.alpha * tw, 0, 1);
        ctx.drawImage(this.sprites[p.colorIdx], x - d / 2, y - d / 2, d, d);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- ПРИЧИНЫ: «ЗА ЧТО Я ТЕБЯ ЛЮБЛЮ» ---------- */
  function initReasons(audio) {
    const orb = $('#reasonOrb');
    const card = $('.reason-card');
    const textEl = $('#reasonText');
    const tagEl = $('#reasonTag');
    const indexEl = $('#reasonIndex');
    const prevBtn = $('#reasonPrev');
    const nextBtn = $('#reasonNext');
    const progress = $('#reasonProgress');
    if (!orb || !card || !textEl) return;

    const list = DATA.reasons;
    const bars = progress ? $$('span', progress) : [];
    const chimeSets = [[78, 81, 86], [76, 81, 85], [74, 78, 81], [79, 83, 86]];
    let index = 0;
    let switching = false;
    let pending = null;
    let switchTimer = null;
    let pulseTimer = null;

    function paint() {
      const item = list[index] || {};
      textEl.textContent = item.text || '';
      if (tagEl) tagEl.textContent = item.tag || 'просто так';
      if (indexEl) indexEl.textContent = pad2(index + 1);
      bars.forEach((bar, i) => {
        bar.classList.toggle('is-current', i === index);
        bar.classList.toggle('is-done', i < index);
      });
    }

    function pulseOrb() {
      orb.classList.remove('is-pulsing');
      void orb.offsetWidth;
      orb.classList.add('is-pulsing');
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => orb.classList.remove('is-pulsing'), 540);
    }

    function celebrate() {
      const rect = orb.getBoundingClientRect();
      burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2, {
        count: 10, power: 0.95, lift: 0.95, spread: 1.2, fullCircle: true, scale: 0.9
      });
      audio.chime(pick(chimeSets));
    }

    function commit() {
      paint();
      card.classList.remove('is-switching');
      switching = false;
      if (pending !== null) {
        const queued = pending;
        pending = null;
        setTimeout(() => go(queued), 30);
      }
    }

    function go(next) {
      if (list.length < 2) {
        pulseOrb();
        celebrate();
        return;
      }
      const target = ((next % list.length) + list.length) % list.length;
      pulseOrb();
      celebrate();
      if (reducedMotion) {
        index = target;
        paint();
        return;
      }
      if (switching) {
        pending = target;
        return;
      }
      index = target;
      switching = true;
      card.classList.add('is-switching');
      clearTimeout(switchTimer);
      switchTimer = setTimeout(commit, 270);
    }

    orb.addEventListener('click', () => go(index + 1));
    if (nextBtn) nextBtn.addEventListener('click', () => go(index + 1));
    if (prevBtn) prevBtn.addEventListener('click', () => go(index - 1));

    // Лёгкий свайп по карточке тоже переключает причины
    let touchStartX = null;
    let touchStartY = null;
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    card.addEventListener('touchend', (e) => {
      if (touchStartX === null) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      touchStartX = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        go(index + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    paint();
  }

  /* ---------- ШКАЛА ЛЮБВИ ---------- */
  function initMeter(audio) {
    const range = $('#loveRange');
    const shell = $('#rangeShell');
    const panel = $('#meterPanel');
    const valueEl = $('#loveValue');
    const wordEl = $('#loveWord');
    const noteEl = $('#loveNote');
    const breakBtn = $('#meterBreak');
    const breakLabel = breakBtn ? $('span', breakBtn) : null;
    if (!range || !shell || !panel || !valueEl) return;

    const levels = [
      { max: 20, word: 'Тепло', note: 'Даже самое начало шкалы уже согревает. Но мы ведь только начали.' },
      { max: 45, word: 'Сильно', note: 'Достаточно, чтобы улыбаться без повода и скучать по тебе между встречами.' },
      { max: 70, word: 'Очень сильно', note: 'Так сильно, что слова начинают заканчиваться.' },
      { max: 90, word: 'До мурашек', note: 'Каждый раз, когда ты рядом, внутри что-то замирает и поёт одновременно.' },
      { max: 99, word: 'Почти бесконечно', note: 'Ещё чуть-чуть — и никакая шкала этого не выдержит.' },
      { max: 100, word: 'Бесконечно', note: 'Шкала сломалась. Любовь не помещается ни в какие цифры — придётся просто поверить на слово.' }
    ];

    let wasMax = false;
    let breakRaf = null;

    function update(value) {
      const v = clamp(Math.round(value), 0, 100);
      const maxed = v >= 100;
      const level = levels.find((item) => v <= item.max) || levels[levels.length - 1];

      shell.style.setProperty('--p', v + '%');
      panel.classList.toggle('is-max', maxed);

      if (maxed) {
        valueEl.textContent = '∞';
      } else {
        valueEl.textContent = String(v);
      }
      if (wordEl) wordEl.textContent = level.word;
      if (noteEl) noteEl.textContent = level.note;
      range.setAttribute('aria-valuetext', maxed ? 'Бесконечность. Шкала сломалась.' : v + ' процентов — ' + level.word);

      if (breakBtn) breakBtn.disabled = maxed;
      if (breakLabel) breakLabel.textContent = maxed ? 'Шкала сломана' : 'Сломать шкалу';

      if (maxed && !wasMax) {
        const rect = panel.getBoundingClientRect();
        burstHearts(rect.left + rect.width * 0.5, rect.top + rect.height * 0.48, {
          count: 40, power: 1.25, lift: 1.15, spread: 1.3, fullCircle: false
        });
        audio.chime([74, 78, 81, 86, 90]);
      }
      wasMax = maxed;
    }

    function cancelBreak() {
      if (breakRaf) {
        cancelAnimationFrame(breakRaf);
        breakRaf = null;
      }
    }

    range.addEventListener('input', () => {
      cancelBreak();
      update(Number(range.value));
    });

    if (breakBtn) {
      breakBtn.addEventListener('click', () => {
        const from = Number(range.value);
        if (from >= 100 || breakRaf) return;
        if (reducedMotion) {
          range.value = '100';
          update(100);
          return;
        }
        const startTime = performance.now();
        const duration = 900;
        const step = (now) => {
          const t = clamp((now - startTime) / duration, 0, 1);
          const eased = easeOutCubic(t);
          const value = Math.round(from + (100 - from) * eased);
          range.value = String(value);
          update(value);
          if (t < 1) {
            breakRaf = requestAnimationFrame(step);
          } else {
            breakRaf = null;
          }
        };
        breakRaf = requestAnimationFrame(step);
      });
    }

    range.value = '64';
    update(64);
  }

  /* ---------- ИСТОРИЯ: ЛИНИЯ И АКТИВНЫЕ ГЛАВЫ ---------- */
  function updateTimeline() {
    const timeline = $('#timeline');
    const stepsRoot = $('#timelineSteps');
    const line = $('.timeline__line');
    if (!timeline || !stepsRoot || !line) return;

    const steps = $$('.story-step', stepsRoot);
    if (!steps.length) return;

    const vertical = window.matchMedia('(max-width: 980px)').matches;
    const points = steps.map((step) => {
      const dot = $('.story-step__dot', step);
      return {
        step: step,
        x: stepsRoot.offsetLeft + step.offsetLeft + dot.offsetLeft + dot.offsetWidth / 2,
        y: stepsRoot.offsetTop + step.offsetTop + dot.offsetTop + dot.offsetHeight / 2
      };
    });

    const first = points[0];
    const last = points[points.length - 1];

    // Позиционируем линию ровно от центра первого жетона до центра последнего
    if (vertical) {
      line.style.left = (first.x - 1) + 'px';
      line.style.top = first.y + 'px';
      line.style.width = '2px';
      line.style.height = Math.max(0, last.y - first.y) + 'px';
    } else {
      line.style.left = first.x + 'px';
      line.style.top = (first.y - 1) + 'px';
      line.style.width = Math.max(0, last.x - first.x) + 'px';
      line.style.height = '2px';
    }

    const rect = timeline.getBoundingClientRect();
    const vh = window.innerHeight;
    const denom = Math.max(1, rect.height + vh * 0.25);
    const progress = clamp((vh * 0.82 - rect.top) / denom, 0, 1);
    timeline.style.setProperty('--p', progress.toFixed(4));

    const width = Math.max(1, stepsRoot.offsetWidth);
    const height = Math.max(1, stepsRoot.offsetHeight);
    points.forEach((point) => {
      const fraction = vertical ? point.y / height : point.x / width;
      point.step.classList.toggle('is-active', progress >= fraction - 0.012);
    });
  }

  function initTimeline() {
    updateTimeline();
    requestAnimationFrame(updateTimeline);
    if (window.ResizeObserver) {
      const root = $('#timelineSteps');
      if (root) {
        const ro = new ResizeObserver(() => updateTimeline());
        ro.observe(root);
      }
    }
  }

  /* ---------- КОНВЕРТ И ПИСЬМО ---------- */
  function initLetter(audio) {
    const btn = $('#envelopeBtn');
    const stage = $('#envelopeStage');
    const reveal = $('#letterReveal');
    const hint = $('#envelopeHint');
    const moreBtn = $('#moreHeartsBtn');
    const paper = $('.letter-paper');
    if (!btn || !stage || !reveal) return;

    let opened = false;

    btn.addEventListener('click', () => {
      if (opened) return;
      opened = true;

      btn.classList.add('is-open');
      stage.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'Письмо открыто');
      btn.tabIndex = -1;

      reveal.removeAttribute('inert');
      reveal.classList.add('is-open');
      reveal.setAttribute('aria-hidden', 'false');

      if (hint) {
        hint.innerHTML = '<span class="envelope-hint__dot" aria-hidden="true"></span> письмо открыто — читай не спеша';
      }

      const rect = btn.getBoundingClientRect();
      const sx = rect.left + rect.width / 2;
      const sy = rect.top + rect.height * 0.55;
      burstHearts(sx, sy, { count: 40, power: 1.35, lift: 1.15, spread: 1.0 });
      setTimeout(() => {
        burstHearts(sx, sy, { count: 18, power: 1.0, lift: 1.25, spread: 0.85 });
      }, 420);

      audio.chime([78, 81, 85, 90]);
      setTimeout(() => audio.chime([74, 78, 81, 86]), 520);

      if (paper) {
        paper.setAttribute('tabindex', '-1');
        setTimeout(() => {
          try { paper.focus({ preventScroll: true }); } catch (err) { paper.focus(); }
        }, reducedMotion ? 0 : 650);
      }

      const scrollToLetter = () => {
        if (reveal.scrollIntoView) {
          reveal.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      };
      if (reducedMotion) scrollToLetter();
      else setTimeout(scrollToLetter, 900);
    });

    if (moreBtn) {
      moreBtn.addEventListener('click', () => {
        const rect = moreBtn.getBoundingClientRect();
        burstHearts(rect.left + rect.width / 2, rect.top + rect.height / 2, {
          count: 34, power: 1.15, lift: 1.1, spread: 1.0, fullCircle: true
        });
        audio.chime([81, 84, 88]);
      });
    }
  }

  /* ---------- КНОПКА МУЗЫКИ ---------- */
  function initSound(audio) {
    const btn = $('#soundToggle');
    const label = $('#soundLabel');
    if (!btn) return;
    if (!audio.supported) {
      btn.hidden = true;
      return;
    }

    function sync(playing) {
      btn.setAttribute('aria-pressed', String(playing));
      btn.setAttribute('aria-label', playing ? 'Выключить музыку' : 'Включить музыку');
      btn.title = playing ? 'Выключить музыку' : 'Включить нежную мелодию';
      if (label) label.textContent = playing ? 'Музыка играет' : 'Включить музыку';
    }

    sync(false);
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const playing = await audio.toggle();
        sync(playing);
        if (playing) audio.chime([78, 81, 86]);
        btn.disabled = false;
      } catch (err) {
        btn.disabled = true;
        btn.setAttribute('aria-label', 'Музыка недоступна');
        if (label) label.textContent = 'Музыка недоступна';
      }
    });
  }

  /* ---------- ЗАПУСК ---------- */
  function init() {
    const audio = new LoveAudio();

    renderContent();
    initReveal();
    initTimeline();
    initScrollUI();
    initCursorGlow();
    initDust();
    initSound(audio);
    initReasons(audio);
    initMeter(audio);
    initLetter(audio);

    const heartCanvas = $('#heartCanvas');
    if (heartCanvas) {
      const heartField = new HeartField(heartCanvas);
      heartCanvas.addEventListener('pointerdown', () => audio.chime([81, 86, 90]));
      window.__heartField = heartField;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
