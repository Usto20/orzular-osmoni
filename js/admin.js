/* Orzular Osmoni - admin panel (faqat adminlarga ko'rinadi; ruxsatlar serverda ham tekshiriladi) */
window.OO = window.OO || {};
OO.Admin = (function () {
  'use strict';
  var h = OO.h;
  var root, role, sub = 'stats', body;
  var TABS = {
    owner: ['stats', 'users', 'wishes', 'ads', 'settings', 'words', 'admins', 'bc', 'logs'],
    admin: ['stats', 'users', 'wishes', 'ads', 'settings', 'words', 'admins_view', 'bc', 'logs'],
    moderator: ['stats', 'users', 'wishes', 'words', 'logs']
  };
  var NAME = { ads: 'a_ads', stats: 'a_stats', users: 'a_users', wishes: 'a_wishes', settings: 'a_settings', words: 'a_words', admins: 'a_admins', admins_view: 'a_admins', bc: 'a_bc', logs: 'a_logs' };
  var canEdit = function () { return role === 'owner' || role === 'admin'; };

  function call(act, args) {
    return OO.admin(act, args).then(function (r) {
      if (!r || !r.ok) { OO.toast(OO.errText(r), 'err'); return null; }
      return r;
    });
  }
  function more(label, fn) { return h('button', { class: 'btn ghost small', onclick: fn }, label); }
  function name(u) { return (u.first_name || '—') + (u.username ? ' @' + u.username : ''); }

  function mount(el, r) { root = el; role = r; render(); }

  function render() {
    OO.clear(root);
    root.appendChild(h('div', { class: 'view-head' }, h('h1', {}, OO.t('n_admin')), h('p', { class: 'muted' }, role)));
    var tabs = h('div', { class: 'a-tabs' });
    (TABS[role] || TABS.moderator).forEach(function (k) {
      var key = k === 'admins_view' ? 'admins' : k;
      tabs.appendChild(h('button', { class: 'a-tab' + (sub === key ? ' on' : ''), onclick: function () { sub = key; render(); } }, OO.t(NAME[k])));
    });
    root.appendChild(tabs);
    body = h('div', {}); root.appendChild(body);
    ({ stats: stats, users: users, wishes: wishes, ads: ads, settings: settings, words: words, admins: admins, bc: bc, logs: logs }[sub] || stats)();
  }

  // ---------------- statistika
  function stats() {
    call('stats').then(function (r) {
      if (!r) return;
      var items = [['users', 'a_total_users'], ['users_today', 'a_today'], ['active_24h', 'a_active24'], ['active_7d', 'a_active7'],
        ['wishes_real', 'a_wishes_real'], ['wishes_seed', 'a_wishes_seed'], ['wishes_hidden', 'a_hidden'], ['reported', 'a_reported'],
        ['likes', 'a_likes'], ['gen_story', 'a_story'], ['gen_3d', 'a_3d'], ['referrals', 'a_refs'],
        ['points_total', 'a_points'], ['banned', 'a_banned'], ['blocked', 'a_blocked'],
        ['ads_active', 'a_ads_active'], ['ad_views', 'a_ad_views_t'], ['ad_clicks', 'a_ad_clicks_t']];
      var g = h('div', { class: 'a-grid' });
      items.forEach(function (it) { g.appendChild(h('div', { class: 'a-stat' }, h('b', {}, r[it[0]]), h('span', {}, OO.t(it[1])))); });
      body.appendChild(g);
      var max = Math.max.apply(null, (r.daily || []).map(function (d) { return d.n; }).concat([1]));
      var bars = h('div', { class: 'bars' });
      (r.daily || []).forEach(function (d) {
        bars.appendChild(h('div', {}, h('span', {}, d.n || ''), h('i', { style: { height: Math.max(2, d.n / max * 78) + 'px' } }), h('span', {}, d.d.slice(8))));
      });
      body.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_daily')), bars));
      if ((r.top_referrers || []).length) {
        var c = h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_top')));
        r.top_referrers.forEach(function (u) { c.appendChild(h('div', { class: 'kv' }, h('span', {}, name(u)), h('b', {}, u.ref_count))); });
        body.appendChild(c);
      }
    });
  }

  // ---------------- foydalanuvchilar
  function users() {
    var q = h('input', { class: 'ainput', type: 'text', placeholder: OO.t('a_q') });
    var list = h('div', {}), off = 0, cur = '';
    function load(reset) {
      if (reset) { off = 0; OO.clear(list); cur = q.value.trim(); }
      call('users', { q: cur, off: off, lim: 20 }).then(function (r) {
        if (!r) return;
        if (!r.users.length && off === 0) list.appendChild(h('p', { class: 'muted center' }, OO.t('a_none')));
        r.users.forEach(function (u) { list.appendChild(userRow(u)); });
        off += r.users.length;
        var old = list.querySelector('.more'); if (old) old.remove();
        if (r.users.length === 20) list.appendChild(h('div', { class: 'more center' }, more(OO.t('a_load_more'), function () { load(false); })));
      });
    }
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') load(true); });
    body.appendChild(h('div', { class: 'a-bar' }, q, h('button', { class: 'btn primary small', onclick: function () { load(true); } }, OO.t('search'))));
    if (canEdit()) body.appendChild(h('div', { class: 'a-bar' }, h('button', { class: 'btn ghost small', onclick: csv }, OO.t('a_csv'))));
    body.appendChild(list);
    load(true);
  }

  function userRow(u) {
    return h('div', { class: 'a-row', onclick: function () { userSheet(u); } },
      h('div', { class: 'grow' },
        h('div', { class: 't' }, name(u), u.is_banned ? h('span', { class: 'badge red' }, 'ban') : null),
        h('div', { class: 's' }, 'ID ' + u.id + ' · ' + u.points + ' ball · ' + u.ref_count + ' do\'st')));
  }

  function userSheet(u) {
    var s = OO.sheet();
    s.el.appendChild(h('h2', { class: 'sheet-title' }, name(u)));
    [['ID', u.id], ['ball', u.points], [OO.t('p_story', { n: u.free_story_left }), ''], [OO.t('p_3d', { n: u.free_3d_left }), ''],
      [OO.t('a_refs'), u.ref_count], ['strikes', u.strikes], ['lang', u.lang], ['created', OO.fmtDate(u.created_at)], ['seen', OO.fmtDate(u.last_seen)]
    ].forEach(function (kv) { s.el.appendChild(h('div', { class: 'kv' }, h('span', {}, kv[0]), h('b', {}, kv[1]))); });
    if (canEdit()) {
      var amt = h('input', { class: 'ainput', type: 'text', inputmode: 'numeric', placeholder: OO.t('a_amount') });
      s.el.appendChild(h('div', { class: 'a-sec' }, OO.t('a_add_pts')));
      s.el.appendChild(h('div', { class: 'a-bar' }, amt, h('button', { class: 'btn primary small', onclick: function () {
        var d = parseInt(amt.value, 10); if (!d) return;
        call('points', { target: u.id, delta: d }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); s.close(); } });
      } }, OO.t('a_apply'))));
    }
    var hrs = h('input', { class: 'ainput', type: 'text', inputmode: 'numeric', placeholder: OO.t('a_ban_hours') });
    s.el.appendChild(h('div', { class: 'a-sec' }, OO.t('a_ban')));
    s.el.appendChild(h('div', { class: 'a-bar' }, hrs,
      h('button', { class: 'btn danger small', onclick: function () {
        call('ban', { target: u.id, on: true, hours: parseInt(hrs.value, 10) || null }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); s.close(); } });
      } }, OO.t('a_ban')),
      h('button', { class: 'btn ghost small', onclick: function () {
        call('ban', { target: u.id, on: false }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); s.close(); } });
      } }, OO.t('a_unban'))));
    if (canEdit()) s.el.appendChild(h('button', { class: 'btn ghost', style: { width: '100%', marginTop: '6px' }, onclick: function () {
      call('reset', { target: u.id }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); s.close(); } });
    } }, OO.t('a_reset')));
  }

  function csv() {
    var rows = [['id', 'first_name', 'username', 'points', 'free_story_left', 'free_3d_left', 'ref_count', 'referred_by', 'is_banned', 'strikes', 'lang', 'created_at', 'last_seen']], off = 0;
    function esc(v) { v = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    (function next() {
      call('users', { q: '', off: off, lim: 500 }).then(function (r) {
        if (!r) return;
        r.users.forEach(function (u) { rows.push(rows[0].map(function (k) { return u[k]; })); });
        off += r.users.length;
        if (r.users.length === 500) return next();
        var blob = new Blob(['﻿' + rows.map(function (x) { return x.map(esc).join(','); }).join('\n')], { type: 'text/csv' });
        OO.Studio.saveBlob(blob, 'orzular-osmoni-users.csv');
      });
    })();
  }

  // ---------------- istaklar
  function wishes() {
    var filter = 'all', list = h('div', {}), off = 0;
    var chips = h('div', { class: 'a-tabs' });
    ['all', 'real', 'reported', 'hidden', 'seed'].forEach(function (f) {
      var b = h('button', { class: 'a-tab' + (f === filter ? ' on' : ''), onclick: function () {
        filter = f; Array.prototype.forEach.call(chips.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); load(true);
      } }, OO.t('a_f_' + f));
      chips.appendChild(b);
    });
    function load(reset) {
      if (reset) { off = 0; OO.clear(list); }
      call('wishes', { filter: filter, off: off, lim: 20 }).then(function (r) {
        if (!r) return;
        if (!r.wishes.length && off === 0) list.appendChild(h('p', { class: 'muted center' }, OO.t('a_none')));
        r.wishes.forEach(function (w) { list.appendChild(wishRow(w)); });
        off += r.wishes.length;
        var old = list.querySelector('.more'); if (old) old.remove();
        if (r.wishes.length === 20) list.appendChild(h('div', { class: 'more center' }, more(OO.t('a_load_more'), function () { load(false); })));
      });
    }
    body.appendChild(chips);
    if (canEdit()) body.appendChild(seedForm(function () { load(true); }));
    body.appendChild(list);
    load(true);
  }

  function wishRow(w) {
    var row = h('div', { class: 'a-row', style: { alignItems: 'flex-start' } });
    var cat = OO.CATS[w.category] || OO.CATS.dream;
    var acts = h('div', { class: 'a-actions' });
    function act(label, a, cls) {
      acts.appendChild(h('button', { class: 'btn small ' + (cls || 'ghost'), onclick: function () {
        var go = function () { call('wish_set', { id: w.id, act: a }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); if (a === 'delete') row.remove(); else { w.is_hidden = a === 'hide'; } } }); };
        a === 'delete' ? OO.confirm(OO.t('a_confirm'), go) : go();
      } }, label));
    }
    act(w.is_hidden ? OO.t('a_show') : OO.t('a_hide'), w.is_hidden ? 'show' : 'hide');
    if (!w.is_seed && w.user_id) acts.appendChild(h('button', { class: 'btn small ghost', onclick: function () {
      var sh = OO.sheet();
      sh.el.appendChild(h('div', { class: 'w-text', style: { fontSize: '17px' } }, w.text));
      sh.el.appendChild(wishTools(w, function (removed) { if (removed) row.remove(); sh.close(); }));
    } }, OO.t('a_w_who')));
    act(OO.t('delete'), 'delete', 'danger');
    var who = w.is_seed ? OO.t('a_f_seed') : (w.first_name || '—') + (w.username ? ' @' + w.username : '') + ' · ' + w.user_id;
    row.appendChild(h('div', { class: 'grow' },
      h('div', { class: 's' }, cat.emoji + ' ' + OO.t(cat.k) + ' · ' + who,
        w.is_anonymous && !w.is_seed ? h('span', { class: 'badge' }, OO.t('anon')) : null,
        w.is_hidden ? h('span', { class: 'badge red' }, OO.t('a_hide')) : null,
        w.reports_count ? h('span', { class: 'badge gold' }, '⚑ ' + w.reports_count) : null,
        w.likes_count ? h('span', { class: 'badge' }, '♥ ' + w.likes_count) : null),
      h('div', { class: 'txt', style: { marginTop: '5px' } }, w.text),
      acts));
    return row;
  }

  function seedForm(done) {
    var t = h('textarea', { class: 'ainput', rows: 2, maxlength: 200, placeholder: OO.t('ph_wish'), style: { minHeight: '60px' } });
    var sel = h('select', { class: 'ainput', style: { width: 'auto' } });
    Object.keys(OO.CATS).forEach(function (k) { sel.appendChild(h('option', { value: k }, OO.CATS[k].emoji + ' ' + OO.t(OO.CATS[k].k))); });
    return h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_seed_add')), t,
      h('div', { class: 'a-bar', style: { marginTop: '8px', marginBottom: 0 } }, sel,
        h('button', { class: 'btn primary small', onclick: function () {
          if (t.value.trim().length < 3) return;
          call('seed_add', { text: t.value.trim(), cat: sel.value }).then(function (r) { if (r) { t.value = ''; OO.toast(OO.t('a_done'), 'ok'); done(); } });
        } }, OO.t('a_apply')),
        h('button', { class: 'btn danger small', onclick: function () {
          OO.confirm(OO.t('a_seed_clear') + '?', function () { call('seed_clear').then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); done(); } }); });
        } }, OO.t('a_seed_clear'))));
  }

  // ---------------- yulduz egasini topish / tilakni o'chirish / bloklash
  function copy(txt) {
    var done = function () { OO.toast(OO.t('copied'), 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  }

  function wishTools(w, onDone) {
    var wid = w.id, isSeed = !!(w.seed || w.is_seed), owner = null;
    var box = h('div', { class: 'card a-tools' }, h('div', { class: 'h3' }, OO.t('a_w_tools')));
    var info = h('div', {}), blockBox = h('div', {});
    var acts = h('div', { class: 'a-actions' });

    function loadOwner(cb) {
      if (owner) return cb(owner);
      call('wish_info', { id: wid }).then(function (r) {
        if (!r) return;
        owner = r.user || false;
        cb(owner);
      });
    }
    function showOwner(u) {
      OO.clear(info);
      if (isSeed) { info.appendChild(h('p', { class: 'muted small' }, OO.t('a_w_seed'))); return; }
      if (!u) { info.appendChild(h('p', { class: 'muted small' }, OO.t('a_w_gone'))); return; }
      var rows = [[OO.t('a_w_who'), (u.first_name || '—') + (u.username ? ' @' + u.username : '')], ['ID', u.id], [OO.t('a_w_wc'), u.wishes_count],
        ['ball', u.points], ['strikes', u.strikes], [OO.t('a_w_blocked'), u.is_banned ? (u.banned_until ? OO.fmtDate(u.banned_until) : '∞') : '—']];
      var c = h('div', { class: 'owner-box' });
      rows.forEach(function (kv) { c.appendChild(h('div', { class: 'kv' }, h('span', {}, kv[0]), h('b', {}, kv[1]))); });
      var bar = h('div', { class: 'a-actions', style: { marginTop: '8px' } },
        h('button', { class: 'btn small ghost', onclick: function () { copy(String(u.id)); } }, OO.icon('copy'), OO.t('a_w_copy_id')));
      if (u.username) bar.appendChild(h('button', { class: 'btn small ghost', onclick: function () {
        var tg = OO.tg(), url = 'https://t.me/' + u.username; if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
      } }, OO.icon('send'), OO.t('a_w_open')));
      c.appendChild(bar);
      info.appendChild(c);
    }

    function blockPanel(u) {
      OO.clear(blockBox);
      if (!u) { blockBox.appendChild(h('p', { class: 'muted small' }, isSeed ? OO.t('a_w_seed') : OO.t('a_w_gone'))); return; }
      if (u.is_admin) { blockBox.appendChild(h('p', { class: 'muted small' }, OO.t('a_w_is_admin'))); return; }
      var hours = 24, purge = true;
      var seg = h('div', { class: 'seg' });
      function paint() {
        OO.clear(seg);
        [[24, 'a_w_24'], [168, 'a_w_7d'], [0, 'a_w_perm']].forEach(function (x) {
          seg.appendChild(h('button', { class: hours === x[0] ? 'on' : '', onclick: function () { hours = x[0]; paint(); } }, OO.t(x[1])));
        });
      }
      paint();
      var tgl = h('button', { class: 'tgl on' });
      tgl.addEventListener('click', function () { purge = !purge; tgl.classList.toggle('on', purge); });
      blockBox.appendChild(h('div', { class: 'block-panel' }, seg,
        h('div', { class: 's-row' }, h('span', {}, OO.t('a_w_purge')), tgl),
        h('button', { class: 'btn danger big', style: { width: '100%' }, onclick: function () {
          OO.confirm((u.first_name || u.id) + ': ' + OO.t('a_w_block') + '?', function () {
            call('ban', { target: u.id, on: true, hours: hours || null, purge: purge }).then(function (r) {
              if (r) { OO.toast(OO.t('a_w_blocked_ok'), 'ok'); OO.haptic('ok'); onDone(purge); }
            });
          });
        } }, OO.t('a_w_block'))));
    }

    if (!isSeed) acts.appendChild(h('button', { class: 'btn small ghost', onclick: function () { loadOwner(showOwner); } }, OO.t('a_w_owner')));
    acts.appendChild(h('button', { class: 'btn small ghost', onclick: function () {
      call('wish_set', { id: wid, act: 'hide' }).then(function (r) { if (r) { OO.toast(OO.t('a_done'), 'ok'); onDone(false); } });
    } }, OO.t('a_w_hide')));
    acts.appendChild(h('button', { class: 'btn small danger', onclick: function () {
      OO.confirm(OO.t('a_w_del') + '?', function () {
        call('wish_set', { id: wid, act: 'delete' }).then(function (r) { if (r) { OO.toast(OO.t('a_w_deleted'), 'ok'); OO.haptic('ok'); onDone(true); } });
      });
    } }, OO.icon('x'), OO.t('a_w_del')));
    if (!isSeed) acts.appendChild(h('button', { class: 'btn small danger', onclick: function () {
      loadOwner(function (u) { showOwner(u); blockPanel(u); });
    } }, OO.t('a_w_block')));
    box.appendChild(acts); box.appendChild(info); box.appendChild(blockBox);
    return box;
  }

  // ---------------- reklamalar
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toLocalInput(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fromLocalInput(v) { if (!v) return null; var t = new Date(v).getTime(); return isFinite(t) ? Math.floor(t / 1000) : null; }

  // Rasmni siqib (720px, JPEG) data URL qiladi: bazaga sig'sin va tez yuklansin
  function compressImage(file, cb) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var max = 720, sc = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      var q = 0.8, d;
      do { d = c.toDataURL('image/jpeg', q); q -= 0.08; } while (d.length > 240000 && q > 0.3);
      URL.revokeObjectURL(url); cb(d);
    };
    img.onerror = function () { URL.revokeObjectURL(url); OO.toast(OO.t('ph_none'), 'err'); };
    img.src = url;
  }

  function adRow(a, reload) {
    var kindTxt = a.kind === 'splash' ? OO.t('a_ad_splash') : OO.t('a_ad_banner');
    var on = !!a.active, tgl = h('button', { class: 'tgl' + (on ? ' on' : '') });
    tgl.addEventListener('click', function (e) {
      e.stopPropagation(); on = !on; tgl.classList.toggle('on', on);
      call('ad_toggle', { id: a.id, on: on }).then(function (r) { if (!r) { on = !on; tgl.classList.toggle('on', on); } });
    });
    return h('div', { class: 'a-row', onclick: function () { adForm(a, reload); } },
      a.img ? h('img', { class: 'ad-thumb', src: OO.Ads.imgSrc(a.img), alt: '', loading: 'lazy' }) : null,
      h('div', { class: 'grow' },
        h('div', { class: 't' }, a.title || (a.text || '').slice(0, 40) || ('#' + a.id), h('span', { class: 'badge' + (a.kind === 'splash' ? ' gold' : '') }, kindTxt)),
        h('div', { class: 's' }, '👁 ' + a.views + ' · 👆 ' + a.clicks + (a.start_at ? ' · ⏰ ' + OO.fmtDate(a.start_at * 1000) : ''))),
      tgl);
  }

  function ads() {
    var list = h('div', {});
    function load() {
      call('ads_list').then(function (r) {
        if (!r) return; OO.clear(list);
        if (!r.ads.length) list.appendChild(h('p', { class: 'muted center' }, OO.t('a_ad_none')));
        r.ads.forEach(function (a) { list.appendChild(adRow(a, load)); });
      });
    }
    body.appendChild(h('div', { class: 'a-bar' }, h('button', { class: 'btn primary', style: { width: '100%' }, onclick: function () { adForm(null, load); } }, OO.icon('plus'), OO.t('a_ad_new'))));
    body.appendChild(h('p', { class: 'muted small', style: { margin: '0 2px 10px' } }, OO.t('a_ad_hint')));
    body.appendChild(list);
    load();
  }

  function adForm(a, reload) {
    var isNew = !a; a = a || { kind: 'banner', active: 1, repeat_min: 720, skip_sec: 3, weight: 1 };
    var st = {
      kind: a.kind, active: !!a.active, img_data: undefined, img_shown: a.img || '', imgChanged: false
    };
    var s = OO.sheet({ full: true });
    s.el.appendChild(h('h2', { class: 'sheet-title' }, isNew ? OO.t('a_ad_new') : OO.t('a_ad_edit')));
    var form = h('div', { class: 'form', style: { paddingBottom: '20px' } });
    function field(label, el) { return h('div', { class: 'field' }, h('div', { class: 'lbl' }, label), el); }
    function inp(v, ph, type) { return h('input', { type: type || 'text', value: v === undefined || v === null ? '' : v, placeholder: ph || '', class: 'ainput' }); }

    // tur
    var seg = h('div', { class: 'seg' }), skipField, repField;
    function paintSeg() {
      OO.clear(seg);
      [['banner', 'a_ad_banner'], ['splash', 'a_ad_splash']].forEach(function (x) {
        seg.appendChild(h('button', { class: st.kind === x[0] ? 'on' : '', onclick: function () {
          if (!isNew) return;
          st.kind = x[0]; paintSeg();
          if (skipField) skipField.style.display = st.kind === 'splash' ? '' : 'none';
          if (isNew) rep.value = st.kind === 'splash' ? 0 : 720;
        } }, OO.t(x[1])));
      });
    }
    var title = inp(a.title, '', 'text'), text = h('textarea', { class: 'ainput', rows: 4, maxlength: 700, style: { minHeight: '90px' } }, a.text || '');
    text.value = a.text || '';
    var linkU = inp(a.link_url), linkL = inp(a.link_label), btnL = inp(a.btn_label), btnU = inp(a.btn_url);
    var imgU = inp(a.img && a.img.charAt(0) !== '/' ? a.img : '');
    var rep = inp(a.repeat_min, '', 'number'), skip = inp(a.skip_sec, '', 'number'), wt = inp(a.weight, '', 'number');
    var d1 = inp(toLocalInput(a.start_at), '', 'datetime-local'), d2 = inp(toLocalInput(a.end_at), '', 'datetime-local');
    var prev = h('div', { class: 'ad-preview' });

    // rasm
    var imgBox = h('div', { class: 'ad-upload' });
    var file = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      compressImage(f, function (d) { st.img_data = d; st.img_shown = d; st.imgChanged = true; imgU.value = ''; paintImg(); });
    });
    function paintImg() {
      OO.clear(imgBox);
      if (st.img_shown) imgBox.appendChild(h('img', { src: st.img_shown.charAt(0) === '/' ? OO.Ads.imgSrc(st.img_shown) : st.img_shown, alt: '' }));
      imgBox.appendChild(h('div', { class: 'a-actions' },
        h('button', { class: 'btn small ghost', onclick: function () { file.click(); } }, OO.icon('img'), OO.t('a_ad_img_up')),
        st.img_shown || imgU.value ? h('button', { class: 'btn small danger', onclick: function () { st.img_data = ''; st.img_shown = ''; st.imgChanged = true; imgU.value = ''; paintImg(); } }, OO.t('a_ad_img_del')) : null));
    }
    imgU.addEventListener('input', function () { if (imgU.value.trim()) { st.img_data = ''; st.imgChanged = true; st.img_shown = imgU.value.trim(); } });

    function collect() {
      var o = {
        id: a.id, kind: st.kind, title: title.value, text: text.value, link_url: linkU.value, link_label: linkL.value,
        btn_label: btnL.value, btn_url: btnU.value, active: st.active, repeat_min: parseInt(rep.value, 10) || 0,
        skip_sec: parseInt(skip.value, 10) || 0, weight: parseInt(wt.value, 10) || 1,
        start_at: fromLocalInput(d1.value), end_at: fromLocalInput(d2.value), img_url: imgU.value.trim()
      };
      if (st.imgChanged) o.img_data = st.img_data === undefined ? '' : st.img_data;
      return o;
    }
    function previewAd() {
      var o = collect(), src = st.img_shown;
      return { id: 0, kind: o.kind, text: o.text.trim(), img: src ? (src.charAt(0) === '/' ? src : 'x') : '', preSrc: src && src.charAt(0) !== '/' ? src : '',
        link: o.link_url.trim(), link_label: o.link_label.trim(), btn: o.btn_label.trim(), btn_url: o.btn_url.trim(), skip_sec: o.skip_sec };
    }
    function paintPreview() { OO.clear(prev); prev.appendChild(OO.Ads.card(previewAd(), { preview: true })); }

    var tgl = h('button', { class: 'tgl' + (st.active ? ' on' : '') });
    tgl.addEventListener('click', function () { st.active = !st.active; tgl.classList.toggle('on', st.active); });

    paintSeg(); paintImg();
    skipField = field(OO.t('a_ad_skip'), skip); skipField.style.display = st.kind === 'splash' ? '' : 'none';
    repField = field(OO.t('a_ad_repeat'), rep);
    [field(OO.t('a_ad_kind'), seg), field(OO.t('a_ad_title'), title), field(OO.t('a_ad_img'), imgBox), file, field(OO.t('a_ad_img_url'), imgU),
      field(OO.t('a_ad_text'), text), field(OO.t('a_ad_link'), linkU), field(OO.t('a_ad_link_label'), linkL),
      field(OO.t('a_ad_btn_label'), btnL), field(OO.t('a_ad_btn_url'), btnU),
      h('div', { class: 's-row' }, h('span', {}, OO.t('a_ad_on')), tgl),
      repField, skipField, field(OO.t('a_ad_weight'), wt), field(OO.t('a_ad_start'), d1), field(OO.t('a_ad_end'), d2),
      h('button', { class: 'btn ghost', onclick: paintPreview }, OO.t('a_ad_preview')), prev
    ].forEach(function (el) { form.appendChild(el); });
    s.el.appendChild(form);

    var save = h('button', { class: 'btn primary big', style: { width: '100%' }, onclick: function () {
      var o = collect();
      if (!o.text.trim() && !st.img_shown && !o.img_url && !o.btn_label.trim()) { OO.toast(OO.t('a_ad_need'), 'err'); return; }
      save.disabled = true;
      call('ad_save', o).then(function (r) {
        save.disabled = false;
        if (r) { OO.toast(OO.t('a_saved'), 'ok'); s.close(); reload(); }
      });
    } }, OO.t('save_btn'));
    var bar = h('div', { class: 'sticky-action' }, save);
    if (!isNew) bar.appendChild(h('button', { class: 'btn danger', style: { width: '100%', marginTop: '8px' }, onclick: function () {
      OO.confirm(OO.t('a_confirm'), function () { call('ad_del', { id: a.id }).then(function (r) { if (r) { s.close(); reload(); } }); });
    } }, OO.t('delete')));
    s.el.appendChild(bar);
    paintPreview();
  }

  // ---------------- sozlamalar
  function settings() {
    call('settings_get').then(function (r) {
      if (!r) return;
      var S = r.settings, inputs = {}, tpl = Object.assign({ neon: true, hand: true, boy: true, girl_red: true, girl_gold: true }, S.templates_enabled || {});
      function numRow(k) {
        var i = h('input', { type: 'number', value: S[k], inputmode: 'numeric' }); inputs[k] = { el: i, bool: false };
        return h('div', { class: 's-row' }, h('span', {}, OO.t('k_' + k)), i);
      }
      function boolRow(k) {
        var on = !!S[k], t = h('button', { class: 'tgl' + (on ? ' on' : '') }); inputs[k] = { get: function () { return on; }, bool: true };
        t.addEventListener('click', function () { on = !on; t.classList.toggle('on', on); });
        return h('div', { class: 's-row' }, h('span', {}, OO.t('k_' + k)), t);
      }
      function group(title, rows) { var c = h('div', { class: 'card' }, h('div', { class: 'h3' }, title)); rows.forEach(function (x) { c.appendChild(x); }); return c; }
      body.appendChild(group(OO.t('a_s_points'), ['referral_points', 'cost', 'free_story', 'free_3d', 'start_points'].map(numRow)));
      body.appendChild(group(OO.t('a_s_sky'), [numRow('sky_max'), numRow('sky_rotate_sec'), numRow('meteor_every_sec'), numRow('seed_threshold'), boolRow('seeds_enabled')]));
      body.appendChild(group(OO.t('a_s_wish'), ['wish_cooldown_sec', 'wish_max_len', 'wish_daily_limit', 'auto_ban_strikes', 'auto_hide_reports', 'show_counter_min'].map(numRow)));
      var tc = h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_templates')));
      Object.keys(tpl).forEach(function (id) {
        var t = h('button', { class: 'tgl' + (tpl[id] ? ' on' : '') });
        t.addEventListener('click', function () { tpl[id] = !tpl[id]; t.classList.toggle('on', tpl[id]); });
        tc.appendChild(h('div', { class: 's-row' }, h('span', {}, OO.t('m_' + id)), t));
      });
      body.appendChild(tc);
      body.appendChild(group(OO.t('a_s_misc'), [boolRow('maintenance')]));
      if (!canEdit()) return;
      body.appendChild(h('button', { class: 'btn primary big', onclick: function () {
        var out = {};
        Object.keys(inputs).forEach(function (k) { var x = inputs[k]; out[k] = x.bool ? x.get() : (parseInt(x.el.value, 10) || 0); });
        out.templates_enabled = tpl;
        call('settings_set', { settings: out }).then(function (r) { if (r) OO.toast(OO.t('a_saved'), 'ok'); });
      } }, OO.t('save_btn')));
    });
  }

  // ---------------- so'zlar
  function words() {
    var chips = h('div', { class: 'chips' });
    var inp = h('input', { class: 'ainput', type: 'text', placeholder: 'kanal, guruh, ...' });
    var kind = h('select', { class: 'ainput', style: { width: 'auto' } }, h('option', { value: 'stem' }, OO.t('a_w_stem')), h('option', { value: 'exact' }, OO.t('a_w_exact')));
    function load() {
      call('words_get').then(function (r) {
        if (!r) return; OO.clear(chips);
        r.words.sort(function (a, b) { return a.w < b.w ? -1 : 1; }).forEach(function (w) {
          chips.appendChild(h('span', { class: 'wchip' + (w.k === 'exact' ? ' exact' : '') }, w.w,
            canEdit() ? h('button', { onclick: function () { call('word_del', { word: w.w }).then(function (x) { if (x) load(); }); } }, OO.icon('x')) : null));
        });
      });
    }
    body.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_words_add')),
      h('div', { class: 'a-bar' }, inp, kind, h('button', { class: 'btn primary small', onclick: function () {
        if (!inp.value.trim()) return;
        call('word_add', { word: inp.value, kind: kind.value }).then(function (r) { if (r) { inp.value = ''; load(); } });
      } }, OO.icon('plus')))));
    body.appendChild(h('div', { class: 'card' }, chips));
    load();
  }

  // ---------------- adminlar
  function admins() {
    var list = h('div', {});
    function load() {
      call('admins_list').then(function (r) {
        if (!r) return; OO.clear(list);
        r.admins.forEach(function (a) {
          var row = h('div', { class: 'a-row' }, h('div', { class: 'grow' },
            h('div', { class: 't' }, (a.first_name || '—') + (a.username ? ' @' + a.username : '')),
            h('div', { class: 's' }, 'ID ' + a.user_id + ' · ' + a.role)));
          if (role === 'owner' && a.role !== 'owner') row.appendChild(h('button', { class: 'btn danger small', onclick: function () {
            OO.confirm(OO.t('a_confirm'), function () { call('admin_del', { target: a.user_id }).then(function (x) { if (x) load(); }); });
          } }, OO.icon('x')));
          list.appendChild(row);
        });
      });
    }
    if (role === 'owner') {
      var id = h('input', { class: 'ainput', type: 'text', inputmode: 'numeric', placeholder: OO.t('a_admin_id') });
      var rs = h('select', { class: 'ainput', style: { width: 'auto' } }, h('option', { value: 'admin' }, OO.t('a_admin')), h('option', { value: 'moderator' }, OO.t('a_moderator')));
      body.appendChild(h('div', { class: 'card' }, h('div', { class: 'h3' }, OO.t('a_add_admin')),
        h('div', { class: 'a-bar' }, id, rs, h('button', { class: 'btn primary small', onclick: function () {
          var t = parseInt(id.value, 10); if (!t) return;
          call('admin_set', { target: t, role: rs.value }).then(function (r) { if (r) { id.value = ''; load(); } });
        } }, OO.icon('plus')))));
    }
    body.appendChild(list);
    load();
  }

  // ---------------- xabar yuborish
  function bc() {
    var t = h('textarea', { class: 'ainput', rows: 5, maxlength: 3000, placeholder: OO.t('a_bc_text'), style: { minHeight: '120px' } });
    var bar = h('i', {}), prog = h('p', { class: 'muted center' }, ''), btn;
    function run() {
      var text = t.value.trim(); if (!text) return;
      btn.disabled = true; var after = 0, sent = 0, done = 0, total = 0;
      (function next() {
        call('broadcast_ids', { after: after, lim: 25 }).then(function (r) {
          if (!r || !r.ids.length) { btn.disabled = false; OO.toast(OO.t('a_done'), 'ok'); return; }
          total = r.total;
          return OO.api('broadcast', { ids: r.ids, text: text }).then(function (x) {
            if (!x.ok) { OO.toast(OO.errText(x), 'err'); btn.disabled = false; return; }
            sent += x.sent; done += r.ids.length; after = r.ids[r.ids.length - 1];
            bar.style.width = Math.min(100, done / Math.max(total, 1) * 100) + '%';
            prog.textContent = OO.t('a_bc_progress', { s: sent, t: total });
            setTimeout(next, 1100);
          });
        });
      })();
    }
    btn = h('button', { class: 'btn primary big', onclick: function () { OO.confirm(OO.t('a_confirm'), run); } }, OO.icon('send'), OO.t('a_bc_send'));
    body.appendChild(h('div', { class: 'card' }, t, h('div', { class: 'progress' }, bar), prog, btn));
  }

  // ---------------- jurnallar
  function logs() {
    function section(title, act, rowFn) {
      var list = h('div', {}), off = 0;
      function load() {
        call(act, { off: off }).then(function (r) {
          if (!r) return;
          r.items.forEach(function (i) { list.appendChild(rowFn(i)); });
          off += r.items.length;
          var old = list.querySelector('.more'); if (old) old.remove();
          if (r.items.length >= 30) list.appendChild(h('div', { class: 'more center' }, more(OO.t('a_load_more'), load)));
        });
      }
      body.appendChild(h('div', { class: 'a-sec' }, title)); body.appendChild(list); load();
    }
    section(OO.t('a_blocked_log'), 'blocked', function (i) {
      return h('div', { class: 'a-row' }, h('div', { class: 'grow' },
        h('div', { class: 't' }, (i.first_name || '—') + (i.username ? ' @' + i.username : '') + ' · ' + i.user_id),
        h('div', { class: 'txt' }, i.text),
        h('div', { class: 's' }, i.reason + ' · ' + OO.fmtDate(i.created_at))));
    });
    if (canEdit()) section(OO.t('a_audit'), 'audit', function (i) {
      return h('div', { class: 'a-row' }, h('div', { class: 'grow' },
        h('div', { class: 't' }, i.action + (i.target ? ' → ' + i.target : '')),
        h('div', { class: 's' }, (i.first_name || i.admin_id) + ' · ' + OO.fmtDate(i.created_at))));
    });
  }

  return { mount: mount, wishTools: wishTools };
})();
