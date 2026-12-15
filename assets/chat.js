/* منجز — public chat over ntfy.sh (no account, no signup)
   Public room: anyone with the site can read. Do not post personal data. */
(function () {
  var TOPIC = 'mnz-4c71b9e2a6d05f83c1ab94e6d2b7';
  var REPORT_TOPIC = 'mnz-rep-2f8a41c7b3e95d06af12';
  var BASE = 'https://ntfy.sh/';
  var MAX = 50;
  var RATE_MS = 15000;
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ar';

  var log = document.getElementById('chat-log');
  if (!log) return;

  var form = document.getElementById('chat-form');
  var input = document.getElementById('chat-input');
  var nickInput = document.getElementById('chat-nick');
  var errBox = document.getElementById('chat-err');
  var dot = document.getElementById('chat-dot');
  var stateTxt = document.getElementById('chat-state');

  var T = {
    ar: {
      need: 'اكتب رسالة الأول.',
      rate: 'استنى شوية — رسالة واحدة كل ١٥ ثانية.',
      pii: 'ممنوع تكتب رقم إقامة أو جوال أو إيميل هنا. الغرفة عامة وأي زائر بيشوفها.',
      bad: 'الرسالة فيها كلام غير مناسب. عدّلها وابعت تاني.',
      long: 'الرسالة طويلة — خليها أقل من ٤٠٠ حرف.',
      sent: 'اتبعتت',
      fail: 'مقدرتش أبعت. جرّب تاني بعد لحظات.',
      reported: 'تم إخفاء الرسالة عندك ووصل بلاغ.',
      online: 'متصل',
      offline: 'غير متصل — بنحاول نعيد الاتصال',
      you: 'انت',
      guest: 'زائر'
    },
    en: {
      need: 'Type a message first.',
      rate: 'Slow down — one message every 15 seconds.',
      pii: 'Do not post an ID, iqama or phone number here. The room is public.',
      bad: 'That message contains blocked words. Please rephrase.',
      long: 'Too long — keep it under 400 characters.',
      sent: 'Sent',
      fail: 'Could not send. Try again in a moment.',
      reported: 'Hidden for you and reported.',
      online: 'connected',
      offline: 'offline — reconnecting',
      you: 'you',
      guest: 'guest'
    }
  }[LANG];

  var BAD = [
    'كلب','حمار','غبي','تافه','حقير','قذر','خرا','زبالة','شرموط','قحبة','عاهر','منيك','نيك','طيز','كس','سكس',
    'يلعن','لعنة','ملعون','ابن الكلب','خول','معتوه','مجنون','بربوك','خنيث','عبيط','أهبل','اهبل','زفت','حقيرة',
    'fuck','fuk','shit','bitch','bastard','asshole','dick','pussy','slut','whore','cunt','retard','nigger','nigga','idiot','stupid'
  ];
  var PII = [/\b0?5\d{8}\b/, /\+?9665\d{8}/, /\b[12]\d{9}\b/, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b\d{12,}\b/];

  function normalize(s) {
    return s.replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function hasBad(s) {
    var n = normalize(s);
    for (var i = 0; i < BAD.length; i++) {
      if (n.indexOf(normalize(BAD[i])) !== -1) return true;
    }
    return false;
  }
  function hasPII(s) {
    for (var i = 0; i < PII.length; i++) if (PII[i].test(s)) return true;
    return false;
  }

  var names = LANG === 'ar'
    ? ['زائر', 'مقيم', 'محاسب', 'مسافر', 'موظف', 'سائق', 'طالب', 'متابع']
    : ['guest', 'resident', 'accountant', 'traveller', 'employee', 'driver', 'student', 'reader'];
  function randomNick() {
    return names[Math.floor(Math.random() * names.length)] + ' ' + Math.floor(100 + Math.random() * 900);
  }
  var nick = localStorage.getItem('monjez_nick') || randomNick();
  localStorage.setItem('monjez_nick', nick);
  if (nickInput) {
    nickInput.value = '';
    nickInput.placeholder = nick;
    nickInput.addEventListener('input', function () {
      var v = (nickInput.value || '').trim().slice(0, 18);
      if (!v) { nick = localStorage.getItem('monjez_nick') || nick; return; }
      nick = v;
      localStorage.setItem('monjez_nick', nick);
    });
  }

  var reported = {};
  try { reported = JSON.parse(localStorage.getItem('monjez_reported') || '{}'); } catch (e) { reported = {}; }
  function saveReported() { localStorage.setItem('monjez_reported', JSON.stringify(reported)); }

  var BLOCKED = ['test-msg-', 'test message', 'تجربة النافذتين'];
  function isBlocked(m) {
    if (!m) return true;
    var t = (m.text || '').toLowerCase();
    for (var i = 0; i < BLOCKED.length; i++) {
      if (t.indexOf(BLOCKED[i]) === 0 || (m.id || '').indexOf('test-msg') !== -1) return true;
    }
    return false;
  }

  var seen = {};
  var count = 0;

  function addMessage(m) {
    if (!m || !m.text || isBlocked(m)) return;
    var id = m.id || ('x' + Math.random());
    if (seen[id] || reported[id]) return;
    seen[id] = true;

    var el = document.createElement('div');
    el.className = 'msg' + (m.mine ? ' mine' : '');
    el.setAttribute('data-id', id);

    var who = document.createElement('div');
    who.className = 'who';
    var nameSpan = document.createElement('span');
    nameSpan.textContent = (m.nick || T.guest) + (m.mine ? ' (' + T.you + ')' : '');
    var rep = document.createElement('button');
    rep.type = 'button';
    rep.className = 'rep';
    rep.textContent = LANG === 'ar' ? 'بلّغ' : 'report';
    rep.addEventListener('click', function () { report(id, m); });
    who.appendChild(nameSpan);
    who.appendChild(rep);

    var body = document.createElement('div');
    body.className = 'body';
    body.textContent = m.text;

    el.appendChild(who);
    el.appendChild(body);
    log.appendChild(el);
    count++;
    while (count > MAX && log.firstChild) { log.removeChild(log.firstChild); count--; }
    log.scrollTop = log.scrollHeight;
  }

  function parse(payload) {
    try {
      var o = JSON.parse(payload);
      if (o && typeof o.text === 'string') return o;
    } catch (e) {}
    return { text: payload, nick: T.guest };
  }

  function report(id, m) {
    reported[id] = 1; saveReported();
    var el = log.querySelector('.msg[data-id="' + id + '"]');
    if (el) { el.remove(); count--; }
    errBox.textContent = T.reported;
    fetch(BASE + REPORT_TOPIC, {
      method: 'POST',
      body: JSON.stringify({ id: id, nick: m.nick || '', text: m.text, at: new Date().toISOString() })
    }).catch(function () {});
  }

  fetch(BASE + TOPIC + '/json?poll=1&since=12h', { cache: 'no-store' })
    .then(function (r) { return r.text(); })
    .then(function (txt) {
      txt.split('\n').forEach(function (line) {
        if (!line.trim()) return;
        var evt;
        try { evt = JSON.parse(line); } catch (e) { return; }
        if (evt.event !== 'message' || !evt.message) return;
        var m = parse(evt.message);
        m.id = evt.id;
        addMessage(m);
      });
    })
    .catch(function () {});

  var ws, retry = 0;
  function connect() {
    try { ws = new WebSocket('wss://ntfy.sh/' + TOPIC + '/ws'); } catch (e) { return; }
    ws.onopen = function () {
      retry = 0;
      if (dot) dot.className = 'dot on';
      if (stateTxt) stateTxt.textContent = T.online;
    };
    ws.onmessage = function (e) {
      var evt;
      try { evt = JSON.parse(e.data); } catch (err) { return; }
      if (evt.event !== 'message' || !evt.message) return;
      var m = parse(evt.message);
      m.id = evt.id;
      addMessage(m);
    };
    ws.onclose = function () {
      if (dot) dot.className = 'dot off';
      if (stateTxt) stateTxt.textContent = T.offline;
      retry++;
      setTimeout(connect, Math.min(30000, 2000 * retry));
    };
    ws.onerror = function () { try { ws.close(); } catch (e) {} };
  }
  connect();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = (input.value || '').trim();
    errBox.textContent = '';
    if (!text) { errBox.textContent = T.need; return; }
    if (text.length > 400) { errBox.textContent = T.long; return; }
    var last = parseInt(localStorage.getItem('monjez_last') || '0', 10);
    var now = Date.now();
    if (now - last < RATE_MS) {
      errBox.textContent = T.rate + ' (' + Math.ceil((RATE_MS - (now - last)) / 1000) + 's)';
      return;
    }
    if (hasPII(text)) { errBox.textContent = T.pii; return; }
    if (hasBad(text)) { errBox.textContent = T.bad; return; }

    localStorage.setItem('monjez_last', String(now));
    var payload = JSON.stringify({ nick: nick, text: text, at: new Date().toISOString() });
    fetch(BASE + TOPIC, { method: 'POST', body: payload })
      .then(function (r) {
        if (!r.ok) throw new Error('bad');
        input.value = '';
        addMessage({ id: 'me-' + now, nick: nick, text: text, mine: true });
        errBox.textContent = T.sent;
      })
      .catch(function () { errBox.textContent = T.fail; });
  });
})();
