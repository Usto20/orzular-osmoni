/* Orzular Osmoni - asosiy ilova */
(function () {
  'use strict';
  var h = OO.h, C = window.OO_CONFIG || {};
  OO.state = { user: null, role: null, settings: { cost: 15, referral_points: 5, sky_max: 12 }, counter: null };
  var S = OO.state, cur = 'sky', wishes = {}, lastSky = 0, skyTimer = 0, words = null, skyReady = false, mounted = {}, firstData = null, readyDone = false;

  function $(id) { return document.getElementById(id); }
  function show(el, on) { el.classList.toggle('hidden', !on); }

  // ---------------------------------------------------------------- ekranlar
  function hideSplash() { var s = $('splash'); s.classList.add('gone'); setTimeout(function () { show(s, false); }, 500); }

  function showMsg(text, retry) {
    hideSplash();
    show($('main'), false); show($('langpick'), false);
    $('msg-text').textContent = text;
    var b = $('msg-retry'); show(b, !!retry);
    b.onclick = retry || null;
    show($('msgscreen'), true);
  }

  function showLangPick(cb) {
    hideSplash();
    var p = $('langpick'); show(p, true);
    Array.prototype.forEach.call(p.querySelectorAll('.lang-btn'), function (b) {
      b.onclick = function () { OO.haptic(); show(p, false); show($('splash'), true); $('splash').classList.remove('gone'); cb(b.getAttribute('data-lang')); };
    });
  }

  function fatal(r) {
    if (!r || r.ok) return false;
    if (r.error === 'banned') { showMsg(OO.t('banned')); return true; }
    if (r.error === 'maintenance') { showMsg(OO.t('maint')); return true; }
    return false;
  }

  // ---------------------------------------------------------------- boshlash
  function boot() {
    var lang = OO.loadLang();
    OO.setLang(lang || 'lat');
    var tg = OO.tg();
    if (tg) {
      try {
        tg.ready(); tg.expand();
        if (tg.setHeaderColor) tg.setHeaderColor('#050818');
        if (tg.setBackgroundColor) tg.setBackgroundColor('#050818');
        if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      } catch (e) {}
    }
    $('splash-sub').textContent = OO.t('loading');
    if (!tg || !tg.initData) { showMsg(OO.t('tg_only')); return; }
    if (!lang) showLangPick(function (l) { OO.setLang(l); start(l); });
    else start(lang);
  }

  function start(lang) {
    $('splash-sub').textContent = OO.t('loading');
    OO.api('init', { lang: lang, sky: 36 }).then(function (r) {
      if (!r.ok) {
        showMsg(OO.errText(r), function () { show($('msgscreen'), false); show($('splash'), true); $('splash').classList.remove('gone'); start(lang); });
        return;
      }
      if (r.banned) {
        var t = r.until ? OO.t('banned_until', { d: OO.fmtDate(r.until) }) : OO.t('banned_perm');
        showMsg(OO.t('banned') + '\n' + t); return;
      }
      if (r.maintenance) { showMsg(OO.t('maint')); return; }
      S.user = r.user; S.role = r.role; S.counter = r.counter;
      S.settings = Object.assign(S.settings, r.settings || {});
      firstData = r;
      buildUI();
    });
  }

  // Admin kodi faqat adminlar uchun yuklanadi (oddiy foydalanuvchida trafik tejaladi)
  function withAdmin(cb) {
    if (OO.Admin) return cb();
    if (loadingAdmin) { loadingAdmin.push(cb); return; }
    loadingAdmin = [cb];
    var sc = document.createElement('script');
    sc.src = 'js/admin.js?v=2';
    sc.onload = function () { var q = loadingAdmin; loadingAdmin = null; q.forEach(function (f) { f(); }); };
    sc.onerror = function () { loadingAdmin = null; };
    document.head.appendChild(sc);
  }
  var loadingAdmin = null;
  OO.withAdmin = withAdmin;

  // Birinchi ekran tayyor bo'lganda: splash yopiladi, reklama chiqadi
  function ready() {
    if (readyDone) return; readyDone = true;
    hideSplash();
    OO.Ads.start((firstData && firstData.ads) || []);
  }

  // ---------------------------------------------------------------- UI
  function buildUI() {
    show($('main'), true); show($('msgscreen'), false); show($('langpick'), false);
    renderChrome();
    renderPts();
    if (S.role) setTimeout(function () { withAdmin(function () {}); }, 1200);   // admin kodi fonda yuklanadi, panel faqat ochilganda
    if (!skyReady) {
      skyReady = true;
      OO.Sky.init($('skycv'));
      OO.Sky.onTap(openWish);
    }
    OO.Sky.setConfig(S.settings);
    OO.Sky.setRunning(true);
    if (firstData && firstData.wishes) { applySky(firstData); firstData.wishes = null; ready(); }
    else loadSky().then(ready);
    clearInterval(skyTimer);
    skyTimer = setInterval(function () { if (cur === 'sky' && !document.hidden && Date.now() - lastSky > 150000) loadSky(); }, 20000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && cur === 'sky' && Date.now() - lastSky > 90000) loadSky();
    });
    setTimeout(ready, 4000);
  }

  function renderChrome() {
    $('brand').textContent = OO.t('app');
    $('fab').textContent = '';
    $('fab').appendChild(OO.icon('plus')); $('fab').appendChild(document.createTextNode(OO.t('write')));
    $('fab').onclick = function () { OO.haptic(); openCompose(); };
    $('pts-chip').onclick = function () { go('pts'); };
    $('counter').textContent = S.counter ? OO.t('counter', { n: S.counter }) : '';
    var lg = $('legend'); OO.clear(lg);
    Object.keys(OO.CATS).forEach(function (k) {
      lg.appendChild(h('span', { style: { color: OO.CATS[k].color } }, h('i', {}), h('em', { style: { color: 'rgba(222,228,255,.7)', fontStyle: 'normal' } }, OO.t(OO.CATS[k].k))));
    });
    var hint = $('sky-hint');
    var seen = false; try { seen = localStorage.getItem('oo_hint') === '1'; } catch (e) {}
    hint.textContent = OO.t('hint'); hint.style.display = seen ? 'none' : 'block';
    updatePts();
    var nav = $('nav'); OO.clear(nav);
    var items = [['sky', 'sky', 'n_sky'], ['studio', 'studio', 'n_studio'], ['pts', 'pts', 'n_pts']];
    if (S.role) items.push(['admin', 'admin', 'n_admin']);
    items.forEach(function (it) {
      nav.appendChild(h('button', { 'data-v': it[0], class: (cur === it[0] ? 'on' : '') + (it[0] === 'studio' ? ' hot' : ''), onclick: function () { OO.haptic(); go(it[0]); } }, OO.icon(it[1]), OO.t(it[2])));
    });
  }

  function go(v) {
    cur = v;
    ['sky', 'studio', 'pts', 'admin'].forEach(function (k) { $('view-' + k).classList.toggle('on', k === v); });
    Array.prototype.forEach.call($('nav').children, function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); });
    OO.Sky.setRunning(v === 'sky');
    if (v === 'studio' && !mounted.studio) { mounted.studio = true; OO.Studio.mount($('view-studio')); }
    if (v === 'sky') { OO.Sky.resize(); if (Date.now() - lastSky > 90000) loadSky(); }
    if (v === 'pts') refreshUser();
    if (v === 'admin' && S.role) withAdmin(function () { OO.Admin.mount($('view-admin'), S.role); mounted.admin = true; });
  }

  function updatePts() {
    $('pts-val').textContent = S.user ? S.user.points : 0;
    if (cur === 'pts') renderPts();
  }

  function refreshUser() {
    OO.api('init', {}).then(function (r) { if (r.ok && r.user) { S.user = r.user; S.settings = Object.assign(S.settings, r.settings || {}); updatePts(); renderPts(); } else fatal(r); });
  }

  function loadSky() {
    var n = Math.max(30, (S.settings.sky_max || 12) * 3);
    return OO.api('sky', { n: n }).then(function (r) {
      if (!r.ok) { if (!fatal(r) && skyReady) OO.toast(OO.errText(r), 'err'); return; }
      applySky(r);
      if (r.ads) OO.Ads.update(r.ads);
    });
  }

  function applySky(r) {
    r.wishes.forEach(function (w) { wishes[w.id] = w; });
    OO.Sky.setConfig(S.settings);
    OO.Sky.setWishes(r.wishes);
    lastSky = Date.now();
  }

  // ---------------------------------------------------------------- balllar
  OO.App = {
    spend: function (kind) {
      return OO.api('spend', { kind: kind }).then(function (r) {
        if (r.ok) { S.user = r.user; updatePts(); return r; }
        if (r.error === 'no_balance') { OO.toast(OO.t('e_no_balance'), 'err'); OO.haptic('err'); }
        else if (!fatal(r)) OO.toast(OO.errText(r), 'err');
        return null;
      });
    },
    refund: function (gen) {
      return OO.api('refund', { gen: gen }).then(function (r) { if (r.ok) { S.user = r.user; updatePts(); OO.toast(OO.t('refunded')); } });
    }
  };

  // ---------------------------------------------------------------- istak oynasi
  function avatarEl(w, c) {
    var anon = w.anon || !w.name;
    var box = h('div', { class: 'avatar' + (anon ? ' star' : ''), style: { '--c': c } });
    if (anon) { box.innerHTML = '<svg viewBox="0 0 100 100"><path d="M50 8l12.5 27 29.5 3.6-21.8 20.2 5.8 29.2L50 72.4 24 87l5.8-29.2L8 37.6 37.5 34z" fill="' + c + '" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linejoin="round"/></svg>'; return box; }
    var letter = (w.name || '?').trim().charAt(0).toUpperCase();
    if (w.photo) {
      var img = h('img', { src: w.photo, alt: '', referrerpolicy: 'no-referrer' });
      img.onerror = function () { box.removeChild(img); box.textContent = letter; };
      box.appendChild(img);
    } else box.textContent = letter;
    return box;
  }

  function openWish(w) {
    OO.haptic();
    try { localStorage.setItem('oo_hint', '1'); } catch (e) {}
    $('sky-hint').style.display = 'none';
    w = wishes[w.id] || w;
    var cat = OO.CATS[w.cat] || OO.CATS.dream, anon = w.anon || !w.name;
    var s = OO.sheet(); s.el.style.setProperty('--c', cat.color);
    s.el.appendChild(h('div', { class: 'w-head' }, avatarEl(w, cat.color),
      h('div', {}, h('div', { class: 'w-name' }, anon ? OO.t('anon') : w.name),
        h('span', { class: 'cat-tag' }, cat.emoji + ' ' + OO.t(cat.k)))));
    if (w.mine) s.el.appendChild(h('div', { class: 'mine-tag' }, '★ ' + OO.t('mine')));
    s.el.appendChild(h('div', { class: 'w-text' }, w.seed ? OO.tx(w.text) : w.text));

    var likeBtn = h('button', { class: 'btn' + (w.liked ? ' liked' : '') });
    function paintLike() { OO.clear(likeBtn); likeBtn.classList.toggle('liked', !!w.liked); likeBtn.appendChild(OO.icon('heart')); likeBtn.appendChild(document.createTextNode(' ' + (w.likes || 0))); }
    paintLike();
    likeBtn.onclick = function () {
      OO.haptic();
      OO.api('like', { id: w.id }).then(function (r) {
        if (!r.ok) { if (!fatal(r)) OO.toast(OO.errText(r), 'err'); return; }
        w.liked = r.liked; w.likes = r.likes; paintLike(); OO.Sky.updateWish(w.id, { liked: w.liked, likes: w.likes });
      });
    };
    var acts = h('div', { class: 'w-actions', style: { flexWrap: 'wrap' } }, likeBtn);
    if (!w.mine) acts.appendChild(h('button', { class: 'btn', onclick: function () {
      OO.api('report', { id: w.id }).then(function (r) { if (r.ok) { OO.toast(OO.t('reported'), 'ok'); s.close(); } else fatal(r); });
    } }, OO.icon('flag'), OO.t('report')));
    var us = S.user || {};
    var cost = us.free_story_left > 0 ? OO.t('free_left', { n: us.free_story_left }) : OO.t('cost_pts', { n: S.settings.cost });
    acts.appendChild(h('button', { class: 'btn primary', style: { flexBasis: '100%' }, onclick: function (e) {
      var b = e.currentTarget; if (b.disabled) return; b.disabled = true;
      OO.App.spend('story').then(function (r) {
        if (!r) { b.disabled = false; return; }
        OO.Studio.storyWithAuthor(w).then(function (cv) { return OO.Studio.showResult(cv, 'orzular-osmoni-story.png', OO.t('res_title')); })
          .then(function () { OO.haptic('ok'); b.disabled = false; })
          .catch(function () { OO.App.refund(r.gen); b.disabled = false; OO.toast(OO.t('e_generic'), 'err'); });
      });
    } }, OO.icon('img'), OO.t('story') + ' · ' + cost));
    s.el.appendChild(acts);
    if (S.role) {
      var box = h('div', {});
      s.el.appendChild(box);
      withAdmin(function () {
        box.appendChild(OO.Admin.wishTools(w, function (removed) {
          if (removed) { OO.Sky.removeWish(w.id); delete wishes[w.id]; s.close(); }
          else { w.hidden = true; OO.Sky.removeWish(w.id); s.close(); }
        }));
      });
    }
  }

  // ---------------------------------------------------------------- istak yozish
  function getWords() {
    if (words) return Promise.resolve(words);
    return OO.api('words').then(function (r) { words = (r.ok && r.words) || []; return words; });
  }

  function openCompose() {
    var cat = 'dream', anon = false, max = S.settings.wish_max_len || 160;
    getWords();
    var s = OO.sheet(), warn = h('div', { class: 'warn' });
    var ta = h('textarea', { maxlength: max, placeholder: OO.t('ph_wish'), rows: 4 });
    var cnt = h('div', { class: 'count' }, '0/' + max);
    var sendBtn = h('button', { class: 'btn primary big' }, '✨ ' + OO.t('send'));
    var catsEl = h('div', { class: 'cats' });
    function paintCats() {
      OO.clear(catsEl);
      Object.keys(OO.CATS).forEach(function (k) {
        var c = OO.CATS[k];
        catsEl.appendChild(h('button', { class: 'cat-b' + (k === cat ? ' on' : ''), style: { '--c': c.color }, onclick: function () { cat = k; OO.haptic(); paintCats(); } }, c.emoji + ' ' + OO.t(c.k)));
      });
    }
    paintCats();
    var tgl = h('div', { class: 'tgl' });
    var sw = h('div', { class: 'switch', onclick: function () { anon = !anon; tgl.classList.toggle('on', anon); OO.haptic(); } },
      h('div', {}, h('b', {}, OO.t('anon_toggle')), h('small', {}, OO.t('anon_hint'))), tgl);

    function check() {
      cnt.textContent = ta.value.length + '/' + max;
      var r = window.OOFilter.check(ta.value, words || []);
      warn.textContent = r.ok ? '' : OO.t('w_' + r.reason);
      return r.ok;
    }
    ta.addEventListener('input', check);
    sendBtn.onclick = function () {
      var text = ta.value.trim();
      if (text.length < 3) { warn.textContent = OO.t('e_too_short'); return; }
      if (!check()) { OO.haptic('err'); return; }
      sendBtn.disabled = true;
      OO.api('wish', { text: text, cat: cat, anon: anon }).then(function (r) {
        sendBtn.disabled = false;
        if (r.ok) {
          wishes[r.wish.id] = r.wish; OO.Sky.addWish(r.wish, true);
          s.close(); OO.toast('✨ ' + OO.t('sent_ok'), 'ok'); OO.haptic('ok'); return;
        }
        if (r.error === 'blocked') {
          OO.haptic('err');
          warn.textContent = OO.t('w_' + r.reason) + '. ' + OO.t('strike', { n: r.strikes, m: r.limit });
          if (r.banned) { s.close(); showMsg(OO.t('banned')); }
          return;
        }
        if (!fatal(r)) warn.textContent = OO.errText(r);
      });
    };
    s.el.appendChild(h('h2', { class: 'sheet-title' }, '✨ ' + OO.t('write')));
    s.el.appendChild(h('div', { class: 'compose' }, ta, cnt, catsEl, sw, h('div', { class: 'rules' }, OO.t('rules')), warn, sendBtn));
    setTimeout(function () { ta.focus(); }, 350);
  }

  // ---------------------------------------------------------------- ballar oynasi
  function copyText(txt) {
    var done = function () { OO.toast(OO.t('copied'), 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, fallback); }
    else fallback();
    function fallback() {
      var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove();
    }
  }

  function renderPts() {
    var el = $('view-pts'); if (!S.user) return;
    OO.clear(el);
    var u = S.user, link = OO.refLink(u.id), st = S.settings;
    el.appendChild(h('div', { class: 'view-head' }, h('h1', {}, OO.t('p_title'))));
    el.appendChild(h('div', { class: 'card big-pts' }, h('b', {}, String(u.points)), h('span', {}, OO.t('p_have'))));
    el.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('p_free')),
      h('div', { class: 'kv' }, h('span', {}, OO.t('story')), h('b', {}, u.free_story_left)),
      h('div', { class: 'kv' }, h('span', {}, OO.t('p_3d_l')), h('b', {}, u.free_3d_left)),
      h('p', { class: 'muted small', style: { marginTop: '8px' } }, OO.t('p_rule', { r: st.referral_points, c: st.cost }))));
    var inviteUrl = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('✨ ' + OO.t('app') + ' — ' + OO.t('share_text'));
    el.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('p_link')),
      h('div', { class: 'reflink' }, link),
      h('div', { class: 'row gap' },
        h('button', { class: 'btn ghost', onclick: function () { copyText(link); } }, OO.icon('copy'), OO.t('copy')),
        h('button', { class: 'btn primary', onclick: function () {
          var tg = OO.tg(); if (tg && tg.openTelegramLink) tg.openTelegramLink(inviteUrl); else window.open(inviteUrl, '_blank');
        } }, OO.icon('send'), OO.t('invite'))),
      h('p', { class: 'muted', style: { marginTop: '10px', fontSize: '14px' } }, OO.t('friends', { n: u.ref_count }))));
    var seg = h('div', { class: 'seg' });
    [['lat', "O'zbekcha (Lotin)"], ['cyr', 'Ўзбекча (Кирил)']].forEach(function (l) {
      seg.appendChild(h('button', { class: OO.lang === l[0] ? 'on' : '', onclick: function () {
        if (OO.lang === l[0]) return;
        OO.setLang(l[0]); OO.api('lang', { lang: l[0] }); renderAll();
      } }, l[1]));
    });
    el.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('lang_title')), seg));
  }

  function renderAll() {
    renderChrome(); renderPts(); if (mounted.studio) OO.Studio.refresh();
    if (S.role && mounted.admin && OO.Admin) OO.Admin.mount($('view-admin'), S.role);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
