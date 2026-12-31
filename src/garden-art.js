// garden art: the cherry trees, petals and small sprites. everything here is 1 art pixel = 1 game pixel
(function () {
'use strict';
const BLOOM = ['#3b1d4a', '#6b2a66', '#a63d7c', '#dc6a9c', '#f49ab4', '#ffc6c8', '#ffeadb'];
const BARK = ['#1a1024', '#33203a', '#553548', '#7c5058', '#a8776a'];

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

/* blossom lobes. 1 = shadow side, 2 = body, 3 = lit side. the light comes from the top left */
const LOBES = [
  ['...3333...', '.33333322.', '.333322222', '3333222222', '3332222222', '3322222221', '.222222211', '.222222111', '..2221111.', '....111...'],
  ['..3333..', '.333322.', '33332222', '33222222', '32222221', '.2222211', '.2222111', '...111..'],
  ['...33333....', '.3333333322.', '333333322222', '333332222222', '333222222221', '.32222222211', '.22222222111', '..222211111.', '....1111....'],
  ['.333..', '333222', '332222', '322221', '.22211', '..11..'],
];
const FLOWER = [['.6.', '656', '.6.'], ['66.', '656', '.66'], ['.66', '656', '66.']];

/* bark: a tapered line through points [x, y, half width] */
function limb(put, pts) {
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0, w0] = pts[k], [x1, y1, w1] = pts[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = Math.round(x0 + (x1 - x0) * f), y = Math.round(y0 + (y1 - y0) * f), w = Math.max(0, Math.round(w0 + (w1 - w0) * f));
      for (let o = -w; o <= w; o++) {
        const u = w ? o / w : 0, tone = w === 0 ? 1 : w === 1 ? (o < 0 ? 3 : o > 0 ? 0 : 2) : u < -0.7 ? 3 : u < -0.35 ? 4 : u < 0.1 ? 3 : u < 0.55 ? 2 : u < 0.9 ? 1 : 0;
        put(steep ? x + o : x, steep ? y : y + o, tone);
      }
    }
  }
}
/* a clump: lobes stacked back to front, dark at the bottom right, bright at the top left */
function clump(c, cx, cy, rx, ry, pal, big) {
  const L = [], set = big ? [0, 2, 0, 1] : [1, 3, 1, 3], step = big ? 7 : 5;
  for (let y = -ry, row = 0; y <= ry; y += step - 1, row++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 1)) ** 2));
    for (let x = -half + (row % 2 ? step / 2 : 0), i = 0; x <= half + 1; x += step + 1, i++) L.push([x, y, set[(row * 3 + i) % 4], row * 5 + i]);
  }
  // back rows first, the lit lobes land on top
  L.sort((a, b) => (b[1] + b[0] * 0.35) - (a[1] + a[0] * 0.35));
  for (const [x, y, s, id] of L) {
    const art = LOBES[s], d = (x / rx) * 0.45 + (y / ry) * 0.9;                // -1 lit .. 1 shaded
    const base = d > 0.62 ? 0 : d > 0.1 ? 1 : d > -0.5 ? 2 : 3;
    rows(c, art, cx + x - art[0].length / 2, cy + y - art.length / 2 + (id % 3) - 1, { 1: pal[base], 2: pal[base + 1], 3: pal[base + 2] });
  }
  return L;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* the great cherry tree. trunk, limbs and every clump are placed by hand */
function cherry() {
  const W = 392, H = 266, c = canvas(W, H), x = c.getContext('2d'), bark = (px, py, t) => { x.fillStyle = BARK[t]; x.fillRect(px, py, 1, 1); };
  const back = [[74, 128, 40, 22], [318, 126, 42, 22], [140, 74, 44, 26], [252, 70, 46, 26], [196, 44, 46, 24], [196, 104, 44, 22]];
  const front = [[36, 146, 27, 17], [356, 144, 27, 17], [100, 98, 38, 24], [294, 94, 40, 24], [62, 112, 28, 17], [334, 106, 28, 17],
    [92, 152, 26, 14], [300, 152, 28, 14], [152, 48, 38, 22], [242, 44, 40, 22], [196, 24, 36, 16], [150, 112, 27, 15], [244, 114, 28, 15], [198, 76, 36, 20]];
  const shade = [BLOOM[0], BLOOM[0], BLOOM[1], BLOOM[1], BLOOM[2], BLOOM[2]];
  for (const [cx, cy, rx, ry] of back) clump(x, cx, cy + 6, rx, ry, shade, true);
  // twigs first, then the big limbs, then the trunk over the joins
  for (const p of [
    [[150, 172, 2], [118, 160, 2], [96, 150, 1], [70, 146, 1], [44, 150, 0]], [[118, 160, 2], [104, 134, 1], [88, 112, 1], [70, 104, 0]],
    [[246, 170, 2], [276, 158, 2], [302, 150, 1], [330, 144, 1], [352, 148, 0]], [[276, 158, 2], [288, 132, 1], [304, 108, 1], [322, 100, 0]],
    [[178, 150, 2], [160, 122, 2], [152, 96, 1], [146, 62, 0]], [[216, 148, 2], [234, 120, 2], [242, 92, 1], [250, 56, 0]], [[197, 150, 3], [198, 116, 2], [194, 84, 1], [198, 44, 0]],
    [[190, 208, 7], [176, 186, 6], [150, 172, 4], [124, 163, 2]], [[204, 206, 7], [222, 184, 6], [246, 170, 4], [272, 160, 2]],
    [[192, 200, 7], [182, 172, 5], [176, 146, 3], [164, 126, 2]], [[202, 200, 7], [212, 170, 5], [218, 146, 3], [230, 124, 2]], [[197, 204, 7], [198, 170, 5], [197, 146, 3]],
  ]) limb(bark, p);
  // roots, then the trunk with a slow S bend
  for (const p of [[[186, 240, 5], [168, 251, 3], [146, 257, 2], [122, 259, 0]], [[208, 240, 5], [226, 251, 3], [250, 257, 2], [276, 259, 0]],
    [[190, 244, 5], [180, 255, 3], [166, 260, 1]], [[204, 244, 5], [214, 255, 3], [230, 260, 1]]]) limb(bark, p);
  limb(bark, [[197, 192, 9], [193, 206, 10], [190, 220, 11], [193, 234, 13], [197, 246, 16], [198, 258, 19]]);
  // bark grooves and a knot
  for (const [gx, gy, n, d] of [[194, 200, 14, -1], [199, 206, 16, -1], [187, 216, 14, 0], [195, 222, 20, 1], [184, 230, 18, 0], [203, 232, 22, 1], [190, 238, 18, 1], [180, 244, 13, -1]])
    for (let i = 0; i < n; i++) bark(gx + Math.trunc(i * d / 7), gy + i, i < 2 || i > n - 3 ? 1 : 0);
  rows(x, ['.1111.', '144401', '140001', '130001', '.1331.'], 192, 214, BARK);
  for (const [cx, cy, rx, ry] of front) clump(x, cx, cy, rx, ry, BLOOM, true);
  // single flowers: along the lit edges and hanging off the ends
  const F = { 6: BLOOM[6], 5: BLOOM[4] }, S = { 6: BLOOM[4], 5: BLOOM[2] };
  [[24, 134], [42, 128], [50, 98], [66, 94], [84, 78], [104, 74], [76, 88], [128, 34], [146, 26], [166, 32], [180, 10], [198, 6], [216, 12], [226, 26], [244, 20], [262, 30],
    [274, 74], [292, 70], [312, 78], [322, 92], [340, 90], [344, 130], [362, 128], [134, 98], [152, 98], [228, 100], [246, 100], [180, 58], [200, 58], [212, 66], [110, 88], [286, 86]].forEach(([fx, fy], i) => rows(x, FLOWER[i % 3], fx, fy, F));
  [[14, 160], [28, 168], [50, 164], [76, 168], [104, 168], [124, 126], [150, 130], [184, 98], [214, 98], [238, 132], [266, 130], [284, 168], [312, 168], [338, 164], [366, 164], [378, 156], [120, 116], [274, 114]].forEach(([fx, fy], i) => rows(x, FLOWER[i % 3], fx, fy, S));
  // sap lights up the grooves, two frames
  const vein = [];
  for (const [vx, vy, n] of [[196, 200, 9], [190, 212, 11], [186, 232, 10], [197, 236, 12], [202, 246, 9]]) for (let i = 0; i < n; i++) if (i % 4 !== 3) vein.push([vx + (i >> 2), vy + i]);
  return { c, vein, ax: 198, ay: 259 };
}
/* small trees for the far grove, drawn small instead of shrunk */
function grove(kind) {
  const W = 120, H = 108, c = canvas(W, H), x = c.getContext('2d'), pal = ['#5a3a72', '#6d4482', '#824f90', '#965c9c', '#a86aa6', '#b878ae'], bk = ['#46305e', '#46305e', '#503768', '#5a3a72', '#5a3a72'];
  const bark = (px, py, t) => { x.fillStyle = bk[t]; x.fillRect(px, py, 1, 1); };
  if (kind) {
    limb(bark, [[60, 107, 5], [58, 88, 3], [62, 70, 3], [60, 50, 2]]); limb(bark, [[60, 74, 2], [42, 60, 1], [28, 54, 0]]); limb(bark, [[62, 72, 2], [80, 58, 1], [94, 52, 0]]);
    for (const k of [[28, 52, 18, 11], [94, 50, 18, 11], [48, 36, 20, 13], [76, 34, 20, 13], [62, 20, 18, 10], [62, 50, 15, 8]]) clump(x, ...k, pal, false);
  } else {
    limb(bark, [[56, 107, 4], [60, 92, 3], [57, 78, 2]]); limb(bark, [[58, 82, 2], [44, 72, 1], [34, 68, 0]]); limb(bark, [[58, 80, 1], [74, 70, 1], [84, 66, 0]]);
    for (const k of [[36, 66, 14, 9], [82, 64, 14, 9], [48, 54, 15, 10], [70, 52, 16, 10], [59, 42, 13, 7]]) clump(x, ...k, pal, false);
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
