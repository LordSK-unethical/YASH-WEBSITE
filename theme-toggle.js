/* Cartel FX: light/dark toggle with a water splash that floods out from the button.
   Load in <head> (no defer) so a saved light theme is applied before first paint. */
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem('cartel-theme') === 'light') root.setAttribute('data-theme', 'light'); } catch (e) {}

  function init() {
    var btn = document.getElementById('theme-btn'), busy = false;
    if (!btn) return;

    function cur() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

    function sync(t) {
      var m = document.querySelector('meta[name="theme-color"]'), s = document.querySelector('meta[name="color-scheme"]');
      if (m) m.content = t === 'light' ? '#f2f2ef' : '#000000';
      if (s) s.content = t;
      btn.setAttribute('aria-label', 'Switch to ' + (t === 'light' ? 'dark' : 'light') + ' theme');
    }

    function apply(t) {
      root.classList.add('tswap'); /* no colour transitions while swapping under the water */
      if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
      sync(t);
      try { localStorage.setItem('cartel-theme', t); } catch (e) {}
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('tswap'); }); });
    }

    /* Phase 1: liquid-edged water floods out from the button, throwing droplets (covers the whole page).
       Swap theme while covered. Phase 2: a liquid-edged hole opens from the button and reveals the new theme. */
    function splash(to, swap, done) {
      var b = btn.getBoundingClientRect(), ox = b.left + b.width / 2, oy = b.top + b.height / 2,
          W = innerWidth, H = innerHeight,
          dpr = Math.min(window.devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1 : 2),
          R = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy)) * 1.05 + 24,
          light = to === 'light',
          c1 = light ? '#ffffff' : '#17130a', c2 = light ? '#e9e9e4' : '#000000',
          rim = light ? '255,255,255' : '232,211,160', ring = light ? '150,112,20' : '232,211,160',
          cv = document.createElement('canvas'), x = cv.getContext('2d'),
          N = 150, T1 = 760, T2 = 720, TAU = Math.PI * 2, drops = [], swapped = false, t0 = 0, last = 0;
      if (!x) { swap(); done(); return; }
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;z-index:2000;pointer-events:none';
      document.body.appendChild(cv);
      x.scale(dpr, dpr);

      function spawn(a, sp, r, px, py) { drops.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: r, l: 1 }); }
      for (var i = 0; i < 36; i++) spawn(Math.random() * TAU, 240 + Math.random() * 720, 2 + Math.random() * 6, ox, oy);

      function edge(r, t, amp) { /* wobbling circle = water surface */
        for (var i = 0; i <= N; i++) {
          var a = i / N * TAU,
              k = 1 + amp * (0.05 * Math.sin(3 * a + t * 6) + 0.035 * Math.sin(5 * a - t * 8) + 0.02 * Math.sin(9 * a + t * 12)),
              px = ox + Math.cos(a) * r * k, py = oy + Math.sin(a) * r * k;
          if (i) x.lineTo(px, py); else x.moveTo(px, py);
        }
        x.closePath();
      }

      function frame(now) {
        if (!t0) t0 = last = now;
        var el = now - t0, dt = Math.min(0.05, (now - last) / 1000), t = el / 1000, phase2 = el >= T1, p, r, amp;
        last = now;
        x.clearRect(0, 0, W, H);
        var g = x.createRadialGradient(ox, oy, 0, ox, oy, R);
        g.addColorStop(0, c1); g.addColorStop(1, c2);

        if (!phase2) {
          p = el / T1; r = R * (1 - Math.pow(1 - p, 2.2)); amp = 1 - p * 0.85;
          if (Math.random() < 0.8 && drops.length < 120) { /* spray off the wave front */
            var a = Math.random() * TAU, sx = ox + Math.cos(a) * r, sy = oy + Math.sin(a) * r;
            if (sx > 0 && sx < W && sy > 0 && sy < H) spawn(a, 90 + Math.random() * 300, 1.5 + Math.random() * 4, sx, sy);
          }
          x.beginPath(); edge(r, t, amp);
        } else {
          if (!swapped) { swapped = true; swap(); }
          p = Math.min(1, (el - T1) / T2); r = R * (1 - Math.pow(1 - p, 2.2)); amp = 0.2 + 0.8 * (1 - p);
          x.beginPath(); x.rect(0, 0, W, H); edge(r, t, amp);
        }
        x.fillStyle = g; x.fill('evenodd');
        if (phase2) { x.beginPath(); edge(r, t, amp); }
        x.lineJoin = 'round';
        x.lineWidth = 12; x.strokeStyle = 'rgba(' + rim + ',.14)'; x.stroke();   /* soft glow band */
        x.lineWidth = 2.5; x.strokeStyle = 'rgba(' + rim + ',.75)'; x.stroke();  /* bright water rim */

        for (var j = 0; j < 3; j++) { /* ripple rings */
          var q = (el - j * 130) / 900;
          if (q > 0 && q < 1) {
            x.beginPath(); x.arc(ox, oy, R * 0.5 * (1 - Math.pow(1 - q, 2)), 0, TAU);
            x.lineWidth = 2; x.strokeStyle = 'rgba(' + ring + ',' + (0.5 * (1 - q)).toFixed(3) + ')'; x.stroke();
          }
        }

        for (var k = drops.length - 1; k >= 0; k--) { /* droplets */
          var d = drops[k];
          d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt * 0.7;
          if (d.l <= 0 || d.y > H + 30) { drops.splice(k, 1); continue; }
          x.globalAlpha = Math.min(1, d.l * 2);
          x.beginPath(); x.ellipse(d.x, d.y, d.r * (1 + Math.hypot(d.vx, d.vy) / 700), d.r, Math.atan2(d.vy, d.vx), 0, TAU);
          x.fillStyle = c1; x.fill(); x.lineWidth = 1.2; x.strokeStyle = 'rgba(' + rim + ',.8)'; x.stroke();
          x.beginPath(); x.arc(d.x - d.r * 0.3, d.y - d.r * 0.35, d.r * 0.28, 0, TAU);
          x.fillStyle = 'rgba(255,255,255,.75)'; x.fill();
        }
        x.globalAlpha = 1;

        if (el < T1 + T2) requestAnimationFrame(frame); else { cv.remove(); done(); }
      }
      requestAnimationFrame(frame);
    }

    sync(cur());
    btn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      var to = cur() === 'light' ? 'dark' : 'light';
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(to); busy = false; return; }
      splash(to, function () { apply(to); }, function () { busy = false; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
