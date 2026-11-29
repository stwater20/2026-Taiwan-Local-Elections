/* 主題（預設淺色）＋ footer sectools.tw 字浪；所有頁面共用，於 <head> 同步載入 */
(function () {
  var KEY = 'tw2026-theme', root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* 無痕模式 */ }
  var apply = function (t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#1b1916' : '#f7f3ec');
  };
  apply(saved === 'dark' ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', function () {
    apply(root.getAttribute('data-theme'));
    document.querySelectorAll('.theme-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
        window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
      });
    });

    var nav = document.getElementById('nav');
    if (nav) {
      var onS = function () { nav.classList.toggle('scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onS, { passive: true }); onS();
    }

    // footer 字浪
    var link = document.getElementById('big-link');
    if (!link) return;
    link.querySelectorAll('span, b').forEach(function (part) {
      var t = part.textContent; part.textContent = '';
      for (var i = 0; i < t.length; i++) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = t[i]; part.appendChild(s); }
    });
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var chars = link.querySelectorAll('.ch');
    link.addEventListener('pointermove', function (e) {
      chars.forEach(function (c) {
        var b = c.getBoundingClientRect(), d = Math.abs(e.clientX - (b.left + b.width / 2)), k = Math.max(0, 1 - d / 260);
        c.style.transform = 'translateY(' + (-k * 36) + 'px) scaleY(' + (1 + k * .22) + ')';
        c.style.color = k > .6 ? 'var(--stamp)' : '';
      });
    });
    link.addEventListener('pointerleave', function () { chars.forEach(function (c) { c.style.transform = ''; c.style.color = ''; }); });
  });
})();
