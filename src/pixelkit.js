// pixel kit
(function () {
'use strict';
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
function sprite(w, h, shape, mats, paint, opts = {}, reuse) {
  const c = reuse || document.createElement('canvas');
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'), M = new Array(w * h);
  const ext = {};
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const m = shape(i + 0.5, j + 0.5) || 0; M[j * w + i] = m;
    if (m) { const e = ext[m] || (ext[m] = { y0: j, y1: j }); e.y0 = Math.min(e.y0, j); e.y1 = Math.max(e.y1, j); }
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : M[j * w + i];
  const img = x.createImageData(w, h), d = img.data;
  const set = (i, j, col, a = 255) => { if (i < 0 || j < 0 || i >= w || j >= h) return; const k = (j * w + i) * 4, v = hex(col); d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = a; };
  const outline = opts.outline || '#1b1322';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const m = at(i, j);
    if (!m) { if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) set(i, j, outline); continue; }
    const mt = mats[m], e = ext[m];
    const low = (j - e.y0) / Math.max(1, e.y1 - e.y0) > (mt.band ?? 0.6);
    let col = low ? mt.lo : mt.base;
    if (at(i, j - 1) !== m || (at(i - 1, j) !== m && !low)) col = mt.hi;
    if (at(i, j + 1) !== m || at(i + 1, j) !== m) col = mt.dk || mt.lo;
    if (mt.edge && (at(i, j - 1) && at(i, j - 1) !== m)) col = outline;      // dark seam where it meets a different material
    set(i, j, col);
  }
  if (paint) paint((i, j, col, a) => set(Math.round(i), Math.round(j), col, a), at);
  x.putImageData(img, 0, 0);
  return c;
}
/* cache of the frames we already made: key -> canvas */
const cache = new Map();
function cached(key, make) { let c = cache.get(key); if (!c) { c = make(); if (cache.size > 800) cache.clear(); cache.set(key, c); } return c; }
/* draw a sprite with its anchor (ax, ay) at world (x, y), can be flipped, never scaled */
function blit(ctx, spr, ax, ay, x, y, flip, alpha = 1) {
  const w = spr.width, h = spr.height, dx = Math.round(x - ax), dy = Math.round(y - ay);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.translate(Math.round(x + ax), dy); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0, w, h); }
  else ctx.drawImage(spr, dx, dy, w, h);
  ctx.restore();
}
/* cut a piece out of a sheet, kept so it only happens once */
function crop(img, x, y, w, h) {
  return cached('crop:' + img.src.slice(-24) + ':' + x + ',' + y + ',' + w + ',' + h, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h); return c; });
}
/* which source lines to keep to go from n lines to m. repeats or drops the ones that look most like their neighbour */
function lines(n, m, cost) {
  const keep = Array(n).fill(1), used = Array(n).fill(0);
  for (let k = Math.abs(m - n); k > 0; k--) {
    let best = -1, bc = 1e9;
    for (let i = 1; i < n - 1; i++) { if (m < n && !keep[i]) continue; const c = cost[i] + used[i] * 12; if (c < bc) { bc = c; best = i; } }
    if (best < 0) break;
    keep[best] += m > n ? 1 : -1;
    for (let d = -3; d <= 3; d++) if (used[best + d] != null) used[best + d] += 4 - Math.abs(d);
  }
  const out = []; keep.forEach((c, i) => { for (; c > 0; c--) out.push(i); }); return out;
}
const costs = new WeakMap(), sizes = new WeakMap();
function stretch(spr, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const W = spr.width, H = spr.height; if (w === W && h === H) return spr;
  let m = sizes.get(spr); if (!m) sizes.set(spr, m = new Map());
  const key = w * 4096 + h; if (m.has(key)) return m.get(key);
  let q = costs.get(spr);
  if (!q) {
    q = { r: Array(H).fill(0), c: Array(W).fill(0) }; costs.set(spr, q);
    try {
      const d = new Uint32Array(spr.getContext('2d').getImageData(0, 0, W, H).data.buffer);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y + 1 < H && d[y * W + x] !== d[(y + 1) * W + x]) q.r[y]++; if (x + 1 < W && d[y * W + x] !== d[y * W + x + 1]) q.c[x]++; }
    } catch (e) { }
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const mid = document.createElement('canvas'); mid.width = w; mid.height = H;
  const a = mid.getContext('2d'), b = c.getContext('2d');
  lines(W, w, q.c).forEach((s, i) => a.drawImage(spr, s, 0, 1, H, i, 0, 1, H));
  lines(H, h, q.r).forEach((s, i) => b.drawImage(mid, 0, s, w, 1, 0, i, w, 1));
  m.set(key, c); return c;
}
/* a one pixel outline in a flat colour, for rivals in the dark */
const rims = new WeakMap();
function rim(spr, col) {
  let m = rims.get(spr); if (!m) rims.set(spr, m = {});
  if (m[col]) return m[col];
  const c = document.createElement('canvas'); c.width = spr.width + 2; c.height = spr.height + 2;
  const x = c.getContext('2d');
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(spr, dx, dy);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return (m[col] = c);
}
window.PK = { sprite, cached, blit, ell, crop, stretch, rim };
})();
