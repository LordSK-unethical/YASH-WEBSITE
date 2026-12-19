/* Cartel FX upgrade: 150% scale, line-art in empty spaces, Bodoni Moda display font.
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
/* 150% on wide screens, easing down on smaller ones; phones unchanged */
@media(min-width:901px){html{font-size:clamp(100%,calc(100% + (100vw - 900px)*.01333),150%)}}

/* Type */
:root{--serif:"Bodoni Moda","Didot","Bodoni 72",Georgia,serif}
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
.art{position:absolute;z-index:-1;pointer-events:none;color:var(--gold);height:auto}
.dial{aspect-ratio:1;animation:spin 240s linear infinite}
.candles{aspect-ratio:2/1;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
.candles .trend{stroke:var(--gold-bright);stroke-width:1.6}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes draw{to{stroke-dashoffset:0}}
@media(prefers-reduced-motion:no-preference){.candles .trend{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 5s .6s var(--ease) forwards}}
.hero::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(212,175,55,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(212,175,55,.07) 1px,transparent 1px);background-size:4.5rem 4.5rem;-webkit-mask-image:radial-gradient(ellipse 70% 80% at 28% 72%,#000,transparent 72%);mask-image:radial-gradient(ellipse 70% 80% at 28% 72%,#000,transparent 72%)}
.hero>.candles{left:0;bottom:0;width:min(36vw,30rem);opacity:.5}
.portrait-wrap .dial{width:190%;left:-45%;top:-32%;opacity:.45;z-index:-2}
#about .dial{left:-5%;bottom:-3rem;width:min(32vw,27rem);opacity:.32}
#mentorship .candles{right:0;top:-.5rem;width:min(42vw,38rem);opacity:.45}
#partners .dial{right:0;top:-2rem;width:min(26vw,22rem);opacity:.34}
#faq .candles{right:0;top:3rem;width:min(26vw,24rem);opacity:.4}
#contact .dial{right:-3%;top:-4rem;width:min(30vw,26rem);opacity:.32}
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
    return '<svg class="art candles" viewBox="0 0 600 300" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor">' +
      '<path d="M0 60H600M0 120H600M0 180H600M0 240H600" stroke-dasharray="2 8" opacity=".3"/>' + body +
      '<path class="trend" pathLength="1" d="' + d + '"/></g></svg>';
  }
  var placed = false, narrow = window.matchMedia('(max-width:900px)');
  function place() {
    if (placed || narrow.matches || document.readyState === 'loading') return;
    placed = true;
    [['#home', candles(3)], ['.portrait-wrap', dial()], ['#about > .container', dial()],
     ['#mentorship > .container', candles(11)], ['#partners > .container', dial()],
     ['#faq > .container', candles(5)], ['#contact > .container', dial()]
    ].forEach(function (a) {
      var el = document.querySelector(a[0]);
      if (el) el.insertAdjacentHTML('afterbegin', a[1]);
    });
  }
  document.addEventListener('DOMContentLoaded', place);
  place();
  if (narrow.addEventListener) narrow.addEventListener('change', place);
})();