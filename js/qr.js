/* Tiny self-hosted QR code generator (byte mode, error correction M, versions 1-10 = up to ~213 characters).
   Usage: gciQR('https://gciindia.com/verify-certificate/?id=GCI-CERT-0001') -> '<svg ...>' string. No external library. */
(function () {
  'use strict';
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // ECC codewords per block, level M, versions 1..10
  var BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];            // number of blocks, level M
  var EXP = [], LOG = [];
  (function () { var x = 1, i; for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function raw(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
  function cap(v) { return Math.floor(raw(v) / 8) - ECC[v] * BLK[v]; }
  function gen(deg) { var r = [1], i, j; for (i = 0; i < deg; i++) { var n = []; for (j = 0; j <= r.length; j++) n.push(0); for (j = 0; j < r.length; j++) { n[j] ^= r[j]; n[j + 1] ^= mul(r[j], EXP[i]); } r = n; } return r; }
  function rem(data, g) { var deg = g.length - 1, res = [], i; for (i = 0; i < deg; i++) res.push(0); data.forEach(function (b) { var f = b ^ res.shift(); res.push(0); for (i = 0; i < deg; i++) res[i] ^= mul(g[i + 1], f); }); return res; }

  function encode(text) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), v, bits = [];
    for (v = 1; v <= 10; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap(v) * 8) break;
    if (v > 10) throw new Error('QR text too long');
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    var total = cap(v) * 8; put(0, Math.min(4, total - bits.length)); while (bits.length % 8) bits.push(0);
    for (var p = 0xEC; bits.length < total; p ^= 0xEC ^ 0x11) put(p, 8);
    var data = [], i, j; for (i = 0; i < bits.length; i += 8) { var b = 0; for (j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    var nb = BLK[v], ecl = ECC[v], rawCw = Math.floor(raw(v) / 8), nShort = nb - rawCw % nb, shortLen = Math.floor(rawCw / nb), g = gen(ecl), blocks = [], k = 0;
    for (i = 0; i < nb; i++) { var len = shortLen - ecl + (i < nShort ? 0 : 1), d = data.slice(k, k + len); k += len; blocks.push({ d: d, e: rem(d, g) }); }
    var out = [], maxD = 0; blocks.forEach(function (bl) { maxD = Math.max(maxD, bl.d.length); });
    for (i = 0; i < maxD; i++) blocks.forEach(function (bl) { if (i < bl.d.length) out.push(bl.d[i]); });
    for (i = 0; i < ecl; i++) blocks.forEach(function (bl) { out.push(bl.e[i]); });
    return { v: v, cw: out };
  }
  function alignPos(v) {
    if (v === 1) return []; var n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
    for (var p = size - 7; r.length < n; p -= step) r.splice(1, 0, p); return r;
  }
  function build(v, cw) {
    var n = v * 4 + 17, m = [], f = [], x, y;
    for (y = 0; y < n; y++) { m.push(new Array(n).fill(0)); f.push(new Array(n).fill(false)); }
    function set(x, y, b) { m[y][x] = b ? 1 : 0; f[y][x] = true; }
    for (x = 0; x < n; x++) { set(6, x, x % 2 === 0); set(x, 6, x % 2 === 0); }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), px = cx + dx, py = cy + dy; if (px >= 0 && px < n && py >= 0 && py < n) set(px, py, d !== 2 && d !== 4); } }
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    var ap = alignPos(v), na = ap.length, i, j;
    for (i = 0; i < na; i++) for (j = 0; j < na; j++) { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    function format(mask, t) {
      function ts(x, y, b) { t[y][x] = b ? 1 : 0; f[y][x] = true; }
      var data = mask, r = data, k; for (k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = ((data << 10) | r) ^ 0x5412; function bit(k) { return ((bits >>> k) & 1) === 1; }
      for (k = 0; k <= 5; k++) ts(8, k, bit(k)); ts(8, 7, bit(6)); ts(8, 8, bit(7)); ts(7, 8, bit(8)); for (k = 9; k < 15; k++) ts(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) ts(n - 1 - k, 8, bit(k)); for (k = 8; k < 15; k++) ts(8, n - 15 + k, bit(k)); ts(8, n - 8, true);
    }
    format(0, m);
    if (v >= 7) { var r = v, k; for (k = 0; k < 12; k++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var vb = (v << 12) | r; for (k = 0; k < 18; k++) { var c = ((vb >>> k) & 1) === 1, a = n - 11 + k % 3, b = Math.floor(k / 3); set(a, b, c); set(b, a, c); } }
    var idx = 0;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < n; vert++) for (j = 0; j < 2; j++) {
        var px = right - j, up = ((right + 1) & 2) === 0, py = up ? n - 1 - vert : vert;
        if (!f[py][px] && idx < cw.length * 8) { m[py][px] = (cw[idx >>> 3] >>> (7 - (idx & 7))) & 1; idx++; }
      }
    }
    return { n: n, m: m, f: f, format: format };
  }
  var MASKS = [
    function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x, y) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
  ];
  function penalty(m, n) {
    var p = 0, x, y, run, dark = 0;
    for (var pass = 0; pass < 2; pass++) for (y = 0; y < n; y++) { run = 1; for (x = 1; x < n; x++) { var a = pass ? m[x][y] : m[y][x], b = pass ? m[x - 1][y] : m[y][x - 1]; if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (m[y][x]) dark++;
    p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; return p;
  }
  function matrix(text) {
    var e = encode(text), q = build(e.v, e.cw), best = null, bestP = 1e9, mask, x, y;
    for (mask = 0; mask < 8; mask++) {
      var mm = q.m.map(function (r) { return r.slice(); });
      for (y = 0; y < q.n; y++) for (x = 0; x < q.n; x++) if (!q.f[y][x] && MASKS[mask](x, y)) mm[y][x] ^= 1;
      q.format(mask, mm); var p = penalty(mm, q.n); if (p < bestP) { bestP = p; best = mm; }
    }
    return best;
  }
  /* Returns an <svg> string. quiet = white border (in modules), fg/bg colours. */
  window.gciQR = function (text, opt) {
    opt = opt || {}; var quiet = opt.quiet == null ? 2 : opt.quiet, fg = opt.fg || '#0b1f4d', bg = opt.bg || '#ffffff';
    var m = matrix(String(text)), n = m.length, d = '', x, y, s = n + quiet * 2;
    for (y = 0; y < n; y++) { x = 0; while (x < n) { if (m[y][x]) { var st = x; while (x < n && m[y][x]) x++; d += 'M' + (st + quiet) + ' ' + (y + quiet) + 'h' + (x - st) + 'v1h-' + (x - st) + 'z'; } else x++; } }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges" width="100%" height="100%" role="img" aria-label="QR code"><rect width="' + s + '" height="' + s + '" fill="' + bg + '"/><path d="' + d + '" fill="' + fg + '"/></svg>';
  };
  window.gciQRMatrix = matrix;
})();
