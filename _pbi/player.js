/* PBI GLOBAL PLAYER v2 (25 Sep 2026: prominent card, visible title, pulse until first play). Shadow-DOM isolated, zero host-page mutation.
   Served same-origin from /_pbi/player.js by the pbi-edge worker. */
(function () {
  "use strict";
  if (window.__PBI_PLAYER__) return;              // never double-mount
  window.__PBI_PLAYER__ = "1";

  var BASE = "https://album.black.gallery/audio/";
  var T = [
    ["01", "DETONATE (Pitch Black)", "01-detonate-pitch-black.mp3"],
    ["02", "The Black Garter · Unburied", "02-the-black-garter-unburied.mp3"],
    ["03", "Don't Cross This Border", "03-dont-cross-this-border.mp3"],
    ["04", "The Witch of Rockdale", "04-the-witch-of-rockdale.mp3"],
    ["05", "Sugar & Switchblades", "05-sugar-and-switchblades.mp3"],
    ["06", "Married to the Lightning", "06-married-to-the-lightning.mp3"],
    ["07", "If You Only Knew Her", "07-if-you-only-knew-her.mp3"],
    ["08", "Cry in My Lamborghini", "08-cry-in-my-lamborghini.mp3"],
    ["09", "The X That Should Be a Check", "09-the-x-that-should-be-a-check.mp3"],
    ["10", "Paint the Black Rose Red", "10-paint-the-black-rose-red.mp3"],
    ["11", "Gold On You", "11-gold-on-you.mp3"],
    ["12", "Stuck on One", "12-stuck-on-one.mp3"],
    ["13", "The Witch's Hourglass", "13-the-witchs-hourglass.mp3"],
    ["14", "Nothing to Lose", "14-nothing-to-lose.mp3"],
    ["15", "The Smallest Knife", "15-the-smallest-knife.mp3"],
    ["16", "Ordinary Gold", "16-ordinary-gold.mp3"],
    ["17", "Deathless", "17-deathless.mp3"],
    ["18", "The Swarm of Fireflies", "18-the-swarm-of-fireflies.mp3"],
    ["19", "The Speed of Grief", "19-the-speed-of-grief.mp3"],
    ["20", "Tout s'arrange", "20-tout-sarrange.mp3"],
    ["21", "Мир (Peace)", "21-mir.mp3"],
    ["22", "说好的八十年 (Duet)", "22-shuohaode-bashinian-duet.mp3"],
    ["23", "Somebody's Brother", "23-somebodys-brother.mp3"],
    ["24", "Xavier's Song", "24-xaviers-song.mp3"],
    ["25", "The Brightest Stars", "25-the-brightest-stars.mp3"],
    ["26", "The Black Garter", "26-the-black-garter.mp3"],
    ["27", "Fell From Heaven (Angel of the Black Garter)", "27-fell-from-heaven.mp3"],
    ["28", "Bin Chicken (빈치킨)", "28-bin-chicken.mp3"],
    ["29", "Honi Soit (堕天)", "29-honi-soit.mp3"],
    ["30", "Sanguis et Ferrum", "30-sanguis-et-ferrum.mp3"],
    ["31", "Hush, Lil One", "31-hush-lil-one.mp3"],
    ["32", "Hera", "32-hera.mp3"]
  ];

  var KEY = "pbi.player.v1";
  var st = { i: 0, t: 0, v: 0.7, open: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && typeof p === "object") st = Object.assign(st, p); } } catch (e) {}
  if (!(st.i >= 0 && st.i < T.length)) st.i = 0;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  var host = document.createElement("div");
  host.id = "pbi-player-host";
  host.setAttribute("data-pbi", "player");
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    '.w{position:fixed;left:16px;bottom:16px;z-index:2147483000;width:min(440px,calc(100vw - 32px));',
    'font-family:"Helvetica Neue",Helvetica,"Neue Haas Grotesk",Arial,sans-serif;',
    '-webkit-font-smoothing:antialiased;color:#FBF9F1}',
    '.bar{position:relative;display:flex;align-items:center;gap:14px;height:72px;padding:0 16px 0 12px;',
    'background:rgba(10,9,8,.96);border:1px solid rgba(251,249,241,.28);box-shadow:0 10px 40px rgba(0,0,0,.6)}',
    '@supports (backdrop-filter:blur(6px)){.bar{backdrop-filter:blur(10px)}}',
    'button{background:none;border:0;color:#FBF9F1;cursor:pointer;font:inherit;line-height:1.2}',
    'button:focus-visible{outline:1px solid rgba(251,249,241,.7);outline-offset:3px}',
    'svg{display:block}',
    '.pp{position:relative;flex:0 0 48px;width:48px;height:48px;border-radius:50%;background:#FBF9F1;color:#0a0a0a;',
    'display:flex;align-items:center;justify-content:center;transition:transform .2s ease,background-color .2s ease}',
    '.pp:hover{transform:scale(1.06);background:#fff}',
    '.pp.idle:after{content:"";position:absolute;inset:-7px;border-radius:50%;border:1px solid rgba(251,249,241,.7);animation:ring 2.2s ease-out infinite}',
    '@keyframes ring{0%{transform:scale(.85);opacity:.9}100%{transform:scale(1.35);opacity:0}}',
    '.meta{flex:1;min-width:0;text-align:left;padding:4px 0}',
    '.k{font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:rgba(251,249,241,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.k b{color:#c0392b;font-weight:700}',
    '.ttl{display:block;margin-top:5px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;',
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#FBF9F1}',
    '.sk{flex:0 0 auto;opacity:.7;padding:6px;line-height:0}',
    '.sk:hover{opacity:1}',
    '.pg{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(251,249,241,.14);cursor:pointer}',
    '.pg i{display:block;height:100%;width:0;background:#c0392b;transition:width .25s linear}',
    '.lst{display:none;max-height:min(46vh,380px);overflow:auto;background:rgba(10,9,8,.98);',
    'border:1px solid rgba(251,249,241,.28);border-bottom:0;scrollbar-width:thin}',
    '.lst.on{display:block}',
    '.lst button{display:flex;gap:12px;width:100%;text-align:left;padding:10px 16px;',
    'font-size:10px;letter-spacing:.18em;text-transform:uppercase;opacity:.6}',
    '.lst button:hover{opacity:1;background:rgba(251,249,241,.06)}',
    '.lst button[aria-current="true"]{opacity:1;color:#FBF9F1}',
    '.lst button[aria-current="true"] .num{color:#c0392b;opacity:1}',
    '.num{font-size:10px;letter-spacing:.2em;opacity:.45;font-variant-numeric:tabular-nums}',
    '.d{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '@media(max-width:640px){.w{left:0;bottom:0;width:100vw}.bar{height:64px;border-left:0;border-right:0;border-bottom:0;gap:10px;padding:0 10px}',
    '.pp{flex-basis:44px;width:44px;height:44px}.ttl{font-size:12px}.k{font-size:8px;letter-spacing:.24em}}',
    '@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}'
  ].join("");

  function ico(d, w) {
    return '<svg width="' + (w || 14) + '" height="' + (w || 14) + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + d + "</svg>";
  }
  var I_PLAY = ico("<path d='M8 4.5v15l12-7.5z'/>", 20),
      I_PAUSE = ico("<path d='M6 4h4v16H6zM14 4h4v16h-4z'/>", 18),
      I_PREV = ico("<path d='M7 5h2v14H7zM19 5v14l-9-7z'/>"),
      I_NEXT = ico("<path d='M15 5h2v14h-2zM5 5l9 7-9 7z'/>"),
      I_LIST = ico("<path d='M4 6h16v2H4zM4 11h16v2H4zM4 16h16v2H4z'/>", 16);

  var wrap = document.createElement("div");
  wrap.className = "w";
  wrap.innerHTML =
    '<div class="lst" id="lst" role="listbox" aria-label="Darkest Nights, Brightest Stars, 32 tracks"></div>' +
    '<div class="bar">' +
      '<button class="pp idle" id="pp" aria-label="Play the album">' + I_PLAY + "</button>" +
      '<button class="meta" id="meta" aria-expanded="false" aria-controls="lst">' +
        '<div class="k" id="k"></div><span class="ttl" id="ttl"></span></button>' +
      '<button class="sk" id="prev" aria-label="Previous track">' + I_PREV + "</button>" +
      '<button class="sk" id="next" aria-label="Next track">' + I_NEXT + "</button>" +
      '<button class="sk" id="tl" aria-label="Tracklist">' + I_LIST + "</button>" +
      '<div class="pg" id="pg" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="pgi"></i></div>' +
    "</div>";

  var style = document.createElement("style");
  style.textContent = CSS;
  root.appendChild(style);
  root.appendChild(wrap);

  var $ = function (id) { return root.getElementById ? root.getElementById(id) : root.querySelector("#" + id); };
  var elLst = $("lst"), elPg = $("pg"), elPgi = $("pgi"), elPP = $("pp"),
      elTtl = $("ttl"), elK = $("k"), elMeta = $("meta");
  var started = false;

  var au = new Audio();
  au.preload = "none";
  au.volume = st.v;
  au.crossOrigin = "anonymous";

  var frag = document.createDocumentFragment();
  T.forEach(function (t, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "option");
    b.innerHTML = '<span class="num">' + t[0] + '</span><span class="d"></span>';
    b.querySelector(".d").textContent = t[1];
    b.addEventListener("click", function () { load(i, true); });
    frag.appendChild(b);
  });
  elLst.appendChild(frag);
  var rows = elLst.querySelectorAll("button");

  function paint() {
    var playing = !au.paused && !au.ended;
    if (playing) started = true;
    elK.innerHTML = started ? (playing ? '<b>Now playing</b> · ' : 'Paused · ') + T[st.i][0] + ' / 32' : '<b>Play the album</b> · 32 tracks';
    elTtl.textContent = started ? T[st.i][1] : "Darkest Nights, Brightest Stars";
    elMeta.title = T[st.i][1] + " · Darkest Nights, Brightest Stars";
    for (var i = 0; i < rows.length; i++) rows[i].setAttribute("aria-current", i === st.i ? "true" : "false");
    elPP.innerHTML = playing ? I_PAUSE : I_PLAY;
    elPP.classList.toggle("idle", !started);
    elPP.setAttribute("aria-label", playing ? "Pause" : "Play");
  }

  function load(i, play) {
    st.i = ((i % T.length) + T.length) % T.length;
    st.t = 0;
    au.preload = "metadata";
    au.src = BASE + T[st.i][2];
    save(); paint();
    if (play) au.play().catch(function () { paint(); });
    if (rows[st.i] && rows[st.i].scrollIntoView) rows[st.i].scrollIntoView({ block: "nearest" });
  }

  elPP.addEventListener("click", function () {
    if (!au.src) { load(st.i, true); return; }
    if (au.paused) { if (st.t && !au.currentTime) { try { au.currentTime = st.t; } catch (e) {} } au.play().catch(function () {}); }
    else au.pause();
  });
  $("prev").addEventListener("click", function () { load(st.i - 1, !au.paused || !!au.currentTime); });
  $("next").addEventListener("click", function () { load(st.i + 1, true); });

  function toggleList() {
    st.open = st.open ? 0 : 1;
    elLst.classList.toggle("on", !!st.open);
    elMeta.setAttribute("aria-expanded", st.open ? "true" : "false");
    save();
    if (st.open && rows[st.i] && rows[st.i].scrollIntoView) rows[st.i].scrollIntoView({ block: "nearest" });
  }
  elMeta.addEventListener("click", function () { if (!started) { elPP.click(); } else toggleList(); });
  $("tl").addEventListener("click", toggleList);

  function seek(ev) {
    if (!au.duration) return;
    var r = elPg.getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    try { au.currentTime = Math.max(0, Math.min(1, x)) * au.duration; } catch (e) {}
  }
  elPg.addEventListener("click", seek);
  elPg.addEventListener("keydown", function (e) {
    if (!au.duration) return;
    if (e.key === "ArrowRight") { au.currentTime = Math.min(au.duration, au.currentTime + 5); e.preventDefault(); }
    if (e.key === "ArrowLeft") { au.currentTime = Math.max(0, au.currentTime - 5); e.preventDefault(); }
  });

  au.addEventListener("timeupdate", function () {
    if (!au.duration) return;
    var p = (au.currentTime / au.duration) * 100;
    elPgi.style.width = p + "%";
    elPg.setAttribute("aria-valuenow", Math.round(p));
    if (Math.abs(au.currentTime - st.t) > 4) { st.t = au.currentTime; save(); }
  });
  au.addEventListener("play", paint);
  au.addEventListener("pause", paint);
  au.addEventListener("ended", function () { load(st.i + 1, true); });
  au.addEventListener("error", function () { paint(); });

  /* courtesy: if the host page starts its own UNMUTED media, yield to it */
  document.addEventListener("play", function (e) {
    var t = e.target;
    if (t && t !== au && t.tagName && /^(AUDIO|VIDEO)$/.test(t.tagName) && !t.muted && t.volume > 0) au.pause();
  }, true);

  if (st.open) { elLst.classList.add("on"); elMeta.setAttribute("aria-expanded", "true"); }
  paint();

  function mount() {
    if (!document.body || document.getElementById("pbi-player-host")) return;
    document.body.appendChild(host);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();