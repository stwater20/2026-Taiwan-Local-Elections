(() => {
  'use strict';
  const R = window.RESULTS, P = window.PARTIES, S = window.SUMMARY;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = n => n.toLocaleString('en-US');
  const col = p => (P[p] || P.IND).color;
  const SIX = ['A', 'F', 'H', 'B', 'D', 'E'];
  const byId = Object.fromEntries(R.map(r => [r.id, r]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  R.forEach(r => {
    r.w = r.c[0];
    r.gapV = r.c[0][3] - r.c[1][3];
    r.gapP = +(r.c[0][4] - r.c[1][4]).toFixed(2);
    r.total = Math.round(r.c[0][3] / (r.c[0][4] / 100));
  });
  window.APP = { byId, fmt, col };

  /* ---------- toast & share ---------- */
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); };
  window.APP.toast = toast;
  window.APP.share = async (text) => {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`); toast('已複製分享文字 ✓');
    } catch (e) { /* 使用者取消分享 */ }
  };
  $('#share').addEventListener('click', () => window.APP.share('2026 九合一開票結果互動地圖 + 小遊戲，by sectools.tw'));

  /* ---------- reveal & count-up ---------- */
  const countUp = el => {
    const to = +el.dataset.to, sep = el.hasAttribute('data-sep'), dur = 1800, t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4), v = Math.round(to * e);
      el.textContent = sep ? fmt(v) : v;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; el.classList.add('in'); io.unobserve(el);
    $$('.count', el).forEach(countUp);
    if (el._onIn) el._onIn();
  }), { threshold: .15 });
  const watch = (el, fn) => { if (fn) el._onIn = fn; io.observe(el); };
  $$('.reveal').forEach(el => watch(el));

  /* ---------- nav hide on scroll ---------- */
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY; $('#nav').classList.toggle('hide', y > lastY && y > 300); lastY = y;
  }, { passive: true });

  /* ---------- pointer fx ---------- */
  const glow = $('.cursor-glow');
  addEventListener('pointermove', e => {
    glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    const card = e.target.closest('.glass, .rc');
    if (card) { const b = card.getBoundingClientRect(); card.style.setProperty('--mx', `${e.clientX - b.left}px`); card.style.setProperty('--my', `${e.clientY - b.top}px`); }
  }, { passive: true });
  if (!reduced && matchMedia('(hover:hover)').matches) {
    document.addEventListener('pointermove', e => {
      const t = e.target.closest('.tilt, .rc');
      $$('.tilt, .rc').forEach(el => { if (el !== t && el._tilted) { el.style.transform = ''; el._tilted = false; } });
      if (t) {
        const b = t.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
        t.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateZ(0)`; t._tilted = true;
      }
    }, { passive: true });
    $$('.magnetic').forEach(m => {
      m.addEventListener('pointermove', e => { const b = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * .25}px,${(e.clientY - b.top - b.height / 2) * .35}px)`; });
      m.addEventListener('pointerleave', () => { m.style.transform = ''; });
    });
  }

  /* ---------- ticker ---------- */
  const tk = [...R].sort((a, b) => b.turnout - a.turnout).map(r => `<span>${r.name} 投票率<b>${r.turnout.toFixed(2)}%</b></span>`).join('');
  $('#ticker').innerHTML = tk + tk;

  /* ---------- hemicycle ---------- */
  (() => {
    const svg = $('#hemicycle'), cx = 200, cy = 200, rows = [[3, 78], [7, 118], [12, 160]];
    let pts = [];
    rows.forEach(([n, rad]) => { for (let i = 0; i < n; i++) { const a = Math.PI - (Math.PI * (i + .5)) / n; pts.push({ x: cx + rad * Math.cos(a), y: cy - rad * Math.sin(a), a }); } });
    pts.sort((a, b) => b.a - a.a);
    const order = ['KMT', 'IND', 'DPP'], seq = [];
    order.forEach(p => { for (let i = 0; i < S.seats2026[p]; i++) seq.push(p); });
    svg.innerHTML = pts.map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="0" fill="${col(seq[i])}" data-r="14" style="transition-delay:${i * 40}ms"/>`).join('') +
      `<text x="200" y="182" text-anchor="middle" fill="#f2f3f7" font-size="44" class="hemi-num">22</text><text x="200" y="204" text-anchor="middle" fill="#8d90a3" font-size="12">縣市長席次</text>`;
    $('#seat-legend').innerHTML = order.map(p => `<div><i style="background:${col(p)}"></i>${P[p].short} <b>${S.seats2026[p]}</b></div>`).join('') + `<div><i style="background:${col('TPP')}"></i>${P.TPP.short} <b>${S.seats2026.TPP}</b></div>`;
    watch(svg.closest('.card'), () => $$('circle', svg).forEach(c => c.setAttribute('r', c.dataset.r)));
  })();

  /* ---------- 2022 compare + popular ---------- */
  (() => {
    const ps = ['KMT', 'DPP', 'IND', 'TPP'], max = 22;
    $('#compare').innerHTML = ps.map(p => `<div class="cmp-row"><span>${P[p].short}</span>
      <div class="cmp-bars"><div class="cmp-bar" data-w="${S.seats2026[p] / max * 100}" style="background:${col(p)}"></div><div class="cmp-bar old" data-w="${S.seats2022[p] / max * 100}" style="background:${col(p)}"></div></div>
      <span class="cmp-num"><b>${S.seats2026[p]}</b> / ${S.seats2022[p]}</span></div>`).join('') + '<p class="muted tiny">實心：2026 ／ 淡色：2022</p>';
    const pop = [...S.popular, ['OTHER', ...S.popularOther]];
    $('#popular-bar').innerHTML = pop.map(([p, v, pc]) => `<div data-w="${pc}" style="background:${p === 'OTHER' ? 'var(--other)' : col(p)}" title="${p === 'OTHER' ? '其他' : P[p].short} ${fmt(v)} 票">${pc > 6 ? `<span>${pc}%</span>` : ''}</div>`).join('');
    $('#popular-legend').innerHTML = pop.map(([p, v, pc]) => `<div><i style="background:${p === 'OTHER' ? 'var(--other)' : col(p)}"></i>${p === 'OTHER' ? '其他' : P[p].short} <b>${fmt(v)}</b> (${pc}%)</div>`).join('');
    watch($('#compare').closest('.card'), () => $$('.cmp-bar, .stack-bar div', $('#compare').closest('.card')).forEach(b => b.style.width = b.dataset.w + '%'));
  })();

  /* ---------- six municipalities ---------- */
  $('#six').innerHTML = SIX.map(id => { const r = byId[id]; return `<div class="six-item" style="--pc:${col(r.w[2])}" data-id="${id}">
    <small>${r.en}</small><h4>${r.name}</h4><p>${r.w[0]}・${P[r.w[2]].short}<br><b>${r.w[4].toFixed(2)}%</b> ／ 投票率 ${r.turnout}%</p></div>`; }).join('');

  /* ---------- detail panel ---------- */
  const detail = $('#detail');
  const showDetail = id => {
    const r = byId[id]; if (!r) return;
    const other = +(100 - r.c.reduce((s, c) => s + c[4], 0)).toFixed(2);
    detail.innerHTML = `<div class="d-top"><div><div class="d-type">${r.type} · ${r.region}部${r.region === '離島' ? '' : ''}</div><h3>${r.name}</h3><div class="d-en">${r.en}</div></div>
      ${r.pending ? '<span class="pill pend">● 待驗票</span>' : '<span class="pill ok">開票完成・待中選會公告</span>'}</div>
      <div class="cands">${r.c.map((c, i) => `<div><div class="cand-row"><span class="nm">${i === 0 ? '🏁 ' : ''}${c[0]}<small>${P[c[2]].short}</small></span><span class="pc">${c[4].toFixed(2)}%</span></div>
        <div class="bar"><i style="background:${col(c[2])}" data-w="${c[4]}"></i></div><div class="votes">${fmt(c[3])} 票・${c[1]}</div></div>`).join('')}
        ${other > 0.05 ? `<div class="votes">其他候選人合計約 ${other}%</div>` : ''}</div>
      ${r.note ? `<div class="d-note">⚠ ${r.note}</div>` : ''}
      <div class="d-foot"><div class="d-stat"><small>投票率</small><b>${r.turnout.toFixed(2)}%</b></div><div class="d-stat"><small>前兩名差距</small><b>${fmt(r.gapV)} 票</b></div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar i', detail).forEach(b => b.style.width = b.dataset.w + '%')));
    $$('#tw-map .county').forEach(p => p.classList.toggle('sel', p.dataset.id === id));
  };
  window.APP.showDetail = showDetail;
  const jump = id => { showDetail(id); $('#map').scrollIntoView({ behavior: 'smooth' }); };
  $('#six').addEventListener('click', e => { const it = e.target.closest('.six-item'); if (it) jump(it.dataset.id); });

  /* ---------- result cards ---------- */
  $('#cards').innerHTML = R.map(r => { const segs = r.c.map(c => `<i style="background:${col(c[2])}" data-w="${c[4]}"></i>`).join('');
    return `<article class="rc" style="--pc:${col(r.w[2])}" data-id="${r.id}" data-region="${r.region}" data-six="${SIX.includes(r.id)}" data-pending="${!!r.pending}">
      <div class="rc-h"><h4>${r.name}</h4>${r.pending ? '<span class="pill pend">待驗票</span>' : `<small>${r.type}</small>`}</div>
      <div class="rc-w"><span class="dot"></span><span class="n">${r.w[0]}</span><small class="muted">${P[r.w[2]].short}</small><span class="p">${r.w[4].toFixed(2)}%</span></div>
      <div class="rc-bar">${segs}</div>
      <div class="rc-meta"><span>次高 ${r.c[1][0]} ${r.c[1][4].toFixed(2)}%</span><span>投票率 ${r.turnout}%</span></div></article>`; }).join('');
  const fillCards = () => $$('#cards .rc-bar i').forEach(b => b.style.width = b.dataset.w + '%');
  watch($('#cards'), fillCards);
  $('#cards').addEventListener('click', e => { const c = e.target.closest('.rc'); if (c) jump(c.dataset.id); });
  $('#filter').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filter button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f;
    $$('#cards .rc').forEach(c => {
      const ok = f === 'all' || (f === 'six' ? c.dataset.six === 'true' : f === 'pending' ? c.dataset.pending === 'true' : c.dataset.region === f);
      c.classList.toggle('gone', !ok);
    });
  });

  /* ---------- close races ---------- */
  (() => {
    const top = [...R].sort((a, b) => a.gapV - b.gapV).slice(0, 5);
    $('#close-list').innerHTML = top.map(r => { const a = r.c[0], b = r.c[1], sum = a[4] + b[4];
      return `<div class="cr reveal" data-id="${r.id}"><h4>${r.name}</h4>
        <div class="duel"><div style="background:${col(a[2])}" data-w="${a[4] / sum * 100}">${a[0]} ${a[4]}%</div><div style="background:${col(b[2])}" data-w="${b[4] / sum * 100}">${b[4]}% ${b[0]}</div></div>
        <div class="gap"><b>${fmt(r.gapV)}</b><small>票差・約 ${(r.gapV / r.total * 100).toFixed(2)}% 選票</small></div></div>`; }).join('');
    $$('#close-list .cr').forEach(el => watch(el, () => $$('.duel div', el).forEach(d => d.style.width = d.dataset.w + '%')));
    $('#close-list').addEventListener('click', e => { const c = e.target.closest('.cr'); if (c) jump(c.dataset.id); });
  })();

  /* ---------- council waffle ---------- */
  (() => {
    const c = S.council, parts = [['KMT', c.KMT, col('KMT')], ['DPP', c.DPP, col('DPP')], ['OTHER', c.OTHER, 'var(--other)']];
    const w = $('#waffle'); let html = '';
    parts.forEach(([, n, color]) => { for (let i = 0; i < n; i++) html += `<i style="--c:${color}"></i>`; });
    w.innerHTML = html;
    $('#council-legend').innerHTML = parts.map(([p, n, color]) => `<div><i style="background:${color}"></i>${p === 'OTHER' ? '其他' : P[p].short} <b>${n}</b></div>`).join('');
    watch(w.closest('.card'), () => {
      w.classList.add('in');
      $$('i', w).forEach((el, i) => { el.style.transitionDelay = `${i * 1.6}ms`; setTimeout(() => { el.style.background = el.style.getPropertyValue('--c'); }, i * 1.6); });
    });
  })();

  /* ---------- turnout list ---------- */
  (() => {
    const list = [...R].sort((a, b) => b.turnout - a.turnout), max = list[0].turnout;
    $('#turnout-list').innerHTML = list.map((r, i) => `<div class="tl"><span>${String(i + 1).padStart(2, '0')}</span><span>${r.name}</span><div class="tb"><i data-w="${r.turnout / max * 100}"></i></div><b>${r.turnout.toFixed(2)}%</b></div>`).join('');
    watch($('#turnout-list').closest('.card'), () => $$('#turnout-list .tb i').forEach((b, i) => setTimeout(() => b.style.width = b.dataset.w + '%', i * 40)));
  })();

  /* ---------- map ---------- */
  const topoP = fetch('data/counties.json').then(r => r.json()).catch(() => null);
  window.APP.topo = topoP;

  // 共用：繪製台灣地圖（本島 + 金門、連江插圖）
  window.APP.drawMap = (svg, topo, W = 600, H = 780) => {
    const fc = topojson.feature(topo, topo.objects.counties);
    const main = { type: 'FeatureCollection', features: fc.features.filter(f => !['W', 'Z'].includes(f.properties.COUNTYID)) };
    const pj = d3.geoMercator().fitExtent([[150, 20], [W - 20, H - 20]], main);
    const path = d3.geoPath(pj);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const g = d3.select(svg).append('g');
    const insets = [['Z', '連江縣', 20, 30], ['W', '金門縣', 20, 170]];
    insets.forEach(([id, nm, x, y]) => {
      g.append('rect').attr('class', 'inset-box').attr('x', x).attr('y', y).attr('width', 120).attr('height', 115).attr('rx', 10);
      g.append('text').attr('class', 'inset-label').attr('x', x + 10).attr('y', y + 18).text(nm);
    });
    const draw = (f) => {
      const id = f.properties.COUNTYID, ins = insets.find(i => i[0] === id);
      let pth = path;
      if (ins) pth = d3.geoPath(d3.geoMercator().fitExtent([[ins[2] + 14, ins[3] + 26], [ins[2] + 106, ins[3] + 104]], f));
      return g.append('path').attr('class', 'county').attr('d', pth(f)).attr('data-id', id).attr('data-name', f.properties.COUNTYNAME).node();
    };
    return fc.features.map(draw);
  };

  const tip = $('#map-tip');
  let mapMode = 'party';
  const tRange = [Math.min(...R.map(r => r.turnout)), Math.max(...R.map(r => r.turnout))];
  const fillFor = (r) => {
    if (mapMode === 'turnout') return d3.interpolateRgb('#1f2238', '#e8ff6b')((r.turnout - tRange[0]) / (tRange[1] - tRange[0]));
    if (mapMode === 'margin') return d3.interpolateRgb('#ff5b8a', '#1f2238')(Math.min(1, r.gapP / 30));
    return col(r.w[2]);
  };
  const scaleHTML = () => mapMode === 'turnout' ? `<span>${tRange[0]}%</span><span class="ramp" style="background:linear-gradient(90deg,#1f2238,#e8ff6b)"></span><span>${tRange[1]}%</span>`
    : mapMode === 'margin' ? `<span>差距小</span><span class="ramp" style="background:linear-gradient(90deg,#ff5b8a,#1f2238)"></span><span>差距 30%+</span>`
    : Object.keys(S.seats2026).filter(p => S.seats2026[p]).map(p => `<span style="display:inline-flex;gap:5px;align-items:center"><i style="width:10px;height:10px;border-radius:3px;background:${col(p)};display:inline-block"></i>${P[p].short}</span>`).join('') + '<span>・虛線＝待驗票</span>';
  const paint = () => { $$('#tw-map .county').forEach(p => { const r = byId[p.dataset.id]; if (r) p.style.fill = fillFor(r); }); $('#map-scale').innerHTML = scaleHTML(); };

  topoP.then(topo => {
    if (!topo || !window.d3 || !window.topojson) { $('#tw-map').outerHTML = '<p class="muted" style="padding:40px">地圖載入失敗，請重新整理。</p>'; return; }
    const svg = $('#tw-map');
    const paths = window.APP.drawMap(svg, topo);
    paths.forEach((p, i) => {
      const r = byId[p.dataset.id]; if (!r) return;
      if (r.pending) p.classList.add('pending');
      p.style.fill = '#1a1c28';
      p.style.transitionDelay = `${i * 45}ms`;
      p.addEventListener('pointerenter', () => { tip.innerHTML = `<b>${r.name}</b>　${r.w[0]}（${P[r.w[2]].short}）${r.w[4]}%・投票率 ${r.turnout}%`; tip.style.opacity = 1; });
      p.addEventListener('pointermove', e => { const b = svg.parentElement.getBoundingClientRect(); let x = e.clientX - b.left + 14; if (x > b.width - 260) x -= 280; tip.style.left = x + 'px'; tip.style.top = (e.clientY - b.top + 14) + 'px'; });
      p.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
      p.addEventListener('click', () => { showDetail(r.id); if (innerWidth < 900) detail.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
    watch(svg.closest('.map-card'), () => { paint(); setTimeout(() => paths.forEach(p => p.style.transitionDelay = '0ms'), 1500); });
    initHero(topo);
  });
  showDetail('A');
  $('#map-mode').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#map-mode button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    mapMode = b.dataset.mode; paint();
  });

  /* ---------- hero particle Taiwan ---------- */
  function initHero(topo) {
    const cv = $('#hero-canvas'), ctx = cv.getContext('2d');
    let W, H, dpr, parts = [], targets = [];
    const mouse = { x: -9999, y: -9999 };
    const palette = ['#e8ff6b', '#ffffff', '#4de1ff', '#8b7bff'];
    const land = topojson.merge(topo, topo.objects.counties.geometries.filter(g => !['W', 'Z', 'X'].includes(g.properties.COUNTYID)));
    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = W < 760;
      const box = mobile ? [[W * .25, H * .08], [W * .98, H * .62]] : [[W * .52, H * .08], [W * .94, H * .92]];
      const pj = d3.geoMercator().fitExtent(box, land);
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const oc = off.getContext('2d'); oc.fillStyle = '#fff'; oc.beginPath(); d3.geoPath(pj, oc)(land); oc.fill();
      const data = oc.getImageData(0, 0, W, H).data, step = mobile ? 6 : 7;
      targets = [];
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 128) targets.push([x + (Math.random() - .5) * 2, y + (Math.random() - .5) * 2]);
      const n = targets.length;
      while (parts.length < n) parts.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, c: palette[Math.random() < .55 ? 1 : (Math.random() * 4) | 0], s: Math.random() * 1.4 + .6, ph: Math.random() * 6.28 });
      parts.length = n;
      parts.forEach((p, i) => { p.tx = targets[i][0]; p.ty = targets[i][1]; });
    };
    build();
    let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(build, 200); });
    cv.parentElement.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
    cv.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }).observe(cv);
    let t = 0;
    function loop() {
      if (!visible) return;
      t += .016; ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 12000) { const f = (12000 - d2) / 12000 * 2.4; const d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx += (p.tx + Math.sin(t + p.ph) * 1.2 - p.x) * .012; p.vy += (p.ty + Math.cos(t * .9 + p.ph) * 1.2 - p.y) * .012;
        p.vx *= .88; p.vy *= .88; p.x += p.vx; p.y += p.vy;
        ctx.globalAlpha = (.45 + Math.sin(t * 2 + p.ph) * .3) * (W < 760 ? .45 : 1); ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      if (!reduced) requestAnimationFrame(loop);
    }
    loop();
  }
})();
