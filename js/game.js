(() => {
  'use strict';
  const R = window.RESULTS, A = window.APP;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rand = arr => arr[(Math.random() * arr.length) | 0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式 */ } }
  };

  // 紙片般的彩帶：暖色、慢慢飄落
  const confetti = (x, y, n = 24) => {
    if (reduced) return;
    const colors = ['#e9c98f', '#d6b27a', '#f3e4cc', '#b9a07a', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'); el.className = 'confetti'; el.style.background = rand(colors);
      el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 4 + Math.random() * 6;
      let vx = Math.cos(a) * v, vy = Math.sin(a) * v, px = 0, py = 0, rot = Math.random() * 360, life = 0;
      const step = () => { vy += .22; vx *= .97; vy *= .985; px += vx + Math.sin(life / 6) * .6; py += vy; rot += 6; life++;
        el.style.transform = `translate(${px}px,${py}px) rotate(${rot}deg)`; el.style.opacity = Math.max(0, 1 - life / 90);
        if (life < 90) requestAnimationFrame(step); else el.remove(); };
      requestAnimationFrame(step);
    }
  };

  $('#game-tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#game-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#game-hl').hidden = b.dataset.g !== 'hl';
    $('#game-geo').hidden = b.dataset.g !== 'geo';
  });
  const rankFor = (score, tiers) => tiers.find(([min]) => score >= min)[1];

  /* ===== 投票率 高或低 ===== */
  const HL_TIERS = [[15, '選舉數據達人'], [10, '開票所資深志工'], [6, '認真看開票的公民'], [3, '投票所志工'], [0, '第一次領選票的新鮮人']];
  let hlA, hlB, streak = 0, best = store.get('hl-best'), locked = false;
  $('#hl-best').textContent = best;
  const pickOther = ex => { let r; do { r = rand(R); } while (r === ex || r.turnout === ex.turnout); return r; };
  const cardHTML = (r, hide) => `<small>${r.en}</small><h4>${r.name}</h4><small>投票率</small><div class="val">${hide ? '?' : r.turnout.toFixed(2) + '%'}</div>`;
  const render = () => {
    $('#hl-a').className = 'hl-card'; $('#hl-b').className = 'hl-card mystery';
    $('#hl-a').innerHTML = cardHTML(hlA); $('#hl-b').innerHTML = cardHTML(hlB, true) + `<small style="margin-top:6px">比${hlA.name}高還是低？</small>`;
  };
  const start = () => { streak = 0; $('#hl-streak').textContent = 0; hlA = rand(R); hlB = pickOther(hlA); $('#hl-over').hidden = true; $('#hl-actions').hidden = false; locked = false; render(); };
  const roll = (el, to) => { if (reduced) { el.textContent = to.toFixed(2) + '%'; return; } const t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / 800); el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(2) + '%'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  $('#hl-actions').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked) return; locked = true;
    const ok = (b.dataset.guess === 'higher') === (hlB.turnout >= hlA.turnout);
    $('#hl-b').classList.remove('mystery'); roll($('#hl-b .val'), hlB.turnout);
    setTimeout(() => {
      $('#hl-b').classList.add(ok ? 'right' : 'wrong');
      if (ok) {
        streak++; $('#hl-streak').textContent = streak;
        if (streak > best) { best = streak; store.set('hl-best', best); $('#hl-best').textContent = best; }
        const bb = $('#hl-b').getBoundingClientRect(); confetti(bb.left + bb.width / 2, bb.top + 20, 18);
        setTimeout(() => { hlA = hlB; hlB = pickOther(hlA); locked = false; render(); }, 1000);
      } else {
        setTimeout(() => {
          $('#hl-actions').hidden = true;
          const rank = rankFor(streak, HL_TIERS);
          $('#hl-over').innerHTML = `<h4>連續答對 ${streak} 題</h4><p class="rank">你的稱號：${rank}</p><p class="muted tiny">${hlB.name}的投票率是 ${hlB.turnout.toFixed(2)}%</p>
            <div class="hl-actions"><button class="btn btn-primary" id="hl-retry">再玩一次</button><button class="btn btn-ghost" id="hl-share">分享成績</button></div>`;
          $('#hl-over').hidden = false;
          $('#hl-retry').onclick = start;
          $('#hl-share').onclick = () => A.share(`我在「2026 九合一投票率 高或低」連續答對 ${streak} 題，稱號是「${rank}」。你也來試試？`);
        }, 800);
      }
    }, 850);
  });
  start();

  /* ===== 地圖找縣市 ===== */
  const GEO_TIERS = [[8500, '人體導航'], [6500, '環島達人'], [4500, '常常回老家'], [2000, '正在認識台灣'], [0, '旅行新手']];
  let paths = [], q = [], round = 0, score = 0, tStart = 0, timer = null, lock = true;
  A.topo.then(topo => {
    if (!topo || !window.d3) return;
    paths = A.drawMap($('#geo-map'), topo);
    paths.forEach(p => p.addEventListener('click', e => pick(p, e)));
  });
  const tick = () => { $('#geo-time').textContent = ((performance.now() - tStart) / 1000).toFixed(1); };
  const ask = () => {
    paths.forEach(p => p.classList.remove('hit', 'miss', 'answer'));
    if (round >= q.length) return end();
    $('#geo-round').textContent = round + 1;
    $('#geo-prompt').innerHTML = `請找出：<b>${q[round].name}</b>`;
    tStart = performance.now(); clearInterval(timer); timer = setInterval(tick, 100); lock = false;
  };
  const pick = (p, e) => {
    if (lock) return; lock = true; clearInterval(timer);
    const target = q[round], ok = p.dataset.id === target.id, sec = (performance.now() - tStart) / 1000;
    if (ok) { const pts = Math.max(200, Math.round(1000 - sec * 120)); score += pts; p.classList.add('hit'); $('#geo-prompt').innerHTML = `答對了，+${pts} 分`; confetti(e.clientX, e.clientY, 14); }
    else { p.classList.add('miss'); paths.find(x => x.dataset.id === target.id)?.classList.add('answer'); $('#geo-prompt').innerHTML = `那是${p.dataset.name}，${target.name}在這裡`; }
    $('#geo-score').textContent = score;
    round++; setTimeout(ask, ok ? 800 : 1800);
  };
  const begin = () => {
    if (!paths.length) { A.toast('地圖載入中，請稍候'); return; }
    q = [...R].sort(() => Math.random() - .5).slice(0, 10); round = 0; score = 0;
    $('#geo-score').textContent = 0; $('#geo-over').hidden = true; $('#geo-start').parentElement.hidden = true; ask();
  };
  const end = () => {
    clearInterval(timer); lock = true;
    const best = Math.max(score, store.get('geo-best')); store.set('geo-best', best);
    const rank = rankFor(score, GEO_TIERS);
    $('#geo-prompt').innerHTML = `完成！總分 <b>${score}</b>`;
    $('#geo-over').innerHTML = `<p class="rank">你的稱號：${rank}・個人最佳 ${best} 分</p><div class="hl-actions"><button class="btn btn-primary" id="geo-retry">再挑戰一次</button><button class="btn btn-ghost" id="geo-share">分享成績</button></div>`;
    $('#geo-over').hidden = false;
    $('#geo-retry').onclick = begin;
    $('#geo-share').onclick = () => A.share(`我在「台灣縣市地圖快找」拿到 ${score} 分，稱號是「${rank}」。你認得出幾個縣市？`);
  };
  $('#geo-start').addEventListener('click', begin);
})();
