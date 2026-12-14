/* Orzular Osmoni - kichik UI yordamchilari (xavfsiz DOM yaratish, toast, bottom-sheet) */
window.OO = window.OO || {};
(function (OO) {
  'use strict';

  // h('div', {class:'x', onclick:fn}, 'matn', child, [child...])  -- matn har doim textNode (XSS yo'q)
  OO.h = function (tag, props) {
    var e = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === false || v === null || v === undefined) return;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k === 'svg') e.innerHTML = v;                      // faqat o'zimizning ichki SVG
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    });
    function add(c) {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) { c.forEach(add); return; }
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    }
    for (var i = 2; i < arguments.length; i++) add(arguments[i]);
    return e;
  };

  OO.$ = function (sel, root) { return (root || document).querySelector(sel); };
  OO.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  OO.haptic = function (kind) {
    try {
      var hf = OO.tg() && OO.tg().HapticFeedback;
      if (!hf) return;
      if (kind === 'ok') hf.notificationOccurred('success');
      else if (kind === 'err') hf.notificationOccurred('error');
      else hf.impactOccurred('light');
    } catch (e) {}
  };

  var toastT = 0;
  OO.toast = function (msg, kind) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.className = 'toast'; }, 2800);
  };

  // Pastdan chiqadigan oyna
  OO.sheet = function (opts) {
    opts = opts || {};
    var root = document.getElementById('sheets');
    var back = OO.h('div', { class: 'backdrop' });
    var box = OO.h('div', { class: 'sheet' + (opts.full ? ' full' : '') });
    var grab = OO.h('div', { class: 'grab' });
    var body = OO.h('div', { class: 'sheet-body' });
    box.appendChild(grab); box.appendChild(body);
    var wrap = OO.h('div', { class: 'sheet-wrap' }, back, box);
    root.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('open'); });
    var closed = false;
    var api = {
      el: body, wrap: wrap,
      close: function () {
        if (closed) return; closed = true;
        wrap.classList.remove('open');
        setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 280);
        if (opts.onclose) opts.onclose();
      }
    };
    back.addEventListener('click', function () { if (opts.dismiss !== false) api.close(); });
    // pastga surib yopish
    var sy = null;
    grab.addEventListener('touchstart', function (e) { sy = e.touches[0].clientY; }, { passive: true });
    grab.addEventListener('touchmove', function (e) {
      if (sy === null) return;
      var dy = e.touches[0].clientY - sy;
      if (dy > 0) box.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    grab.addEventListener('touchend', function (e) {
      if (sy === null) return;
      var dy = e.changedTouches[0].clientY - sy; sy = null;
      box.style.transform = '';
      if (dy > 90 && opts.dismiss !== false) api.close();
    });
    return api;
  };

  OO.confirm = function (text, onYes) {
    var s = OO.sheet();
    s.el.appendChild(OO.h('div', { class: 'confirm-text' }, text));
    s.el.appendChild(OO.h('div', { class: 'row gap' },
      OO.h('button', { class: 'btn ghost', onclick: function () { s.close(); } }, OO.t('cancel')),
      OO.h('button', { class: 'btn primary', onclick: function () { s.close(); onYes(); } }, OO.t('ok'))
    ));
  };

  OO.fmtDate = function (iso) {
    try { var d = new Date(iso); return d.toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return iso || ''; }
  };

  OO.ICON = {
    sky: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3 1.2-6.4L2.8 9.2l6.4-.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    studio: '<svg viewBox="0 0 24 24"><path d="M12 2.8l8 4.2v10l-8 4.2-8-4.2V7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.2 7.2L12 11.4l7.8-4.2M12 11.4v9.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    pts: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.2l1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5z" fill="currentColor"/></svg>',
    admin: '<svg viewBox="0 0 24 24"><path d="M12 2.8l7.6 2.8v6.1c0 4.5-3.1 8.2-7.6 9.5-4.5-1.3-7.6-5-7.6-9.5V5.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.7 12.2l2.3 2.3 4.4-4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5C5 15.6 3 12.4 3 9.1 3 6.5 5 4.6 7.5 4.6c1.8 0 3.4 1 4.5 2.6 1.1-1.6 2.7-2.6 4.5-2.6C19 4.6 21 6.5 21 9.1c0 3.3-2 6.5-9 11.4z" fill="currentColor"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    img: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M3.5 11.5l17-7-6.5 16-2.6-6.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
  };
  OO.icon = function (name, cls) { return OO.h('span', { class: 'ico ' + (cls || ''), svg: OO.ICON[name] || '' }); };
})(window.OO = window.OO || {});
