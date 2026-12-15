/* منجز — small helpers */
(function () {
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('mainnav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  function openPlayer(id) {
    var m = document.getElementById('player');
    if (!m) {
      m = document.createElement('div');
      m.id = 'player';
      m.className = 'modal';
      m.innerHTML = '<div class="inner"><button class="close" aria-label="close">×</button>' +
        '<div class="ratio"><iframe allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.className === 'close') closePlayer();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePlayer(); });
    }
    m.querySelector('iframe').src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    m.classList.add('open');
  }
  function closePlayer() {
    var m = document.getElementById('player');
    if (!m) return;
    m.classList.remove('open');
    m.querySelector('iframe').src = 'about:blank';
  }
  window.monjezPlay = openPlayer;

  function cardHtml(v) {
    return '<button class="vcard" type="button" data-yt="' + v.youtubeId + '">' +
      '<span class="thumb" style="background-image:url(https://i.ytimg.com/vi/' + v.youtubeId + '/hqdefault.jpg)">' +
      (v.duration ? '<span>' + v.duration + '</span>' : '') + '</span>' +
      '<span class="cap"><b>' + (v.title || '') + '</b><small>' + (v.topic || '') + '</small></span></button>';
  }
  function bindCards(root) {
    root.querySelectorAll('.vcard[data-yt]').forEach(function (b) {
      b.addEventListener('click', function () { openPlayer(b.getAttribute('data-yt')); });
    });
  }

  var slots = document.querySelectorAll('.vslot[data-topic]');
  var list = document.getElementById('videos-list');
  if (!slots.length && !list) return;

  fetch((window.MONJEZ_BASE||'')+'data/videos.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : { videos: [] }; })
    .then(function (data) {
      var vids = (data && data.videos) || [];
      slots.forEach(function (slot) {
        var topic = slot.getAttribute('data-topic');
        var v = vids.filter(function (x) { return x.topic === topic && x.youtubeId; })[0];
        if (!v) return;
        slot.classList.remove('vslot');
        slot.innerHTML = cardHtml(v);
      });
      bindCards(document);
      if (list) {
        if (!vids.length) {
          list.innerHTML = '<div class="empty">' +
            (document.documentElement.lang === 'en'
              ? 'Videos are on the way. This page reads <code>data/videos.json</code>, so a new video appears without touching the code.'
              : 'الفيديوهات في الطريق. الصفحة بتقرأ من ملف <code>data/videos.json</code>، فأي فيديو جديد يظهر من غير ما نلمس الكود.') +
            '</div>';
          return;
        }
        list.innerHTML = vids.map(cardHtml).join('');
        bindCards(list);
      }
    })
    .catch(function () {});
})();

/* ---- PWA: register service worker + install button ---- */
(function(){
  var base = window.MONJEZ_BASE || '';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register(base + 'sw.js', {scope: base}).catch(function(){});
    });
  }
  var btn = document.getElementById('mnzInstall');
  var hint = document.getElementById('mnzIosHint');
  if (!btn) return;
  var ua = navigator.userAgent || '';
  var isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) return;
  if (isIos) { btn.hidden = true; if (hint) hint.hidden = false; return; }
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferred = e; btn.hidden = false;
  });
  btn.addEventListener('click', function(){
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function(){ deferred = null; btn.hidden = true; });
  });
  window.addEventListener('appinstalled', function(){ btn.hidden = true; });
})();

/* المساعد الآلي — ملف مستقل (متضاف في آخر الملف عشان يشتغل في كل الصفحات) */
(function () {
  if (window.__mzAssistantLoaded) return;
  window.__mzAssistantLoaded = true;
  var cur = document.currentScript && document.currentScript.src;
  var base = cur ? cur.replace(/assets\/app\.js.*$/, '') : (window.MONJEZ_BASE || '');
  var s = document.createElement('script');
  s.src = base + 'assets/assistant.js';
  s.async = true;
  document.body.appendChild(s);
})();
