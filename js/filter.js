/* Orzular Osmoni - reklama filtri.
   BIR XIL KOD: brauzerda (ogohlantirish uchun) va Worker'da (majburiy tekshiruv).
   Worker faylini yig'ishda bu fayl ichiga joylanadi (tools/build_worker.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OOFilter = factory();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  // Kirill -> lotin (o'zbek/tojik harflari bilan)
  var CYR = {
    'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l',
    'м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'s','ч':'ch','ш':'sh',
    'щ':'sh','ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':'o','қ':'q','ғ':'g','ҳ':'h','ҷ':'j','ӣ':'i',
    'ӯ':'o','ҳ':'h','ә':'a','і':'i','ї':'i','є':'e'
  };
  // Kirillga o'xshash lotin/yunon harflari (aralash yozib aldash)
  var LOOK = { 'ο':'o','α':'a','ε':'e','ı':'i','ɡ':'g','ʀ':'r','ѕ':'s','һ':'h','ԁ':'d','ԛ':'q','ԝ':'w' };
  var LEET = { '0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g' };

  function translit(s) {
    s = String(s || '');
    try { s = s.normalize('NFC'); } catch (e) {}
    s = s.toLowerCase().replace(/[\u2018\u2019\u02bb\u02bc\u02b9`\u00b4'\u2032]/g, '');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      out += (CYR[c] !== undefined) ? CYR[c] : (LOOK[c] !== undefined ? LOOK[c] : c);
    }
    try { out = out.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return out;
  }

  function collapse(s) { return s.replace(/([a-z])\1+/g, '$1').replace(/x/g, 'h'); }

  function normWord(w) { return collapse(translit(w).replace(/[^a-z]/g, '')); }

  // Matnni "toza so'z"lar ro'yxatiga aylantirish
  function tokens(text) {
    var t = translit(text);
    var raw = t.split(/[^a-z0-9]+/);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var tok = raw[i];
      if (!tok) continue;
      if (/^[0-9]+$/.test(tok)) continue;            // sof raqam: so'z emas
      if (/[0-9]/.test(tok)) {                        // aralash: leet (k4n4l)
        tok = tok.replace(/[0-9]/g, function (d) { return LEET[d] || ''; });
      }
      tok = collapse(tok);
      if (tok) out.push(tok);
    }
    return out;
  }

  function prepWords(list) {
    var out = [];
    (list || []).forEach(function (it) {
      var w = normWord(typeof it === 'string' ? it : it.w);
      if (!w) return;
      out.push({ w: w, exact: (typeof it !== 'string' && it.k === 'exact') });
    });
    return out;
  }

  function hit(tok, words) {
    for (var i = 0; i < words.length; i++) {
      var b = words[i];
      if (b.exact ? tok === b.w : tok.indexOf(b.w) === 0) return b.w;
    }
    return null;
  }

  var URL_RE = /(https?:|ftp:|www\.|t\.me|telegram\.me|tg:\/\/|[a-z0-9-]{2,}\s?\.\s?(com|uz|tj|ru|org|net|me|io|ly|info|biz|xyz|site|online|shop|store|link|bio|cc|kz|kg))/i;

  function check(text, wordList) {
    var raw = String(text || '');
    // 1) @ belgisi
    if (/[@＠﹫]/.test(raw)) return { ok: false, reason: 'at', hit: '@' };
    // 2) havolalar (nuqta atrofidagi bo'shliq bilan ham)
    var lite = translit(raw).replace(/\s*\.\s*/g, '.');
    if (URL_RE.test(lite)) return { ok: false, reason: 'link', hit: 'link' };
    // 3) telefon raqami: 7 va undan ko'p raqam (ajratgichlar bilan ham)
    var runs = raw.match(/\+?\d[\d\s\-().]{5,}\d/g) || [];
    for (var r = 0; r < runs.length; r++) {
      if (runs[r].replace(/\D/g, '').length >= 7) return { ok: false, reason: 'phone', hit: 'phone' };
    }
    if ((raw.match(/\d/g) || []).length >= 9) return { ok: false, reason: 'phone', hit: 'phone' };
    // 4) taqiqlangan so'zlar
    var words = prepWords(wordList);
    var toks = tokens(raw);
    var i, h;
    for (i = 0; i < toks.length; i++) {
      h = hit(toks[i], words);
      if (h) return { ok: false, reason: 'word', hit: h };
    }
    // 5) bo'lib yozilgan so'zlar: "k a n a l", "pro fil", "k.a.n.a.l" -> qisqa bo'laklarni birlashtirish
    var run = [];
    for (i = 0; i <= toks.length; i++) {
      var tk = toks[i];
      if (tk !== undefined && tk.length <= 4) { run.push(tk); continue; }
      if (run.length >= 2) {
        for (var st = 0; st < run.length - 1; st++) {
          h = hit(run.slice(st).join(''), words);
          if (h) return { ok: false, reason: 'word', hit: h };
        }
      }
      run = [];
    }
    return { ok: true };
  }

  return { check: check, translit: translit, normWord: normWord, tokens: tokens };
});
