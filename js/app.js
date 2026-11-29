(() => {
  'use strict';
  const R = window.RESULTS, P = window.PARTIES, S = window.SUMMARY;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const col = p => (P[p] || P.IND).color;
  const SIX = ['A', 'F', 'H', 'B', 'D', 'E'];
  const byId = Object.fromEntries(R.map(r => [r.id, r]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  R.forEach(r => {
    r.w = r.c[0];
    r.gapV = r.c[0][3] - r.c[1][3];
    r.gapP = +(r.c[0][4] - r.c[1][4]).toFixed(2);
    r.total = Math.round(r.c[0][3] / (r.c[0][4] / 100));
  });
  window.APP = { byId, fmt, col };
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); if (window.Flip) gsap.registerPlugin(Flip); }

  /* ---------- toast & share ---------- */
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); };
  window.APP.toast = toast;
  window.APP.share = async (text) => {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`); toast('已複製分享文字 ✓');
    } catch (e) { /* 使用者取消 */ }
  };
  $('#share').addEventListener('click', () => window.APP.share('2026 九合一開票結果 3D 互動地圖 + 小遊戲，by sectools.tw'));

  /* ---------- char splitter (保留內部元素) ---------- */
  const split = root => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach(ch => {
            if (ch === '\n') return;
            const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch === ' ' ? ' ' : ch; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(root); return $$('.ch', root);
  };
  $$('.split, .display').forEach(split);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && hasGsap && !reduced) {
    lenis = new Lenis({ lerp: .09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  window.APP.lenis = lenis;
  const scrollTo = target => lenis ? lenis.scrollTo(target, { duration: 1.6 }) : $(target)?.scrollIntoView({ behavior: 'smooth' });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); scrollTo(a.getAttribute('href'));
  });

  /* ---------- cursor ---------- */
  if (fine) {
    const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring'), label = $('.cursor-label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    (function loop() { rx += (mx - rx) * .16; ry += (my - ry) * .16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button, .county, .rc, .cr');
      const lbl = t && (t.dataset.cursor || (t.matches('.rc, .cr') ? 'VIEW' : ''));
      cur.classList.toggle('big', !!lbl); cur.classList.toggle('hover', !!t && !lbl);
      label.textContent = lbl || '';
    });
  }

  /* ---------- magnetic ---------- */
  if (fine && hasGsap) $$('.btn, .nav-cta, .share-btn, .brand').forEach(m => {
    const xTo = gsap.quickTo(m, 'x', { duration: .6, ease: 'elastic.out(1,.4)' }), yTo = gsap.quickTo(m, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
    m.addEventListener('pointermove', e => { const b = m.getBoundingClientRect(); xTo((e.clientX - b.left - b.width / 2) * .3); yTo((e.clientY - b.top - b.height / 2) * .4); });
    m.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  /* ---------- count helper ---------- */
  const countTo = (el, to, dur = 2, dec = 0, suffix = '') => {
    if (!hasGsap) { el.textContent = (dec ? to.toFixed(dec) : fmt(to)) + suffix; return; }
    const o = { v: 0 };
    return gsap.to(o, { v: to, duration: dur, ease: 'expo.out', onUpdate: () => el.textContent = (dec ? o.v.toFixed(dec) : fmt(o.v)) + suffix });
  };

  /* ---------- loader ---------- */
  const topoP = fetch('data/counties.json').then(r => r.json()).catch(() => null);
  window.APP.topo = topoP;
  (() => {
    const tally = $('#tally'); tally.innerHTML = '<span>正</span>'.repeat(48);
    const marks = $$('span', tally), num = $('#load-num'), bar = $('#load-bar');
    const t0 = performance.now(), MIN = reduced ? 300 : 2200;
    let ready = false;
    Promise.all([topoP, document.fonts ? document.fonts.ready : null]).then(() => ready = true);
    setTimeout(() => ready = true, 6000);
    let done = false, readyAt = 0;
    const step = () => {
      if (done) return;
      const now = performance.now();
      if (ready && !readyAt) readyAt = now;
      // 時間驅動：資料未就緒時停在 90%，就緒後 400ms 內補到 100%
      const base = 1 - Math.pow(1 - Math.min(1, (now - t0) / MIN), 2);
      const shown = ready ? Math.min(1, Math.max(Math.min(base, .9), (now - readyAt) / 400 >= 1 ? 1 : base)) : Math.min(base, .9);
      const pct = Math.round(shown * 100);
      num.textContent = String(pct).padStart(3, '0'); bar.style.width = pct + '%';
      const on = Math.floor(shown * marks.length); marks.forEach((m, i) => m.classList.toggle('on', i < on));
      if (shown >= 1) finish(); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const tick = setInterval(step, 100); // 分頁在背景時 rAF 會暫停，用計時器補
    setTimeout(() => finish(), 8000);
    const finish = () => {
      if (done) return; done = true; clearInterval(tick);
      num.textContent = '100'; bar.style.width = '100%';
      document.body.classList.remove('is-loading');
      window.dispatchEvent(new Event('app:ready'));
      window.APP.ready = true;
      if (!hasGsap) { $('#loader').remove(); return; }
      const tl = gsap.timeline();
      // 圈選章蓋下 → 紙面震動 → 揭幕
      tl.to('#stamp', { opacity: .92, scale: 1, duration: .32, ease: 'power4.in' })
        .to('#loader', { x: 4, y: -3, duration: .05, yoyo: true, repeat: 3, ease: 'none' })
        .to('#loader', { x: 0, y: 0, duration: .05 })
        .to({}, { duration: .45 })
        .to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' })
        .set('#loader', { display: 'none' })
        .from('.hero-title .ch', { yPercent: 120, rotate: 8, duration: 1.3, stagger: .05, ease: 'expo.out' }, '-=.55')
        .from('.hero-kicker, .hero-sub, .hero-hud, .hero-scroll, .nav', { opacity: 0, y: 20, duration: 1, stagger: .08, ease: 'expo.out' }, '-=1')
        .add(() => $$('.hero-kpis .num').forEach(el => countTo(el, +el.dataset.to, 2.4)), '-=1');
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    };
    $('#loader').style.clipPath = 'inset(0 0 0% 0)';
  })();

  if (!hasGsap) { $$('.num').forEach(el => el.textContent = fmt(+el.dataset.to)); }

  /* ---------- nav / progress / side index ---------- */
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    $('#nav').classList.toggle('hide', y > lastY && y > 400); lastY = y;
    $('#progress').style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  const sideLinks = $$('#side-index a');
  const secObs = new IntersectionObserver(ents => ents.forEach(en => {
    if (en.isIntersecting) sideLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  sideLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) secObs.observe(s); });

  /* ---------- marquees ---------- */
  const tk = [...R].sort((a, b) => b.turnout - a.turnout).map(r => `<span>${r.name}<b>${r.turnout.toFixed(2)}%</b></span>`).join('');
  $('#mq-turnout').innerHTML = tk + tk;
  if (hasGsap) {
    const mqs = $$('.mq-track').map((t, i) => gsap.to(t, { xPercent: -50, duration: i ? 70 : 40, ease: 'none', repeat: -1 }));
    const m1 = $('.m1 .mq-track');
    let skew = 0;
    ScrollTrigger.create({ onUpdate: self => {
      const v = self.getVelocity(), dir = self.direction;
      mqs.forEach(m => gsap.to(m, { timeScale: (1 + Math.min(Math.abs(v) / 300, 6)) * dir, duration: .2, overwrite: true }));
      skew = gsap.utils.clamp(-14, 14, v / -200); gsap.to(m1, { skewX: skew, duration: .3, overwrite: 'auto' });
    } });
    ScrollTrigger.addEventListener('scrollEnd', () => { mqs.forEach(m => gsap.to(m, { timeScale: Math.sign(m.timeScale()) || 1, duration: 1 })); gsap.to(m1, { skewX: 0, duration: .8, ease: 'elastic.out(1,.4)' }); });
  }

  /* ---------- display headings reveal ---------- */
  if (hasGsap) $$('main .display, #footer .big-link').forEach(h => {
    gsap.from($$('.ch', h), { yPercent: 110, opacity: 0, rotateX: -80, filter: 'blur(8px)', duration: 1.2, stagger: .035, ease: 'expo.out',
      scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  if (hasGsap) $$('main .eyebrow').forEach(e => gsap.from(e, { opacity: 0, x: -30, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: e, start: 'top 90%' } }));

  /* ---------- seats ---------- */
  (() => {
    const svg = $('#hemicycle'), cx = 220, cy = 225, rows = [[3, 80], [7, 126], [12, 176]];
    let pts = [];
    rows.forEach(([n, rad]) => { for (let i = 0; i < n; i++) { const a = Math.PI - (Math.PI * (i + .5)) / n; pts.push({ x: cx + rad * Math.cos(a), y: cy - rad * Math.sin(a), a }); } });
    pts.sort((a, b) => b.a - a.a);
    const order = ['KMT', 'IND', 'DPP'], seq = [];
    order.forEach(p => { for (let i = 0; i < S.seats2026[p]; i++) seq.push(p); });
    svg.innerHTML = `<defs><filter id="gl"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
      pts.map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="15" fill="${col(seq[i])}" filter="url(#gl)" data-p="${seq[i]}"/>`).join('') +
      `<text x="220" y="212" text-anchor="middle" fill="#ece5d8" font-size="58" class="hemi-num" id="hemi-n">22</text><text x="220" y="236" text-anchor="middle" fill="#8b857a" font-size="12" font-family="JetBrains Mono">SEATS</text>`;
    const ps = ['KMT', 'DPP', 'IND', 'TPP'];
    $('#seat-nums').innerHTML = ps.map(p => `<div class="seat-num"><b data-to="${S.seats2026[p]}">0</b><span><i style="background:${col(p)}"></i>${P[p].short}</span></div>`).join('');
    $('#compare').innerHTML = ps.map(p => `<div class="cmp-row"><span>${P[p].short}</span>
      <div class="cmp-bars"><div class="cmp-bar" data-w="${S.seats2026[p] / 22}" style="background:${col(p)}"></div><div class="cmp-bar old" data-w="${S.seats2022[p] / 22}" style="background:${col(p)}"></div></div>
      <span class="cmp-num"><b>${S.seats2026[p]}</b> / ${S.seats2022[p]}</span></div>`).join('') + '<p class="muted tiny mono">實心 2026 ／ 淡色 2022</p>';
    const circles = $$('circle', svg);
    const nums = $$('#seat-nums b');
    if (!hasGsap) { nums.forEach(n => n.textContent = n.dataset.to); $$('.cmp-bar').forEach(b => b.style.transform = `scaleX(${b.dataset.w})`); return; }
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.seats', start: 'top top', end: '+=160%', pin: '.seats-pin', scrub: 1 } });
      tl.from(circles, { x: () => gsap.utils.random(-500, 500), y: () => gsap.utils.random(-400, 300), scale: 0, opacity: 0, duration: 1, stagger: { each: .03, from: 'random' }, ease: 'power3.out' })
        .add(() => {}, '<')
        .to({}, { duration: .2 })
        .from('.cmp-row', { opacity: 0, x: 40, stagger: .1, duration: .4 }, .4)
        .to('.cmp-bar', { scaleX: i => +$$('.cmp-bar')[i].dataset.w, stagger: .05, duration: .5 }, .6);
      ScrollTrigger.create({ trigger: '.seats', start: 'top 60%', once: true, onEnter: () => nums.forEach(n => countTo(n, +n.dataset.to, 2.2)) });
    });
    mm.add('(max-width: 900px)', () => {
      gsap.from(circles, { scale: 0, opacity: 0, transformOrigin: 'center', stagger: { each: .04, from: 'random' }, duration: .8, ease: 'back.out(2)', scrollTrigger: { trigger: svg, start: 'top 80%' } });
      gsap.to('.cmp-bar', { scaleX: i => +$$('.cmp-bar')[i].dataset.w, stagger: .05, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#compare', start: 'top 85%' } });
      ScrollTrigger.create({ trigger: '#seat-nums', start: 'top 85%', once: true, onEnter: () => nums.forEach(n => countTo(n, +n.dataset.to, 2.2)) });
    });
    circles.forEach(c => { c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center'; });
  })();

  /* ---------- popular ---------- */
  (() => {
    const pop = [...S.popular, ['OTHER', ...S.popularOther]];
    const cc = p => p === 'OTHER' ? 'var(--other)' : col(p);
    $('#popular-bar').innerHTML = pop.map(([p, v, pc]) => `<div style="flex:${pc} 1 0;background:${cc(p)}">${pc > 8 ? `<span>${pc}%</span>` : ''}</div>`).join('');
    $('#popular-legend').innerHTML = pop.map(([p, v, pc]) => `<div><i style="background:${cc(p)}"></i>${p === 'OTHER' ? '其他' : P[p].short} <b>${fmt(v)}</b><span class="muted">${pc}%</span></div>`).join('');
    if (hasGsap) gsap.from('#popular-bar div', { scaleX: 0, duration: 1.6, stagger: .12, ease: 'expo.inOut', scrollTrigger: { trigger: '#popular-bar', start: 'top 85%' } });
  })();

  /* ---------- six horizontal（同步建立，確保 pin 順序正確） ---------- */
  (() => {
    const track = $('#six-track');
    SIX.forEach((id, i) => {
      const r = byId[id], a = r.c[0], b = r.c[1];
      const el = document.createElement('article');
      el.className = 'city'; el.dataset.id = id;
      el.innerHTML = `<div class="city-bg">${r.name}</div><div class="city-info">
        <div class="city-idx">0${i + 1} / 06 · 直轄市</div><h3 class="city-name">${r.name}</h3><div class="city-en">${r.en}</div>
        <div class="city-w"><span class="nm">${a[0]}</span><span class="pt" style="background:${col(a[2])}">${P[a[2]].short}</span></div>
        <div class="city-pct"><span class="cp" data-to="${a[4]}">0.00</span><small>%</small></div>
        <div class="city-duel"><i style="flex:${a[4]};background:${col(a[2])}"></i><i style="flex:${b[4]};background:${col(b[2])};opacity:.55"></i><i style="flex:${Math.max(0, 100 - a[4] - b[4])};background:var(--other)"></i></div>
        <div class="city-meta"><div>得票<b>${fmt(a[3])}</b></div><div>次高 ${b[0]}<b>${b[4]}%</b></div><div>投票率<b>${r.turnout}%</b></div></div>
        </div><div class="city-shape-wrap"><svg class="city-shape" viewBox="0 0 500 500"></svg></div>`;
      el.addEventListener('click', () => jump(id));
      track.appendChild(el);
    });
    const cities = $$('.city', track);
    if (!hasGsap) cities.forEach(c => { const cp = $('.cp', c); cp.textContent = (+cp.dataset.to).toFixed(2); });
    let tween = null;
    if (hasGsap) {
      tween = gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#six', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      cities.forEach(c => {
        const cp = $('.cp', c), st = { trigger: c, containerAnimation: tween, start: 'left 75%' };
        gsap.from($$('.city-name, .city-w, .city-pct, .city-duel, .city-meta', c), { y: 60, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: st });
        gsap.fromTo($('.city-bg', c), { xPercent: 20 }, { xPercent: -20, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        ScrollTrigger.create({ ...st, once: true, onEnter: () => countTo(cp, +cp.dataset.to, 1.8, 2) });
      });
    }
    // 地圖資料載入後補上縣市輪廓線稿
    topoP.then(topo => {
      if (!topo || !window.topojson || !window.d3) return;
      const feats = topojson.feature(topo, topo.objects.counties).features;
      cities.forEach(c => {
        const id = c.dataset.id, f = feats.find(f => f.properties.COUNTYID === id), color = col(byId[id].w[2]);
        if (!f) return;
        const pth = d3.geoPath(d3.geoMercator().fitExtent([[10, 10], [490, 490]], f))(f);
        $('.city-shape', c).innerHTML = `<defs><linearGradient id="cg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
          <path class="fillp" d="${pth}" fill="url(#cg${id})"/><path class="strokep" d="${pth}" stroke="${color}"/>`;
        const sp = $('.strokep', c), fp = $('.fillp', c);
        if (!tween) { fp.style.opacity = 1; return; }
        const L = sp.getTotalLength(), st = { trigger: c, containerAnimation: tween, start: 'left 75%' };
        gsap.set(sp, { strokeDasharray: L, strokeDashoffset: L });
        gsap.to(sp, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', scrollTrigger: st });
        gsap.to(fp, { opacity: 1, duration: 1.5, delay: 1, scrollTrigger: st });
      });
    });
  })();

  /* ---------- detail panel ---------- */
  const detail = $('#detail');
  const showDetail = id => {
    const r = byId[id]; if (!r) return;
    const other = +(100 - r.c.reduce((s, c) => s + c[4], 0)).toFixed(2);
    detail.style.setProperty('--pc', col(r.w[2]));
    detail.innerHTML = `<div class="d-top"><div><div class="d-type">${r.type} · ${r.region}${r.region === '離島' ? '' : '部'} · ${r.id}</div><h3>${r.name}</h3><div class="d-en">${r.en}</div></div>
      ${r.pending ? '<span class="pill pend">● 待驗票</span>' : '<span class="pill ok">開票完成・待中選會公告</span>'}</div>
      <div class="cands">${r.c.map((c, i) => `<div class="cand"><div class="cand-row"><span class="nm">${c[0]}<small>${P[c[2]].short}</small></span><span class="pc">${c[4].toFixed(2)}%</span></div>
        <div class="bar"><i style="background:${col(c[2])}" data-w="${c[4]}"></i></div><div class="votes">${fmt(c[3])} 票 · ${c[1]}</div></div>`).join('')}
        ${other > 0.05 ? `<div class="votes">其他候選人合計約 ${other}%</div>` : ''}</div>
      ${r.note ? `<div class="d-note">⚠ ${r.note}</div>` : ''}
      <div class="d-foot"><div class="d-stat"><small>投票率</small><b>${r.turnout.toFixed(2)}%</b></div><div class="d-stat"><small>前兩名差距</small><b>${fmt(r.gapV)} 票</b></div></div>`;
    if (hasGsap) gsap.from($$('h3, .d-en, .cand, .d-note, .d-stat', detail), { y: 24, opacity: 0, stagger: .05, duration: .8, ease: 'expo.out' });
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar i', detail).forEach(b => b.style.width = b.dataset.w + '%')));
    $$('#tw-map .county').forEach(p => p.classList.toggle('sel', p.dataset.id === id));
  };
  window.APP.showDetail = showDetail;
  const jump = id => { showDetail(id); scrollTo('#map'); };

  /* ---------- result cards ---------- */
  $('#cards').innerHTML = R.map((r, i) => { const segs = r.c.map(c => `<i style="background:${col(c[2])}" data-w="${c[4]}"></i>`).join('');
    return `<article class="rc" style="--pc:${col(r.w[2])}" data-id="${r.id}" data-region="${r.region}" data-six="${SIX.includes(r.id)}" data-pending="${!!r.pending}">
      <div class="rc-h"><div><span class="rc-idx">${String(i + 1).padStart(2, '0')} · ${r.type}</span><h4>${r.name}</h4></div>${r.pending ? '<span class="pill pend">待驗票</span>' : `<small>${r.en.toUpperCase()}</small>`}</div>
      <div class="rc-w"><span class="dot"></span><span class="n">${r.w[0]}</span><small class="muted">${P[r.w[2]].short}</small><span class="p">${r.w[4].toFixed(2)}%</span></div>
      <div class="rc-bar">${segs}</div>
      <div class="rc-meta"><span>次高 ${r.c[1][0]} ${r.c[1][4].toFixed(2)}%</span><span>投票率 ${r.turnout}%</span></div></article>`; }).join('');
  const cardsEl = $('#cards');
  cardsEl.addEventListener('pointermove', e => { const c = e.target.closest('.rc'); if (!c) return; const b = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - b.left}px`); c.style.setProperty('--my', `${e.clientY - b.top}px`); });
  cardsEl.addEventListener('click', e => { const c = e.target.closest('.rc'); if (c) jump(c.dataset.id); });
  const fillCards = () => $$('#cards .rc-bar i').forEach(b => b.style.width = b.dataset.w + '%');
  if (hasGsap) {
    gsap.set('.rc', { opacity: 0, y: 60 });
    ScrollTrigger.batch('.rc', { start: 'top 92%', once: true, onEnter: els => { gsap.to(els, { opacity: 1, y: 0, stagger: .06, duration: 1, ease: 'expo.out' }); els.forEach(el => $$('.rc-bar i', el).forEach(b => b.style.width = b.dataset.w + '%')); } });
  } else fillCards();
  $('#filter').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filter button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f, cards = $$('#cards .rc');
    const state = window.Flip ? Flip.getState(cards) : null;
    cards.forEach(c => {
      const ok = f === 'all' || (f === 'six' ? c.dataset.six === 'true' : f === 'pending' ? c.dataset.pending === 'true' : c.dataset.region === f);
      c.classList.toggle('gone', !ok);
      if (ok) { gsap.set(c, { opacity: 1, y: 0 }); $$('.rc-bar i', c).forEach(x => x.style.width = x.dataset.w + '%'); }
    });
    if (state) Flip.from(state, { duration: .8, ease: 'expo.inOut', scale: true, absolute: true,
      onEnter: els => gsap.fromTo(els, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .6, stagger: .03 }),
      onLeave: els => gsap.to(els, { opacity: 0, scale: .85, duration: .4 }) });
    ScrollTrigger.refresh();
  });

  /* ---------- close races ---------- */
  (() => {
    const top = [...R].sort((a, b) => a.gapV - b.gapV).slice(0, 5);
    $('#close-list').innerHTML = top.map((r, i) => { const a = r.c[0], b = r.c[1], sum = a[4] + b[4];
      return `<div class="cr" data-id="${r.id}"><span class="i">0${i + 1}</span><h4>${r.name}</h4>
        <div class="duel"><div style="background:${col(a[2])}" data-w="${a[4] / sum * 100}">${a[0]} ${a[4]}%</div><div style="background:${col(b[2])}" data-w="${b[4] / sum * 100}">${b[4]}% ${b[0]}</div></div>
        <div class="gap"><b>${fmt(r.gapV)}</b><small>票差 · ${(r.gapV / r.total * 100).toFixed(2)}% 選票</small></div></div>`; }).join('');
    $('#close-list').addEventListener('click', e => { const c = e.target.closest('.cr'); if (c) jump(c.dataset.id); });
    const yun = byId.P, num = $('#close-num');
    if (!hasGsap) { num.textContent = yun.gapV; $$('.duel div').forEach(d => d.style.width = d.dataset.w + '%'); return; }
    const o = { v: 99999 };
    gsap.timeline({ scrollTrigger: { trigger: '.close-pin', start: 'top top', end: '+=120%', pin: true, scrub: 1 } })
      .fromTo('.close-big', { scale: .6, opacity: .2, filter: 'blur(20px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1 })
      .to(o, { v: yun.gapV, duration: 1, ease: 'expo.out', onUpdate: () => num.textContent = fmt(o.v) }, 0)
      .from('.close-cap', { opacity: 0, y: 40, duration: .5 }, .6);
    $$('#close-list .cr').forEach(row => {
      gsap.from(row, { opacity: 0, y: 50, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 90%' } });
      gsap.fromTo($$('.duel div', row), { width: '50%' }, { width: (i, el) => el.dataset.w + '%', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: row, start: 'top 85%' } });
    });
  })();

  /* ---------- council waffle ---------- */
  (() => {
    const c = S.council, parts = [['KMT', c.KMT, col('KMT')], ['DPP', c.DPP, col('DPP')], ['OTHER', c.OTHER, '#4a4750']];
    const w = $('#waffle'); let html = '';
    parts.forEach(([, n, color]) => { for (let i = 0; i < n; i++) html += `<i data-c="${color}"></i>`; });
    w.innerHTML = html;
    $('#council-legend').innerHTML = parts.map(([p, n, color]) => `<div><i style="background:${color}"></i>${p === 'OTHER' ? '其他' : P[p].short} <b>${n}</b></div>`).join('');
    const cells = $$('i', w);
    if (!hasGsap) { cells.forEach(el => el.style.background = el.dataset.c); return; }
    gsap.from(cells, { scale: 0, duration: .5, stagger: { each: .002, from: 'start' }, ease: 'back.out(3)', scrollTrigger: { trigger: w, start: 'top 85%' } });
    ScrollTrigger.create({ trigger: w, start: 'top 80%', once: true, onEnter: () => gsap.to(cells, { backgroundColor: (i, el) => el.dataset.c, duration: .4, stagger: .0025, ease: 'none' }) });
  })();

  /* ---------- turnout list ---------- */
  (() => {
    const list = [...R].sort((a, b) => b.turnout - a.turnout), max = list[0].turnout;
    $('#turnout-list').innerHTML = list.map((r, i) => `<div class="tl"><span>${String(i + 1).padStart(2, '0')}</span><span>${r.name}</span><div class="tb"><i data-w="${r.turnout / max}"></i></div><b>${r.turnout.toFixed(2)}%</b></div>`).join('');
    const bars = $$('#turnout-list .tb i');
    if (!hasGsap) { bars.forEach(b => b.style.transform = `scaleX(${b.dataset.w})`); return; }
    gsap.to(bars, { scaleX: (i, el) => +el.dataset.w, duration: 1.4, stagger: .04, ease: 'expo.out', scrollTrigger: { trigger: '#turnout-list', start: 'top 80%' } });
    gsap.from('#turnout-list .tl', { opacity: 0, x: 30, duration: .8, stagger: .03, ease: 'expo.out', scrollTrigger: { trigger: '#turnout-list', start: 'top 80%' } });
  })();

  /* ---------- game bg parallax / panels ---------- */
  if (hasGsap) {
    gsap.fromTo('.game-bg span:first-child', { xPercent: -10 }, { xPercent: 10, ease: 'none', scrollTrigger: { trigger: '.game-sec', scrub: true } });
    gsap.fromTo('.game-bg span:last-child', { xPercent: 10 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: '.game-sec', scrub: true } });
    gsap.from('.game', { y: 120, opacity: 0, rotateX: 20, transformPerspective: 1200, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.game', start: 'top 90%' } });
    gsap.from('.panel', { y: 80, opacity: 0, stagger: .15, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.council', start: 'top 80%' } });
    gsap.from('.src li', { y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.src', start: 'top 90%' } });
    gsap.from(['.map-card', '.detail'], { y: 80, opacity: 0, stagger: .15, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.map-wrap', start: 'top 85%' } });
  }

  /* ---------- footer big link wave ---------- */
  (() => {
    const link = $('#big-link'), chars = $$('.ch', link);
    if (!fine) return;
    link.addEventListener('pointermove', e => chars.forEach(c => {
      const b = c.getBoundingClientRect(), d = Math.abs(e.clientX - (b.left + b.width / 2)), k = Math.max(0, 1 - d / 260);
      c.style.transform = `translateY(${-k * 40}px) scaleY(${1 + k * .25})`; c.style.color = k > .6 ? 'var(--accent)' : '';
    }));
    link.addEventListener('pointerleave', () => chars.forEach(c => { c.style.transform = ''; c.style.color = ''; }));
  })();

  /* ---------- map ---------- */
  window.APP.drawMap = (svg, topo, W = 600, H = 780) => {
    const fc = topojson.feature(topo, topo.objects.counties);
    const main = { type: 'FeatureCollection', features: fc.features.filter(f => !['W', 'Z'].includes(f.properties.COUNTYID)) };
    const pj = d3.geoMercator().fitExtent([[150, 20], [W - 20, H - 20]], main);
    const path = d3.geoPath(pj);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const g = d3.select(svg).append('g');
    const insets = [['Z', '連江縣', 20, 30], ['W', '金門縣', 20, 170]];
    insets.forEach(([id, nm, x, y]) => {
      g.append('rect').attr('class', 'inset-box').attr('x', x).attr('y', y).attr('width', 120).attr('height', 115).attr('rx', 12);
      g.append('text').attr('class', 'inset-label').attr('x', x + 10).attr('y', y + 18).text(nm);
    });
    return fc.features.map(f => {
      const id = f.properties.COUNTYID, ins = insets.find(i => i[0] === id);
      const pth = ins ? d3.geoPath(d3.geoMercator().fitExtent([[ins[2] + 14, ins[3] + 26], [ins[2] + 106, ins[3] + 104]], f)) : path;
      return g.append('path').attr('class', 'county').attr('d', pth(f)).attr('data-id', id).attr('data-name', f.properties.COUNTYNAME).node();
    });
  };

  const tip = $('#map-tip');
  let mapMode = 'party';
  const tRange = [Math.min(...R.map(r => r.turnout)), Math.max(...R.map(r => r.turnout))];
  const fillFor = r => {
    if (mapMode === 'turnout') return d3.interpolateRgbBasis(['#1f1e27', '#3a4570', '#ece5d8'])((r.turnout - tRange[0]) / (tRange[1] - tRange[0]));
    if (mapMode === 'margin') return d3.interpolateRgb('#e04a30', '#1f1e27')(Math.min(1, r.gapP / 30));
    return col(r.w[2]);
  };
  const scaleHTML = () => mapMode === 'turnout' ? `<span>${tRange[0]}%</span><span class="ramp" style="background:linear-gradient(90deg,#1f1e27,#3a4570,#ece5d8)"></span><span>${tRange[1]}%</span>`
    : mapMode === 'margin' ? `<span>差距小</span><span class="ramp" style="background:linear-gradient(90deg,#e04a30,#1f1e27)"></span><span>差距 30%+</span>`
    : Object.keys(S.seats2026).filter(p => S.seats2026[p]).map(p => `<span style="display:inline-flex;gap:6px;align-items:center"><i style="width:9px;height:9px;border-radius:50%;background:${col(p)};display:inline-block"></i>${P[p].short}</span>`).join('') + '<span>· 虛線＝待驗票</span>';
  const paint = () => { $$('#tw-map .county').forEach((p, i) => { const r = byId[p.dataset.id]; if (r) { p.style.transitionDelay = `${i * 25}ms`; p.style.fill = fillFor(r); } }); $('#map-scale').innerHTML = scaleHTML(); };

  topoP.then(topo => {
    if (!topo || !window.d3 || !window.topojson) { $('#tw-map').outerHTML = '<p class="muted" style="padding:40px">地圖載入失敗，請重新整理。</p>'; return; }
    const svg = $('#tw-map'), card = $('#map-card');
    const paths = window.APP.drawMap(svg, topo);
    paths.forEach(p => {
      const r = byId[p.dataset.id]; if (!r) return;
      if (r.pending) p.classList.add('pending');
      p.style.fill = '#15151f';
      p.addEventListener('pointerenter', () => { tip.innerHTML = `<b>${r.name}</b>　${r.w[0]}（${P[r.w[2]].short}）${r.w[4]}%<br><span class="muted">投票率 ${r.turnout}% · 差距 ${fmt(r.gapV)} 票</span>`; tip.style.opacity = 1; });
      p.addEventListener('pointermove', e => { const b = card.getBoundingClientRect(); let x = e.clientX - b.left + 18; if (x > b.width - 250) x -= 270; tip.style.left = x + 'px'; tip.style.top = (e.clientY - b.top + 18) + 'px'; });
      p.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
      p.addEventListener('click', () => { showDetail(r.id); if (innerWidth < 960) scrollTo('#detail'); });
    });
    if (fine) {
      card.addEventListener('pointermove', e => { const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; svg.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; });
      card.addEventListener('pointerleave', () => { svg.style.transform = ''; });
    }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { paint(); io.disconnect(); } }, { threshold: .2 });
    io.observe(card);
  });
  showDetail('A');
  $('#map-mode').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#map-mode button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    mapMode = b.dataset.mode; paint();
  });

  addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
})();
