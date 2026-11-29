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
  R.forEach(r => {
    r.w = r.c[0];
    r.gapV = r.c[0][3] - r.c[1][3];
    r.gapP = +(r.c[0][4] - r.c[1][4]).toFixed(2);
    r.total = Math.round(r.c[0][3] / (r.c[0][4] / 100));
  });
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  window.APP = { byId, fmt, col, isDark };

  /* ---------- toast / share ---------- */
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); };
  window.APP.toast = toast;
  window.APP.share = async text => {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`); toast('已複製連結');
    } catch (e) { /* 取消分享 */ }
  };
  $('#share').addEventListener('click', () => window.APP.share('2026 九合一選舉結果：22 縣市長、投票率、互動地圖一次看'));

  /* ---------- intro：每次開啟只播一次 ---------- */
  (() => {
    const el = $('#intro');
    let seen = false;
    try { seen = sessionStorage.getItem('tw2026-intro') === '1'; sessionStorage.setItem('tw2026-intro', '1'); } catch (e) { /* ignore */ }
    if (seen || reduced) { el.remove(); return; }
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 800); }, 1500);
  })();

  /* ---------- count-up ---------- */
  const countTo = (el, to, dur = 1600, dec = 0, suffix = '') => {
    if (reduced) { el.textContent = (dec ? to.toFixed(dec) : fmt(to)) + suffix; return; }
    const t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = to * e;
      el.textContent = (dec ? v.toFixed(dec) : fmt(v)) + suffix; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };

  /* ---------- reveal（IntersectionObserver，溫和淡入） ---------- */
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; el.classList.add('in'); io.unobserve(el);
    if (el._onIn) el._onIn();
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  const watch = (el, fn) => { if (!el) return; if (fn) el._onIn = fn; io.observe(el); };
  $$('.rv').forEach(el => watch(el));

  /* ---------- chips：目前段落 ---------- */
  const chips = $$('#chips a');
  const secObs = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    chips.forEach(a => {
      const on = a.getAttribute('href') === '#' + en.target.id; a.classList.toggle('on', on);
      if (on) { const box = $('#chips'); box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }); }
    });
  }), { rootMargin: '-40% 0px -55% 0px' });
  chips.forEach(a => { const s = $(a.getAttribute('href')); if (s) secObs.observe(s); });

  /* ---------- 席次方塊 ---------- */
  (() => {
    const order = ['KMT', 'IND', 'DPP'], blocks = [];
    order.forEach(p => { for (let i = 0; i < S.seats2026[p]; i++) blocks.push(p); });
    $('#seat-blocks').innerHTML = blocks.map((p, i) => `<i style="--pc:${col(p)};transition-delay:${i * 35}ms"></i>`).join('');
    $('#seat-legend').innerHTML = ['KMT', 'DPP', 'IND', 'TPP'].map(p =>
      `<div><b>${S.seats2026[p]}</b><span><i style="background:${col(p)}"></i>${P[p].short}</span></div>`).join('');
  })();
  // 首屏內容：不等捲動，載入後直接播放
  setTimeout(() => $('#seat-blocks').classList.add('in'), $('#intro') ? 1700 : 200);
  const kc = $('.kpi [data-count]'); watch($('.kpis'), () => countTo(kc, +kc.dataset.count, 1800));

  /* ---------- 六都 ---------- */
  const topoP = fetch('data/counties.json').then(r => r.json()).catch(() => null);
  window.APP.topo = topoP;
  (() => {
    const grid = $('#six-grid');
    grid.innerHTML = SIX.map(id => {
      const r = byId[id], a = r.c[0], b = r.c[1];
      return `<a class="city rv" href="${r.slug}/" data-id="${id}" style="--pc:${col(a[2])}">
        <div><h3>${r.name}</h3><div class="en">${r.en}</div></div>
        <svg class="shape" viewBox="0 0 100 100" aria-hidden="true"></svg>
        <div class="who">${a[0]}<small>${P[a[2]].name}</small></div>
        <div class="pct"><span class="cp">${a[4].toFixed(2)}</span><small>%</small></div>
        <div class="duel"><i data-w="${a[4]}" style="background:${col(a[2])}"></i><i data-w="${b[4]}" style="background:${col(b[2])};opacity:.6"></i></div>
        <div class="meta"><span>次高 ${b[0]} ${b[4]}%</span><span>投票率 ${r.turnout}%</span></div></a>`;
    }).join('');
    $$('.city', grid).forEach(c => watch(c, () => {
      $$('.duel i', c).forEach(i => i.style.width = i.dataset.w + '%');
      const cp = $('.cp', c); countTo(cp, +cp.textContent, 1400, 2);
    }));
    topoP.then(topo => {
      if (!topo || !window.d3 || !window.topojson) return;
      const feats = topojson.feature(topo, topo.objects.counties).features;
      $$('.city', grid).forEach(c => {
        const f = feats.find(f => f.properties.COUNTYID === c.dataset.id); if (!f) return;
        const d = d3.geoPath(d3.geoMercator().fitExtent([[6, 6], [94, 94]], f))(f);
        const svg = $('.shape', c); svg.innerHTML = `<path d="${d}"/>`;
        const p = $('path', svg), L = p.getTotalLength ? p.getTotalLength() : 400;
        p.style.strokeDasharray = L; p.style.setProperty('--len', L); p.style.strokeDashoffset = c.classList.contains('in') ? 0 : L;
      });
    });
  })();

  /* ---------- 共用：畫地圖（無需 d3-selection） ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  window.APP.drawMap = (svg, topo, W = 600, H = 780) => {
    const fc = topojson.feature(topo, topo.objects.counties);
    const main = { type: 'FeatureCollection', features: fc.features.filter(f => !['W', 'Z'].includes(f.properties.COUNTYID)) };
    const path = d3.geoPath(d3.geoMercator().fitExtent([[150, 16], [W - 16, H - 16]], main));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const g = mk('g', {}, svg);
    const insets = [['Z', '連江縣', 16, 24], ['W', '金門縣', 16, 160]];
    insets.forEach(([, nm, x, y]) => { mk('rect', { class: 'inset-box', x, y, width: 120, height: 116, rx: 12 }, g); mk('text', { class: 'inset-label', x: x + 10, y: y + 20 }, g).textContent = nm; });
    return fc.features.map(f => {
      const id = f.properties.COUNTYID, ins = insets.find(i => i[0] === id);
      const pth = ins ? d3.geoPath(d3.geoMercator().fitExtent([[ins[2] + 14, ins[3] + 28], [ins[2] + 106, ins[3] + 106]], f)) : path;
      return mk('path', { class: 'county', d: pth(f), 'data-id': id, 'data-name': f.properties.COUNTYNAME, tabindex: 0, role: 'button', 'aria-label': f.properties.COUNTYNAME }, g);
    });
  };

  /* ---------- 色彩工具 ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lerp = (stops, t) => {
    t = Math.max(0, Math.min(1, t)); const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i;
    const a = hex(stops[i]), b = hex(stops[i + 1]);
    return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`;
  };
  const RAMP = () => isDark() ? { t: ['#2e2924', '#7a5a30', '#e2a856'], m: ['#e2a856', '#5c4a33', '#2e2924'] }
                              : { t: ['#efe6d6', '#d6b27a', '#8a5418'], m: ['#8a5418', '#d6b27a', '#efe6d6'] };

  /* ---------- 地圖 + 詳細 ---------- */
  const detail = $('#detail'), tip = $('#map-tip');
  const tRange = [Math.min(...R.map(r => r.turnout)), Math.max(...R.map(r => r.turnout))];
  let mapMode = 'party';
  const fillFor = r => mapMode === 'turnout' ? lerp(RAMP().t, (r.turnout - tRange[0]) / (tRange[1] - tRange[0]))
    : mapMode === 'margin' ? lerp(RAMP().m, r.gapP / 30) : col(r.w[2]);
  const scaleHTML = () => {
    const g = s => `linear-gradient(90deg,${s.join(',')})`;
    if (mapMode === 'turnout') return `<span>投票率低 ${tRange[0]}%</span><span class="ramp" style="background:${g(RAMP().t)}"></span><span>${tRange[1]}% 高</span>`;
    if (mapMode === 'margin') return `<span>差距小</span><span class="ramp" style="background:${g(RAMP().m)}"></span><span>差距 30 個百分點以上</span>`;
    return ['KMT', 'DPP', 'IND'].map(p => `<span class="dot"><i style="background:${col(p)}"></i>${P[p].short}</span>`).join('') + '<span>虛線＝可能重新計票</span>';
  };
  const paint = () => { $$('#tw-map .county').forEach(p => { const r = byId[p.dataset.id]; if (r) p.style.fill = fillFor(r); }); $('#map-scale').innerHTML = scaleHTML(); };
  window.addEventListener('themechange', () => { if (mapMode !== 'party') paint(); });

  const showDetail = (id, scroll) => {
    const r = byId[id]; if (!r) return;
    const other = +(100 - r.c.reduce((s, c) => s + c[4], 0)).toFixed(2);
    detail.innerHTML = `<div class="d-top"><div><div class="d-type">${r.type}・${r.region}${r.region === '離島' ? '' : '部'}</div><h3>${r.name}</h3></div>
      ${r.pending ? '<span class="pill pend">可能重新計票</span>' : '<span class="pill ok">待中選會公告</span>'}</div>
      <ol class="cands">${r.c.map(c => `<li><div class="cand-row"><span class="nm">${c[0]}<small>${P[c[2]].name}</small></span><span class="pc num">${c[4].toFixed(2)}%</span></div>
        <div class="bar"><i style="width:0;background:${col(c[2])}" data-w="${c[4]}"></i></div><div class="votes">${fmt(c[3])} 票</div></li>`).join('')}</ol>
      ${other > .05 ? `<p class="votes" style="margin-top:8px">其他候選人合計約 ${other}%</p>` : ''}
      ${r.note ? `<p class="d-note">${r.note}</p>` : ''}
      <div class="d-stats"><div class="d-stat"><small>投票率</small><b>${r.turnout.toFixed(2)}%</b></div><div class="d-stat"><small>前兩名差距</small><b>${fmt(r.gapV)} 票</b></div></div>
      <a class="d-link" href="${r.slug}/">${r.name}完整結果 →</a>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar i', detail).forEach(b => b.style.width = b.dataset.w + '%')));
    $$('#tw-map .county').forEach(p => p.classList.toggle('sel', p.dataset.id === id));
    if (scroll && innerWidth < 900) detail.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };
  window.APP.showDetail = showDetail;
  showDetail('A');

  topoP.then(topo => {
    if (!topo || !window.d3 || !window.topojson) { $('#tw-map').outerHTML = '<p class="empty">地圖載入失敗，請重新整理頁面。</p>'; return; }
    const svg = $('#tw-map'), card = $('#map-card');
    window.APP.drawMap(svg, topo).forEach(p => {
      const r = byId[p.dataset.id]; if (!r) return;
      if (r.pending) p.classList.add('pending');
      p.style.fill = col(r.w[2]);
      p.addEventListener('pointerenter', () => { tip.innerHTML = `<b>${r.name}</b>　${r.w[0]} ${r.w[4]}%・投票率 ${r.turnout}%`; tip.style.opacity = 1; });
      p.addEventListener('pointermove', e => { const b = card.getBoundingClientRect(); let x = e.clientX - b.left + 16; if (x > b.width - 240) x -= 260; tip.style.left = x + 'px'; tip.style.top = (e.clientY - b.top + 16) + 'px'; });
      p.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
      p.addEventListener('click', () => showDetail(r.id, true));
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showDetail(r.id, true); } });
    });
    paint(); $$('#tw-map .county.sel').length || showDetail('A');
  });
  $('#map-mode').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#map-mode button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    mapMode = b.dataset.mode; paint();
  });

  /* ---------- 22 縣市：搜尋 + 篩選 ---------- */
  (() => {
    const cards = $$('#cards .rc'), q = $('#q'), empty = $('#empty');
    let f = 'all';
    const text = c => { const r = byId[c.dataset.id]; return (r.name + r.en + r.c.map(x => x[0] + x[1]).join('')).toLowerCase(); };
    const idx = new Map(cards.map(c => [c, text(c)]));
    const apply = () => {
      const kw = q.value.trim().toLowerCase().replace(/臺/g, '台');
      let n = 0;
      cards.forEach(c => {
        const okF = f === 'all' || (f === 'six' ? c.dataset.six === 'true' : f === 'pending' ? c.dataset.pending === 'true' : c.dataset.region === f);
        const ok = okF && (!kw || idx.get(c).includes(kw));
        c.classList.toggle('gone', !ok); if (ok) n++;
      });
      empty.hidden = n > 0;
    };
    q.addEventListener('input', apply);
    $('#filter').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#filter button').forEach(x => x.classList.toggle('on', x === b)); f = b.dataset.f; apply();
    });
  })();

  /* ---------- 差距最小 ---------- */
  (() => {
    const top = [...R].sort((a, b) => a.gapV - b.gapV).slice(0, 5);
    $('#close-list').innerHTML = top.map(r => { const a = r.c[0], b = r.c[1], sum = a[4] + b[4];
      return `<a class="cr rv" href="${r.slug}/"><h3>${r.name}</h3>
        <div class="duel"><div style="width:50%;background:${col(a[2])}" data-w="${a[4] / sum * 100}">${a[0]} ${a[4]}%</div><div style="width:50%;background:${col(b[2])}" data-w="${b[4] / sum * 100}">${b[4]}% ${b[0]}</div></div>
        <div class="gap"><b>${fmt(r.gapV)} 票</b><small>約 ${(r.gapV / r.total * 100).toFixed(2)}% 有效票</small></div></a>`; }).join('');
    $$('#close-list .cr').forEach(row => watch(row, () => $$('.duel div', row).forEach(d => d.style.width = d.dataset.w + '%')));
    const n = $('#close-num'); watch($('.close-hero'), () => countTo(n, byId.P.gapV, 1800));
  })();

  /* ---------- 投票率排行 ---------- */
  (() => {
    const list = [...R].sort((a, b) => b.turnout - a.turnout), max = list[0].turnout;
    const box = $('#turnout-list');
    box.innerHTML = list.map((r, i) => `<div class="tl"><span>${i + 1}</span><span>${r.name}</span><div class="tb"><i data-w="${r.turnout / max * 100}"></i></div><b>${r.turnout.toFixed(2)}%</b></div>`).join('');
    watch(box.closest('.panel'), () => $$('.tb i', box).forEach((b, i) => setTimeout(() => b.style.width = b.dataset.w + '%', i * 35)));
  })();

  /* ---------- 總得票 / 2022 比較 / 議員 ---------- */
  (() => {
    const pop = [...S.popular, ['OTHER', ...S.popularOther]];
    const cc = p => p === 'OTHER' ? 'var(--other)' : col(p);
    const nm = p => p === 'OTHER' ? '其他' : P[p].short;
    $('#popular-bar').innerHTML = pop.map(([p, , pc]) => `<div style="flex:${pc} 1 0;background:${cc(p)}">${pc > 9 ? pc + '%' : ''}</div>`).join('');
    $('#popular-legend').innerHTML = pop.map(([p, v, pc]) => `<div><i style="background:${cc(p)}"></i>${nm(p)} <b>${fmt(v)}</b> 票（${pc}%）</div>`).join('');

    $('#compare').innerHTML = `<thead><tr><th>政黨</th><th class="n">2022</th><th class="n">2026</th><th class="n">增減</th></tr></thead><tbody>` +
      ['KMT', 'DPP', 'IND', 'TPP'].map(p => { const a = S.seats2022[p], b = S.seats2026[p], d = b - a;
        return `<tr><td><span class="dotc" style="background:${col(p)}"></span>${P[p].name}</td><td class="n">${a}</td><td class="n"><b>${b}</b></td><td class="n">${d > 0 ? '+' + d : d}</td></tr>`; }).join('') + '</tbody>';

    const c = S.council, parts = [['KMT', c.KMT], ['DPP', c.DPP], ['OTHER', c.OTHER]];
    $('#waffle').innerHTML = parts.map(([p, n]) => `<i style="background:${cc(p)}"></i>`.repeat(n)).join('');
    $('#council-legend').innerHTML = parts.map(([p, n]) => `<div><i style="background:${cc(p)}"></i>${nm(p)} <b>${n}</b> 席</div>`).join('');
    watch($('#waffle'));
  })();
})();
