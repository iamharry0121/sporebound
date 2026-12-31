// garden art: the cherry trees, petals and small sprites. everything here is 1 art pixel = 1 game pixel
(function () {
'use strict';
const BLOOM = ['#3b1d4a', '#6b2a66', '#a63d7c', '#dc6a9c', '#f593ba', '#ffc2d8', '#ffe9ee'];
const BARK = ['#190f24', '#33203a', '#553548', '#7c5058', '#a8776a'];

/* stamp a sprite made of text rows. '.' is empty, every other character looks up a colour */
function rows(c, art, x, y, pal, flip) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < art.length; j++) for (let i = 0, n = art[j].length; i < n; i++) {
    const col = pal[art[j][flip ? n - 1 - i : i]]; if (!col) continue;
    c.fillStyle = col; c.fillRect(x + i, y + j, 1, 1);
  }
}
/* scale2x: doubles a text sprite and redraws the corners, so it stays at one pixel size */
function epx(art) {
  const H = art.length, W = art[0].length, at = (x, y) => art[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))], out = [];
  for (let y = 0; y < H; y++) {
    let a = '', b = '';
    for (let x = 0; x < W; x++) {
      const p = at(x, y), u = at(x, y - 1), l = at(x - 1, y), r = at(x + 1, y), d = at(x, y + 1), ok = u !== d && l !== r;
      a += (ok && l === u ? l : p) + (ok && u === r ? r : p); b += (ok && l === d ? l : p) + (ok && d === r ? r : p);
    }
    out.push(a, b);
  }
  return out;
}

/* blossom shapes for the edges of the crown. the insides stay flat, only the outline is blossom */
const BUDS = [
  ['....##....', '#...##.##.', '###.#####.', '.########.', '..########', '.#########', '########..', '##.####.#.', '...##.###.', '...#...##.'],
  ['.#...', '###.#', '#####', '.####', '##.#.'],
  ['...##..#', '##.##.##', '#######.', '.######.', '.#######', '########', '##.##.##', '...##...'],
  ['.##.', '####', '####', '.##.'],
  ['..##.....##', '..###.####.', '#..#######.', '##########.', '.##########', '..#########', '.#######..#', '####.###...', '##...##....'],
  ['.#.', '###', '.#.'],
];
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function dice(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

/* one flat shape made of ovals [x, y, rx, ry], with blossoms stamped along its edge at uneven gaps */
function shape(c, W, H, ovals, col, rnd, small) {
  const M = new Uint8Array(W * H), edge = [];
  for (const [ox, oy, rx, ry] of ovals) for (let y = Math.max(0, Math.ceil(oy - ry)); y <= Math.min(H - 1, oy + ry); y++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((y - oy) / ry) ** 2)); for (let x = Math.max(0, Math.round(ox - w)); x <= Math.min(W - 1, ox + w); x++) M[y * W + x] = 1;
  }
  c.fillStyle = col;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y * W + x]) {
    c.fillRect(x, y, 1, 1); if (!M[y * W + x - 1] || !M[y * W + x + 1] || !M[(y - 1) * W + x] || !M[(y + 1) * W + x]) edge.push([x, y]);
  }
  const put = [];
  for (let k = edge.length - 1; k > 0; k--) { const r = Math.floor(rnd() * (k + 1)); [edge[k], edge[r]] = [edge[r], edge[k]]; }
  for (const [x, y] of edge) {
    const gap = small ? 4 + rnd() * 3 : 8 + rnd() * 5; if (put.some(q => Math.hypot(q[0] - x, q[1] - y) < gap)) continue;
    put.push([x, y]);
    const b = BUDS[small ? [1, 3, 1, 1][Math.floor(rnd() * 4)] : [0, 2, 4, 0, 4, 1][Math.floor(rnd() * 6)]];
    rows(c, b, x - (b[0].length >> 1), y - (b.length >> 1), { '#': col }, rnd() < 0.5);
  }
}
/* a tier of the crown: shaded belly, body, moonlit top. bumps give it a lumpy cloud outline */
function tier(c, W, H, [x, y, rx, ry], tones, rnd, small) {
  const at = (dx, dy, sx, sy) => [x + dx * rx, y + dy * ry, rx * sx, ry * sy];
  const n = Math.max(3, Math.round(rx / (small ? 7 : 11))), body = [], belly = [at(0, 0.5, 0.78, 0.5)], lit = [], top = [];
  for (let i = 0; i < n; i++) {      // round lumps along the tier, taller in the middle, each with its own light
    const f = n > 1 ? i / (n - 1) * 2 - 1 : 0, r = (0.5 + rnd() * 0.25) * ry, dx = f * (rx - r * 0.9), dy = f * f * ry * 0.45 - ry * (0.18 + rnd() * 0.3), k = 1.25 + rnd() * 0.3;
    body.push([x + dx, y + dy, r * k, r]); belly.push([x + dx * 0.92, y + dy + ry * (0.75 + rnd() * 0.3), r * k * 0.9, r * 0.7]);
    if (f > -0.75) lit.push([x + dx + r * 0.2, y + dy - r * 0.34, r * k * 0.95, r * 0.66]);
    if (f > -0.1) top.push([x + dx + r * 0.36, y + dy - r * 0.56, r * k * 0.66, r * 0.4]);
  }
  body.push(at(0, -0.05, 0.8, 0.42));
  shape(c, W, H, belly, tones[0], rnd, small); shape(c, W, H, body, tones[1], rnd, small);
  if (tones[2]) shape(c, W, H, lit, tones[2], rnd, small);
  if (tones[3]) shape(c, W, H, top, tones[3], rnd, true);
  if (!small) for (const [bx, by, brx, bry] of body.slice(0, n)) {      // single blossoms where light breaks into shade
    const b = BUDS[rnd() < 0.5 ? 1 : 3], px = bx - brx * (0.2 + rnd() * 0.5), py = by + bry * (0.35 + rnd() * 0.4); rows(c, b, px, py, { '#': tones[2] }); if (rnd() < 0.5) rows(c, BUDS[5], px + 7, py + 4, { '#': tones[1] });
  }
}

/* smooth path through hand placed points [x, y, half width] */
function path(pts, step = 0.02) {
  const out = [], g = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let f = 0; f < 1; f += step) {
    const [p, q, r, s] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1, 2].map(k => 0.5 * (2 * q[k] + (r[k] - p[k]) * f + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * f * f + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * f * f * f)));
  }
  out.push(pts[pts.length - 1]); return out;
}
/* bark follows the path. tone(u, s) picks a flat colour: u goes across from -1 to 1, s along from 0 to 1 */
function bark(c, pts, pal, tone) {
  const P = path(pts, 0.008);
  P.forEach(([x, y, w], i) => {
    const [nx, ny] = P[Math.min(P.length - 1, i + 1)], [mx, my] = P[Math.max(0, i - 1)], L = Math.hypot(nx - mx, ny - my) || 1, px = -(ny - my) / L, py = (nx - mx) / L, n = Math.ceil(w * 2.5) || 1;
    for (let k = -n; k <= n; k++) { const u = k / n; c.fillStyle = pal[tone(u, i / P.length)]; c.fillRect(Math.round(x + px * u * w), Math.round(y + py * u * w), 1, 1); }
  });
}
const twig = () => 0, limb = u => (u < -0.35 ? 1 : 0);

/* the great cherry tree. it leans over whoever stands under it, and the moon lights it from the right */
function cherry() {
  const W = 404, H = 264, c = canvas(W, H), x = c.getContext('2d'), rnd = dice(77), B = BLOOM;
  const far = [B[2], B[3], B[4]], mid = [B[2], B[4], B[5]], near = [B[3], B[4], B[5], B[6]];
  // the dark inside of the crown
  shape(x, W, H, [[112, 126, 74, 17], [70, 128, 40, 12], [206, 112, 100, 30], [296, 124, 62, 17], [330, 126, 34, 12]], B[1], rnd);
  shape(x, W, H, [[92, 134, 50, 8], [150, 128, 40, 12], [312, 132, 44, 8]], B[2], rnd);
  // branches, thin and forking, over the dark
  for (const b of [
    [[207, 158, 6], [188, 146, 4], [160, 142, 3], [128, 139, 2], [96, 132, 1], [66, 130, 0]], [[128, 139, 2], [112, 128, 1], [92, 121, 0]], [[160, 142, 3], [146, 128, 2], [128, 116, 1], [118, 104, 0]],
    [[146, 128, 1], [148, 114, 1], [142, 100, 0]], [[188, 146, 4], [180, 128, 2], [170, 112, 1], [168, 94, 0]], [[96, 132, 1], [84, 139, 0], [72, 141, 0]],
    [[208, 154, 6], [211, 134, 4], [204, 114, 3], [208, 92, 1], [204, 76, 0]], [[211, 134, 3], [224, 118, 2], [232, 100, 1], [230, 84, 0]],
    [[209, 160, 6], [226, 146, 4], [250, 141, 3], [280, 136, 2], [310, 134, 1], [344, 127, 0]], [[250, 141, 3], [262, 126, 2], [268, 110, 1], [280, 98, 0]], [[280, 136, 2], [296, 124, 1], [306, 112, 0]], [[262, 126, 1], [250, 114, 1], [248, 100, 0]],
  ]) bark(x, b, BARK, b[0][2] > 2 ? limb : twig);
  // roots, then the trunk: a slow twist, wide at the foot
  for (const r of [[[254, 246, 7], [268, 253, 4], [278, 257, 2], [287, 262, 0]], [[238, 246, 7], [220, 254, 4], [204, 257, 2], [186, 262, 0]], [[250, 250, 6], [262, 258, 3], [278, 263, 1]], [[242, 250, 6], [234, 259, 3], [222, 263, 1]]]) bark(x, r, BARK, u => (u < -0.4 ? 2 : u < 0.2 ? 1 : 0));
  bark(x, [[246, 264, 23], [246, 250, 17], [243, 234, 13], [234, 216, 11], [220, 199, 10], [208, 182, 9], [205, 166, 9], [209, 150, 7]], BARK, (u, s) => {
    const v = -u + Math.sin(s * 7) * 0.16;                                                       // the right side faces the moon
    if (v < -0.72) return 3; if (v < -0.5) return 2;
    if (Math.abs(v + 0.18 - s * 0.25) < 0.09 && s > 0.06 && s < 0.7) return 0;                     // long folds that twist with the trunk
    if (v > -0.12 + s * 0.25 && v < 0.06 + s * 0.25 && s < 0.62) return 2;
    if (Math.abs(v - 0.42 + s * 0.2) < 0.07 && s < 0.5) return 2;
    return v < 0.34 ? 1 : 0;
  });
  // the crown, back to front. low and long on the left, high on the right
  for (const [t, k] of [
    [[236, 28, 40, 20], near], [[180, 48, 38, 18], far], [[296, 50, 40, 18], mid], [[232, 60, 50, 19], near],
    [[122, 76, 42, 16], far], [[342, 82, 38, 16], mid], [[172, 82, 46, 17], mid], [[284, 86, 50, 17], near],
    [[66, 104, 40, 13], mid], [[366, 112, 27, 10], near], [[222, 104, 46, 14], mid], [[118, 110, 44, 14], near], [[320, 110, 38, 12], mid], [[42, 124, 26, 8], mid],
  ]) tier(x, W, H, t, k, rnd);
  // a few loose blossoms coming off the ends
  for (const [px, py, k, t] of [[6, 128, 5, 5], [16, 138, 3, 4], [58, 140, 5, 3], [102, 141, 3, 3], [150, 128, 5, 4], [396, 126, 5, 5], [384, 134, 3, 4], [350, 140, 5, 3], [310, 142, 5, 3], [262, 126, 5, 4]]) rows(x, BUDS[k], px, py, { '#': B[t] });
  return { c, ax: 192, ay: 259 };
}
/* small trees for the far grove, drawn small instead of shrunk */
function grove(kind) {
  const W = 128, H = 104, c = canvas(W, H), x = c.getContext('2d'), rnd = dice(kind ? 31 : 12), pal = ['#5a3272', '#6d4482', '#824f90', '#a1548e'], wood = ['#46305e', '#503768'];
  if (kind) {
    shape(x, W, H, [[62, 54, 46, 11]], pal[0], rnd, true);
    bark(x, [[60, 104, 6], [58, 90, 4], [66, 76, 3], [62, 60, 2]], wood, limb); bark(x, [[64, 74, 2], [46, 62, 1], [28, 58, 0]], wood, twig); bark(x, [[65, 74, 2], [82, 62, 1], [100, 58, 0]], wood, twig);
    for (const t of [[70, 27, 24, 13], [44, 34, 25, 12], [94, 38, 22, 11], [62, 42, 28, 11], [24, 50, 18, 7], [104, 52, 16, 6]]) tier(x, W, H, t, pal.slice(1), rnd, true);
  } else {
    shape(x, W, H, [[60, 66, 34, 9]], pal[0], rnd, true);
    bark(x, [[70, 104, 5], [68, 92, 3], [58, 82, 3], [60, 68, 1]], wood, limb); bark(x, [[59, 80, 1], [44, 72, 1], [32, 70, 0]], wood, twig); bark(x, [[60, 80, 1], [76, 70, 0], [86, 68, 0]], wood, twig);
    for (const t of [[56, 42, 21, 11], [80, 52, 19, 9], [38, 54, 19, 9], [60, 58, 22, 8]]) tier(x, W, H, t, pal.slice(1), rnd, true);
  }
  return c;
}

/* falling petals: four tumbling frames. near ones are bigger drawings, not scaled copies */
const PETAL = [['.55', '554', '54.'], ['555', '444'], ['55.', '455', '.45'], ['54', '54', '4.']];
const PETAL_NEAR = [['...555', '..5555', '.55554', '55554.', '4544..'], ['.55555.', '5555554', '.44444.'], ['555...', '5555..', '45555.', '.45555', '..4454'], ['.55.', '5554', '5554', '5554', '.54.']];
const PETAL_COL = [{ 5: BLOOM[5], 4: BLOOM[4] }, { 5: BLOOM[4], 4: BLOOM[3] }, { 5: BLOOM[6], 4: BLOOM[5] }];
function petal(c, x, y, frame, col, near) { rows(c, (near ? PETAL_NEAR : PETAL)[frame & 3], x, y, PETAL_COL[col % 3]); }

/* the face in the hood, redrawn at the size it is shown */
const FACE = ['...34444....', '..34444443..', '.3444444433.', '.3445544432.', '344444444332', '311144431112', '300044330002', '330044330022', '344444543332', '.34444543322', '.34434433232', '.33422222321', '..334443321.', '..233333221.', '...2333221..', '....22211...'];
const FACE_PAL = { 5: '#f1ede2', 4: '#ddd7c7', 3: '#c2bba8', 2: '#a29a86', 1: '#7a7364', 0: '#07060c' };

/* small arrows for the eight directions */
const ARROW = [['..#..', '..##.', '#####', '..##.', '..#..'], ['.####', '..###', '.####', '###.#', '##...']];
function arrow(c, x, y, dir, col) {
  dir = ((dir % 8) + 8) % 8; let a = ARROW[dir & 1];                          // 0 = right, then clockwise
  const turn = m => m[0].split('').map((_, i) => m.map(r => r[i]).reverse().join(''));
  for (let k = 0, n = dir & 1 ? ((dir + 1) >> 1) % 4 : dir >> 1; k < n; k++) a = turn(a);
  rows(c, a, x - 2, y - 2, { '#': col });
}
/* the floating relic */
const RELIC = ['.....#.....', '....#b#....', '...#bbb#...', '..#bwbbb#..', '.#bwwbbbb#.', '#bbwwbbbbs#', '#bbwbbbbbs#', '.#bbbbbbs#.', '.#bbbbbbs#.', '.#bbbbbss#.', '..#bbbss#..', '..#bbsss#..', '...#####...'];

window.GART = { rows, epx, cherry, grove, petal, arrow, FACE, FACE_PAL, RELIC, BLOOM, BARK };
})();
