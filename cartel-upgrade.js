/* Cartel FX upgrade: 115% scale, line-art in empty spaces, Bodoni Moda display font.
   Add ONE line to index.html, directly after the closing </style> tag in <head>:
   <script src="cartel-upgrade.js"></script>                                          */
(function () {
  var st = document.querySelector('style');
  if (!st) return;

  /* 1. Scale: every px size in the stylesheet becomes rem (1px hairlines and media-query
        conditions stay), then the root font-size drives the whole UI. */
  function rem(s) {
    return s.replace(/([^\w.#-]|^)(-?\d*\.?\d+)px/g, function (m, a, n) {
      n = parseFloat(n);
      return Math.abs(n) <= 1 ? m : a + +(n / 16).toFixed(4) + 'rem';
    });
  }
  var css = st.textContent.split(/(@media[^{]*\{)/).map(function (p, i) { return i % 2 ? p : rem(p); }).join('');

  var EXTRA = `
/* 115% on wide screens, easing down on smaller ones; phones unchanged */
@media(min-width:901px){html{font-size:clamp(100%,calc(100% + (100vw - 900px)*.01333),115%)}}

/* Type */
:root{--serif:"Bodoni Moda","Didot","Bodoni 72",Georgia,serif}

/* Artwork palette: gold on dark, deeper amber on light so fine lines stay legible */
:root{--art:var(--gold);--art-bright:var(--gold-bright);--art-scale:1}
html[data-theme="light"]{--art:#8a6508;--art-bright:#b2860a;--art-scale:1.5}
.h2,.plan h3,.community-block h3,.price-amt,.faq-q,.pname{font-family:var(--serif)}
.h2{font-size:clamp(2rem,3.9vw,3.1rem);font-weight:500;line-height:1.08;letter-spacing:-.015em;max-width:16ch}
.plan h3{font-size:1.7rem;font-weight:600}
.community-block h3{font-size:1.8rem;font-weight:600}
.price-amt{font-size:2.3rem;font-weight:600}
.faq-q{font-size:1.2rem;font-weight:500}
.pname{font-size:1.3rem;font-weight:600}
.identity{font-family:var(--serif);font-style:italic;font-size:1.15rem;letter-spacing:.01em;text-transform:none;color:var(--gold-soft)}
.footer-tag{font-family:var(--serif);font-style:italic;font-size:1rem}

/* Artwork */
.hero,.section{position:relative;isolation:isolate;overflow:hidden}
.container{position:relative}
.art{position:absolute;z-index:-1;pointer-events:none;color:var(--art);height:auto}
.dial{display:none !important}
.candles{aspect-ratio:2/1;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
.candles .trend{stroke:var(--art-bright);stroke-width:1.6}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes candleScroll{from{transform:translateX(-564px)}to{transform:translateX(0)}}
@media(prefers-reduced-motion:no-preference){.candles .trend{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 5s .6s var(--ease) forwards}.candle-scroll{animation:candleScroll 36s linear infinite}}
.hero::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(212,175,55,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(212,175,55,.07) 1px,transparent 1px);background-size:4.5rem 4.5rem;-webkit-mask-image:radial-gradient(ellipse 70% 80% at 28% 72%,#000,transparent 72%);mask-image:radial-gradient(ellipse 70% 80% at 28% 72%,#000,transparent 72%)}
html[data-theme="light"] .hero::before{background-image:linear-gradient(rgba(138,101,8,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(138,101,8,.16) 1px,transparent 1px)}
.hero>.candles{left:0;bottom:0;width:min(36vw,30rem);opacity:calc(var(--art-scale) * .5)}
.portrait-wrap .dial{width:190%;left:-45%;top:-32%;opacity:calc(var(--art-scale) * .45);z-index:-2}
#about .dial{left:-5%;bottom:-3rem;width:min(32vw,27rem);opacity:calc(var(--art-scale) * .32)}
#mentorship .candles{right:0;top:-.5rem;width:min(42vw,38rem);opacity:calc(var(--art-scale) * .45)}
#partners .dial{right:0;top:-2rem;width:min(26vw,22rem);opacity:calc(var(--art-scale) * .34)}
#faq .candles{right:0;top:3rem;width:min(26vw,24rem);opacity:calc(var(--art-scale) * .4)}
#contact .dial{right:-3%;top:-4rem;width:min(30vw,26rem);opacity:calc(var(--art-scale) * .32)}
@media(max-width:900px){.art,.hero::before{display:none}}

/* Mentorship cards: a little smaller (desktop only) */
@media(min-width:901px){
.mentor-grid{max-width:58rem;gap:1rem}
.plan{padding:clamp(1.25rem,2vw,1.5rem)}
.plan-label{font-size:.58rem;margin-bottom:.75rem}
.plan h3{font-size:1.45rem;margin-bottom:.4rem}
.plan-desc{font-size:.8rem;margin-bottom:1rem}
.price{padding-bottom:.9rem;margin-bottom:.9rem}
.price-amt{font-size:1.9rem}
.price-note{font-size:.72rem}
.plan-list{gap:.5rem;margin-bottom:1.1rem}
.plan-list li{font-size:.78rem}
.plan .btn{min-height:2.5rem;font-size:.82rem}
.plan-card{padding:.7rem .85rem .65rem}
.pc-title{font-size:.82rem}
.pc-sub{font-size:.64rem}
.pc-foot{margin-top:.4rem;padding-top:.5rem}
.pc-price{font-size:1.02rem}
.pc-cta{font-size:.68rem}
}

/* More trading artwork */
.fib,.volume,.waves,.pairs{-webkit-mask-image:linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent);mask-image:linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent)}
@media(prefers-reduced-motion:no-preference){.waves .w{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 6s .8s var(--ease) forwards}}
.hero>.fib{right:2%;top:1rem;width:min(20vw,17rem);opacity:calc(var(--art-scale) * .22)}
.hero>.volume{right:0;bottom:0;width:min(30vw,26rem);opacity:calc(var(--art-scale) * .28)}
#about .fib{right:2%;top:2rem;width:min(22vw,19rem);opacity:calc(var(--art-scale) * .28)}
#mentorship .waves{left:0;bottom:1rem;width:min(28vw,25rem);opacity:calc(var(--art-scale) * .32)}
#faq .fib{right:3%;bottom:2rem;width:min(22vw,19rem);opacity:calc(var(--art-scale) * .3)}
#partners .pairs{right:2%;top:5rem;width:min(26vw,22rem);opacity:calc(var(--art-scale) * .28)}

/* Phones & tablets: lighter rendering. No blur filters, no black-on-black shadows, no endless motion. */
@media(max-width:900px){.hero,.section{isolation:auto;overflow:visible}}
@media(hover:none),(pointer:coarse),(max-width:900px){
@keyframes rise{from{opacity:0}to{opacity:1}}
.hero-id,.hub-label,.link-list>*{animation-duration:.35s}
.hub-label,.link-list>*:nth-child(n){animation-delay:0s}
.reveal{filter:none;transform:translateY(12px);transition:opacity .35s var(--ease) var(--d,0ms),transform .35s var(--ease) var(--d,0ms)}
.reveal.in{filter:none}
.hero-id,.link-hub{text-shadow:none}
.name{filter:none}
.link-card,.plan-card{box-shadow:inset 0 1px 0 rgba(255,255,255,.08);transition:color .2s var(--ease),border-color .2s var(--ease),transform .25s var(--ease)}
.plan{box-shadow:inset 0 1px 0 rgba(255,255,255,.07);transition:border-color .2s var(--ease),transform .25s var(--ease)}
.portrait-wrap{animation:none}
.portrait-wrap img{box-shadow:none}
.dial{animation:none}
.candles .trend{animation:none;stroke-dasharray:none;stroke-dashoffset:0}
}
`;
  st.textContent = css + EXTRA;

  /* 2. Font */
  var l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;0,6..96,600;1,6..96,500&display=swap';
  document.head.appendChild(l);

  /* 3. Artwork: a chart-dial and a candlestick study, drawn as fine gold lines */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function dial() {
    return '<svg class="art dial" viewBox="-200 -200 400 400" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor">' +
      '<circle r="196" opacity=".55"/><circle r="150" opacity=".35"/><circle r="104" opacity=".3"/><circle r="58" opacity=".45"/>' +
      '<circle r="178" stroke-width="12" stroke-dasharray="1.2 11.9" opacity=".6"/><circle r="130" stroke-dasharray="2 7" opacity=".4"/>' +
      '<path d="M-196 0H196M0-196V196" opacity=".22"/><path d="M0-58 58 0 0 58-58 0Z" opacity=".5"/>' +
      '<circle cx="150" r="4" fill="currentColor"/><circle cx="-104" r="3" fill="currentColor"/><circle cy="-196" r="2.5" fill="currentColor"/></g></svg>';
  }
  function candles(seed) {
    var r = rng(seed), u = function (a, b) { return a + (b - a) * r(); }, y = function (v) { return 300 - v; };
    var n = 26, p = 150, dx = 564 / n, body = '', tl = [];
    for (var i = 0; i < n; i++) {
      var o = p, c = Math.min(255, Math.max(45, o + u(-22, 25) + 2)); p = c;
      var hi = Math.max(o, c) + u(5, 17), lo = Math.min(o, c) - u(5, 17), x = 18 + i * dx + dx / 2;
      body += '<path d="M' + x.toFixed(1) + ' ' + y(hi).toFixed(1) + 'V' + y(lo).toFixed(1) + '"/><rect x="' + (x - 4).toFixed(1) + '" y="' + y(Math.max(o, c)).toFixed(1) + '" width="8" height="' + Math.max(Math.abs(o - c), 2).toFixed(1) + '"' + (c >= o ? ' fill="currentColor" fill-opacity=".2"' : '') + '/>';
      tl.push([x, y(c)]);
    }
    var d = tl.map(function (q, i) {
      var w = tl.slice(Math.max(0, i - 3), i + 1), m = w.reduce(function (s, v) { return s + v[1]; }, 0) / w.length;
      return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + m.toFixed(1);
    }).join(' ');
    /* two copies 564 units apart (the candle spacing period) inside a track:
       the track slides right by exactly one copy, so the loop is seamless */
    var one = function (ox) {
      return '<g transform="translate(' + ox + ' 0)">' + body +
        '<path class="trend" pathLength="1" d="' + d + '"/></g>';
    };
    return '<svg class="art candles" viewBox="0 0 600 300" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor">' +
      '<path d="M0 60H600M0 120H600M0 180H600M0 240H600" stroke-dasharray="2 8" opacity=".3"/>' +
      '<g class="candle-scroll">' + one(0) + one(564) + '</g></g></svg>';
  }
  function fib() {
    var L = [0, .236, .382, .5, .618, .786, 1], g = '', i, y;
    for (i = 0; i < L.length; i++) {
      y = 20 + L[i] * 200;
      g += '<path d="M0 ' + y + 'H300" stroke-dasharray="2 6" opacity=".35"/><text x="4" y="' + (y - 4) + '" font-size="9" fill="currentColor" stroke="none" opacity=".5" font-family="Georgia,serif">' + L[i] + '</text>';
    }
    return '<svg class="art fib" viewBox="0 0 300 240" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor">' + g +
      '<path d="M24 220 110 40 170 130 262 20" stroke-width="1.4" opacity=".7"/>' +
      '<circle cx="24" cy="220" r="3.5" fill="currentColor"/><circle cx="110" cy="40" r="3.5" fill="currentColor"/><circle cx="170" cy="130" r="3.5" fill="currentColor"/><circle cx="262" cy="20" r="3.5" fill="currentColor"/></g></svg>';
  }
  function volume(seed) {
    var r = rng(seed), b = '', d = '', i, h, x;
    for (i = 0; i < 30; i++) {
      h = 14 + r() * 70 + (i % 7 === 3 ? 30 : 0); x = 6 + i * 9.6;
      b += '<rect x="' + x.toFixed(1) + '" y="' + (110 - h).toFixed(1) + '" width="6" height="' + h.toFixed(1) + '"' + (r() > .45 ? ' fill="currentColor" fill-opacity=".18"' : '') + '/>';
      d += (i ? 'L' : 'M') + (x + 3).toFixed(1) + ' ' + (70 - Math.sin(i / 4) * 22 - i * .8).toFixed(1) + ' ';
    }
    return '<svg class="art volume" viewBox="0 0 300 120" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor"><path d="M0 112H300" opacity=".5"/>' + b +
      '<path d="' + d + '" stroke="var(--art-bright)" opacity=".8"/></g></svg>';
  }
  function waves() {
    var a = '', b = '', x, y;
    for (x = 0; x <= 300; x += 5) {
      y = 80 + 28 * Math.sin(x / 24) + 10 * Math.sin(x / 8.5);
      a += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1) + ' ';
      b += (x ? 'L' : 'M') + x + ' ' + (y + 34 - 8 * Math.sin(x / 40)).toFixed(1) + ' ';
    }
    return '<svg class="art waves" viewBox="0 0 300 160" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor">' +
      '<rect x="0" y="108" width="300" height="26" fill="currentColor" fill-opacity=".06" stroke="none"/>' +
      '<path d="M0 40H300M0 120H300" stroke-dasharray="2 8" opacity=".4"/><path d="' + b + '" opacity=".3"/>' +
      '<path class="w" pathLength="1" d="' + a + '" stroke="var(--art-bright)" stroke-width="1.5"/></g></svg>';
  }
  function pairs() {
    return '<svg class="art pairs" viewBox="0 0 300 120" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width=".8" font-family="Bodoni Moda,Georgia,serif" font-size="44">' +
      '<text x="0" y="46"></text><text x="40" y="104" opacity=".55">XAU/USD</text><path d="M0 62H290" stroke-dasharray="1 5" opacity=".4"/></g></svg>';
  }
  var placed = false, narrow = window.matchMedia('(max-width:900px)');
  function place() {
    if (placed || narrow.matches || document.readyState === 'loading') return;
    placed = true;
    [['#home', candles(3)], ['#home', fib()], ['#home', volume(7)], ['.portrait-wrap', dial()],
     ['#about > .container', dial()], ['#about > .container', fib()],
     ['#mentorship > .container', candles(11)], ['#mentorship > .container', waves()],
     ['#partners > .container', dial()], ['#partners > .container', pairs()],
     ['#faq > .container', candles(5)], ['#faq > .container', fib()],
     ['#contact > .container', dial()]
    ].forEach(function (a) {
      var el = document.querySelector(a[0]);
      if (el) el.insertAdjacentHTML('afterbegin', a[1]);
    });
  }
  document.addEventListener('DOMContentLoaded', place);
  place();
  if (narrow.addEventListener) narrow.addEventListener('change', place);
})();