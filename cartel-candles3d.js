/* Cartel FX: live 3D candlestick charts.
   Load AFTER cartel-upgrade.js (add this line right below it in <head>):
   <script src="cartel-candles3d.js"></script>

   Replaces every svg.candles with a canvas that renders a perspective-tilted,
   slowly orbiting chart: new candles form tick by tick, the chart scrolls,
   the price axis auto-fits, and a dashed last-price line follows the close. */
(function () {
  var PREFILL = 20; /* candles already drawn when the page loads (max N - 1) */
  var W = 600, H = 300, SCALE = 2, N = 32, STEP = 3.2 / N, D = 3.2, K = 175;
  var BAR_MS = 1500, TICK_MS = 70, SLIDE_MS = 450, FLOOR = -0.64;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var charts = [];

  function Chart(cv) {
    this.cv = cv;
    this.ctx = cv.getContext('2d');
    this.bars = [];
    this.visible = true;
    this.total = 0;
    var p = 100, i, b;
    this.slides = 0;
    /* part of the chart is already there on load; the live candle then keeps
       building to the right of it. Reduced-motion gets a full static chart. */
    var pre = reduce ? N - 1 : PREFILL;
    for (i = 0; i < pre; i++) { b = this.simBar(p); this.bars.push(b); p = b.c; }
    this.live = { o: p, h: p, l: p, c: p };
    var now = performance.now();
    this.barStart = now; this.slideStart = -1e9; this.lastTick = now;
    this.lo = 90; this.hi = 110; this.fitted = false;
    this.phase = Math.random() * 6;
    this.refresh();
  }
  Chart.prototype.refresh = function () {
    var rs = getComputedStyle(document.documentElement);
    this.base = getComputedStyle(this.cv).color || '#d4af37';
    this.bright = rs.getPropertyValue('--art-bright').trim() ||
                  rs.getPropertyValue('--gold-bright').trim() || '#f3d77a';
  };
  Chart.prototype.step = function (p) {
    return (Math.random() - 0.5) * 1.5 + (100 - p) * 0.004;
  };
  Chart.prototype.simBar = function (o) {
    var b = { o: o, h: o, l: o, c: o }, k;
    for (k = 0; k < 20; k++) {
      b.c += this.step(b.c);
      if (b.c > b.h) b.h = b.c;
      if (b.c < b.l) b.l = b.c;
    }
    return b;
  };
  Chart.prototype.update = function (now) {
    var L = this.live;
    if (now - this.lastTick >= TICK_MS) {
      this.lastTick = now;
      L.c += this.step(L.c);
      if (L.c > L.h) L.h = L.c;
      if (L.c < L.l) L.l = L.c;
    }
    if (now - this.barStart >= BAR_MS) {
      this.bars.push(L);                      /* candle prints */
      if (this.bars.length > N - 1) {         /* chart is full: scroll left by one slot */
        this.bars.shift(); this.slideStart = now; this.slides++;
      }
      this.live = { o: L.c, h: L.c, l: L.c, c: L.c };
      this.barStart = now; this.total++;
    }
  };

  Chart.prototype.draw = function (now) {
    var ctx = this.ctx, bars = this.bars.concat([this.live]), n = bars.length, i, j, b;

    /* camera: orbit sways slowly so the 3D is obvious but the chart stays readable */
    var t = now / 1000 + this.phase;
    var yaw = 0.62 + 0.22 * Math.sin(t * 0.28), pitch = 0.36 + 0.06 * Math.sin(t * 0.21);
    var ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    function pr(x, y, z) {
      var x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      var y2 = y * cp + z1 * sp, z2 = z1 * cp - y * sp;
      var s = D / (D + z2);
      return [W / 2 + x1 * s * K, H / 2 + 8 - y2 * s * K];
    }

    /* slide + price fit */
    var sl = Math.min(1, (now - this.slideStart) / SLIDE_MS), shift = 1 - (1 - Math.pow(1 - sl, 3));
    shift = 1 - sl; shift = shift * shift * shift; /* ease-out: fast then settles */
    var mn = 1e9, mx = -1e9;
    for (i = 0; i < n; i++) { if (bars[i].l < mn) mn = bars[i].l; if (bars[i].h > mx) mx = bars[i].h; }
    if (!this.fitted) { this.lo = mn; this.hi = mx; this.fitted = true; }
    this.lo += (mn - this.lo) * 0.06; this.hi += (mx - this.hi) * 0.06;
    var mid = (this.lo + this.hi) / 2, rng = Math.max((this.hi - this.lo) * 1.18, 6);
    function Y(p) { return (p - mid) / rng * 1.1; }
    function X(k) { return (k - (N - 1) / 2 + shift) * STEP; } /* slot k from the left edge */

    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = this.base; ctx.fillStyle = this.base;

    /* floor grid, scrolling with the data */
    var scroll = this.slides - shift, x, a, c;
    ctx.lineWidth = 0.6; ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (j = -2; j <= 2; j++) {
      a = pr(-1.8, FLOOR, j * 0.22); c = pr(1.8, FLOOR, j * 0.22);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]);
    }
    for (j = 0; j <= N / 4 + 1; j++) {
      x = (j * 4 - (scroll % 4)) * STEP - 1.8;
      a = pr(x, FLOOR, -0.44); c = pr(x, FLOOR, 0.44);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]);
    }
    ctx.stroke();

    /* back wall price lines */
    ctx.setLineDash([2, 6]); ctx.globalAlpha = 0.3; ctx.beginPath();
    for (j = 0; j <= 4; j++) {
      var wy = -0.55 + j * 0.275;
      a = pr(-1.8, wy, 0.4); c = pr(1.8, wy, 0.4);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]);
    }
    ctx.stroke(); ctx.setLineDash([]);

    /* candles, far (left) to near (right) */
    var hw = STEP * 0.34, hd = STEP * 0.5, faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]];
    for (i = 0; i < n; i++) {
      b = bars[i];
      var bull = b.c >= b.o, isLive = i === n - 1;
      var cx = X(i), top = Y(Math.max(b.o, b.c)), bot = Y(Math.min(b.o, b.c));
      if (top - bot < 0.01) { top += 0.005; bot -= 0.005; }
      var col = isLive ? this.bright : this.base;
      ctx.strokeStyle = col; ctx.fillStyle = col;

      /* wick */
      var w1 = pr(cx, Y(b.h), 0), w2 = pr(cx, Y(b.l), 0);
      ctx.globalAlpha = 0.85; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(w1[0], w1[1]); ctx.lineTo(w2[0], w2[1]); ctx.stroke();

      /* body box */
      var V = [
        pr(cx - hw, bot, -hd), pr(cx + hw, bot, -hd), pr(cx + hw, top, -hd), pr(cx - hw, top, -hd),
        pr(cx - hw, bot, hd), pr(cx + hw, bot, hd), pr(cx + hw, top, hd), pr(cx - hw, top, hd)
      ];
      ctx.globalAlpha = bull ? 0.2 : 0.06;
      for (j = 0; j < faces.length; j++) {
        ctx.beginPath();
        faces[j].forEach(function (v, q) { q ? ctx.lineTo(V[v][0], V[v][1]) : ctx.moveTo(V[v][0], V[v][1]); });
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = bull ? 0.95 : 0.7; ctx.lineWidth = isLive ? 1.4 : 1;
      ctx.beginPath();
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) {
        ctx.moveTo(V[e[0]][0], V[e[0]][1]); ctx.lineTo(V[e[1]][0], V[e[1]][1]);
      });
      ctx.stroke();
    }

    /* moving-average ribbon through the candles */
    ctx.strokeStyle = this.bright; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.9;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var s = 0, m = 0;
      for (j = Math.max(0, i - 3); j <= i; j++) { s += bars[j].c; m++; }
      a = pr(X(i), Y(s / m), 0);
      i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1]);
    }
    ctx.stroke();

    /* last-price line + pulsing marker */
    var ly = Y(this.live.c), p0 = pr(X(n - 1), ly, 0), p1 = pr(1.8, ly, 0);
    ctx.strokeStyle = this.bright; ctx.fillStyle = this.bright;
    ctx.setLineDash([3, 4]); ctx.lineWidth = 0.9; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p0[0], p0[1], 3, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 0.4 * (1 - (now % 1200) / 1200);
    ctx.beginPath(); ctx.arc(p0[0], p0[1], 3 + 9 * ((now % 1200) / 1200), 0, 6.2832); ctx.stroke();
    ctx.globalAlpha = 1;
  };

  /* one shared animation loop; skips charts that are off-screen or hidden */
  var running = false;
  function frame(now) {
    document.hidden || charts.forEach(function (c) {
      if (c.visible && c.cv.isConnected && c.cv.offsetParent !== null) { c.update(now); c.draw(now); }
    });
    requestAnimationFrame(frame);
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      for (var i = 0; i < charts.length; i++) if (charts[i].cv === e.target) {
        if (e.isIntersecting && !charts[i].visible) charts[i].barStart = charts[i].lastTick = performance.now();
        charts[i].visible = e.isIntersecting;
      }
    });
  }) : null;

  /* canvas colours are cached at construction: re-read the theme palette on swap */
  if ('MutationObserver' in window) {
    new MutationObserver(function () {
      charts.forEach(function (c) { c.refresh(); if (reduce) c.draw(performance.now()); });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* the old SVG faded both ends by 18%, which would hide the first candles while the
     chart builds from the left, so use a much thinner fade */
  var fade = document.createElement('style');
  fade.textContent = 'canvas.art.candles{-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 90%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 90%,transparent)}';
  document.head.appendChild(fade);

  function upgrade() {
    var svgs = document.querySelectorAll('svg.candles'), i, cv, ch;
    for (i = 0; i < svgs.length; i++) {
      cv = document.createElement('canvas');
      cv.width = W * SCALE; cv.height = H * SCALE;
      cv.className = svgs[i].getAttribute('class');
      cv.setAttribute('aria-hidden', 'true');
      svgs[i].parentNode.replaceChild(cv, svgs[i]);
      ch = new Chart(cv); charts.push(ch);
      io && io.observe(cv);
      if (reduce) { ch.draw(performance.now()); ch.update = function () {}; }
    }
    if (charts.length && !running && !reduce) { running = true; requestAnimationFrame(frame); }
  }

  /* cartel-upgrade.js inserts the SVGs on DOMContentLoaded (and again if the
     window grows past 900px); our listeners are registered after, so they run after. */
  document.addEventListener('DOMContentLoaded', upgrade);
  if (document.readyState !== 'loading') upgrade();
  if (window.matchMedia) {
    var mq = matchMedia('(max-width:900px)');
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { setTimeout(upgrade, 0); });
  }
})();