/* Worker bilan aloqa */
window.OO = window.OO || {};
(function (OO) {
  'use strict';
  var C = window.OO_CONFIG || {};

  // Worker bilan ulanishni oldindan boshlash (sekin internetda 1-so'rovni tezlashtiradi)
  try {
    if (C.API_URL && document.head) {
      var pc = document.createElement('link'); pc.rel = 'preconnect'; pc.href = C.API_URL.replace(/\/+$/, ''); pc.crossOrigin = '';
      document.head.appendChild(pc);
    }
  } catch (e) {}

  OO.tg = function () { return window.Telegram && window.Telegram.WebApp; };

  OO.api = function (a, body) {
    var tg = OO.tg();
    var payload = body || {};
    payload.a = a;
    return fetch(C.API_URL.replace(/\/+$/, '') + '/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Init': (tg && tg.initData) || '' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'server' }; });
    }).catch(function () { return { ok: false, error: 'network' }; });
  };

  OO.admin = function (act, args) { return OO.api('admin', { act: act, args: args || {} }); };

  // Telegram profil rasmini canvas uchun (Worker proksi orqali)
  OO.photoURL = function (u) {
    if (!u) return null;
    return C.API_URL.replace(/\/+$/, '') + '/photo?u=' + encodeURIComponent(u);
  };

  OO.errText = function (r) {
    var e = r && r.error;
    var k = 'e_' + e;
    return OO.t(k) !== k ? OO.t(k) : OO.t('e_generic');
  };

  OO.refLink = function (id) {
    var base = 'https://t.me/' + C.BOT_USERNAME + (C.APP_SHORT_NAME ? '/' + C.APP_SHORT_NAME : '');
    return base + '?startapp=ref_' + id;
  };
})(window.OO = window.OO || {});
