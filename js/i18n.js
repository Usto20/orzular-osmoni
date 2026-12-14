/* Orzular Osmoni - tillar. Matnlar o'zbek LOTIN yozuvida yoziladi,
   Kirill varianti shu fayldagi lat2cyr() orqali avtomatik hosil bo'ladi.
   Lotin harflari o'zgarmasligi kerak bo'lgan joyni \u0001...\u0002 bilan o'rang. */
window.OO = window.OO || {};
(function (OO) {
  'use strict';

  var APOS = /[‘’ʻʼ`´]/g;

  function lat2cyr(s) {
    s = String(s).replace(APOS, "'");
    var out = '', i = 0, n = s.length;
    var V = 'aeiouAEIOU';
    var M = { a:'а', b:'б', d:'д', f:'ф', g:'г', h:'ҳ', i:'и', j:'ж', k:'к', l:'л', m:'м', n:'н', o:'о', p:'п', q:'қ',
              r:'р', s:'с', t:'т', u:'у', v:'в', x:'х', y:'й', z:'з', c:'ц', w:'в', e:'е' };
    function up(ch) { return ch.toUpperCase(); }
    function isUp(ch) { return ch !== ch.toLowerCase(); }
    function put(lowerCyr, upper) { out += upper ? up(lowerCyr) : lowerCyr; }
    while (i < n) {
      var c = s.charAt(i), lc = c.toLowerCase(), nx = s.charAt(i + 1), ln = nx.toLowerCase();
      if (c === '\u0001') { var j = s.indexOf('\u0002', i); out += s.slice(i + 1, j < 0 ? n : j); i = j < 0 ? n : j + 1; continue; }
      if (c === '{') { var j2 = s.indexOf('}', i); out += s.slice(i, j2 < 0 ? n : j2 + 1); i = j2 < 0 ? n : j2 + 1; continue; }
      if (c === '<') { var j3 = s.indexOf('>', i); out += s.slice(i, j3 < 0 ? n : j3 + 1); i = j3 < 0 ? n : j3 + 1; continue; }
      if (!/[a-z]/i.test(c)) {
        if (c === "'") {
          var pv = out.slice(-1);
          if ('аеиоуэюяАЕИОУЭЮЯ'.indexOf(pv) >= 0) out += 'ъ'; // ma'no
        } else out += c;
        i++; continue;
      }
      // o' g'
      if ((lc === 'o' || lc === 'g') && nx === "'") { put(lc === 'o' ? 'ў' : 'ғ', isUp(c)); i += 2; continue; }
      var pair = lc + ln;
      if (pair === 'sh') { put('ш', isUp(c)); i += 2; continue; }
      if (pair === 'ch') { put('ч', isUp(c)); i += 2; continue; }
      if (lc === 'y' && s.charAt(i + 2) !== "'") {
        if (ln === 'o') { put('ё', isUp(c)); i += 2; continue; }
        if (ln === 'u') { put('ю', isUp(c)); i += 2; continue; }
        if (ln === 'a') { put('я', isUp(c)); i += 2; continue; }
        if (ln === 'e') { put('е', isUp(c)); i += 2; continue; }
      } else if (lc === 'y' && s.charAt(i + 2) === "'" && (ln === 'o')) {
        put('й', isUp(c)); i++; continue;
      }
      if (lc === 'e') {
        var prev = i === 0 ? ' ' : s.charAt(i - 1);
        put(/[a-z']/i.test(prev) ? 'е' : 'э', isUp(c)); i++; continue;
      }
      put(M[lc] || lc, isUp(c)); i++;
    }
    return out;
  }
  OO.lat2cyr = lat2cyr;

  // Kategoriyalar
  OO.CATS = {
    dream:  { color: '#ffd86b', emoji: '✨', k: 'c_dream' },
    love:   { color: '#ff6fa8', emoji: '💖', k: 'c_love' },
    secret: { color: '#a99bff', emoji: '🤫', k: 'c_secret' },
    motiv:  { color: '#4fe3c1', emoji: '🔥', k: 'c_motiv' }
  };

  var S = {
    app: 'Orzular Osmoni',
    loading: 'Osmon yuklanmoqda...',
    choose_lang: 'Tilni tanlang',
    lang_lat: "O'zbekcha (Lotin)", lang_cyr: '\u0001Ўзбекча (Кирил)\u0002',
    tg_only: 'Bu ilova Telegram ichida ishlaydi. Botimiz orqali oching.',
    n_sky: 'Osmon', n_studio: '\u00013D\u0002 Studio', n_pts: 'Ballar', n_admin: 'Admin',
    hint: 'Yulduzni bosing, tilak ochiladi',
    write: 'Istak yozish',
    counter: '{n} ta orzu osmonda',
    anon: 'Anonim',
    c_dream: 'Orzu', c_love: 'Muhabbat', c_secret: 'Sir', c_motiv: 'Motivatsiya',
    like: 'Yoqdi', report: 'Shikoyat', story: 'Story rasm', close: 'Yopish',
    reported: 'Shikoyat qabul qilindi', mine: 'Sizning yulduzingiz',
    ph_wish: 'Orzuingizni yozing...',
    anon_toggle: 'Anonim yozish',
    anon_hint: 'Ism va rasmingiz ko\'rinmaydi',
    send: 'Yulduzga aylantirish',
    rules: 'Reklama, havola, @ belgisi va telefon raqam yozish mumkin emas.',
    w_at: '@ belgisi yozish mumkin emas',
    w_link: 'Havola yozish mumkin emas',
    w_phone: 'Telefon raqam yozish mumkin emas',
    w_word: 'Reklama va undov so\'zlar mumkin emas',
    strike: 'Ogohlantirish {n}/{m}. Takrorlansa vaqtincha bloklanasiz.',
    sent_ok: 'Istagingiz osmonga uchdi',
    e_cooldown: 'Biroz kuting va yana yozing',
    e_daily_limit: 'Bugungi istak limiti tugadi',
    e_too_short: 'Istak juda qisqa',
    e_too_long: 'Istak juda uzun',
    e_no_balance: 'Ball yetarli emas. Do\'stlarni taklif qiling',
    e_rate: 'Juda tez. Sekinroq',
    e_auth: 'Kirish xatosi. Ilovani qayta oching',
    e_server: 'Server xatosi. Keyinroq urinib ko\'ring',
    e_network: 'Internet bilan muammo',
    e_forbidden: 'Ruxsat yo\'q',
    e_generic: 'Xatolik yuz berdi',
    banned: 'Siz vaqtincha bloklangansiz',
    banned_until: 'Blok tugashi: {d}',
    banned_perm: 'Siz bloklangansiz',
    maint: 'Osmonda ta\'mirlash ishlari ketmoqda. Birozdan keyin qaytib keling.',
    st_title: '\u00013D\u0002 Studio',
    st_sub: 'Shablonni tanlang, ism va rasmingizni joylang',
    m_neon: '\u00013D\u0002 Neon ID karta', m_hand: 'Qo\'ldagi \u00013D\u0002 shisha', m_boy: 'Yigitlar',
    m_girl_red: 'Qizlar: Qizil-Kumush', m_girl_gold: 'Qizlar: Oltin-Jigarrang',
    d_neon: 'Qizil neon akril karta', d_hand: 'Qo\'lda turgan shisha karta', d_boy: 'Ko\'zoynakli yigit va havodagi karta',
    d_girl_red: 'Qizil fonda qiz va karta', d_girl_gold: 'Jigarrang fonda qiz va karta',
    use_tpl: 'Shu shablon', example: 'Namuna', original: 'Shablon',
    f_photo: 'Profil rasm', f_upload: 'Galereyadan', f_tg: 'Telegram rasmim',
    f_name: 'Ism', f_user: 'Foydalanuvchi nomi', f_stats: 'Raqamlar', f_bio: 'Status', f_color: 'Rang',
    s_posts: 'Postlar', s_followers: 'Obunachilar', s_following: 'Obunalar',
    ph_name: 'Ismingiz', ph_user: 'username', ph_bio: 'O\'zingiz haqingizda qisqa yozing',
    make: 'Rasm yaratish', free_left: '{n} ta bepul', cost_pts: '{n} ball',
    res_title: 'Rasm tayyor', save: 'Yuklab olish', share: 'Ulashish', again: 'Yana yaratish',
    hold: 'Saqlash uchun rasmni uzoq bosib turing',
    saved: 'Saqlandi',
    ph_none: 'Rasm yuklab bo\'lmadi',
    back: 'Orqaga',
    p_title: 'Ballarim', p_have: 'ball', p_free: 'Bepul imkoniyatlar',
    p_3d_l: '\u00013D\u0002 rasm',
    p_story: 'Story rasm: {n} ta', p_3d: '\u00013D\u0002 rasm: {n} ta',
    p_rule: 'Har bir do\'st uchun +{r} ball. {c} ball = 1 ta yangi rasm.',
    p_link: 'Sizning havolangiz', copy: 'Nusxa olish', copied: 'Nusxa olindi',
    invite: 'Do\'stlarni taklif qilish', friends: 'Taklif qilinganlar: {n}',
    lang_title: 'Til', share_text: 'Orzularingni yulduzga yoz va \u00013D\u0002 karta yasa!',
    spent_pts: '-{n} ball', refunded: 'Ball qaytarildi',
    ok: 'Yaxshi', cancel: 'Bekor qilish', save_btn: 'Saqlash', delete: 'O\'chirish', search: 'Qidirish',
    // admin
    a_stats: 'Statistika', a_users: 'Foydalanuvchilar', a_wishes: 'Istaklar', a_settings: 'Sozlamalar',
    a_words: 'So\'zlar', a_admins: 'Adminlar', a_bc: 'Xabar', a_logs: 'Jurnal',
    a_total_users: 'Foydalanuvchilar', a_today: 'Bugun yangi', a_active24: 'Faol (24 soat)', a_active7: 'Faol (7 kun)',
    a_wishes_real: 'Haqiqiy istaklar', a_wishes_seed: 'Namuna istaklar', a_hidden: 'Yashirin', a_reported: 'Shikoyatli',
    a_likes: 'Yoqtirishlar', a_story: 'Story rasmlar', a_3d: '\u00013D\u0002 rasmlar', a_refs: 'Takliflar',
    a_points: 'Ballar (jami)', a_banned: 'Bloklangan', a_blocked: 'Bloklangan urinishlar', a_top: 'Eng ko\'p taklif qilganlar',
    a_daily: 'Kunlik yangi foydalanuvchilar',
    a_q: 'Ism, ID yoki username', a_none: 'Hech narsa topilmadi',
    a_add_pts: 'Ball qo\'shish / ayirish', a_amount: 'Miqdor (masalan 10 yoki -5)', a_apply: 'Qo\'llash',
    a_ban: 'Bloklash', a_unban: 'Blokdan chiqarish', a_ban_hours: 'Soat (bo\'sh = doimiy)',
    a_reset: 'Limitlarni tiklash', a_csv: 'CSV yuklab olish',
    a_f_all: 'Hammasi', a_f_real: 'Haqiqiy', a_f_reported: 'Shikoyatli', a_f_hidden: 'Yashirin', a_f_seed: 'Namuna',
    a_hide: 'Yashirish', a_show: 'Ko\'rsatish', a_seed_add: 'Namuna istak qo\'shish', a_seed_clear: 'Hamma namunalarni o\'chirish',
    a_confirm: 'Aniqmi?', a_done: 'Bajarildi',
    a_s_points: 'Ball sozlamalari', a_s_sky: 'Osmon sozlamalari', a_s_wish: 'Istak qoidalari', a_s_misc: 'Boshqa',
    k_referral_points: 'Do\'st uchun ball', k_cost: 'Bitta rasm narxi (ball)', k_free_story: 'Bepul Story soni', k_free_3d: 'Bepul \u00013D\u0002 soni',
    k_start_points: 'Boshlang\'ich ball', k_sky_max: 'Osmondagi yulduzlar soni', k_sky_rotate_sec: 'Almashish vaqti (soniya)',
    k_meteor_every_sec: 'Meteor oralig\'i (soniya)', k_seed_threshold: 'Namunalar yo\'qolish chegarasi (istak soni)',
    k_seeds_enabled: 'Namuna istaklar yoqilgan', k_maintenance: 'Ta\'mirlash rejimi',
    k_wish_cooldown_sec: 'Istaklar orasidagi pauza (soniya)', k_wish_max_len: 'Istak uzunligi (belgi)', k_wish_daily_limit: 'Kunlik istak limiti',
    k_auto_ban_strikes: 'Avto-blok ogohlantirish soni', k_auto_hide_reports: 'Avto-yashirish shikoyat soni', k_show_counter_min: 'Hisoblagich ko\'rinishi (kamida)',
    a_templates: 'Shablonlar (yoqish / o\'chirish)',
    a_words_add: 'Taqiqlangan so\'z qo\'shish', a_w_exact: 'Aynan shu so\'z', a_w_stem: 'So\'z boshi',
    a_admin_id: 'Telegram ID', a_role: 'Rol', a_owner: 'Egasi', a_admin: 'Admin', a_moderator: 'Moderator',
    a_add_admin: 'Admin qo\'shish', a_bc_text: 'Hamma foydalanuvchilarga xabar', a_bc_send: 'Yuborish', a_bc_progress: 'Yuborildi: {s} / {t}',
    a_audit: 'Admin harakatlari', a_blocked_log: 'Reklama urinishlari',
    a_saved: 'Saqlandi', a_load_more: 'Yana',
    // reklama
    ad: 'Reklama', ad_skip: 'O\'tkazib yuborish', ad_skip_in: 'O\'tkazib yuborish ({n})', ad_open: 'Ochish',
    e_bad_ad: 'Reklama ma\'lumoti noto\'g\'ri. Havola \u0001https://\u0002 bilan boshlansin, tugma matni bo\'lsa havolasi ham kerak',
    a_ads: 'Reklama', a_ad_new: 'Yangi reklama', a_ad_edit: 'Reklamani tahrirlash',
    a_ad_kind: 'Turi', a_ad_banner: 'Banner (ekran o\'rtasida)', a_ad_splash: 'Majburiy (kirganda)',
    a_ad_title: 'Nomi (faqat siz ko\'rasiz)', a_ad_text: 'Matn', a_ad_img: 'Rasm', a_ad_img_up: 'Rasm yuklash', a_ad_img_del: 'Rasmni olib tashlash',
    a_ad_img_url: 'Yoki rasm havolasi (\u0001https://...\u0002)', a_ad_link: 'Matn ostidagi havola (\u0001https://...\u0002)', a_ad_link_label: 'Havola matni (ixtiyoriy)',
    a_ad_btn_label: 'Tugma matni', a_ad_btn_url: 'Tugma havolasi (\u0001https://...\u0002)', a_ad_on: 'Yoqilgan', a_ad_off: 'O\'chirilgan',
    a_ad_start: 'Boshlanish (ixtiyoriy)', a_ad_end: 'Tugash (ixtiyoriy)', a_ad_repeat: 'Qayta ko\'rsatish oralig\'i (daqiqa, 0 = har safar)',
    a_ad_skip: 'O\'tkazish tugmasi paydo bo\'lishi (soniya)', a_ad_weight: 'Ahamiyati (1-100)', a_ad_preview: 'Ko\'rinishi',
    a_ad_views: 'ko\'rildi', a_ad_clicks: 'bosildi', a_ad_none: 'Hozircha reklama yo\'q', a_ad_need: 'Kamida rasm, matn yoki tugma kerak',
    a_ad_hint: 'Rasm, matn, havola va tugmaning hammasi ixtiyoriy. Xohlaganini ishlating.',
    a_ads_active: 'Faol reklama', a_ad_views_t: 'Reklama ko\'rishlar', a_ad_clicks_t: 'Reklama bosishlar',
    // yulduz egasi (admin)
    a_w_tools: 'Admin amallari', a_w_owner: 'Yulduz egasini ko\'rish', a_w_del: 'Tilakni o\'chirish', a_w_block: 'Egasini bloklash',
    a_w_hide: 'Yashirish', a_w_who: 'Egasi', a_w_seed: 'Bu namuna istak, egasi yo\'q', a_w_gone: 'Egasi topilmadi (akkaunt o\'chgan)',
    a_w_purge: 'Uning barcha istaklarini ham o\'chirish', a_w_24: '24 soat', a_w_7d: '7 kun', a_w_perm: 'Doimiy',
    a_w_open: 'Telegramda ochish', a_w_copy_id: 'ID nusxalash', a_w_wc: 'Istaklari', a_w_blocked: 'Bloklangan', a_w_is_admin: 'Bu admin, bloklab bo\'lmaydi',
    a_w_deleted: 'Tilak o\'chirildi', a_w_blocked_ok: 'Foydalanuvchi bloklandi'
  };

  var cache = { lat: S, cyr: {} };
  OO.lang = 'lat';
  OO.setLang = function (l) {
    OO.lang = (l === 'cyr') ? 'cyr' : 'lat';
    try { localStorage.setItem('oo_lang', OO.lang); } catch (e) {}
    document.documentElement.lang = 'uz';
    document.title = OO.t('app');
  };
  OO.t = function (k, p) {
    var v = S[k];
    if (v === undefined) return k;
    if (OO.lang === 'cyr') {
      if (cache.cyr[k] === undefined) cache.cyr[k] = lat2cyr(v);
      v = cache.cyr[k];
    } else {
      v = v.replace(/[\u0001\u0002]/g, '');
    }
    if (p) v = v.replace(/\{(\w+)\}/g, function (m, key) { return p[key] !== undefined ? p[key] : m; });
    return v;
  };
  // Ixtiyoriy lotin matnni (masalan namuna istaklar) tilga moslash
  OO.tx = function (txt) { return OO.lang === 'cyr' ? lat2cyr(txt) : txt; };
  OO.loadLang = function () { try { return localStorage.getItem('oo_lang'); } catch (e) { return null; } };
})(window.OO);
