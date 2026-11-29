(() => {
  'use strict';
  const R = window.RESULTS, A = window.APP;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rand = arr => arr[(Math.random() * arr.length) | 0];
  const store = {
    get: k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式 */ } }
  };

  const confetti = (x = innerWidth / 2, y = innerHeight / 2, n = 40) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#d4ff3a', '#39e6ff', '#7b61ff', '#ffffff', '#ff4d8d'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'confetti'; el.style.background = rand(colors);
      el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
      const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 10;
      let vx = Math.cos(a) * v, vy = Math.sin(a) * v - 8, px = 0, py = 0, rot = 0, life = 0;
      const step = () => { vy += .5; vx *= .98; px += vx; py += vy; rot += vx * 2; life++;
        el.style.transform = `translate(${px}px,${py}px) rotate(${rot}deg)`; el.style.opacity = 1 - life / 70;
        if (life < 70) requestAnimationFrame(step); else el.remove(); };
      requestAnimationFrame(step);
    }
  };

  /* ---------- tabs ---------- */
  $('#game-tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#game-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#game-hl').hidden = b.dataset.g !== 'hl';
    $('#game-geo').hidden = b.dataset.g !== 'geo';
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    if (window.gsap) gsap.from(b.dataset.g === 'hl' ? '#game-hl' : '#game-geo', { opacity: 0, y: 30, duration: .6, ease: 'expo.out' });
  });

  const rankFor = (score, tiers) => tiers.find(([min]) => score >= min)[1];

  /* ================= 投票率 高或低 ================= */
  const HL_TIERS = [[15, '🏆 中選會等級的數據腦'], [10, '🗳️ 開票所所長'], [6, '📋 資深選務人員'], [3, '🙋 投票所志工'], [0, '🌱 第一次投票的新鮮人']];
  let hlA, hlB, streak = 0, best = store.get('hl-best'), locked = false;
  $('#hl-best').textContent = best;
  const pickOther = ex => { let r; do { r = rand(R); } while (r === ex || r.turnout === ex.turnout); return r; };
  const cardHTML = (r, hide) => `<small>${r.en}</small><h4>${r.name}</h4><small>投票率</small><div class="val">${hide ? '??.??%' : r.turnout.toFixed(2) + '%'}</div>`;
  const hlRender = () => {
    $('#hl-a').className = 'hl-card'; $('#hl-b').className = 'hl-card mystery';
    $('#hl-a').innerHTML = cardHTML(hlA); $('#hl-b').innerHTML = cardHTML(hlB, true);
    $('#hl-b .val').insertAdjacentHTML('afterend', `<small style="margin-top:6px">比 ${hlA.name} 高還是低？</small>`);
  };
  const hlStart = () => { streak = 0; $('#hl-streak').textContent = 0; hlA = rand(R); hlB = pickOther(hlA); $('#hl-over').hidden = true; $('#hl-actions').hidden = false; locked = false; hlRender(); };
  const rollTo = (el, to) => { const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(2) + '%'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  $('#hl-actions').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked) return; locked = true;
    const up = hlB.turnout >= hlA.turnout, ok = (b.dataset.guess === 'higher') === up;
    rollTo($('#hl-b .val'), hlB.turnout);
    setTimeout(() => {
      $('#hl-b').classList.add(ok ? 'right' : 'wrong');
      if (ok) {
        streak++; $('#hl-streak').textContent = streak;
        if (streak > best) { best = streak; store.set('hl-best', best); $('#hl-best').textContent = best; }
        const bb = $('#hl-b').getBoundingClientRect(); confetti(bb.left + bb.width / 2, bb.top + bb.height / 2, 24);
        setTimeout(() => { hlA = hlB; hlB = pickOther(hlA); locked = false; hlRender(); }, 900);
      } else {
        setTimeout(() => {
          $('#hl-actions').hidden = true;
          const rank = rankFor(streak, HL_TIERS);
          $('#hl-over').innerHTML = `<h4>連勝 ${streak} 題！</h4><p class="rank">${rank}　·　${hlB.name} 投票率是 ${hlB.turnout.toFixed(2)}%</p>
            <div class="hl-actions"><button class="btn btn-primary" id="hl-retry">再玩一次</button><button class="btn btn-ghost" id="hl-share">分享成績 ↗</button></div>`;
          $('#hl-over').hidden = false;
          $('#hl-retry').onclick = hlStart;
          $('#hl-share').onclick = () => A.share(`我在「2026 九合一投票率 高或低」連勝 ${streak} 題，稱號：${rank}！你能贏我嗎？🗳️ by sectools.tw`);
        }, 700);
      }
    }, 750);
  });
  hlStart();

  /* ================= 縣市地圖快找 ================= */
  const GEO_TIERS = [[8500, '🧭 人體 GPS'], [6500, '🚄 環島達人'], [4500, '🛵 機車環島中'], [2000, '🗺️ 正在看地圖'], [0, '🧳 觀光客模式']];
  let geoPaths = [], q = [], round = 0, score = 0, tStart = 0, timer = null, geoLock = true;
  A.topo.then(topo => {
    if (!topo || !window.d3) return;
    geoPaths = A.drawMap($('#geo-map'), topo);
    geoPaths.forEach(p => p.addEventListener('click', e => geoClick(p, e)));
  });
  const tick = () => { $('#geo-time').textContent = ((performance.now() - tStart) / 1000).toFixed(1); };
  const ask = () => {
    geoPaths.forEach(p => p.classList.remove('hit', 'miss', 'answer'));
    if (round >= q.length) return geoEnd();
    $('#geo-round').textContent = round + 1;
    $('#geo-prompt').innerHTML = `找到：<b>${q[round].name}</b>`;
    tStart = performance.now(); clearInterval(timer); timer = setInterval(tick, 100); geoLock = false;
  };
  const geoClick = (p, e) => {
    if (geoLock) return; geoLock = true; clearInterval(timer);
    const target = q[round], ok = p.dataset.id === target.id, sec = (performance.now() - tStart) / 1000;
    if (ok) { const pts = Math.max(200, Math.round(1000 - sec * 120)); score += pts; p.classList.add('hit'); $('#geo-prompt').innerHTML = `✓ 答對 +${pts}`; confetti(e.clientX, e.clientY, 18); }
    else { p.classList.add('miss'); geoPaths.find(x => x.dataset.id === target.id)?.classList.add('answer'); $('#geo-prompt').innerHTML = `✗ 那是 ${p.dataset.name}，${target.name} 在這裡`; }
    $('#geo-score').textContent = score;
    round++; setTimeout(ask, ok ? 700 : 1600);
  };
  const geoStart = () => {
    if (!geoPaths.length) { A.toast('地圖載入中…'); return; }
    q = [...R].sort(() => Math.random() - .5).slice(0, 10); round = 0; score = 0;
    $('#geo-score').textContent = 0; $('#geo-over').hidden = true; $('#geo-start').parentElement.hidden = true; ask();
  };
  const geoEnd = () => {
    clearInterval(timer); geoLock = true;
    const best = Math.max(score, store.get('geo-best')); store.set('geo-best', best);
    const rank = rankFor(score, GEO_TIERS);
    $('#geo-prompt').innerHTML = `完成！總分 <b>${score}</b>`;
    $('#geo-over').innerHTML = `<p class="rank">${rank}　·　個人最佳 ${best}</p><div class="hl-actions"><button class="btn btn-primary" id="geo-retry">再挑戰</button><button class="btn btn-ghost" id="geo-share">分享成績 ↗</button></div>`;
    $('#geo-over').hidden = false;
    $('#geo-retry').onclick = geoStart;
    $('#geo-share').onclick = () => A.share(`我在「台灣縣市地圖快找」拿到 ${score} 分，稱號：${rank}！🗺️ by sectools.tw`);
    if (score >= 6500) confetti(innerWidth / 2, innerHeight / 2, 80);
  };
  $('#geo-start').addEventListener('click', geoStart);
})();
