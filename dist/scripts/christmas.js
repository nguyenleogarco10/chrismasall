(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)');
  const paper = $('#invitation-paper'), stack = $('#paper-stack'), fit = $('#paper-fit');
  const activeAnimations = new Set();
  const viewHashes = { cover: '#envelope', invitation: '#invitation', program: '#program' };
  let current = 'cover', transitioning = false, paused = false, opened = false, savedLetterScroll = 0;
  const canAnimate = () => !reduced.matches && !paused;

  /* ---------- Decorative scene ---------- */
  for (let i = 0; i < 70; i++) {
    const star = document.createElement('i'); star.className = 'star';
    star.style.cssText = `--x:${(i * 37 + 3) % 100}%;--y:${(i * 53 + 7) % 97}%;--size:${1 + i % 3}px;--duration:${3 + i % 6}s;--delay:-${(i * .53).toFixed(2)}s`;
    $('#stars').append(star);
  }

  const lights = $('#string-lights');
  const buildLights = () => {
    const w = innerWidth, span = w < 760 ? 120 : 180, sag = w < 760 ? 18 : 26, colors = ['#ff4d5e', '#ffd166', '#46d38b', '#5bb4ff', '#fff3d6'];
    const segs = Math.ceil(w / span); let wire = 'M0 2', bulbs = '', n = 0;
    for (let s = 0; s < segs; s++) {
      const x0 = s * span, x1 = x0 + span, cxp = x0 + span / 2;
      wire += `Q${cxp} ${2 + sag * 2} ${x1} 2`;
      [.18, .38, .62, .82].forEach(t => {
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cxp + t * t * x1;
        const y = (1 - t) ** 2 * 2 + 2 * (1 - t) * t * (2 + sag * 2) + t * t * 2;
        const c = colors[n++ % colors.length];
        bulbs += `<g class="bulb" style="color:${c};animation-delay:-${((n * .31) % 2.4).toFixed(2)}s"><rect x="${(x - 2.5).toFixed(1)}" y="${y.toFixed(1)}" width="5" height="5" rx="1" fill="#2c3a2e"/><ellipse cx="${x.toFixed(1)}" cy="${(y + 12).toFixed(1)}" rx="4.6" ry="7.5" fill="currentColor"/></g>`;
      });
    }
    lights.innerHTML = `<svg viewBox="0 0 ${w} 70" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#1f2b24" stroke-width="2"/>${bulbs}</svg>`;
  };
  buildLights();

  const garland = $('.program-garland'), garlandColors = ['#ff4d5e', '#ffd166', '#46d38b', '#5bb4ff'];
  for (let i = 0; i < 22; i++) { const b = document.createElement('i'); b.style.color = garlandColors[i % 4]; b.style.animationDelay = `-${(i * .37 % 2).toFixed(2)}s`; garland.append(b); }
  document.querySelectorAll('.agenda li').forEach((li, i) => li.style.setProperty('--row', i));


  /* ---------- Side decorations: placed only in free gutters ---------- */
  const decor = $('#decor');
  const decoTree = decor.querySelector('.deco-tree'), decoSnow = decor.querySelector('.deco-snowman');
  const hangs = [...decor.querySelectorAll('.hang')];
  const show = (el, on) => el.classList.toggle('on', on);
  const layoutDecor = () => {
    const vw = document.documentElement.clientWidth, vh = innerHeight, topY = compact.matches ? 60 : 66;
    const target = current === 'cover' ? $('#cover-content') : current === 'invitation' ? fit : $('#program-card');
    let contentW = target.offsetWidth;
    if (current === 'invitation') contentW += 2 * 46 * (parseFloat(getComputedStyle(fit).getPropertyValue('--paper-scale')) || 1); // holly sprigs stick out
    const gutter = (vw - contentW) / 2 - 28; // free width on each side
    const sides = { left: { el: decoTree, ratio: 955 / 1292, maxW: 380, hFrac: 0.74 }, right: { el: decoSnow, ratio: 828 / 987, maxW: 320, hFrac: 0.6 } };
    let anyHidden = false;
    for (const [side, cfg] of Object.entries(sides)) {
      const w = Math.floor(Math.min(gutter, cfg.maxW, (vh - topY - 40) * cfg.hFrac * cfg.ratio));
      const visible = w >= 150;
      show(cfg.el, visible); anyHidden ||= !visible;
      let topOfDeco = vh;
      if (visible) {
        cfg.el.style.width = `${w}px`;
        const x = Math.max(8, (gutter - w) / 2 + 8);
        cfg.el.style.left = side === 'left' ? `${x}px` : 'auto'; cfg.el.style.right = side === 'right' ? `${x}px` : 'auto';
        topOfDeco = vh - w / cfg.ratio;
      }
      // hanging ornaments above the figure
      hangs.filter(h => h.dataset.side === side).forEach((h, i) => {
        const size = Math.min(84, gutter * 0.34) * (i ? 0.85 : 1);
        const cord = Math.min(i ? 70 : 150, topOfDeco - topY - size * 1.3 - 30 - (i ? 0 : 0));
        const ok = gutter >= 110 && size >= 46 && cord >= 24;
        show(h, ok);
        if (!ok) return;
        const x = Math.max(10, gutter * (i ? 0.62 : 0.2));
        h.style.width = `${size}px`; h.style.setProperty('--cord', `${cord}px`);
        h.style.left = side === 'left' ? `${x}px` : 'auto'; h.style.right = side === 'right' ? `${x}px` : 'auto';
      });
    }
    // the moon sits in the right gutter, beside the hanging ornament, never behind content
    const moon = document.querySelector('.moon'), moonSize = Math.min(120, gutter * 0.42);
    if (!compact.matches && moonSize >= 60) {
      moon.style.display = ''; moon.style.width = `${moonSize}px`; moon.style.right = `${Math.max(12, gutter * 0.55 - moonSize / 2)}px`; moon.style.left = 'auto'; moon.style.top = `${topY + 50}px`;
    } else moon.style.display = 'none';
    document.body.classList.toggle('decor-inline', anyHidden && current === 'cover');
    decor.classList.add('ready');
  };
  addEventListener('resize', layoutDecor, { passive: true });

  /* ---------- Snow ---------- */
  const canvas = $('#snow'), ctx = canvas.getContext('2d');
  let flakes = [], snowW = 0, snowH = 0, lastT = 0, snowFrame = 0;
  const resizeSnow = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    snowW = innerWidth; snowH = innerHeight;
    canvas.width = snowW * dpr; canvas.height = snowH * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(240, (snowW * snowH) / (compact.matches ? 9000 : 6500)));
    flakes = Array.from({ length: count }, () => {
      const depth = Math.random();
      return { x: Math.random() * snowW, y: Math.random() * snowH, r: .8 + depth * depth * 3.6, depth, speed: 18 + depth * 52, phase: Math.random() * Math.PI * 2, sway: 8 + Math.random() * 22, alpha: .35 + depth * .6 };
    });
  };
  const drawSnow = t => {
    const dt = Math.min(.05, (t - lastT) / 1000 || 0); lastT = t;
    ctx.clearRect(0, 0, snowW, snowH);
    const wind = Math.sin(t / 7000) * 18;
    for (const f of flakes) {
      if (canAnimate()) { f.y += f.speed * dt; f.phase += dt * (.6 + f.depth); f.x += (wind * (.4 + f.depth)) * dt; }
      const x = f.x + Math.sin(f.phase) * f.sway;
      if (f.y > snowH + 6) { f.y = -6; f.x = Math.random() * snowW; }
      if (f.x > snowW + 30) f.x = -30; else if (f.x < -30) f.x = snowW + 30;
      ctx.globalAlpha = f.alpha; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.r > 3 ? 'rgba(255,255,255,.85)' : '#fff'; ctx.fill();
    }
    ctx.globalAlpha = 1;
    snowFrame = document.hidden || !canAnimate() ? 0 : requestAnimationFrame(drawSnow);
  };
  const startSnow = () => { if (!snowFrame && !document.hidden) { lastT = performance.now(); snowFrame = requestAnimationFrame(drawSnow); } };
  resizeSnow(); drawSnow(performance.now()); startSnow();

  let resizeTimer;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { resizeSnow(); buildLights(); if (!snowFrame) drawSnow(performance.now()); }, 150); }, { passive: true });

  /* ---------- Paper fit ---------- */
  const fitPaper = () => {
    if (current !== 'invitation') return;
    if (compact.matches) { fit.style.removeProperty('--paper-scale'); fit.style.removeProperty('--paper-height'); return; }
    const scale = Math.min((innerWidth - 120) / stack.offsetWidth, 1.06);
    fit.style.setProperty('--paper-scale', scale); fit.style.setProperty('--paper-height', `${stack.offsetHeight}px`);
  };
  new ResizeObserver(() => { fitPaper(); layoutDecor(); }).observe(paper);
  addEventListener('resize', fitPaper, { passive: true }); document.fonts.ready.then(fitPaper);

  /* ---------- Animation helpers ---------- */
  const animate = async (element, frames, options, retained = []) => {
    if (!canAnimate() || !element) return;
    const animation = element.animate(frames, options); activeAnimations.add(animation);
    if (options.fill === 'forwards') retained.push(animation);
    try { await animation.finished; } catch { /* interrupted */ } finally { activeAnimations.delete(animation); }
  };
  const burst = (x, y, count = 18) => {
    if (!canAnimate()) return;
    for (let i = 0; i < count; i++) {
      const isFlake = i % 3 === 0;
      const spark = document.createElement('i'); spark.className = isFlake ? 'click-spark flake' : 'click-spark';
      if (isFlake) spark.textContent = '❄';
      spark.style.left = `${x}px`; spark.style.top = `${y}px`; document.body.append(spark);
      const angle = (i / count) * Math.PI * 2 + Math.random() * .3, dist = 80 + Math.random() * 90;
      animate(spark, [{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist}px,${Math.sin(angle) * dist * .8 + 30}px) rotate(${isFlake ? 240 : 120}deg) scale(.4)`, opacity: 0 }],
        { duration: 800 + Math.random() * 500, easing: 'cubic-bezier(.1,.55,.3,1)' }).finally(() => spark.remove());
    }
  };

  /* ---------- Views ---------- */
  const updateNav = () => document.querySelectorAll('.view-nav [data-go]').forEach(button => {
    button.disabled = !opened && button.dataset.go !== 'cover';
    if (button.dataset.go === current) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  const surface = view => view === 'cover' ? $('#cover-content') : view === 'invitation' ? fit : $('#program-card');
  const statusText = { program: 'Đã mở chương trình Giáng sinh.', invitation: 'Đã mở giấy mời. Chạm vào giấy mời để xem chương trình.', cover: 'Chạm vào phong thư để mở giấy mời.' };
  const swapView = async (next, { historyChange = true, focus = true } = {}) => {
    $(`#${current}`).hidden = true; $(`#${current}`).inert = true;
    current = next; document.body.dataset.view = next;
    if (next !== 'cover') opened = true;
    $(`#${next}`).hidden = false; $(`#${next}`).inert = false; updateNav();
    if (historyChange) history.pushState({ view: next }, '', viewHashes[next]);
    fitPaper(); layoutDecor(); scrollTo({ top: next === 'invitation' ? savedLetterScroll : 0, behavior: 'instant' });
    if (next === 'program') document.querySelectorAll('.agenda li').forEach(li => { li.style.animation = 'none'; void li.offsetWidth; li.style.animation = ''; });
    const entering = next === 'invitation'
      ? [{ opacity: 0, transform: 'translateY(60px) scale(.9) rotateX(14deg)' }, { opacity: 1, transform: 'translateY(-6px) scale(1.01) rotateX(0)', offset: .7 }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }];
    await animate(surface(next), entering, { duration: next === 'invitation' ? 760 : 460, easing: 'cubic-bezier(.16,.7,.3,1)' });
    if (focus) $(next === 'program' ? '#program-title' : next === 'cover' ? '#open-envelope' : '#open-program').focus({ preventScroll: true });
    $('#page-status').textContent = statusText[next];
  };
  const openEnvelope = async (options = {}) => {
    if (current !== 'cover' || transitioning) return;
    transitioning = true;
    const stage = $('#envelope-stage'), retained = [];
    stage.classList.add('is-opening'); $('#open-envelope').setAttribute('aria-busy', 'true');
    const rect = $('.seal').getBoundingClientRect(); burst(rect.x + rect.width / 2, rect.y + rect.height / 2, 26);
    chime(1);
    try {
      await Promise.all([
        ...['.cover-eyebrow', '#cover-title', '.cover-dedication', '.cover-date'].map(selector => animate($(selector), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 200, fill: 'forwards' }, retained)),
        animate($('.envelope'), [{ transform: 'none' }, { transform: 'translateY(4px) scale(.98)', offset: .15 }, { transform: 'translateY(-14px) scale(1.03)' }], { duration: 900, fill: 'forwards', easing: 'ease-out' }, retained),
        animate($('.seal'), [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.18) rotate(-10deg)', opacity: 1, offset: .4 }, { transform: 'translateY(30px) scale(.5) rotate(25deg)', opacity: 0 }], { duration: 420, fill: 'forwards', easing: 'ease-in-out' }, retained),
        animate($('.envelope-inscription'), [{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 120, fill: 'forwards' }, retained),
        animate($('.envelope-flap'), [{ transform: 'rotateX(0)', zIndex: 6 }, { transform: 'rotateX(-88deg)', zIndex: 6, offset: .42 }, { transform: 'rotateX(-98deg)', zIndex: 1, offset: .48 }, { transform: 'rotateX(-181deg)', zIndex: 1, offset: .83 }, { transform: 'rotateX(-174deg)', zIndex: 1 }], { duration: 950, delay: 240, fill: 'forwards', easing: 'cubic-bezier(.2,.65,.3,1)' }, retained),
        animate($('.letter-peek'), [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-66%) scale(1.04)' }], { duration: 900, delay: 780, fill: 'forwards', easing: 'cubic-bezier(.2,.65,.3,1)' }, retained),
        animate($('.inner-light'), [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 1200, delay: 400, fill: 'forwards' }, retained),
        animate($('#cover-content'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.1) translateY(-16px)' }], { duration: 440, delay: 1620, fill: 'forwards', easing: 'ease-in' }, retained)
      ]);
      savedLetterScroll = 0; await swapView('invitation', options);
      const p = paper.getBoundingClientRect(); burst(p.x + p.width / 2, Math.max(80, p.y + 40), 22);
    } finally {
      retained.forEach(animation => animation.cancel()); stage.classList.remove('is-opening');
      $('#open-envelope').removeAttribute('aria-busy'); transitioning = false;
    }
  };
  const go = async (next, options = {}) => {
    if (!Object.hasOwn(viewHashes, next) || next === current || transitioning) return;
    if (current === 'cover' && next === 'invitation') return openEnvelope(options);
    if (!opened && next === 'program') return;
    transitioning = true;
    try {
      if (current === 'invitation') savedLetterScroll = scrollY;
      const dir = next === 'program' || (current === 'cover') ? -1 : 1;
      await animate(surface(current), [{ opacity: 1, transform: 'perspective(1400px) rotateY(0) translateX(0)' },
        { opacity: 0, transform: `perspective(1400px) rotateY(${dir * 14}deg) translateX(${dir * 50}px)` }], { duration: 300, easing: 'ease-in' });
      await swapView(next, options);
    } finally { transitioning = false; }
  };

  $('#open-envelope').addEventListener('click', () => openEnvelope());
  document.querySelectorAll('[data-go]').forEach(control => control.addEventListener('click', event => { event.preventDefault(); go(control.dataset.go); }));
  let start = null;
  paper.addEventListener('pointerdown', event => { start = { x: event.clientX, y: event.clientY }; });
  paper.addEventListener('pointercancel', () => { start = null; });
  paper.addEventListener('click', event => {
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12 || getSelection()?.toString()) return;
    start = null; burst(event.clientX, event.clientY); chime(0); go('program');
  });
  addEventListener('keydown', event => { if (event.key === 'Escape') go(current === 'program' ? 'invitation' : 'cover'); });
  addEventListener('popstate', () => {
    const next = Object.keys(viewHashes).find(view => viewHashes[view] === location.hash) || 'cover';
    go(next, { historyChange: false });
  });

  const envButton = $('#open-envelope'), envelope = $('.envelope');
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    envButton.addEventListener('pointermove', event => {
      if (!canAnimate() || transitioning) return;
      const r = envButton.getBoundingClientRect();
      envelope.style.setProperty('--tilt-y', `${((event.clientX - r.left) / r.width - .5) * 14}deg`);
      envelope.style.setProperty('--tilt-x', `${-((event.clientY - r.top) / r.height - .5) * 10}deg`);
    });
    envButton.addEventListener('pointerleave', () => { envelope.style.setProperty('--tilt-x', '0deg'); envelope.style.setProperty('--tilt-y', '0deg'); });
  }

  /* ---------- Music (Jingle Bells, public domain, synthesised) ---------- */
  let audio = null, musicOn = false, musicTimer = 0, nextNoteTime = 0, noteIndex = 0;
  const N = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, C4: 261.63, G3: 196, F3: 174.61, C3: 130.81 };
  const verse = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4]];
  const melody = [...verse,
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ...verse,
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4], [null, 4]];
  const beat = .3;
  const bell = (freq, time, gain = .16, length = 1.4) => {
    if (!audio) return;
    [[1, gain], [2.01, gain * .35], [3.98, gain * .12]].forEach(([mult, g]) => {
      const osc = audio.createOscillator(), amp = audio.createGain();
      osc.type = mult === 1 ? 'sine' : 'triangle'; osc.frequency.value = freq * mult;
      amp.gain.setValueAtTime(0, time); amp.gain.linearRampToValueAtTime(g, time + .008); amp.gain.exponentialRampToValueAtTime(.0001, time + length / mult);
      osc.connect(amp).connect(audio.master); osc.start(time); osc.stop(time + length);
    });
  };
  const jingle = time => {
    if (!audio) return;
    const len = .08, buffer = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), amp = audio.createGain();
    src.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = 6500; amp.gain.value = .06;
    src.connect(filter).connect(amp).connect(audio.master); src.start(time);
  };
  const schedule = () => {
    while (nextNoteTime < audio.currentTime + .25) {
      const [note, beats] = melody[noteIndex];
      if (note) bell(N[note], nextNoteTime, .14, Math.max(.6, beats * beat * 2));
      if (noteIndex % 2 === 0) jingle(nextNoteTime);
      const bassBeat = melody.slice(0, noteIndex).reduce((s, [, b]) => s + b, 0);
      if (Number.isInteger(bassBeat) && bassBeat % 4 === 0) bell(bassBeat % 8 === 0 ? N.C3 : N.G3, nextNoteTime, .07, 1.6);
      nextNoteTime += beats * beat; noteIndex = (noteIndex + 1) % melody.length;
    }
  };
  const chime = high => {
    if (!audio || !musicOn) return;
    const t = audio.currentTime; bell(high ? 1567.98 : 1318.51, t, .08, 1.2); bell(high ? 2093 : 1567.98, t + .09, .06, 1.2);
  };
  const setMusic = on => {
    musicOn = on;
    const button = $('#music-toggle'); button.setAttribute('aria-pressed', String(on));
    const label = on ? 'Tắt nhạc chuông Giáng sinh' : 'Bật nhạc chuông Giáng sinh';
    button.setAttribute('aria-label', label); button.title = label;
    if (on) {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        audio.master = audio.createGain(); audio.master.gain.value = .55;
        const comp = audio.createDynamicsCompressor(); audio.master.connect(comp).connect(audio.destination);
      }
      audio.resume(); nextNoteTime = audio.currentTime + .1; noteIndex = 0;
      clearInterval(musicTimer); musicTimer = setInterval(schedule, 60); schedule();
    } else {
      clearInterval(musicTimer); audio?.suspend();
    }
  };
  $('#music-toggle').addEventListener('click', () => setMusic(!musicOn));

  /* ---------- Calendar ---------- */
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//May10 Doan Thanh nien//Noel 2026//VI', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    'UID:noel-2026-doan-thanh-nien-may10@may10', 'DTSTAMP:20261221T000000Z', 'DTSTART:20261224T020000Z', 'DTEND:20261224T033000Z',
    'SUMMARY:Chương trình Giáng sinh 2026 – Đoàn Thanh niên TCT May 10', 'LOCATION:Khu vực chung tầng 3\\, Tổng công ty May 10',
    'DESCRIPTION:9h00 sáng thứ Năm 24/12/2026 tại Khu vực chung tầng 3.', 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Chương trình Giáng sinh', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  $('#add-calendar').href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));

  /* ---------- Motion controls ---------- */
  const finishMotion = () => activeAnimations.forEach(animation => animation.finish());
  $('#motion-toggle').addEventListener('click', () => {
    paused = !paused; document.body.classList.toggle('motion-paused', paused);
    if (paused) finishMotion(); else startSnow();
    const control = $('#motion-toggle'); control.setAttribute('aria-pressed', String(paused));
    control.setAttribute('aria-label', paused ? 'Tiếp tục hoạt ảnh' : 'Tạm dừng hoạt ảnh'); control.title = control.getAttribute('aria-label');
    control.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
  });
  reduced.addEventListener('change', () => { if (reduced.matches) finishMotion(); else startSnow(); });
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('tab-hidden', document.hidden);
    activeAnimations.forEach(animation => document.hidden ? animation.pause() : animation.play());
    if (!document.hidden) startSnow();
    if (audio && musicOn) document.hidden ? audio.suspend() : audio.resume();
  });
  document.body.classList.toggle('tab-hidden', document.hidden);

  const directView = Object.keys(viewHashes).find(view => viewHashes[view] === location.hash);
  if (directView && directView !== 'cover') { opened = true; swapView(directView, { historyChange: false, focus: false }); }
  else { updateNav(); $('#cover-content').classList.add('page-in'); }
  layoutDecor(); document.fonts.ready.then(layoutDecor);
})();
