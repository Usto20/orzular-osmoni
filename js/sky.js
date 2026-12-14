/* Orzular Osmoni - tungi osmon (canvas).
   Orqa fon bir marta chiziladi va keshlanadi; har kadrda faqat yulduzlar,
   miltillovchi nuqtalar va meteorlar chiziladi. */
window.OO = window.OO || {};
OO.Sky = (function () {
  'use strict';

  var cv, ctx, W = 0, H = 0, DPR = 1, bg = null, moonSpr = null;
  var running = false, raf = 0, last = 0, T = 0, hiddenDoc = false;
  var stars = [], twinks = [], meteors = [], parts = [], ripples = [];
  var pool = [], cfg = { max: 12, rotate: 25, meteor: 9 };
  var tapCb = null, sprites = {}, sparkSpr = null;
  var region = { x0: 30, x1: 300, y0: 100, y1: 400 };
  var nextMeteor = 3, nextRotate = 0, frames = 0, accDt = 0, lowered = false;
  var pending = [];   // sekin paydo bo'ladigan yulduzlar

  // ---------- yordamchi
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mix(hex, to, k) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
    var r = Math.round((a >> 16) * (1 - k) + (b >> 16) * k);
    var g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k);
    var bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // ---------- 1D shovqin (tog'lar uchun)
  function noise1(seed) {
    var r = mulberry(seed), v = [];
    for (var i = 0; i < 256; i++) v.push(r());
    return function (x) {
      var i0 = Math.floor(x), f = x - i0, a = v[i0 & 255], b = v[(i0 + 1) & 255];
      var u = (1 - Math.cos(f * Math.PI)) / 2;
      return a * (1 - u) + b * u;
    };
  }

  // ---------- orqa fon
  function buildBg() {
    bg = mk(W * DPR, H * DPR);
    var c = bg.getContext('2d');
    c.scale(DPR, DPR);
    var rnd = mulberry(20260101), i, g;

    // osmon gradienti
    g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#03051a'); g.addColorStop(0.3, '#080d38'); g.addColorStop(0.55, '#16105a');
    g.addColorStop(0.75, '#2d1768'); g.addColorStop(0.9, '#52246f'); g.addColorStop(1, '#6b2f78');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // tumanliklar
    c.globalCompositeOperation = 'screen';
    function neb(x, y, r, col) {
      var gg = c.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gg; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    neb(W * 0.15, H * 0.22, W * 0.75, 'rgba(110,60,255,0.26)');
    neb(W * 0.9, H * 0.42, W * 0.7, 'rgba(255,60,150,0.16)');
    neb(W * 0.5, H * 0.1, W * 0.8, 'rgba(40,120,255,0.18)');
    neb(W * 0.7, H * 0.66, W * 0.8, 'rgba(0,190,200,0.10)');
    neb(W * 0.2, H * 0.62, W * 0.6, 'rgba(255,110,90,0.08)');

    // sut yo'li: ko'p mayda dog'lar diagonal yo'lda
    var ax = -0.1 * W, ay = 0.72 * H, bx = 1.1 * W, by = 0.02 * H;
    var dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy), nx = -dy / len, ny = dx / len;
    for (i = 0; i < 90; i++) {
      var t = rnd(), off = (rnd() + rnd() + rnd() - 1.5) * W * 0.16;
      var px = ax + dx * t + nx * off, py = ay + dy * t + ny * off;
      var rr = 30 + rnd() * 110;
      var gg = c.createRadialGradient(px, py, 0, px, py, rr);
      var warm = rnd() < 0.3;
      gg.addColorStop(0, warm ? 'rgba(255,200,230,0.045)' : 'rgba(170,200,255,0.05)');
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gg; c.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    c.globalCompositeOperation = 'source-over';

    // statik yulduzchalar
    var cols = ['#ffffff', '#cfe0ff', '#fff2cf', '#ffd9e8', '#d9fff4'];
    var n = Math.round(W * H / 1300);
    for (i = 0; i < n; i++) {
      var x, y;
      if (rnd() < 0.45) { // sut yo'li atrofida zichroq
        var tt = rnd(), oo = (rnd() + rnd() - 1) * W * 0.18;
        x = ax + dx * tt + nx * oo; y = ay + dy * tt + ny * oo;
      } else { x = rnd() * W; y = rnd() * H * 0.78; }
      if (y > H * 0.8 || x < 0 || x > W) continue;
      var s = Math.pow(rnd(), 2.4) * 1.3 + 0.25;
      c.globalAlpha = 0.25 + rnd() * 0.75;
      c.fillStyle = cols[(rnd() * cols.length) | 0];
      c.beginPath(); c.arc(x, y, s, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;

    // oy (yarim)
    var mr = Math.max(24, Math.min(W * 0.08, 40)), mx = W * 0.8, my = Math.max(118, H * 0.155);
    var ms = Math.ceil(mr * 7);
    var mc = mk(ms * DPR, ms * DPR), m = mc.getContext('2d');
    m.scale(DPR, DPR);
    var cx = ms / 2, cy = ms / 2;
    g = m.createRadialGradient(cx, cy, mr * 0.6, cx, cy, mr * 3.4);
    g.addColorStop(0, 'rgba(210,225,255,0.38)'); g.addColorStop(0.35, 'rgba(150,170,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = g; m.fillRect(0, 0, ms, ms);
    var md = mk(mr * 2.4 * DPR, mr * 2.4 * DPR), mdc = md.getContext('2d');
    mdc.scale(DPR, DPR);
    var mcx = mr * 1.2, mcy = mr * 1.2;
    mdc.beginPath(); mdc.arc(mcx, mcy, mr, 0, 6.2832);
    mdc.fillStyle = 'rgba(190,205,255,0.07)'; mdc.fill(); // yer nuri
    var mg = mdc.createRadialGradient(mcx - mr * 0.3, mcy - mr * 0.3, mr * 0.1, mcx, mcy, mr);
    mg.addColorStop(0, '#fffdf2'); mg.addColorStop(0.6, '#e8eaff'); mg.addColorStop(1, '#b9c4f5');
    mdc.save();
    mdc.beginPath(); mdc.arc(mcx, mcy, mr, 0, 6.2832); mdc.clip();
    mdc.fillStyle = mg; mdc.fillRect(0, 0, mr * 3, mr * 3);
    mdc.fillStyle = 'rgba(120,130,190,0.16)';
    [[-0.3, -0.2, 0.2], [0.1, 0.3, 0.26], [0.45, -0.25, 0.14], [-0.5, 0.35, 0.12]].forEach(function (k) {
      mdc.beginPath(); mdc.arc(mcx + k[0] * mr, mcy + k[1] * mr, k[2] * mr, 0, 6.2832); mdc.fill();
    });
    mdc.globalCompositeOperation = 'destination-out';
    mdc.beginPath(); mdc.arc(mcx + mr * 0.42, mcy - mr * 0.16, mr * 0.9, 0, 6.2832); mdc.fill();
    mdc.restore();
    m.drawImage(md, cx - mcx, cy - mcy, md.width / DPR, md.height / DPR);
    c.drawImage(mc, mx - cx, my - cy, ms, ms);

    // tog'lar
    function ridge(base, amp, seed, freq, c1, c2, rim) {
      var nz = noise1(seed), pts = [], step = 6, x;
      for (x = -step; x <= W + step; x += step) {
        var h = 0, a = 1, f = freq;
        for (var o = 0; o < 4; o++) { h += a * (1 - Math.abs(2 * nz(x * f * 0.01 + o * 17.3) - 1)); a *= 0.5; f *= 2.1; }
        pts.push([x, base - h * amp * 0.62]);
      }
      var gr = c.createLinearGradient(0, base - amp, 0, base + amp * 0.6);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      c.beginPath(); c.moveTo(-step, H + 2);
      pts.forEach(function (p) { c.lineTo(p[0], p[1]); });
      c.lineTo(W + step, H + 2); c.closePath(); c.fillStyle = gr; c.fill();
      if (rim) {
        c.beginPath(); pts.forEach(function (p, k) { k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
        c.strokeStyle = rim; c.lineWidth = 1; c.stroke();
      }
      // tuman
      var fg = c.createLinearGradient(0, base - amp * 0.2, 0, base + amp * 0.6);
      fg.addColorStop(0, 'rgba(140,100,220,0)'); fg.addColorStop(1, 'rgba(160,110,230,0.16)');
      c.fillStyle = fg; c.fillRect(0, base - amp * 0.2, W, amp);
      return pts;
    }
    ridge(H * 0.80, H * 0.17, 11, 0.9, '#3a2a86', '#1d1559', 'rgba(190,160,255,0.28)');
    ridge(H * 0.855, H * 0.14, 29, 1.25, '#1f1664', '#100b3c', 'rgba(150,120,240,0.2)');
    var near = ridge(H * 0.925, H * 0.10, 53, 1.7, '#100a36', '#05031a', 'rgba(110,90,200,0.15)');

    // archalar (old qatlam)
    c.fillStyle = '#03020e';
    for (i = 0; i < 26; i++) {
      var side = i < 13 ? 0 : 1;
      var tx = side ? W - rnd() * W * 0.3 : rnd() * W * 0.3;
      var idx = Math.max(0, Math.min(near.length - 1, Math.round((tx + 6) / 6)));
      var ty = near[idx][1] + 6 + rnd() * 6, th = 14 + rnd() * 26, tw = th * 0.38;
      c.beginPath(); c.moveTo(tx, ty - th);
      for (var k = 0; k < 4; k++) {
        var yy = ty - th + (k + 1) * th / 4, ww = tw * (0.4 + k * 0.28);
        c.lineTo(tx + ww, yy); c.lineTo(tx + ww * 0.45, yy); c.lineTo(tx - ww * 0.45, yy); c.lineTo(tx - ww, yy);
        c.moveTo(tx, ty - th);
      }
      c.fill();
      c.fillRect(tx - 1, ty - 2, 2, 6);
    }
    c.fillRect(0, H * 0.985, W, H);

    // vinyetka
    g = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.8);
    g.addColorStop(0, 'rgba(0,0,10,0)'); g.addColorStop(1, 'rgba(0,0,10,0.45)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // ---------- 5 qirrali yulduz spriti
  function getSprite(color) {
    if (sprites[color]) return sprites[color];
    var S = 192, c = mk(S, S), x = c.getContext('2d'), cx = S / 2, R = 40, r = 19;
    var g = x.createRadialGradient(cx, cx, 4, cx, cx, 94);
    g.addColorStop(0, rgba(color, 0.55)); g.addColorStop(0.35, rgba(color, 0.2)); g.addColorStop(1, rgba(color, 0));
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    function path(RR, rr) {
      x.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 === 0) ? RR : rr;
        var px = cx + Math.cos(a) * rad, py = cx + Math.sin(a) * rad;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath();
    }
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.shadowColor = color; x.shadowBlur = 16;
    path(R - 3, r);
    x.strokeStyle = color; x.lineWidth = 7; x.stroke();
    x.shadowBlur = 0;
    var fg = x.createLinearGradient(cx - R, cx - R, cx + R, cx + R);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.45, mix(color, '#ffffff', 0.55)); fg.addColorStop(1, color);
    path(R - 3, r); x.fillStyle = fg; x.fill();
    // ichki yorug' yadro
    var cg = x.createRadialGradient(cx, cx, 0, cx, cx, 20);
    cg.addColorStop(0, 'rgba(255,255,255,0.95)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(cx, cx, 20, 0, 6.2832); x.fill();
    // yon qirra (yorug'lik)
    path(R - 3, r); x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.6; x.stroke();
    sprites[color] = c;
    return c;
  }

  function getSpark() {
    if (sparkSpr) return sparkSpr;
    var S = 32, c = mk(S, S), x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    sparkSpr = c; return c;
  }

  // ---------- joylashuv
  function setRegion() {
    var top = Math.max(96, H * 0.12);
    region = { x0: Math.max(34, W * 0.09), x1: W - Math.max(34, W * 0.09), y0: top, y1: Math.max(top + 120, H * 0.60) };
  }

  function pickPos(r) {
    var best = null, bestD = -1;
    for (var k = 0; k < 28; k++) {
      var x = region.x0 + Math.random() * (region.x1 - region.x0);
      var y = region.y0 + Math.random() * (region.y1 - region.y0);
      var md = 1e9;
      for (var i = 0; i < stars.length; i++) {
        if (stars[i].state === 'out') continue;
        var dx = stars[i].bx - x, dy = stars[i].by - y, d = dx * dx + dy * dy;
        if (d < md) md = d;
      }
      if (md > bestD) { bestD = md; best = { x: x, y: y }; }
    }
    return best;
  }

  function makeStar(w, delay) {
    var cat = OO.CATS[w.cat] || OO.CATS.dream;
    var r = 15 + Math.min(w.likes || 0, 20) * 0.35 + Math.random() * 4;
    var p = pickPos(r);
    return {
      w: w, color: cat.color, r: r, bx: p.x, by: p.y,
      vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 9,
      ax: 9 + Math.random() * 18, ay: 7 + Math.random() * 14,
      fx: 0.22 + Math.random() * 0.35, fy: 0.18 + Math.random() * 0.3,
      px: Math.random() * 6.28, py: Math.random() * 6.28,
      ang: Math.random() * 6.28, rs: (Math.random() - 0.5) * 0.5, ps: Math.random() * 6.28,
      born: T + (delay || 0), state: 'in', alpha: 0, x: p.x, y: p.y, sc: 0.3, out: 0
    };
  }

  function visibleIds() { var o = {}; stars.forEach(function (s) { if (s.state !== 'out') o[s.w.id] = 1; }); return o; }

  function spawnFromPool(count, staggered) {
    var vis = visibleIds(), added = 0, i, tries = 0;
    var cand = pool.filter(function (w) { return !vis[w.id]; });
    // aralashtirish
    for (i = cand.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
    // o'zining istagi birinchi
    cand.sort(function (a, b) { return (b.mine ? 1 : 0) - (a.mine ? 1 : 0); });
    for (i = 0; i < cand.length && added < count; i++) {
      stars.push(makeStar(cand[i], staggered ? added * 0.22 : 0));
      added++;
    }
    return added;
  }

  function rotate() {
    var live = stars.filter(function (s) { return s.state !== 'out'; });
    var vis = visibleIds();
    var spare = pool.filter(function (w) { return !vis[w.id]; }).length;
    if (spare === 0) return;
    var k = Math.min(Math.max(1, Math.ceil(cfg.max * 0.3)), spare);
    var cand = live.filter(function (s) { return !(s.w.mine && T - s.born < 90) && s.state === 'in' && T - s.born > 4; });
    cand.sort(function (a, b) { return a.born - b.born; });
    for (var i = 0; i < k && i < cand.length; i++) cand[i].state = 'leave';
    spawnFromPool(k, true);
  }

  // ---------- chizish
  function drawTwinks() {
    var sp = getSpark();
    for (var i = 0; i < twinks.length; i++) {
      var t = twinks[i];
      var a = 0.5 + 0.5 * Math.sin(T * t.sp + t.ph);
      a = a * a * t.amp;
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      var s = t.s * (0.8 + a * 0.6) * 5;
      ctx.drawImage(sp, t.x - s / 2, t.y - s / 2, s, s);
      if (t.cross && a > 0.35) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.5) + ')'; ctx.lineWidth = 0.7;
        var L = t.s * 6 * a;
        ctx.beginPath(); ctx.moveTo(t.x - L, t.y); ctx.lineTo(t.x + L, t.y); ctx.moveTo(t.x, t.y - L); ctx.lineTo(t.x, t.y + L); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function spawnMeteor() {
    var a = (24 + Math.random() * 18) * Math.PI / 180, sp = 520 + Math.random() * 380;
    meteors.push({
      x: W * (0.3 + Math.random() * 0.8), y: -10 + Math.random() * H * 0.28,
      vx: -Math.cos(a) * sp, vy: Math.sin(a) * sp, len: 70 + Math.random() * 110,
      age: 0, life: 0.9 + Math.random() * 0.7, w: 1 + Math.random() * 1.1
    });
  }

  function drawMeteors(dt) {
    for (var i = meteors.length - 1; i >= 0; i--) {
      var m = meteors[i];
      m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.age > m.life || m.y > H * 0.7) { meteors.splice(i, 1); continue; }
      var f = m.age / m.life, al = f < 0.15 ? f / 0.15 : (1 - f) / 0.85;
      var sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy), ux = m.vx / sp, uy = m.vy / sp;
      var tx = m.x - ux * m.len, ty = m.y - uy * m.len;
      var g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.95 * al) + ')');
      g.addColorStop(0.3, 'rgba(190,210,255,' + (0.45 * al) + ')');
      g.addColorStop(1, 'rgba(150,160,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = m.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      var sp2 = getSpark();
      ctx.globalAlpha = al; ctx.drawImage(sp2, m.x - 7, m.y - 7, 14, 14); ctx.globalAlpha = 1;
    }
  }

  function updateStars(dt) {
    for (var i = stars.length - 1; i >= 0; i--) {
      var s = stars[i];
      if (T < s.born) continue;
      // sekin siljish va chegaradan qaytish
      s.bx += s.vx * dt; s.by += s.vy * dt;
      if (s.bx < region.x0) { s.bx = region.x0; s.vx = Math.abs(s.vx); }
      if (s.bx > region.x1) { s.bx = region.x1; s.vx = -Math.abs(s.vx); }
      if (s.by < region.y0) { s.by = region.y0; s.vy = Math.abs(s.vy); }
      if (s.by > region.y1) { s.by = region.y1; s.vy = -Math.abs(s.vy); }
      s.x = s.bx + s.ax * Math.sin(s.fx * T + s.px);
      s.y = s.by + s.ay * Math.sin(s.fy * T + s.py);
      s.ang += s.rs * dt;
      s.sc = 1 + 0.07 * Math.sin(T * 1.6 + s.ps);
      if (s.state === 'in') {
        var k = Math.min(1, (T - s.born) / 1.3);
        s.alpha = k; s.scIn = 0.3 + 0.7 * (1 - Math.pow(1 - k, 3));
      } else if (s.state === 'leave') {
        s.out += dt / 1.1; s.alpha = Math.max(0, 1 - s.out); s.scIn = 1 - 0.4 * s.out;
        if (s.out >= 1) { stars.splice(i, 1); continue; }
      }
      if (s.scIn === undefined) s.scIn = 1;
    }
  }

  function drawStars() {
    // kichigi orqada
    var arr = stars.slice().sort(function (a, b) { return a.r - b.r; });
    for (var i = 0; i < arr.length; i++) {
      var s = arr[i];
      if (T < s.born || s.alpha <= 0.01) continue;
      var spr = getSprite(s.color), sc = (s.r / 40) * s.sc * (s.scIn || 1);
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.ang); ctx.scale(sc, sc);
      ctx.globalAlpha = s.alpha;
      ctx.drawImage(spr, -96, -96);
      ctx.restore();
      if (s.w.mine) {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(-T * 0.4);
        ctx.globalAlpha = s.alpha * (0.35 + 0.15 * Math.sin(T * 2));
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.setLineDash([3, 6]);
        ctx.beginPath(); ctx.arc(0, 0, s.r * 1.8, 0, 6.2832); ctx.stroke(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawParts(dt) {
    var sp = getSpark();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy = p.vy * 0.97 + 18 * dt;
      var a = 1 - p.age / p.life;
      ctx.globalAlpha = a; var s = p.s * (0.6 + a);
      ctx.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (var j = ripples.length - 1; j >= 0; j--) {
      var r = ripples[j]; r.age += dt;
      if (r.age > 0.7) { ripples.splice(j, 1); continue; }
      var f = r.age / 0.7;
      ctx.strokeStyle = rgba(r.c, 0.6 * (1 - f)); ctx.lineWidth = 2 * (1 - f) + 0.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, 8 + f * 38, 0, 6.2832); ctx.stroke();
    }
  }

  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.2832, v = 40 + Math.random() * 150;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, age: 0, life: 0.7 + Math.random() * 0.9, s: 6 + Math.random() * 10 });
    }
  }

  function frame(ts) {
    raf = 0;
    if (!running || hiddenDoc) return;
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts; T += dt;

    // moslashuvchan sifat
    frames++; accDt += dt;
    if (frames === 90) {
      if (accDt / frames > 0.027 && DPR > 1.25 && !lowered) { lowered = true; DPR = 1.25; resize(true); }
      frames = 0; accDt = 0;
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0, W, H);
    drawTwinks();

    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      spawnMeteor(); if (Math.random() < 0.18) setTimeout(spawnMeteor, 250);
      nextMeteor = cfg.meteor * (0.6 + Math.random() * 0.8);
    }
    drawMeteors(dt);

    nextRotate -= dt;
    if (nextRotate <= 0) { nextRotate = cfg.rotate; if (stars.length) rotate(); }
    updateStars(dt);
    drawStars();
    drawParts(dt);
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!raf && running && !hiddenDoc) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function resize(force) {
    if (!cv) return;
    var par = cv.parentElement, nw = par.clientWidth, nh = par.clientHeight;
    if (!force && nw === W && nh === H) return;
    if (!lowered) DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = nw; H = nh;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx = cv.getContext('2d');
    setRegion();
    buildBg();
    // miltillovchilar
    var r = mulberry(777), n = Math.round(Math.min(110, W * H / 5500));
    twinks = [];
    for (var i = 0; i < n; i++) {
      twinks.push({ x: r() * W, y: r() * H * 0.74, s: 0.8 + r() * 1.5, sp: 0.5 + r() * 2.2, ph: r() * 6.28, amp: 0.5 + r() * 0.5, cross: r() < 0.25 });
    }
    stars.forEach(function (s) {
      s.bx = Math.min(region.x1, Math.max(region.x0, s.bx)); s.by = Math.min(region.y1, Math.max(region.y0, s.by));
    });
    start();
  }

  // ---------- tashqi API
  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    running = true;
    resize(true);
    window.addEventListener('resize', function () { resize(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { resize(); }, 200); });
    document.addEventListener('visibilitychange', function () {
      hiddenDoc = document.hidden; if (!hiddenDoc) start();
    });
    nextRotate = cfg.rotate;

    var down = null;
    cv.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    cv.addEventListener('pointerup', function (e) {
      if (!down) return;
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dur = performance.now() - down.t;
      down = null;
      if (moved > 14 || dur > 700) return;
      var rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
      var hit = null, bd = 1e9;
      stars.forEach(function (s) {
        if (s.state === 'out' || s.alpha < 0.4 || T < s.born) return;
        var d = Math.hypot(s.x - x, s.y - y), lim = Math.max(30, s.r * 1.9);
        if (d < lim && d < bd) { bd = d; hit = s; }
      });
      if (hit) {
        ripples.push({ x: hit.x, y: hit.y, age: 0, c: hit.color });
        burst(hit.x, hit.y, hit.color, 10);
        if (tapCb) tapCb(hit.w, hit);
      } else {
        ripples.push({ x: x, y: y, age: 0, c: '#cfd8ff' });
      }
    });
  }

  function norm(w) { w.likes = w.likes || 0; return w; }

  return {
    init: init,
    setConfig: function (c) {
      if (c.sky_max) cfg.max = c.sky_max;
      if (c.sky_rotate_sec) cfg.rotate = c.sky_rotate_sec;
      if (c.meteor_every_sec) cfg.meteor = c.meteor_every_sec;
    },
    setWishes: function (list) {
      pool = (list || []).map(norm);
      // ko'rinayotgan yulduzlar ma'lumotini yangilash
      var byId = {}; pool.forEach(function (w) { byId[w.id] = w; });
      stars.forEach(function (s) { if (byId[s.w.id]) { s.w = byId[s.w.id]; } });
      var live = stars.filter(function (s) { return s.state !== 'out'; }).length;
      if (live < cfg.max) spawnFromPool(cfg.max - live, true);
      start();
    },
    addWish: function (w, withBurst) {
      norm(w);
      pool.unshift(w);
      // eng eskisini bo'shatish
      var live = stars.filter(function (s) { return s.state === 'in'; });
      if (live.length >= cfg.max) {
        live.sort(function (a, b) { return a.born - b.born; });
        for (var i = 0; i < live.length; i++) { if (!live[i].w.mine) { live[i].state = 'leave'; break; } }
      }
      var s = makeStar(w, 0);
      s.state = 'in'; s.born = T;
      stars.push(s);
      if (withBurst) { burst(s.bx, s.by, s.color, 46); ripples.push({ x: s.bx, y: s.by, age: 0, c: s.color }); }
      start();
    },
    updateWish: function (id, patch) {
      pool.forEach(function (w) { if (w.id === id) Object.assign(w, patch); });
      stars.forEach(function (s) { if (s.w.id === id) Object.assign(s.w, patch); });
    },
    removeWish: function (id) {
      pool = pool.filter(function (w) { return w.id !== id; });
      stars.forEach(function (s) { if (s.w.id === id) s.state = 'leave'; });
    },
    onTap: function (fn) { tapCb = fn; },
    setRunning: function (b) { running = !!b; if (running) start(); },
    resize: function () { resize(); },
    count: function () { return stars.filter(function (s) { return s.state !== 'out'; }).length; },
    // sinov uchun
    _debug: function () { return { stars: stars, W: W, H: H, T: T }; }
  };
})();
