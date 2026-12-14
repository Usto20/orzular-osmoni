/* Orzular Osmoni - reklama oynalari
   2 tur:
   - banner: ekran o'rtasida chiqadi (X bilan yopiladi)
   - splash: ilovaga kirganda chiqadi, pastida "O'tkazib yuborish" tugmasi bor (majburiy reklama)
   Har bir reklamada: rasm, matn, matn ostidagi havola, tugma. Hammasi ixtiyoriy.
   Yuqori-chap burchakda doim "Reklama" yozuvi turadi. */
window.OO = window.OO || {};
OO.Ads = (function () {
  'use strict';
  var h = OO.h, C = window.OO_CONFIG || {};
  var list = [], sessionShown = {}, busy = false, started = false;

  function lastMap() { try { return JSON.parse(localStorage.getItem('oo_ads') || '{}'); } catch (e) { return {}; } }
  function mark(id) {
    var m = lastMap(); m[id] = Date.now();
    var keys = Object.keys(m);
    if (keys.length > 60) keys.sort(function (a, b) { return m[a] - m[b]; }).slice(0, keys.length - 60).forEach(function (k) { delete m[k]; });
    try { localStorage.setItem('oo_ads', JSON.stringify(m)); } catch (e) {}
  }

  // Reklama rasmi: to'liq havola yoki Worker'dagi yuklangan rasm ("/adimg?...")
  function imgSrc(p) {
    if (!p) return '';
    return p.charAt(0) === '/' ? C.API_URL.replace(/\/+$/, '') + p : p;
  }

  function track(ad, t) { try { OO.api('adv', { id: ad.id, t: t }); } catch (e) {} }

  function openUrl(url) {
    var tg = OO.tg();
    try {
      if (/^https:\/\/(t|telegram)\.me\//i.test(url) && tg && tg.openTelegramLink) { tg.openTelegramLink(url); return; }
      if (tg && tg.openLink) { tg.openLink(url); return; }
    } catch (e) {}
    window.open(url, '_blank', 'noopener');
  }

  // Reklama kartasi (foydalanuvchi ham, admin ko'rinishi ham shu)
  function card(ad, opts) {
    opts = opts || {};
    var go = function (url) { if (!url) return; if (!opts.preview) { track(ad, 'click'); } openUrl(url); };
    var tag = h('span', { class: 'ad-tag' }, OO.t('ad'));
    var box = h('div', { class: 'ad-card' + (ad.img ? ' has-img' : '') }, tag);
    if (ad.img) {
      var im = h('img', { alt: '', decoding: 'async', referrerpolicy: 'no-referrer' });
      var wrap = h('div', { class: 'ad-img' }, im);
      im.onload = function () { wrap.classList.add('ok'); };
      im.onerror = function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); box.classList.remove('has-img'); };
      im.src = ad.preSrc || imgSrc(ad.img);
      var target = ad.btn_url || ad.link;
      if (target) { wrap.style.cursor = 'pointer'; wrap.addEventListener('click', function () { go(target); }); }
      box.appendChild(wrap);
    }
    if (ad.text || ad.link || (ad.btn && ad.btn_url)) {
      var body = h('div', { class: 'ad-body' });
      if (ad.text) body.appendChild(h('div', { class: 'ad-text' }, ad.text));
      if (ad.link) body.appendChild(h('button', { class: 'ad-link', onclick: function () { go(ad.link); } }, ad.link_label || ad.link.replace(/^https?:\/\//i, '')));
      if (ad.btn && ad.btn_url) body.appendChild(h('button', { class: 'btn primary ad-btn', onclick: function () { go(ad.btn_url); } }, ad.btn));
      box.appendChild(body);
    }
    return box;
  }

  function overlay(kind) {
    var el = h('div', { class: 'ad-overlay ' + kind });
    document.getElementById('app').appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
    return el;
  }
  function closeOverlay(el, done) {
    el.classList.remove('on');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); busy = false; if (done) done(); }, 260);
  }

  function showBanner(ad, done) {
    busy = true; mark(ad.id); sessionShown[ad.id] = 1; track(ad, 'view');
    var el = overlay('banner');
    var close = function () { closeOverlay(el, done); };
    var x = h('button', { class: 'ad-x', 'aria-label': 'x', onclick: close }, OO.icon('x'));
    var c = card(ad); c.appendChild(x);
    el.appendChild(h('div', { class: 'ad-back', onclick: close }));
    el.appendChild(c);
    OO.haptic();
  }

  function showSplash(ad, done) {
    busy = true; mark(ad.id); sessionShown[ad.id] = 1; track(ad, 'view');
    var el = overlay('splash');
    var left = Math.max(0, ad.skip_sec | 0), timer = 0;
    var skip = h('button', { class: 'ad-skip' });
    function paint() {
      skip.textContent = left > 0 ? OO.t('ad_skip_in', { n: left }) : OO.t('ad_skip');
      skip.disabled = left > 0;
      skip.classList.toggle('wait', left > 0);
    }
    paint();
    if (left > 0) timer = setInterval(function () { left--; paint(); if (left <= 0) clearInterval(timer); }, 1000);
    skip.onclick = function () { if (left > 0) return; clearInterval(timer); closeOverlay(el, done); };
    el.appendChild(h('div', { class: 'ad-mid' }, card(ad), skip));
  }

  function eligible(a, kind) {
    if (a.kind !== kind || sessionShown[a.id]) return false;
    var last = lastMap()[a.id];
    return !last || Date.now() - last >= (a.repeat_min | 0) * 60000;
  }

  function pick(kind) {
    var c = list.filter(function (a) { return eligible(a, kind); });
    if (!c.length) return null;
    var sum = c.reduce(function (s, a) { return s + Math.max(a.weight | 0, 1); }, 0), r = Math.random() * sum;
    for (var i = 0; i < c.length; i++) { r -= Math.max(c[i].weight | 0, 1); if (r <= 0) return c[i]; }
    return c[0];
  }

  function sheetOpen() { var s = document.getElementById('sheets'); return !!(s && s.firstChild); }

  function bannerNow() {
    if (busy || sheetOpen()) return;
    var b = pick('banner'); if (b) showBanner(b);
  }

  // Ilova ochilganda bir marta: avval majburiy reklama, keyin banner
  function start(ads) {
    list = ads || [];
    if (started) return; started = true;
    var s = pick('splash');
    if (s) showSplash(s, function () { setTimeout(bannerNow, 600); });
    else setTimeout(bannerNow, 1200);
  }

  // Keyingi yangilanishlar (admin yangi banner yoqsa, foydalanuvchi ichkarida bo'lganda ham chiqadi)
  function update(ads) {
    list = ads || [];
    if (started) bannerNow();
  }

  return { start: start, update: update, card: card, imgSrc: imgSrc };
})();
