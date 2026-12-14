/* Orzular Osmoni - 3D Studio.
   Matn va profil rasmi tekis "plane"ga chiziladi, so'ng perspektiva (gomografiya) bo'yicha
   shablon rasmidagi shisha kartaning aniq burchaklariga egib joylanadi. */
window.OO = window.OO || {};
OO.Studio = (function () {
  'use strict';
  var h = OO.h, PS = 1.5;
  var FONT = '-apple-system,"SF Pro Display","Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif';

  // quad: kartaning 4 burchagi (shablon rasmi pikselida): chap-yuqori, o'ng-yuqori, o'ng-past, chap-past
  // plane: tekis karta o'lchami; boshqa hamma koordinata plane ichida
  var TPL = {
    neon: {
      img: 'assets/templates/neon.jpg', orig: 'assets/templates/neon.jpg', ex: 'assets/examples/neon.jpg', th: 'assets/thumbs/neon.jpg', thx: 'assets/thumbs/neon_ex.jpg',
      quad: [[432, 108], [978, 252], [648, 962], [58, 762]], plane: [800, 1212], accent: '#ffd9a8',
      ring: { x: 307, y: 491, r: 222 },
      name: { x: 70, y: 810, s: 58, w: 660 }, user: { x: 70, y: 862, s: 34, w: 660 },
      stats: { y: 940, ly: 974, xs: [150, 400, 650], ns: 50, ls: 24 },
      bio: { x: 410, y: 1064, w: 350, s: 27, lh: 37, n: 3 }
    },
    hand: {
      img: 'assets/templates/hand_clean.jpg', orig: 'assets/templates/hand.jpg', ex: 'assets/examples/hand.jpg', th: 'assets/thumbs/hand.jpg', thx: 'assets/thumbs/hand_ex.jpg',
      quad: [[90, 200], [905, 143], [968, 775], [140, 835]], plane: [800, 615], accent: '#c9a4ff',
      ring: { x: 124, y: 190, r: 80 },
      name: { x: 62, y: 322, s: 38, w: 640 }, user: { x: 62, y: 362, s: 25, w: 640 },
      stats: { y: 222, ly: 252, xs: [299, 492, 684], ns: 38, ls: 19 },
      bio: { x: 62, y: 410, w: 650, s: 23, lh: 33, n: 3 }
    },
    boy: {
      img: 'assets/templates/boy.jpg', orig: 'assets/templates/boy.jpg', ex: null, th: 'assets/thumbs/boy.jpg', thx: null,
      quad: [[233, 350], [798, 350], [798, 738], [233, 738]], plane: [800, 547], accent: '#7fe3ff',
      ring: { x: 134, y: 195, r: 92 },
      name: { x: 268, y: 168, s: 42, w: 480 }, user: { x: 268, y: 210, s: 26, w: 480 },
      stats: { y: 318, ly: 348, xs: [300, 485, 670], ns: 38, ls: 19 },
      bio: { x: 40, y: 412, w: 700, s: 25, lh: 35, n: 3 }
    },
    girl_red: {
      img: 'assets/templates/girl_red.jpg', orig: 'assets/templates/girl_red.jpg', ex: 'assets/examples/girl_red.jpg', th: 'assets/thumbs/girl_red.jpg', thx: 'assets/thumbs/girl_red_ex.jpg',
      quad: [[112, 463], [582, 478], [642, 807], [193, 895]], plane: [800, 567], accent: '#ff9f80',
      ring: { x: 123, y: 163, r: 76 },
      name: { x: 236, y: 152, s: 50, w: 520 }, user: { x: 236, y: 198, s: 30, w: 520 },
      stats: { y: 300, ly: 332, xs: [270, 460, 650], ns: 44, ls: 22 },
      bio: { x: 48, y: 396, w: 700, s: 29, lh: 40, n: 3 }
    },
    girl_gold: {
      img: 'assets/templates/girl_gold.jpg', orig: 'assets/templates/girl_gold.jpg', ex: 'assets/examples/girl_gold.jpg', th: 'assets/thumbs/girl_gold.jpg', thx: 'assets/thumbs/girl_gold_ex.jpg',
      quad: [[38, 490], [632, 545], [700, 960], [130, 1007]], plane: [800, 610], accent: '#ffd29a',
      ring: { x: 135, y: 173, r: 80 },
      name: { x: 262, y: 162, s: 52, w: 500 }, user: { x: 262, y: 209, s: 31, w: 500 },
      stats: { y: 316, ly: 349, xs: [290, 480, 670], ns: 46, ls: 23 },
      bio: { x: 56, y: 424, w: 690, s: 30, lh: 42, n: 3 }
    }
  };
  var ORDER = ['neon', 'hand', 'boy', 'girl_red', 'girl_gold'];
  var SWATCH = ['#ffffff', '#ffd9a8', '#ff8fb1', '#c9a4ff', '#7fe3ff', '#8ff0c4', '#ffe36e'];

  // ---------- yordamchilar
  function mk(w, hh) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hh)); return c; }
  var imgCache = {};
  function loadImg(src, cors) {
    var key = src + (cors ? '#c' : '');
    if (imgCache[key]) return imgCache[key];
    imgCache[key] = new Promise(function (res, rej) {
      var i = new Image();
      if (cors) i.crossOrigin = 'anonymous';
      i.onload = function () { res(i); };
      i.onerror = function () { delete imgCache[key]; rej(new Error('img')); };
      i.src = src;
    });
    return imgCache[key];
  }

  // birlik kvadrat -> to'rtburchak (perspektiva)
  function sqToQuad(q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var a, b, c, d, e, f, g, hh;
    if (dx3 === 0 && dy3 === 0) { a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; g = 0; hh = 0; }
    else {
      var den = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / den; hh = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3; f = y0;
    }
    return function (u, v) { var w = g * u + hh * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
  }

  function tri(ctx, src, s0, s1, s2, d0, d1, d2) {
    var den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]);
    if (Math.abs(den) < 1e-9) return;
    var A = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
    var C = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
    var E = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    var B = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
    var D = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
    var F = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    var cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3;
    function ex(p) { var vx = p[0] - cx, vy = p[1] - cy, l = Math.sqrt(vx * vx + vy * vy) || 1; return [p[0] + vx / l * 0.7, p[1] + vy / l * 0.7]; }
    var e0 = ex(d0), e1 = ex(d1), e2 = ex(d2);
    var minx = Math.min(s0[0], s1[0], s2[0]) - 1, miny = Math.min(s0[1], s1[1], s2[1]) - 1;
    var maxx = Math.max(s0[0], s1[0], s2[0]) + 1, maxy = Math.max(s0[1], s1[1], s2[1]) + 1;
    minx = Math.max(0, Math.floor(minx)); miny = Math.max(0, Math.floor(miny));
    maxx = Math.min(src.width, Math.ceil(maxx)); maxy = Math.min(src.height, Math.ceil(maxy));
    if (maxx <= minx || maxy <= miny) return;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.clip();
    ctx.setTransform(A, B, C, D, E, F);
    ctx.drawImage(src, minx, miny, maxx - minx, maxy - miny, minx, miny, maxx - minx, maxy - miny);
    ctx.restore();
  }

  // src (tekis plane canvas) ni quad ga egib ctx ga chizadi. rect: faqat shu qismni (plane pikselida)
  function warp(ctx, src, quad, cols, rows, rect) {
    var map = sqToQuad(quad), sw = src.width, sh = src.height;
    for (var j = 0; j < rows; j++) {
      for (var i = 0; i < cols; i++) {
        var u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
        if (rect) {
          if (u1 * sw < rect[0] || u0 * sw > rect[2] || v1 * sh < rect[1] || v0 * sh > rect[3]) continue;
        }
        var P00 = map(u0, v0), P10 = map(u1, v0), P11 = map(u1, v1), P01 = map(u0, v1);
        var S00 = [u0 * sw, v0 * sh], S10 = [u1 * sw, v0 * sh], S11 = [u1 * sw, v1 * sh], S01 = [u0 * sw, v1 * sh];
        tri(ctx, src, S00, S10, S11, P00, P10, P11);
        tri(ctx, src, S00, S11, S01, P00, P11, P01);
      }
    }
  }

  function fitFont(x, text, size, maxW, weight) {
    var s = size;
    x.font = weight + ' ' + s + 'px ' + FONT;
    while (s > 12 && x.measureText(text).width > maxW) { s -= 1; x.font = weight + ' ' + s + 'px ' + FONT; }
    return s;
  }

  function wrap(x, text, maxW, maxLines) {
    var words = String(text).replace(/\s+/g, ' ').trim().split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (x.measureText(t).width <= maxW) cur = t;
      else {
        if (cur) lines.push(cur);
        // juda uzun so'zni bo'lish
        var w = words[i];
        while (x.measureText(w).width > maxW && w.length > 1) {
          var k = w.length; while (k > 1 && x.measureText(w.slice(0, k)).width > maxW) k--;
          lines.push(w.slice(0, k)); w = w.slice(k);
        }
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length > 1 && x.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/\s+$/, '') + '…';
    }
    return lines;
  }

  function drawCover(x, img, dx, dy, dw, dh) {
    var iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    var s = Math.max(dw / iw, dh / ih), w = iw * s, hh = ih * s;
    x.drawImage(img, dx + (dw - w) / 2, dy + (dh - hh) / 2, w, hh);
  }

  // ---------- plane'larni chizish
  function drawPlanes(T, d, preview) {
    var pw = T.plane[0], ph = T.plane[1];
    var photo = mk(pw * PS, ph * PS), pc = photo.getContext('2d'); pc.scale(PS, PS);
    var text = mk(pw * PS, ph * PS), tc = text.getContext('2d'); tc.scale(PS, PS);
    var R = T.ring, accent = d.accent || T.accent;

    // profil rasmi
    pc.save();
    pc.beginPath(); pc.arc(R.x, R.y, R.r, 0, 6.2832); pc.clip();
    if (d.photo) drawCover(pc, d.photo, R.x - R.r, R.y - R.r, R.r * 2, R.r * 2);
    else {
      var g = pc.createLinearGradient(R.x - R.r, R.y - R.r, R.x + R.r, R.y + R.r);
      g.addColorStop(0, '#3b2a78'); g.addColorStop(1, '#a24b9a');
      pc.fillStyle = g; pc.fillRect(R.x - R.r, R.y - R.r, R.r * 2, R.r * 2);
      pc.fillStyle = 'rgba(255,255,255,0.92)'; pc.textAlign = 'center'; pc.textBaseline = 'middle';
      pc.font = '700 ' + Math.round(R.r * 0.9) + 'px ' + FONT;
      var ch = (d.name || '').trim().charAt(0).toUpperCase() || '✦';
      pc.fillText(ch, R.x, R.y + R.r * 0.04);
    }
    // shisha ichidagi chuqurlik: chetlarida salgina qorayish + yorug'lik
    var vg = pc.createRadialGradient(R.x, R.y, R.r * 0.62, R.x, R.y, R.r);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.34)');
    pc.fillStyle = vg; pc.fillRect(R.x - R.r, R.y - R.r, R.r * 2, R.r * 2);
    var hg = pc.createLinearGradient(R.x - R.r, R.y - R.r, R.x + R.r * 0.4, R.y + R.r * 0.4);
    hg.addColorStop(0, 'rgba(255,255,255,0.16)'); hg.addColorStop(0.5, 'rgba(255,255,255,0)');
    pc.fillStyle = hg; pc.fillRect(R.x - R.r, R.y - R.r, R.r * 2, R.r * 2);
    pc.restore();
    var photoRect = [(R.x - R.r - 4) * PS, (R.y - R.r - 4) * PS, (R.x + R.r + 4) * PS, (R.y + R.r + 4) * PS];

    // matnlar
    function ph_(v, sample) { return v ? { t: v, a: 1 } : (preview ? { t: sample, a: 0.38 } : null); }
    tc.textBaseline = 'alphabetic'; tc.lineJoin = 'round';
    function put(str, x, y) { tc.strokeStyle = 'rgba(0,0,0,0.38)'; tc.lineWidth = 3.2; tc.strokeText(str, x, y); tc.fillText(str, x, y); }
    var nm = ph_((d.name || '').trim(), OO.t('ph_name'));
    if (nm) {
      tc.globalAlpha = nm.a; tc.textAlign = 'left'; tc.fillStyle = '#ffffff';
      var ns = fitFont(tc, nm.t, T.name.s, T.name.w, '700');
      tc.font = '700 ' + ns + 'px ' + FONT; put(nm.t, T.name.x, T.name.y);
    }
    var un = (d.user || '').trim().replace(/^@+/, '');
    var us = ph_(un ? '@' + un : '', '@' + OO.t('ph_user'));
    if (us) {
      tc.globalAlpha = us.a; tc.fillStyle = accent;
      var uf = fitFont(tc, us.t, T.user.s, T.user.w, '600');
      tc.font = '600 ' + uf + 'px ' + FONT; put(us.t, T.user.x, T.user.y);
    }
    var vals = [d.s1, d.s2, d.s3], labs = [OO.t('s_posts'), OO.t('s_followers'), OO.t('s_following')], samples = ['128', '3.4K', '215'];
    var anyStat = vals.some(function (v) { return (v || '').trim(); });
    if (anyStat || preview) {
      tc.textAlign = 'center';
      for (var i = 0; i < 3; i++) {
        var v = (vals[i] || '').trim(), has = !!v;
        tc.globalAlpha = has ? 1 : (preview ? 0.38 : 0);
        if (!tc.globalAlpha) continue;
        tc.fillStyle = '#ffffff';
        var sf = fitFont(tc, has ? v : samples[i], T.stats.ns, 150, '700');
        tc.font = '700 ' + sf + 'px ' + FONT; put(has ? v : samples[i], T.stats.xs[i], T.stats.y);
        tc.globalAlpha = has ? 0.72 : (preview ? 0.3 : 0); tc.fillStyle = '#ffffff';
        var lf = fitFont(tc, labs[i], T.stats.ls, 160, '500');
        tc.font = '500 ' + lf + 'px ' + FONT; put(labs[i], T.stats.xs[i], T.stats.ly);
      }
    }
    var bio = ph_((d.bio || '').trim(), OO.t('ph_bio'));
    if (bio) {
      tc.globalAlpha = bio.a * 0.92; tc.textAlign = 'left'; tc.fillStyle = '#ffffff';
      tc.font = '400 ' + T.bio.s + 'px ' + FONT;
      var lines = wrap(tc, bio.t, T.bio.w, T.bio.n);
      for (var k = 0; k < lines.length; k++) put(lines[k], T.bio.x, T.bio.y + k * T.bio.lh);
    }
    tc.globalAlpha = 1;
    return { photo: photo, text: text, photoRect: photoRect };
  }

  function glow(c, layer, color) {
    var w = layer.width, hh = layer.height;
    var s1 = mk(w / 4, hh / 4), c1 = s1.getContext('2d'); c1.drawImage(layer, 0, 0, s1.width, s1.height);
    var s2 = mk(w / 14, hh / 14), c2 = s2.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(s1, 0, 0, s2.width, s2.height);
    var g = mk(w, hh), gc = g.getContext('2d'); gc.imageSmoothingEnabled = true; gc.imageSmoothingQuality = 'high';
    gc.drawImage(s2, 0, 0, w, hh);
    gc.globalCompositeOperation = 'source-in'; gc.fillStyle = color; gc.fillRect(0, 0, w, hh);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5;
    c.drawImage(g, 0, 0); c.restore();
  }

  function render(id, d, opt) {
    opt = opt || {};
    var T = TPL[id];
    return loadImg(T.img).then(function (base) {
      var out = mk(base.width, base.height), c = out.getContext('2d');
      c.drawImage(base, 0, 0);
      var P = drawPlanes(T, d, !!opt.preview);
      var cols = Math.max(12, Math.round(T.plane[0] / 40)), rows = Math.max(10, Math.round(T.plane[1] / 40));
      warp(c, P.photo, T.quad, cols, rows, P.photoRect);
      var tl = mk(out.width, out.height), tcx = tl.getContext('2d');
      warp(tcx, P.text, T.quad, cols, rows, null);
      glow(c, tl, d.accent || T.accent);
      c.drawImage(tl, 0, 0);
      if (opt.watermark) {
        var fs = Math.round(out.width * 0.026);
        c.save(); c.font = '600 ' + fs + 'px ' + FONT; c.textAlign = 'right'; c.textBaseline = 'alphabetic';
        c.globalAlpha = 0.6; c.fillStyle = '#ffffff'; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6;
        c.fillText('✦ ' + OO.t('app'), out.width - fs * 0.9, out.height - fs * 0.9); c.restore();
      }
      return out;
    });
  }

  // ---------- Story (1080x1920)
  function starPath(c, cx, cy, R, r, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = (rot || -Math.PI / 2) + i * Math.PI / 5, rad = i % 2 === 0 ? R : r;
      var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }

  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function storyCard(wish) {
    var W = 1080, H = 1920, cv = mk(W, H), c = cv.getContext('2d'), r = rnd(wish.id || 7);
    var cat = OO.CATS[wish.cat] || OO.CATS.dream, col = cat.color, i;
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#03051a'); g.addColorStop(0.35, '#0a0f40'); g.addColorStop(0.7, '#2a1566'); g.addColorStop(1, '#5a2a78');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'screen';
    [[0.2, 0.2, 800, 'rgba(110,60,255,0.30)'], [0.9, 0.5, 700, 'rgba(255,60,150,0.2)'], [0.4, 0.8, 800, 'rgba(0,190,200,0.14)']].forEach(function (n) {
      var gg = c.createRadialGradient(n[0] * W, n[1] * H, 0, n[0] * W, n[1] * H, n[2]);
      gg.addColorStop(0, n[3]); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(0, 0, W, H);
    });
    c.globalCompositeOperation = 'source-over';
    for (i = 0; i < 420; i++) {
      c.globalAlpha = 0.2 + r() * 0.8; c.fillStyle = r() < 0.2 ? '#cfe0ff' : '#ffffff';
      c.beginPath(); c.arc(r() * W, r() * H * 0.85, Math.pow(r(), 2.5) * 2.4 + 0.5, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    // tog'lar
    [[0.84, '#241a6a', '#120c3c'], [0.9, '#150f46', '#07041f']].forEach(function (m, li) {
      c.beginPath(); c.moveTo(0, H);
      for (var x = 0; x <= W; x += 20) c.lineTo(x, H * m[0] + Math.sin(x * 0.007 + li * 2) * 60 + Math.sin(x * 0.021 + li) * 26);
      c.lineTo(W, H); c.closePath();
      var mg = c.createLinearGradient(0, H * 0.78, 0, H); mg.addColorStop(0, m[1]); mg.addColorStop(1, m[2]);
      c.fillStyle = mg; c.fill();
    });
    // katta yulduz
    var sx = W / 2, sy = 400;
    var gl = c.createRadialGradient(sx, sy, 20, sx, sy, 430);
    gl.addColorStop(0, col + 'aa'); gl.addColorStop(0.4, col + '33'); gl.addColorStop(1, col + '00');
    c.fillStyle = gl; c.fillRect(0, 0, W, 900);
    c.save(); c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 50;
    starPath(c, sx, sy, 170, 80); c.strokeStyle = col; c.lineWidth = 26; c.stroke(); c.shadowBlur = 0;
    var sg = c.createLinearGradient(sx - 170, sy - 170, sx + 170, sy + 170);
    sg.addColorStop(0, '#fff'); sg.addColorStop(0.5, '#fff6d8'); sg.addColorStop(1, col);
    starPath(c, sx, sy, 170, 80); c.fillStyle = sg; c.fill(); c.restore();
    // kategoriya
    var label = cat.emoji + '  ' + OO.t(cat.k);
    c.font = '600 40px ' + FONT; c.textAlign = 'center';
    var lw = c.measureText(label).width + 70;
    c.fillStyle = 'rgba(255,255,255,0.10)'; roundRect(c, W / 2 - lw / 2, 650, lw, 76, 38); c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff'; c.fillText(label, W / 2, 703);
    // matn
    var txt = OO.tx(wish.text), size = 84, lines, maxW = 880;
    do {
      c.font = '700 ' + size + 'px ' + FONT; lines = wrap(c, txt, maxW, 99); size -= 4;
    } while ((lines.length * (size + 4) * 1.25 > 600) && size > 34);
    var lh = (size + 4) * 1.25, y0 = 800 + Math.max(0, (560 - lines.length * lh) / 2) + lh * 0.7;
    c.fillStyle = '#ffffff'; c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 16;
    lines.forEach(function (ln, k) { c.fillText(ln, W / 2, y0 + k * lh); });
    c.shadowBlur = 0;
    // pastki qism
    c.font = '700 54px ' + FONT;
    var fg = c.createLinearGradient(W / 2 - 250, 0, W / 2 + 250, 0);
    fg.addColorStop(0, '#ffd86b'); fg.addColorStop(0.5, '#ff8fb1'); fg.addColorStop(1, '#a99bff');
    c.fillStyle = fg; c.fillText('✦ ' + OO.t('app'), W / 2, H - 150);
    var C = window.OO_CONFIG || {};
    c.font = '500 34px ' + FONT; c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fillText('t.me/' + C.BOT_USERNAME + (C.APP_SHORT_NAME ? '/' + C.APP_SHORT_NAME : ''), W / 2, H - 90);
    return cv;
  }

  function roundRect(c, x, y, w, hh, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r);
    c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function storyWithAuthor(wish) {
    var cv = storyCard(wish), c = cv.getContext('2d'), W = cv.width;
    var name = wish.anon || !wish.name ? OO.t('anon') : wish.name;
    var done = function (img) {
      var by = 1470;
      c.font = '600 46px ' + FONT; c.textAlign = 'left';
      var nw = c.measureText(name).width, total = (img ? 112 : 0) + nw, x0 = (W - total) / 2;
      if (img) {
        c.save(); c.beginPath(); c.arc(x0 + 48, by, 48, 0, 6.2832); c.clip(); drawCover(c, img, x0, by - 48, 96, 96); c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.arc(x0 + 48, by, 48, 0, 6.2832); c.stroke();
      }
      c.fillStyle = '#fff'; c.fillText(name, x0 + (img ? 112 : 0), by + 16);
      return cv;
    };
    if (wish.photo && !wish.anon) return loadImg(OO.photoURL(wish.photo), true).then(done, function () { return done(null); });
    return Promise.resolve(done(null));
  }

  // ---------- natijani saqlash / ulashish
  function toBlob(cv) {
    return new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png'); });
  }
  function saveBlob(blob, name) {
    var file; try { file = new File([blob], name, { type: blob.type || 'image/png' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file] }).catch(function (e) { if (e && e.name === 'AbortError') return; fallback(); });
    }
    fallback();
    function fallback() {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      OO.toast(OO.t('hold'));
    }
    return Promise.resolve();
  }
  function showResult(cv, filename, title, again) {
    return toBlob(cv).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var s = OO.sheet({ full: true, onclose: function () { setTimeout(function () { URL.revokeObjectURL(url); }, 3000); } });
      s.el.appendChild(h('h2', { class: 'sheet-title' }, title));
      s.el.appendChild(h('div', { class: 'result-img' }, h('img', { src: url, alt: '' })));
      s.el.appendChild(h('p', { class: 'muted center' }, OO.t('hold')));
      s.el.appendChild(h('div', { class: 'row gap' },
        h('button', { class: 'btn primary', onclick: function () { saveBlob(blob, filename); } }, OO.t('save') + ' / ' + OO.t('share')),
        h('button', { class: 'btn ghost', onclick: function () { s.close(); if (again) again(); } }, again ? OO.t('again') : OO.t('close'))
      ));
    });
  }

  // ---------- UI: galereya
  var root = null, tgPhotoP = null;
  function enabledList() {
    var en = (OO.state && OO.state.settings && OO.state.settings.templates_enabled) || {};
    return ORDER.filter(function (id) { return en[id] !== false; });
  }

  function mount(container) { root = container; renderGallery(); }

  function renderGallery() {
    if (!root) return;
    OO.clear(root);
    root.appendChild(h('div', { class: 'view-head' }, h('h1', {}, OO.t('st_title')), h('p', { class: 'muted' }, OO.t('st_sub'))));
    var grid = h('div', { class: 'tgrid' });
    enabledList().forEach(function (id) {
      var T = TPL[id], img = h('img', { src: T.th, alt: '', loading: 'lazy', decoding: 'async' });
      var showEx = false, chip = null;
      if (T.ex) {
        chip = h('button', { class: 'chip-abs', onclick: function (e) {
          e.stopPropagation(); showEx = !showEx; img.src = showEx ? T.thx : T.th;
          chip.textContent = showEx ? OO.t('original') : OO.t('example');
        } }, OO.t('example'));
      }
      grid.appendChild(h('div', { class: 'tcard', onclick: function () { OO.haptic(); openEditor(id); } },
        h('div', { class: 'timg' }, img, chip),
        h('div', { class: 'tinfo' },
          h('h3', {}, OO.t('m_' + id)),
          h('p', { class: 'muted' }, OO.t('d_' + id)),
          h('button', { class: 'btn small primary' }, OO.t('use_tpl'))
        )));
    });
    root.appendChild(grid);
  }

  // ---------- UI: muharrir
  function openEditor(id) {
    var T = TPL[id], u = OO.state.user || {};
    var d = { name: u.first_name || '', user: u.username || '', s1: '', s2: '', s3: '', bio: '', accent: T.accent, photo: null };
    var busy = false, token = 0, timer = 0;
    var s = OO.sheet({ full: true, dismiss: false });
    var cvs = h('canvas', { class: 'pv-canvas' });
    var pvWrap = h('div', { class: 'pv-wrap' }, cvs, h('div', { class: 'pv-load' }));
    var photoNote = h('span', { class: 'muted small' });

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var my = ++token;
        render(id, d, { preview: true }).then(function (out) {
          if (my !== token) return;
          cvs.width = out.width; cvs.height = out.height;
          cvs.getContext('2d').drawImage(out, 0, 0);
          pvWrap.classList.add('ready');
        }).catch(function () {});
      }, 60);
    }

    function setPhotoFromImg(img) {
      var mx = 900, sc = Math.min(1, mx / Math.max(img.width || img.naturalWidth, img.height || img.naturalHeight));
      var cw = Math.round((img.width || img.naturalWidth) * sc), chh = Math.round((img.height || img.naturalHeight) * sc);
      var c = mk(cw, chh); c.getContext('2d').drawImage(img, 0, 0, cw, chh);
      d.photo = c; photoNote.textContent = ''; schedule();
    }
    function fromFile(f) {
      if (!f) return;
      var p = window.createImageBitmap ? createImageBitmap(f) : new Promise(function (res, rej) {
        var i = new Image(); var url = URL.createObjectURL(f);
        i.onload = function () { res(i); }; i.onerror = rej; i.src = url;
      });
      p.then(setPhotoFromImg).catch(function () { OO.toast(OO.t('ph_none'), 'err'); });
    }
    function fromTelegram(silent) {
      if (!u.photo_url) { if (!silent) OO.toast(OO.t('ph_none'), 'err'); return; }
      loadImg(OO.photoURL(u.photo_url), true).then(setPhotoFromImg).catch(function () { if (!silent) OO.toast(OO.t('ph_none'), 'err'); });
    }

    function field(label, el) { return h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), el); }
    function input(key, ph, max, mode) {
      var el = h('input', { type: 'text', maxlength: max, placeholder: ph, value: d[key] || '', inputmode: mode || 'text', autocomplete: 'off' });
      el.addEventListener('input', function () { d[key] = el.value; schedule(); });
      return el;
    }
    var file = h('input', { type: 'file', accept: 'image/*', class: 'hidden' });
    file.addEventListener('change', function () { fromFile(file.files[0]); file.value = ''; });

    var bio = h('textarea', { rows: 3, maxlength: 90, placeholder: OO.t('ph_bio') }, d.bio);
    bio.addEventListener('input', function () { d.bio = bio.value; schedule(); });

    var sw = h('div', { class: 'swatches' });
    var colors = [T.accent].concat(SWATCH.filter(function (c) { return c !== T.accent; })).slice(0, 7);
    colors.forEach(function (col) {
      var b = h('button', { class: 'sw' + (col === d.accent ? ' on' : ''), style: { background: col }, 'aria-label': col });
      b.addEventListener('click', function () {
        d.accent = col; Array.prototype.forEach.call(sw.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); schedule();
      });
      sw.appendChild(b);
    });

    var makeBtn = h('button', { class: 'btn primary big' });
    function costLabel() {
      var us = OO.state.user || {};
      return us.free_3d_left > 0 ? OO.t('free_left', { n: us.free_3d_left }) : OO.t('cost_pts', { n: OO.state.settings.cost });
    }
    function refreshBtn() { OO.clear(makeBtn); makeBtn.appendChild(document.createTextNode('✨ ' + OO.t('make') + '  ·  ' + costLabel())); }
    refreshBtn();

    makeBtn.addEventListener('click', function () {
      if (busy) return; busy = true; makeBtn.disabled = true;
      OO.App.spend('3d').then(function (r) {
        if (!r) { busy = false; makeBtn.disabled = false; return; }
        return render(id, d, { preview: false, watermark: true }).then(function (out) {
          return showResult(out, 'orzular-osmoni-3d.png', OO.t('res_title'), null).then(function () { OO.haptic('ok'); });
        }).catch(function () {
          OO.App.refund(r.gen); OO.toast(OO.t('e_generic'), 'err');
        }).then(function () { busy = false; makeBtn.disabled = false; refreshBtn(); });
      });
    });

    s.el.appendChild(h('div', { class: 'editor-top' },
      h('button', { class: 'btn ghost small', onclick: function () { clearTimeout(timer); token++; s.close(); } }, '‹ ' + OO.t('back')),
      h('h2', { class: 'sheet-title' }, OO.t('m_' + id))));
    s.el.appendChild(pvWrap);
    s.el.appendChild(h('div', { class: 'form' },
      h('div', { class: 'field' }, h('span', { class: 'lbl' }, OO.t('f_photo')),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn ghost small', onclick: function () { file.click(); } }, OO.icon('img'), OO.t('f_upload')),
          h('button', { class: 'btn ghost small', onclick: function () { fromTelegram(false); } }, OO.t('f_tg'))),
        photoNote, file),
      field(OO.t('f_name'), input('name', OO.t('ph_name'), 24)),
      field(OO.t('f_user'), input('user', OO.t('ph_user'), 24)),
      h('div', { class: 'field' }, h('span', { class: 'lbl' }, OO.t('f_stats')),
        h('div', { class: 'stats-in' },
          h('div', {}, input('s1', '128', 6), h('small', {}, OO.t('s_posts'))),
          h('div', {}, input('s2', '3.4K', 6), h('small', {}, OO.t('s_followers'))),
          h('div', {}, input('s3', '215', 6), h('small', {}, OO.t('s_following'))))),
      field(OO.t('f_bio'), bio),
      h('div', { class: 'field' }, h('span', { class: 'lbl' }, OO.t('f_color')), sw)
    ));
    s.el.appendChild(h('div', { class: 'sticky-action' }, makeBtn));

    schedule();
    fromTelegram(true);
  }

  return { mount: mount, refresh: renderGallery, render: render, storyWithAuthor: storyWithAuthor, showResult: showResult, saveBlob: saveBlob, TPL: TPL, _warp: warp };
})();
