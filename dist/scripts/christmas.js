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

  const farPines = $('#far-pines');
  for (let i = 0; i < 46; i++) {
    const x = (i * 97 + 13) % 1440, h = 18 + (i * 13) % 26, base = 112 + Math.sin(x / 140) * 10;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x} ${base - h}L${x + h * .32} ${base}H${x - h * .32}Z`); farPines.append(p);
  }

  const treeSVG = seed => {
    const cx = 150;
    const tiers = [
      { top: 210, bottom: 360, w: 142, n: 8 }, { top: 148, bottom: 288, w: 118, n: 7 },
      { top: 92, bottom: 214, w: 92, n: 6 }, { top: 44, bottom: 144, w: 64, n: 5 }];
    const palette = [['#ff6b78', '#c4162c', '#6d0a16'], ['#fff1b8', '#e0b04f', '#8a6418'], ['#d9f0ff', '#6fa8d8', '#24527f'], ['#f2fff6', '#56c08a', '#1b6b45']];
    let defs = `<defs>
      <linearGradient id="tg${seed}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d8a57"/><stop offset=".55" stop-color="#1a5e3d"/><stop offset="1" stop-color="#0d3a26"/></linearGradient>
      <linearGradient id="trunk${seed}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a2b"/><stop offset="1" stop-color="#4a2c12"/></linearGradient>
      <radialGradient id="glow${seed}"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>`;
    palette.forEach((c, i) => { defs += `<radialGradient id="o${seed}${i}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`; });
    defs += '</defs>';
    let body = `<ellipse cx="150" cy="${seed ? 404 : 400}" rx="150" ry="18" fill="#000" opacity=".25"/>
      <rect x="134" y="350" width="32" height="44" rx="4" fill="url(#trunk${seed})"/>`;
    tiers.forEach((t, ti) => {
      let d = `M${cx} ${t.top}L${cx + t.w} ${t.bottom}`, snow = `M${cx + t.w} ${t.bottom}`;
      const step = (2 * t.w) / t.n;
      for (let k = 0; k < t.n; k++) {
        const x1 = cx + t.w - step * k, x2 = x1 - step;
        const seg = `Q${x1 - step / 2} ${t.bottom + 14} ${x2} ${t.bottom}`;
        d += seg; snow += seg;
      }
      d += 'Z';
      const gy = t.top + (t.bottom - t.top) * .52;
      body += `<g class="tier" style="animation-delay:-${ti * .7}s">
        <path d="${d}" fill="url(#tg${seed})"/>
        <path d="M${cx} ${t.top}L${cx - t.w} ${t.bottom}" stroke="#4fb07a" stroke-width="2" opacity=".5"/>
        <path d="${snow}" fill="none" stroke="#f2f8ff" stroke-width="5" stroke-linecap="round" opacity=".92"/>
        <path d="M${cx - 6} ${t.top + 6}L${cx} ${t.top}L${cx + 6} ${t.top + 6}" fill="none" stroke="#f2f8ff" stroke-width="5" stroke-linecap="round"/>
        <path d="M${cx - t.w * .72} ${gy}Q${cx} ${t.bottom + 2} ${cx + t.w * .74} ${gy - 8}" fill="none" stroke="#e6c46c" stroke-width="1.2" opacity=".55"/>
        <path class="garland" d="M${cx - t.w * .72} ${gy}Q${cx} ${t.bottom + 2} ${cx + t.w * .74} ${gy - 8}" fill="none" stroke="#fff2b0" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 12" style="filter:drop-shadow(0 0 3px #ffe28a)"/>
      </g>`;
    });
    const spots = [[112, 128], [180, 118], [150, 175], [96, 196], [206, 190], [126, 240], [186, 236], [76, 268], [230, 262], [150, 300], [100, 322], [204, 318], [58, 342], [250, 340], [150, 252], [170, 80]];
    spots.forEach(([x, y], i) => {
      const r = 6 + ((i + seed) % 3) * 1.6, c = (i + seed * 2) % palette.length;
      body += `<g class="ornament" style="animation-delay:-${((i * 0.37 + seed) % 3.2).toFixed(2)}s">
        <rect x="${x - 2.5}" y="${y - r - 4}" width="5" height="4" rx="1" fill="#c9a24a"/>
        <circle cx="${x}" cy="${y}" r="${r}" fill="url(#o${seed}${c})"/>
        <circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .28}" fill="#fff" opacity=".75"/></g>`;
    });
    body += `<circle cx="150" cy="40" r="46" fill="url(#glow${seed})"/>
      <g class="star-rays" opacity=".55">${Array.from({ length: 8 }, (_, i) => `<path d="M150 40 L146 -6 L154 -6Z" fill="#ffe7a1" transform="rotate(${i * 45} 150 40)"/>`).join('')}</g>
      <path class="tree-star" d="M150 14l7.6 15.5 17 2.5-12.3 12 2.9 17L150 53l-15.2 8 2.9-17-12.3-12 17-2.5Z" fill="#ffd95e" stroke="#fff3c2" stroke-width="2" stroke-linejoin="round"/>`;
    const gifts = seed
      ? [[60, 362, 64, 44, '#1d6aa8', '#f6dfa0'], [184, 370, 56, 36, '#c4162c', '#f6dfa0'], [132, 380, 40, 26, '#e0b04f', '#c4162c']]
      : [[44, 358, 72, 50, '#c4162c', '#f6dfa0'], [192, 366, 60, 42, '#1a6b45', '#e8c26a'], [128, 380, 46, 30, '#f2ead6', '#c4162c']];
    gifts.forEach(([x, y, w, h, fill, ribbon]) => {
      body += `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#glow${seed})" opacity=".18"/>
        <rect x="${x - 3}" y="${y - 6}" width="${w + 6}" height="10" rx="2" fill="${fill}" stroke="#0002"/>
        <rect x="${x + w / 2 - 4}" y="${y - 6}" width="8" height="${h + 6}" fill="${ribbon}"/>
        <path d="M${x + w / 2} ${y - 6}c-14-14-24-2-12 4zM${x + w / 2} ${y - 6}c14-14 24-2 12 4z" fill="${ribbon}" stroke="#0002"/></g>`;
    });
    return `<svg viewBox="0 -10 300 430" xmlns="${NS}">${defs}${body}</svg>`;
  };
  document.querySelectorAll('[data-tree]').forEach((el, i) => { el.innerHTML = treeSVG(i); });

  const deer = x => `<g class="deer" transform="translate(${x} 0)"><g>
    <ellipse cx="0" cy="52" rx="19" ry="7.5"/>
    <path d="M13 49 22 33" stroke-width="6" stroke-linecap="round" fill="none" stroke="currentColor"/>
    <ellipse cx="27" cy="31" rx="7.5" ry="4.2" transform="rotate(14 27 31)"/>
    <path d="M21 28 17 15M19 21l-6-3M24 27l2-13M25.5 19l6-4" stroke-width="1.7" stroke-linecap="round" fill="none" stroke="currentColor"/>
    <path d="M11 56 24 62M7 57l11 8M-11 56l-13 5M-7 57l-12 8M-19 49l-6-3" stroke-width="2.6" stroke-linecap="round" fill="none" stroke="currentColor"/></g></g>`;
  $('#sleigh').innerHTML = `<g fill="currentColor" color="#f7e3ad">
    <g class="trail">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${62 - i * 11}" cy="${78 + (i % 2) * 6}" r="${2.6 - i * .35}" fill="#fff6c8" style="animation-delay:-${i * .22}s"/>`).join('')}</g>
    <g class="runner-bob">
      <path d="M70 84c24 8 84 8 106-1 6-3 7-9 3-13" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M96 72v11M150 72v11" stroke="currentColor" stroke-width="2.4"/>
      <path d="M78 64c-2-18 12-24 24-20l46 8c10 2 16-4 18-10 5 10-1 26-17 28L94 74c-9 0-15-3-16-10Z"/>
      <circle cx="104" cy="44" r="10"/><circle cx="122" cy="42" r="11"/><circle cx="130" cy="28" r="6.2"/>
      <path d="M124 25l12-3 9-8-4 13Z"/><circle cx="146" cy="13" r="2.6" fill="#fff"/>
      <path d="M168 46Q198 40 222 48T272 48T324 44" stroke="currentColor" stroke-width="1" fill="none"/>
    </g>${deer(222)}${deer(272)}${deer(322)}</g>`;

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
  new ResizeObserver(fitPaper).observe(paper);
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
    fitPaper(); scrollTo({ top: next === 'invitation' ? savedLetterScroll : 0, behavior: 'instant' });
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
})();
