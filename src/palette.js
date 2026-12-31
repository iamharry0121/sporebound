// the master palette. every frame gets snapped to these colours, so nothing on screen is ever off palette
(function () {
'use strict';
const COLORS = [
  '#0f0d16', '#1c1a2b', '#2d2838', '#443543',      // ink
  '#33203a', '#553548', '#7c5058', '#a8776a',      // bark
  '#3b1d4a', '#6b2a66', '#a63d7c', '#dc6a9c', '#f593ba', '#ffc2d8', '#ffe9ee',      // blossom
  '#2a1d4a', '#3f2760', '#5a3272', '#7b4084', '#a1548e', '#c97096',      // dusk
  '#8c7452', '#bba47a', '#e3d3ac', '#f6ecd2',      // bone
  '#102b2e', '#1f5c58', '#2f8a80', '#5cc8b4', '#9ff4dc', '#eafff6',      // moss
  '#353853', '#4c5aa6', '#6f8be0', '#9db2f5', '#cddcff', '#9ff4ff',      // glow
  '#46262b', '#75352f', '#b8573c', '#e0564c', '#ffa040', '#ffd27a',      // ember
  '#3f7a22', '#8fdc4a', '#eaff8a',      // toxin
  '#b46ae0', '#c9a2ff', '#ff8fd8',      // violet
  '#12141f', '#1b2333', '#241c18', '#3a2c22', '#190f24', '#2a1a36',      // night
  '#ffffff',      // white
  // the air of each level: mint, honey, moss, rose, fog, ember, violet
  '#1f4240', '#296d65', '#307e75', '#53a69d', '#9cb7b9', '#c0ddd8', '#0e1a1c', '#6a838b',
  '#859ba3', '#05070a', '#414f65', '#4aabff', '#7dc4ff', '#a091b1', '#776176', '#9d63ad',
  '#fd4bd8', '#7c6d5c', '#867b6a', '#b1ab93', '#c1b99e', '#132c1b', '#3a403b', '#546653',
  '#7b977a', '#95da82', '#9bfe4b', '#272d2a', '#3fae84', '#70d6b9', '#43fecd', '#c9ffee',
];
const rgb = COLORS.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
/* colour distance in oklab, so "nearest" means nearest to the eye */
const lin = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
function lab(r, g, b) {
  r = lin[r]; g = lin[g]; b = lin[b];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const PL = rgb.map(c => lab(...c));
function nearest(r, g, b) {
  const [L, A, B] = lab(r, g, b); let best = 0, bd = 1e9;
  for (let i = 0; i < PL.length; i++) { const p = PL[i], d = (p[0] - L) ** 2 + 2.6 * ((p[1] - A) ** 2 + (p[2] - B) ** 2); if (d < bd) { bd = d; best = i; } }
  return best;
}
/* 64x64x64 lookup, laid out as 8x8 tiles of red by green, one tile per blue */
const S = 512, lut = new Uint8Array(S * S * 4), at = (r, g, b) => (((b >> 3) * 64 + g) * S + (b & 7) * 64 + r) * 4;
for (let b = 0; b < 64; b++) for (let g = 0; g < 64; g++) for (let r = 0; r < 64; r++) {
  const c = rgb[nearest((r * 255 / 63) | 0, (g * 255 / 63) | 0, (b * 255 / 63) | 0)], k = at(r, g, b); lut[k] = c[0]; lut[k + 1] = c[1]; lut[k + 2] = c[2]; lut[k + 3] = 255;
}
for (const c of rgb) { const k = at(c[0] >> 2, c[1] >> 2, c[2] >> 2); lut[k] = c[0]; lut[k + 1] = c[1]; lut[k + 2] = c[2]; }      // palette colours always map to themselves

/* the shader: read a pixel, look it up, write it back. nearest filtering everywhere */
let gl = null, out = null;
function setup(W, H) {
  out = document.createElement('canvas'); out.width = W; out.height = H;
  gl = out.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D f,l;void main(){
    vec3 c=floor(floor(texture2D(f,v).rgb*255.+.5)/4.);
    vec2 t=vec2(mod(c.b,8.),floor(c.b/8.));
    gl_FragColor=vec4(texture2D(l,(t*64.+c.rg+.5)/512.).rgb,1.);}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const tex = u => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); };
  tex(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut); gl.uniform1i(gl.getUniformLocation(p, 'l'), 1);
  tex(0); gl.uniform1i(gl.getUniformLocation(p, 'f'), 0);
  out.addEventListener('webglcontextlost', () => { gl = null; });
}
let cpu = null;
function snap(src) {
  if (!out) setup(src.width, src.height);
  try {
    if (gl) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return out; }
    if (!cpu) { cpu = document.createElement('canvas'); cpu.width = src.width; cpu.height = src.height; }      // no webgl: same lookup by hand
    const im = src.getContext('2d').getImageData(0, 0, src.width, src.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const k = at(d[i] >> 2, d[i + 1] >> 2, d[i + 2] >> 2); d[i] = lut[k]; d[i + 1] = lut[k + 1]; d[i + 2] = lut[k + 2]; d[i + 3] = 255; }
    cpu.getContext('2d').putImageData(im, 0, 0); return cpu;
  } catch (e) { return src; }      // opened straight from disk, the browser won't let us read pixels
}
/* let a finished picture keep its own exact colours through the snap */
function keep(c) {
  try {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) { const k = at(d[i] >> 2, d[i + 1] >> 2, d[i + 2] >> 2); lut[k] = d[i]; lut[k + 1] = d[i + 1]; lut[k + 2] = d[i + 2]; }
    if (gl) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut); gl.activeTexture(gl.TEXTURE0); }
  } catch (e) { }
}
window.PAL = { COLORS, snap, nearest, keep };
})();
