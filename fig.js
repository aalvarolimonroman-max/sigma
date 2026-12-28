// Ejemplos animados. Cada ejercicio corporal son dos posturas (a, b) de una figura vista de lado.
// Ángulos en grados: 0 derecha, 90 abajo, 180 izquierda, -90 arriba.
// t tronco (de cadera a hombro), l [muslo, pierna], a [brazo, antebrazo]; l2 y a2, el otro lado.
// pin: qué punto queda fijo ('foot', 'hand', 'hip', 'sho') y dónde. on: parte que trabaja.
// malla media con los dos centros de ojo añadidos
const CANON = (() => { const v = MESH_V.map(p => p.slice()), m = (a, b) => [0, 1, 2].map(i => (v[a][i] + v[b][i]) / 2); v[468] = m(33, 133); v[473] = m(263, 362); return v; })();
const R = Math.PI / 180, LEN = { t: 52, l: [44, 42], a: [30, 28] };
const FIG = {
  sentadilla: { on: 'l', pin: 'foot', at: [90, 144], a: { t: -88, l: [88, 90], a: [70, 60] }, b: { t: -58, l: [5, 112], a: [5, -5] } },
  goblet: { on: 'l', pin: 'foot', at: [90, 144], w: 1, a: { t: -88, l: [88, 90], a: [75, -45] }, b: { t: -62, l: [5, 112], a: [70, -45] } },
  barra: { on: 'l', pin: 'foot', at: [90, 144], bar: 'sho', a: { t: -86, l: [88, 90], a: [110, -80] }, b: { t: -56, l: [5, 112], a: [130, -60] } },
  silla: { on: 'l', pin: 'foot', at: [90, 144], box: [28, 108, 44], a: { t: -88, l: [88, 90], a: [70, 60] }, b: { t: -64, l: [6, 100], a: [5, -5] } },
  zancada: { on: 'l', pin: 'foot', at: [120, 144], a: { t: -90, l: [65, 100], l2: [115, 120], a: [95, 80] }, b: { t: -88, l: [5, 92], l2: [95, 168], a: [95, 80] } },
  rumano: { on: 'l', pin: 'foot', at: [90, 144], w: 1, a: { t: -90, l: [90, 90], a: [90, 90] }, b: { t: -12, l: [72, 95], a: [90, 90] } },
  puente: { on: 'l', pin: 'sho', at: [40, 138], a: { t: 180, l: [-57, 66], a: [2, 0] }, b: { t: 155, l: [-25, 88], a: [6, 0] } },
  hipthrust: { on: 'l', pin: 'sho', at: [50, 104], box: [22, 108, 34], a: { t: 215, l: [-40, 75], a: [40, 20] }, b: { t: 180, l: [0, 90], a: [15, 0] } },
  flexion: { on: 'a', pin: 'foot', at: [25, 140], a: { t: -22, l: [158, 158], a: [90, 90] }, b: { t: -8, l: [172, 172], a: [170, 60] } },
  flexionalta: { on: 'a', pin: 'foot', at: [25, 140], box: [116, 107, 40], a: { t: -42, l: [138, 138], a: [90, 90] }, b: { t: -28, l: [152, 152], a: [165, 55] } },
  banca: { on: 'a', pin: 'hip', at: [100, 100], w: 1, box: [36, 108, 76], a: { t: 180, l: [12, 90], a: [-90, -90] }, b: { t: 180, l: [12, 90], a: [35, -90] } },
  hombro: { on: 'a', pin: 'foot', at: [90, 144], w: 1, a: { t: -90, l: [90, 90], a: [60, -85] }, b: { t: -90, l: [90, 90], a: [-88, -88] } },
  pike: { on: 'a', pin: 'foot', at: [40, 144], a: { t: 50, l: [120, 120], a: [48, 48] }, b: { t: 62, l: [116, 116], a: [130, 20] } },
  remo: { on: 'a', pin: 'foot', at: [70, 144], w: 1, a: { t: -25, l: [76, 95], a: [90, 90] }, b: { t: -25, l: [76, 95], a: [200, 88] } },
  remomesa: { on: 'a', pin: 'foot', at: [170, 144], top: 1, a: { t: 200, l: [20, 20], a: [-90, -90] }, b: { t: 212, l: [32, 32], a: [-160, -60] } },
  dominada: { on: 'a', pin: 'hand', at: [100, 14], top: 1, a: { t: -90, l: [60, 135], a: [-90, -90] }, b: { t: -96, l: [60, 135], a: [25, -100] } },
  jalon: { on: 'a', pin: 'hip', at: [80, 104], box: [58, 112, 44], bar: 'hand', a: { t: -92, l: [0, 90], a: [-75, -80] }, b: { t: -100, l: [0, 90], a: [65, -75] } },
  curl: { on: 'a', pin: 'foot', at: [90, 144], w: 1, a: { t: -90, l: [90, 90], a: [92, 85] }, b: { t: -90, l: [90, 90], a: [88, -60] } },
  triceps: { on: 'a', pin: 'foot', at: [90, 144], w: 1, a: { t: -90, l: [90, 90], a: [-80, -215] }, b: { t: -90, l: [90, 90], a: [-85, -90] } },
  talones: { on: 'l', pin: 'foot', at: [90, 144], a: { t: -90, l: [90, 90], a: [90, 85], f: 0 }, b: { t: -90, l: [90, 90], a: [90, 85], f: 45, dy: -9 } },
  plancha: { on: 't', pin: 'foot', at: [25, 140], a: { t: -9, l: [171, 171], a: [92, 2] }, b: { t: -12, l: [168, 168], a: [90, 2] } },
  bicho: { on: 't', pin: 'hip', at: [100, 134], a: { t: 180, l: [-90, 0], l2: [-90, 0], a: [-90, -90], a2: [-90, -90] }, b: { t: 180, l: [-90, 0], l2: [-12, -8], a: [-90, -90], a2: [-168, -172] } },
  perro: { on: 't', pin: 'hip', at: [80, 98], a: { t: -14, l: [90, 178], l2: [90, 178], a: [90, 90], a2: [90, 90] }, b: { t: -14, l: [90, 178], l2: [178, 180], a: [90, 90], a2: [-8, -6] } },
  caminar: { on: 'l', pin: 'hip', at: [90, 58], a: { t: -86, l: [62, 82], l2: [112, 128], a: [115, 70], a2: [62, 25] }, b: { t: -86, l: [112, 128], l2: [62, 82], a: [62, 25], a2: [115, 70] } },
};
const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
function pose(f, k) {
  const p = { t: lerp(f.a.t, f.b.t, k), l: lerp(f.a.l, f.b.l, k), a: lerp(f.a.a, f.b.a, k), f: lerp(f.a.f || 0, f.b.f || 0, k) };
  for (const s of ['l2', 'a2']) if (f.a[s]) p[s] = lerp(f.a[s], f.b[s], k);
  const go = (o, len, ang) => [o[0] + len * Math.cos(ang * R), o[1] + len * Math.sin(ang * R)];
  const J = { hip: [0, 0] }; J.sho = go(J.hip, LEN.t, p.t); J.head = go(J.sho, 21, p.t);
  const limb = (o, len, g) => { const m = go(o, len[0], g[0]); return [o, m, go(m, len[1], g[1])]; };
  J.l = limb(J.hip, LEN.l, p.l); J.a = limb(J.sho, LEN.a, p.a); if (p.l2) J.l2 = limb(J.hip, LEN.l, p.l2); if (p.a2) J.a2 = limb(J.sho, LEN.a, p.a2);
  J.foot = J.l[2]; J.hand = J.a[2]; J.f = p.f;
  const o = J[f.pin], d = [f.at[0] - o[0], f.at[1] - o[1] + lerp(f.a.dy || 0, f.b.dy || 0, k)], mv = q => [q[0] + d[0], q[1] + d[1]];
  for (const n of ['hip', 'sho', 'head', 'foot', 'hand']) J[n] = mv(J[n]); for (const n of ['l', 'a', 'l2', 'a2']) if (J[n]) J[n] = J[n].map(mv);
  return J;
}
function figBox(f) {
  const P = [0, .5, 1].flatMap(k => { const J = pose(f, k); return [J.hip, J.sho, [J.head[0], J.head[1] - 14], [J.head[0], J.head[1] + 7], [J.head[0] + 14, J.head[1]], [J.head[0] - 14, J.head[1]], ...J.l, ...J.a, ...(J.l2 || []), ...(J.a2 || [])]; });
  if (f.box) P.push([f.box[0], f.box[1]], [f.box[0] + f.box[2], f.box[1]]);
  const x = P.map(p => p[0]), y = P.map(p => p[1]); return [Math.min(...x) - 16, Math.min(...y) - 10, Math.max(...x) + 16, Math.max(...y) + 6];
}
function drawFig(cv, id, k, col) {
  const f = FIG[id], c = cv.getContext('2d'), W = cv.width, H = cv.height, [x0, y0, x1, y1] = f.view ||= figBox(f);
  const s = Math.min(W / (x1 - x0), (H - 6) / (y1 - y0)), J = pose(f, k);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  c.setTransform(s, 0, 0, s, W / 2 - (x0 + x1) / 2 * s, H - 3 - y1 * s); c.lineCap = c.lineJoin = 'round';
  const path = (pts, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
  const foot = (q, color, up) => { const an = up * R; path([[q[0] - 3, q[1]], [q[0] + 11 * Math.cos(an), q[1] + 11 * Math.sin(an)]], 7, color); };
  const main = part => f.on === part ? col.on : col.body;
  c.fillStyle = col.prop; const g = y1 - 1; c.fillRect(x0, g, x1 - x0, 1.5);
  if (f.box) { c.beginPath(); c.roundRect(f.box[0], f.box[1], f.box[2], 7, 3); c.fill(); c.fillRect(f.box[0] + 5, f.box[1] + 5, 4, g - f.box[1] - 5); c.fillRect(f.box[0] + f.box[2] - 9, f.box[1] + 5, 4, g - f.box[1] - 5); }
  const standing = f.pin === 'foot' && f.a.l[1] < 130 && !['pike', 'remomesa'].includes(id);
  if (J.l2) { path(J.l2, 11, col.far); foot(J.l2[2], col.far, id === 'zancada' ? 60 : id === 'caminar' ? 10 : J.l2[2][1] < g - 14 ? -80 : 90); } if (J.a2) path(J.a2, 8, col.far);
  path([J.hip, J.sho], 19, main('t')); path(J.l, 12.5, main('l'));
  foot(J.l[2], main('l'), standing || id === 'caminar' || ['puente', 'hipthrust', 'banca', 'jalon'].includes(id) ? J.f : id === 'perro' ? 180 : id === 'bicho' || id === 'remomesa' ? -75 : 70);
  c.fillStyle = col.body; c.beginPath(); c.arc(...J.head, 11.5, 0, 7); c.fill();
  path(J.a, 9, f.on === 'a' ? col.on : col.arm);
  c.fillStyle = col.prop; const disc = (q, r) => { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fill(); c.fillStyle = col.hole; c.beginPath(); c.arc(q[0], q[1], r * .35, 0, 7); c.fill(); };
  if (f.top) disc(pose(f, 0).hand, 6);
  if (f.w) disc(J.hand, 8); if (f.bar) disc(f.bar === 'sho' ? [J.sho[0] - 5, J.sho[1] - 6] : J.hand, f.bar === 'sho' ? 15 : 6);
}

// Ejercicios de cara: puntos de la malla que se mueven [punto, dx, dy, radio] y dedos o flechas.
const FACE = {
  cejas: { mv: [[105, 0, -1.1, 2.6], [334, 0, -1.1, 2.6]], dots: [[104, 0, 0], [333, 0, 0]], arrows: [[105, 0, -2.2], [334, 0, -2.2]] },
  parpados: { mv: [[159, 0, .62, .75], [386, 0, .62, .75], [145, 0, -.12, .6], [374, 0, -.12, .6]], arrows: [[159, 0, 1.4], [386, 0, 1.4]] },
  comisura: { mv: [[61, -.7, -.9, 1.5], [291, .7, -.9, 1.5]], arrows: [[61, -1.8, -1.8], [291, 1.8, -1.8]] },
  mejillas: { mv: [[61, .8, 0, 1.1], [291, -.8, 0, 1.1], [0, 0, -.5, 1], [17, 0, .8, 1.1], [205, -.2, -.9, 1.8], [425, .2, -.9, 1.8]], arrows: [[205, -.6, -2.2], [425, .6, -2.2]] },
  labios: { mv: [[0, 0, .45, 1.1], [17, 0, -.45, 1.1], [61, -.3, 0, 1], [291, .3, 0, 1]], arrows: [[164, 0, 1.2], [18, 0, -1.2]] },
  aire: { side: 1, mv: [[205, -1.6, 0, 2.6], [425, 1.6, 0, 2.6]] },
  masetero: { circle: [[215, .8], [435, .8]] },
  drenaje: { slide: [[[50, 127], [280, 356]]] },
  cuello: { prof: 'back' }, lengua: { prof: 'tongue' },
};
function drawFace(cv, id, k, col) {
  const F = FACE[id], c = cv.getContext('2d'), W = cv.width, H = cv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
  if (F.prof) return drawProfile(c, W, H, F.prof, k, col);
  const s = Math.min(H / 20.5, W / 17), V = CANON.map(p => {
    let x = p[0], y = p[1];
    for (const [i, dx, dy, r] of F.mv || []) {
      const amt = F.side ? Math.max(0, Math.cos(k * Math.PI) * (dx < 0 ? 1 : -1)) : k, q = CANON[i], w = Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) / (2 * (r * .6) ** 2)) * amt;
      x += dx * w; y += dy * w;
    } return [W / 2 + x * s, H / 2 + (y + .4) * s];
  });
  c.strokeStyle = col.ink; c.lineWidth = W / 420;
  for (const [a, b] of MESH_E) { c.globalAlpha = Math.max(.15, Math.min(.7, .5 - CANON[a][2] * .055)); c.beginPath(); c.moveTo(...V[a]); c.lineTo(...V[b]); c.stroke(); }
  // boca, ojos y cejas marcados para que se lea el gesto
  c.globalAlpha = 1; c.lineWidth = W / 130;
  for (const [ids, close] of [[[61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91], 1], [[78, 13, 308, 14], 1], [[33, 159, 133, 145], 1], [[263, 386, 362, 374], 1], [[70, 63, 105, 66, 107]], [[300, 293, 334, 296, 336]]]) { c.beginPath(); ids.forEach((i, n) => n ? c.lineTo(...V[i]) : c.moveTo(...V[i])); if (close) c.closePath(); c.stroke(); }
  const dot = (x, y) => { c.fillStyle = col.on; c.strokeStyle = col.hole; c.lineWidth = W / 90; c.beginPath(); c.arc(x, y, W / 24, 0, 7); c.fill(); c.stroke(); };
  for (const [i, dx, dy] of F.arrows || []) arrow(c, V[i][0], V[i][1], V[i][0] + dx * s, V[i][1] + dy * s, W / 60, col.on);
  for (const [i, dx, dy] of F.dots || []) dot(V[i][0] + dx * s, V[i][1] + dy * s);
  if (F.side) for (const [i, dx] of F.mv) { const amt = Math.max(0, Math.cos(k * Math.PI) * (dx < 0 ? 1 : -1)), p = V[i]; c.globalAlpha = .45; c.fillStyle = col.on; c.beginPath(); c.ellipse(p[0] + dx * s * .3, p[1], 2.1 * s * amt, 2.5 * s * amt, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  for (const [i, r] of F.circle || []) { const an = k * 2 * Math.PI * (V[i][0] < W / 2 ? 1 : -1); c.strokeStyle = col.on; c.lineWidth = W / 90; c.beginPath(); c.arc(...V[i], r * s, 0, 7); c.stroke(); dot(V[i][0] + Math.cos(an) * r * s, V[i][1] + Math.sin(an) * r * s); }
  for (const [a, b] of (F.slide || []).flat()) { const p = V[a], q = V[b]; arrow(c, ...p, ...q, W / 75, col.on); dot(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); }
}
function arrow(c, x, y, X, Y, w, color) {
  const an = Math.atan2(Y - y, X - x), h = w * 3; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y);
  c.moveTo(X - h * Math.cos(an - .6), Y - h * Math.sin(an - .6)); c.lineTo(X, Y); c.lineTo(X - h * Math.cos(an + .6), Y - h * Math.sin(an + .6)); c.stroke();
}
function drawProfile(c, W, H, kind, k, col) {
  const s = Math.min(W / 200, H / 250), dx = kind === 'back' ? 16 - 26 * k : 0; c.setTransform(s, 0, 0, s, W / 2 - 100 * s, H / 2 - 125 * s);
  c.fillStyle = col.body; c.beginPath(); c.moveTo(30, 245); c.quadraticCurveTo(40, 205, 72, 196); c.lineTo(66 + dx, 140); c.lineTo(120 + dx, 150); c.quadraticCurveTo(112 + dx * .3, 178, 124, 200); c.quadraticCurveTo(150, 212, 156, 245); c.fill();
  c.save(); c.translate(dx, 0); c.beginPath(); c.moveTo(66, 160); c.bezierCurveTo(22, 128, 20, 28, 92, 22); c.bezierCurveTo(130, 20, 146, 44, 146, 74); c.lineTo(162, 104); c.quadraticCurveTo(162, 110, 149, 111); c.lineTo(153, 121); c.lineTo(147, 126); c.lineTo(152, 134); c.lineTo(147, 140); c.quadraticCurveTo(150, 160, 134, 163); c.quadraticCurveTo(116, 164, 104, 158); c.fill();
  c.fillStyle = col.hole; c.beginPath(); c.arc(130, 82, 4, 0, 7); c.fill();
  if (kind === 'tongue') {
    c.fillStyle = col.hole; c.beginPath(); c.moveTo(143, 126); c.quadraticCurveTo(122, 106, 94, 118); c.quadraticCurveTo(88, 140, 98, 148); c.lineTo(136, 148); c.fill();
    const y = 134 - 15 * k; c.fillStyle = col.on; c.beginPath(); c.moveTo(96, 148); c.quadraticCurveTo(94, y, 112, y - 2); c.quadraticCurveTo(130, y - 2, 140, 131 - 4 * k); c.quadraticCurveTo(134, 146, 122, 148); c.fill();
    arrow(c, 172, 150, 172, 122, 4, col.on);
  }
  c.restore(); if (kind === 'back') { arrow(c, 188, 100, 164, 100, 5, col.on); c.strokeStyle = col.prop; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(80, 10); c.lineTo(80, 240); c.stroke(); c.setLineDash([]); }
}
// Anima cualquier ejemplo hasta que stop() o el lienzo se oculte.
const ANIM = new Map();
function animate(cv, id, colors, onPhase) {
  stopAnim(cv); const draw = FIG[id] ? drawFig : drawFace;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(cv, id, 1, colors()); return; }
  const col = colors(), t0 = performance.now(), st = {}; ANIM.set(cv, st); const loopy = FACE[id]?.circle || FACE[id]?.slide;
  const T = loopy ? 2600 : 3800; let ph;
  const step = t => {
    if (ANIM.get(cv) !== st || !cv.isConnected) return; const u = (t - t0) % T / T;
    // baja, mantiene, sube, mantiene
    const k = loopy ? u : u < .35 ? (1 - Math.cos(u / .35 * Math.PI)) / 2 : u < .5 ? 1 : u < .85 ? (1 + Math.cos((u - .5) / .35 * Math.PI)) / 2 : 0;
    if (cv.offsetParent !== null) draw(cv, id, k, col);
    const n = loopy ? 0 : u < .35 ? 1 : u < .5 ? 2 : u < .85 ? 3 : 0; if (n !== ph) { ph = n; onPhase?.(n, loopy); } requestAnimationFrame(step);
  }; requestAnimationFrame(step);
}
const stopAnim = cv => ANIM.delete(cv);
