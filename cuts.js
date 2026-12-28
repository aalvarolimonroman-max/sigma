// Cortes de pelo y barbas. Se dibujan sobre las proporciones reales de la cara escaneada.
// Etiquetas de efecto: alto, lados, frente (tapa la frente), bajo (volumen abajo), suave, angulo
const WANT = {
  ovalada: { si: ['alto', 'suave', 'angulo', 'bajo'], no: [] },
  redonda: { si: ['alto', 'angulo', 'largo'], no: ['lados'] },
  cuadrada: { si: ['suave', 'alto', 'lados'], no: ['angulo'] },
  alargada: { si: ['frente', 'lados', 'suave'], no: ['alto', 'largo'] },
  corazon: { si: ['bajo', 'frente', 'suave'], no: ['alto'] },
};
const WHY = {
  alto: 'Da altura y alarga la cara.', lados: 'Da anchura a los lados y equilibra el largo.', frente: 'Tapa parte de la frente y acorta la cara.', bajo: 'Pone volumen cerca de la mandíbula.', suave: 'Suaviza las líneas del contorno.', angulo: 'Marca ángulos y define el contorno.', largo: 'Crea una línea vertical que estiliza.',
  menton: 'Da presencia al mentón.', ancha: 'Ensancha visualmente la mandíbula.', alarga: 'Alarga la parte baja de la cara.', corta: 'Define sin alargar la cara.',
};
// nombre, largo, tipos de pelo (l liso, o ondulado, r rizado, a afro), efectos, qué pedir, cuidado, dibujo
// dibujo: t altura, s ancho a los lados, e hasta dónde llega el lado (0 frente, 1 mentón), f flequillo, L largo por detrás, w ancho de la melena, fade lados rapados, rz rizo
const HAIR = {
  crop: ['Crop con flequillo corto', 'corto', 'lor', ['frente', 'angulo'], 'Lados al 1 o 2 con degradado, arriba 3 a 4 cm con textura y flequillo recto corto.', 'Cera mate. Retoque cada 3 o 4 semanas.', { t: .07, s: .01, e: .4, f: 'crop', fade: 1 }],
  quiff: ['Tupé con lados cortos', 'corto', 'lo', ['alto', 'angulo'], 'Lados degradados a tijera o al 2, arriba 6 a 8 cm más largo delante.', 'Secador hacia atrás y pomada. Cada 4 semanas.', { t: .27, s: .01, e: .42, f: 'up', fade: 1 }],
  lado: ['Raya al lado clásica', 'corto', 'lo', ['suave', 'alto'], 'Lados a tijera, arriba 5 a 6 cm y raya natural.', 'Crema ligera. Cada 4 o 5 semanas.', { t: .13, s: .035, e: .45, f: 'side' }],
  buzz: ['Rapado con degradado', 'corto', 'lora', ['angulo'], 'Todo al 2 o 3, con los lados degradados y el contorno marcado.', 'No necesita peinado. Cada 2 semanas.', { t: .025, s: .005, e: .4, f: 'up', fade: 1 }],
  texturado: ['Medio despeinado con capas', 'corto', 'lor', ['suave', 'lados'], 'Capas a tijera de 6 a 8 cm, lados sin rapar que cubran un poco la oreja.', 'Spray de sal y secar al aire. Cada 6 semanas.', { t: .13, s: .075, e: .5, f: 'mess' }],
  rizocorto: ['Rizos arriba, lados cortos', 'corto', 'ra', ['alto', 'angulo'], 'Lados con degradado bajo, arriba 6 a 10 cm respetando el rizo.', 'Crema de rizos con el pelo húmedo. Cada 4 semanas.', { t: .2, s: .01, e: .42, f: 'curl', fade: 1, rz: 1 }],
  afro: ['Afro redondeado', 'corto', 'ra', ['lados', 'suave', 'alto'], 'Forma redonda a tijera, igualada por los lados.', 'Hidratación y peine de púas anchas. Cada 5 semanas.', { t: .27, s: .2, e: .52, f: 'up', rz: 1 }],
  cortinas: ['Cortinas con raya al medio', 'medio', 'lo', ['frente', 'lados', 'suave'], 'Delante hasta el pómulo, abierto al medio, y lados a media oreja.', 'Secar hacia fuera. Cada 6 semanas.', { t: .1, s: .07, e: .55, f: 'curtain' }],
  melena: ['Media melena con capas', 'medio', 'lor', ['suave', 'bajo', 'lados'], 'Largo entre mandíbula y hombros, capas desde el pómulo.', 'Crema de peinado. Cada 8 semanas.', { t: .1, s: .07, e: .8, f: 'curtain', L: 1.22, w: .16 }],
  bob: ['Bob a la mandíbula', 'medio', 'lo', ['bajo', 'angulo'], 'Corte recto justo bajo la mandíbula, algo más largo delante.', 'Plancha o cepillo. Cada 6 semanas.', { t: .08, s: .07, e: .97, f: 'side', L: 1.02, w: .12 }],
  bobflequillo: ['Bob con flequillo', 'medio', 'lo', ['frente', 'bajo', 'lados'], 'Bob a la mandíbula con flequillo ligero hasta las cejas.', 'Retocar el flequillo cada 3 semanas.', { t: .08, s: .08, e: .95, f: 'bangs', L: 1.0, w: .13 }],
  lob: ['Corte al hombro con raya al lado', 'medio', 'lor', ['largo', 'bajo', 'alto'], 'Recto al hombro, raya al lado y volumen en la raíz.', 'Espuma en la raíz. Cada 8 semanas.', { t: .13, s: .05, e: 1.05, f: 'side', L: 1.38, w: .1 }],
  largocapas: ['Largo con capas', 'largo', 'lor', ['largo', 'suave', 'bajo'], 'Largo por debajo del hombro, capas desde la mandíbula.', 'Aceite en puntas. Cada 10 semanas.', { t: .1, s: .06, e: 1.15, f: 'curtain', L: 1.75, w: .17 }],
  largoflequillo: ['Largo con flequillo abierto', 'largo', 'lo', ['frente', 'suave', 'lados'], 'Largo recto con flequillo cortina hasta el pómulo.', 'Secar el flequillo a los lados. Cada 4 semanas.', { t: .09, s: .08, e: 1.1, f: 'bangs2', L: 1.72, w: .16 }],
  rizolargo: ['Rizos largos en capas', 'largo', 'ra', ['lados', 'bajo', 'suave'], 'Capas en seco para que el rizo no haga pirámide.', 'Crema y difusor. Cada 10 semanas.', { t: .17, s: .17, e: 1.1, f: 'curl', L: 1.45, w: .3, rz: 1 }],
};
// nombre, efectos, qué pedir, cuidado, dibujo: d densidad, k largo bajo el mentón, a ancho lateral, c altura en la mejilla, b bigote, z zona
const BEARD = {
  afeitado: ['Afeitado', ['suave', 'corta'], 'Apurado a favor del pelo.', 'Hidratante después de afeitar.', null],
  tres: ['Barba de tres días', ['angulo', 'corta'], 'Al 2 o 3 mm, con cuello y mejilla limpios.', 'Repasar cada 2 o 3 días.', { d: .38, k: .01, a: 0, c: .5, b: 1 }],
  corta: ['Barba corta perfilada', ['angulo', 'corta', 'ancha'], 'De 5 a 8 mm, línea de mejilla natural y cuello a dos dedos de la nuez.', 'Aceite y repaso semanal.', { d: .85, k: .04, a: .015, c: .5, b: 1 }],
  ancha: ['Barba con volumen a los lados', ['ancha', 'corta'], 'Lados algo más largos que el mentón, base recta.', 'Bálsamo y cepillo cada día.', { d: 1, k: .06, a: .065, c: .44, b: 1 }],
  larga: ['Barba más larga en el mentón', ['alarga', 'menton'], 'Lados cortos y pegados, 2 a 3 cm en el mentón.', 'Aceite diario. Forma cada 3 semanas.', { d: 1, k: .2, a: .01, c: .52, b: 1 }],
  candado: ['Candado', ['menton', 'alarga'], 'Bigote unido a la perilla, mejillas afeitadas.', 'Perfilar cada 3 días.', { d: .95, k: .05, z: 'candado', b: 1 }],
  perilla: ['Perilla corta', ['menton'], 'Solo mentón, sin pasar de la comisura.', 'Afeitar el resto a diario.', { d: .9, k: .06, z: 'perilla' }],
  bigote: ['Bigote con barba de tres días', ['ancha', 'corta'], 'Bigote más denso y el resto al 2.', 'Recortar sobre el labio cada semana.', { d: .32, k: .01, a: 0, c: .52, b: 2 }],
};
const BWANT = { ovalada: { si: ['angulo', 'corta', 'menton'], no: [] }, redonda: { si: ['alarga', 'angulo', 'menton'], no: ['ancha'] }, cuadrada: { si: ['suave', 'corta', 'menton'], no: ['ancha'] }, alargada: { si: ['ancha', 'corta'], no: ['alarga'] }, corazon: { si: ['ancha', 'menton'], no: [] } };
function rank(list, ti, want, extra = {}) {
  return Object.entries(list).map(([id, x]) => { const T = x[ti], hit = T.filter(t => want.si.includes(t)), sc = hit.reduce((s, t) => s + 3 - want.si.indexOf(t) * .5, 0) - T.filter(t => want.no.includes(t)).length * 2.5 + T.reduce((s, t) => s + (extra[t] || 0), 0); return { id, sc, why: WHY[hit.sort((a, b) => want.si.indexOf(a) - want.si.indexOf(b))[0] || T[0]] }; }).sort((a, b) => b.sc - a.sc);
}
function cutsFor(items, len, type) {
  const sh = shapeOf(items), low = (k) => items[k] && items[k][0] < M.find(m => m.id === k).lo ? 1.2 : 0, hi = k => items[k] && items[k][0] > M.find(m => m.id === k).hi ? 1.2 : 0;
  const pool = Object.fromEntries(Object.entries(HAIR).filter(([, h]) => (len === 'todos' || h[1] === len) && h[2].includes(type)));
  return { shape: sh, hair: rank(pool, 3, WANT[sh], { bajo: low('mand_ancho'), alto: low('cara_ratio') }), beard: rank(BEARD, 1, BWANT[sh], { menton: low('ment_alt'), alarga: low('ment_alt') - hi('ment_alt') * 2, ancha: low('mand_ancho') }) };
}

const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const COLORS = { negro: ['#1d1716', '#4a3d39'], castano: ['#4b2c1e', '#7d5138'], claro: ['#8a5c36', '#b98a5a'], rubio: ['#c79a52', '#e8c684'], rojo: ['#8c3a1c', '#c0663a'], cano: ['#8d8a88', '#c4c1be'] };
const MIRROR = MESH_V.map(p => { let b = 0, d = 1e9; MESH_V.forEach((q, j) => { const e = (q[0] + p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (e < d) { d = e; b = j; } }); return b; });
// Pasa los puntos guardados a unidades de cara: ancho 1, centro 0, frente 0.
function faceUnits(pts, mir) {
  const q = i => [pts[i * 2] * .8, pts[i * 2 + 1]], a = q(234), b = q(454), r = Math.atan2(b[1] - a[1], b[0] - a[0]), W = Math.hypot(b[0] - a[0], b[1] - a[1]), o = q(10), co = Math.cos(r), si = Math.sin(r), P = [], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const rot = p => [((p[0] - m[0]) * co + (p[1] - m[1]) * si) / W, ((p[1] - m[1]) * co - (p[0] - m[0]) * si) / W], y0 = rot(o)[1];
  for (let i = 0; i < 478; i++) { const p = rot(q(i)); P.push([mir ? -p[0] : p[0], p[1] - y0]); }
  // promedia cada punto con su pareja reflejada: así una foto algo girada se dibuja de frente
  return P.map((p, i) => { const j = i < 468 ? MIRROR[i] : i === 468 ? 473 : i === 473 ? 468 : i, q = P[j]; return [(p[0] - q[0]) / 2, (p[1] + q[1]) / 2]; });
}
let seed; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function drawLook(cv, P, hair, beard, tone, colorId, bg) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, h = P[152][1], G = HAIR[hair][6], [dark, light] = COLORS[colorId], s = W / 1.95, X = x => W / 2 + x * s, Y = y => H * .235 + y * s; seed = 7;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, W, H); c.setTransform(s, 0, 0, s, W / 2, H * .235); c.lineCap = c.lineJoin = 'round';
  const sh = (k) => `rgb(${tone.map(v => Math.round(v * k)).join()})`, skin = sh(1), shade = sh(.84), poly = L => { c.beginPath(); L.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };
  const smooth = L => { c.beginPath(); const n = L.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(L[n - 1], L[0])); L.forEach((p, i) => c.quadraticCurveTo(...p, ...m(p, L[(i + 1) % n]))); c.closePath(); };
  const curls = (x0, y0, x1, y1, r, n) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * rnd(), y = y0 + (y1 - y0) * rnd(); c.strokeStyle = rnd() > .5 ? light : dark; c.lineWidth = .014; c.globalAlpha = .7; c.beginPath(); c.arc(x, y, r * (.6 + rnd() * .5), rnd() * 6, rnd() * 6 + 4); c.stroke(); } c.globalAlpha = 1; };
  const bumps = (L, r) => { c.fillStyle = dark; for (const [x, y] of L) { c.beginPath(); c.arc(x, y, r * (.8 + rnd() * .4), 0, 7); c.fill(); } };
  // melena por detrás
  if (G.L) {
    const y = h * G.L, w = .5 + G.w; c.fillStyle = dark; c.beginPath(); c.moveTo(-.42, -.1); c.bezierCurveTo(-w * 1.02, h * .15, -w * 1.05, y * .7, -w, y); c.quadraticCurveTo(0, y + .07, w, y); c.bezierCurveTo(w * 1.05, y * .7, w * 1.02, h * .15, .42, -.1); c.fill();
    if (G.rz) { const L = []; for (let i = 0; i <= 14; i++) { const t = i / 14; L.push([-w * (.94 + .06 * t), .05 + (y - .05) * t], [w * (.94 + .06 * t), .05 + (y - .05) * t], [-w + 2 * w * t, y]); } bumps(L, .075); }
  }
  // cuello, hombros, orejas y cara
  c.fillStyle = shade; c.beginPath(); c.moveTo(-.27, h * .75); c.lineTo(-.29, h + .2); c.quadraticCurveTo(-.36, h + .3, -.9, h + .42); c.lineTo(-.95, 3); c.lineTo(.95, 3); c.lineTo(.9, h + .42); c.quadraticCurveTo(.36, h + .3, .29, h + .2); c.lineTo(.27, h * .75); c.fill();
  c.fillStyle = '#2036dc'; c.beginPath(); c.moveTo(-.33, h + .25); c.quadraticCurveTo(0, h + .5, .33, h + .25); c.lineTo(.95, h + .4); c.lineTo(1.1, 3); c.lineTo(-1.1, 3); c.lineTo(-.95, h + .4); c.fill();
  c.fillStyle = shade; if (!G.L) for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * .515, h * .46, .06, .13, k * .12, 0, 7); c.fill(); }
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, h * .3, .485, h * .3 + .17, 0, Math.PI, 0); c.fill(); smooth(OVAL.map(i => P[i])); c.fill();
  // barba
  const B = BEARD[beard][4], lips = [61,40,37,0,267,270,291,321,314,17,84,91];
  if (B) {
    const jaw = [234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454].map(i => P[i]), side = p => p[1] < h * (B.c || .5) ? 0 : 1, cy = P[152][1], my = P[13][1];
    c.save(); c.fillStyle = c.strokeStyle = dark; c.globalAlpha = B.d;
    if (B.z) { const x = Math.abs(P[61][0]) * (B.z === 'candado' ? 1.18 : .72), y0 = B.z === 'candado' ? my - .01 : P[17][1] + .035; c.beginPath(); c.moveTo(-x, y0); c.quadraticCurveTo(-x * 1.05, cy, -x * .55, cy + B.k); c.quadraticCurveTo(0, cy + B.k + .03, x * .55, cy + B.k); c.quadraticCurveTo(x * 1.05, cy, x, y0); if (B.z === 'candado') { c.lineTo(x * .72, my); c.quadraticCurveTo(x * .6, P[17][1] + .05, 0, P[17][1] + .05); c.quadraticCurveTo(-x * .6, P[17][1] + .05, -x * .72, my); } c.fill(); }
    else {
      const out = jaw.map(([x, y]) => { const low = clampK((y - h * .45) / (h * .55)), mid = Math.exp(-((x / .16) ** 2)); return [x * (1 + (B.a || 0) * 2 * low), y + B.k * (low * .35 + mid * .65) * (y > h * .7 ? 1 : 0)]; });
      const m = Math.abs(P[61][0]), top = P[164][1] - .015, inn = [[.43, h * .47], [.4, h * (B.c + .1)], [m * 1.35, top + .03], [m * .75, top], [0, top + .005], [-m * .75, top], [-m * 1.35, top + .03], [-.4, h * (B.c + .1)], [-.43, h * .47]];
      poly([...out, ...inn]); c.fill(); c.globalAlpha = Math.min(1, B.d + .1); c.lineWidth = .007;
      for (let i = 0; i < 420; i++) { const t = rnd() * (out.length - 1), a = out[t | 0], k = rnd() * .3, x = a[0] * (1 - k * .45), y = a[1] - k * .25; if (Math.abs(x) < m * 1.05 && y < P[17][1] + .05 && y > top || y < h * B.c) continue; c.strokeStyle = rnd() > .6 ? light : dark; c.beginPath(); c.moveTo(x, y); c.lineTo(x * .985, y + .022); c.stroke(); }
    }
    if (B.b && (B.z || B.b === 2)) { c.globalAlpha = B.b === 2 ? 1 : B.d; const m = Math.abs(P[61][0]) * 1.12, y = P[0][1]; c.fillStyle = dark; c.beginPath(); c.moveTo(0, P[2][1] + .03); c.quadraticCurveTo(m * .7, P[2][1] + .035, m, my + .02); c.quadraticCurveTo(m * .5, y - .008, 0, y + .004); c.quadraticCurveTo(-m * .5, y - .008, -m, my + .02); c.quadraticCurveTo(-m * .7, P[2][1] + .035, 0, P[2][1] + .03); c.fill(); }
    c.restore();
  }
  // rasgos con sus propias posiciones
  if (B && !B.z) { c.fillStyle = skin; smooth(lips.map(i => [P[i][0] * 1.1, P[i][1] + (P[i][1] - P[13][1]) * .16])); c.globalAlpha = 1 - B.d * .8; c.fill(); c.globalAlpha = 1; }
  c.fillStyle = `rgb(${Math.round(tone[0] * .78)},${Math.round(tone[1] * .5)},${Math.round(tone[2] * .5)})`; smooth(lips.map(i => P[i])); c.fill(); smooth([78,81,13,311,308,402,14,178].map(i => P[i])); c.fillStyle = P[14][1] - P[13][1] > .02 ? '#fff' : '#5a1f24'; c.fill(); c.strokeStyle = 'rgba(40,10,16,.6)'; c.lineWidth = .009; c.beginPath(); c.moveTo(...P[61]); c.quadraticCurveTo(P[13][0], P[13][1] + .008, ...P[291]); c.stroke();
  for (const [e, ir] of [[[33,160,159,158,133,153,145,144], 468], [[263,387,386,385,362,380,374,373], 473]]) { c.save(); smooth(e.map(i => P[i])); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#38211a'; c.beginPath(); c.arc(...P[ir], .042, 0, 7); c.fill(); c.restore(); c.strokeStyle = '#2b0a1a'; c.lineWidth = .013; c.beginPath(); c.moveTo(...P[e[0]]); c.quadraticCurveTo(P[e[2]][0], P[e[2]][1] * 2 - (P[e[0]][1] + P[e[4]][1]) / 2, ...P[e[4]]); c.stroke(); }
  c.fillStyle = dark; for (const b of [[70,63,105,66,107,55,65,52,53,46], [300,293,334,296,336,285,295,282,283,276]]) { poly(b.map(i => P[i])); c.fill(); }
  c.strokeStyle = sh(.68); c.lineWidth = .014; c.beginPath(); c.moveTo(P[129][0], P[129][1]); c.quadraticCurveTo(P[2][0], P[2][1] + .035, P[358][0], P[358][1]); c.stroke();
  // pelo por delante
  const e = h * G.e, t = -.17 - G.t, o = (G.fade ? .462 : .49) + G.s, long = G.L ? 1 : 0;
  if (G.fade) { const g = c.createLinearGradient(0, -.05, 0, e); g.addColorStop(0, dark); g.addColorStop(1, dark + '00'); c.fillStyle = g; c.globalAlpha = .9; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * .5, e); c.quadraticCurveTo(k * .53, h * .15, k * .43, -.06); c.lineTo(k * .34, .02); c.quadraticCurveTo(k * .44, h * .15, k * .455, e); c.fill(); } c.globalAlpha = 1; }
  const y0 = G.fade ? .06 : e, xi = G.fade ? .4 : long ? .455 : .45, F = { up: .015, crop: h * .13, side: .02, mess: h * .13, curl: h * .08, curtain: 0, bangs: h * .27, bangs2: .04 }[G.f];
  c.fillStyle = dark; c.beginPath(); c.moveTo(-(G.fade ? .455 : o), y0); c.bezierCurveTo(-o - .03, y0 * .4 - .05, -o * .98, t, -.08, t); c.bezierCurveTo(o * .95, t - .01, o + .03, y0 * .4 - .05, G.fade ? .455 : o, y0); c.lineTo(xi, y0);
  const R = [xi * .93, Math.min(h * .2, y0)], La = [-xi * .93, Math.min(h * .2, y0)];
  if (['up', 'crop', 'bangs', 'curl', 'mess'].includes(G.f)) {
    c.quadraticCurveTo(xi, h * .28, ...(G.f === 'up' || G.f === 'curl' ? [.38, .05] : [R[0], F])); const n = G.f === 'crop' || G.f === 'mess' ? 9 : G.f === 'bangs' ? 12 : 0, x0 = G.f === 'up' || G.f === 'curl' ? .38 : R[0];
    if (n) for (let i = 0; i < n; i++) { const x = x0 - 2 * x0 * (i + .5) / n, x2 = x0 - 2 * x0 * (i + 1) / n, d = G.f === 'mess' ? .07 : .025; c.lineTo(x, F + d * (.4 + rnd() * .6)); c.lineTo(x2, F - d * .3 * rnd()); } else c.quadraticCurveTo(0, F - .03, -x0, .05);
    c.quadraticCurveTo(-xi, h * .28, -xi, y0);
  } else if (G.f === 'side') { c.quadraticCurveTo(xi - .01, h * .3, .4, h * .12); c.quadraticCurveTo(.1, h * .13, -.2, -.02); c.quadraticCurveTo(-.4, .03, -xi, y0); }
  else { const d = G.f === 'bangs2' ? h * .3 : h * .22; const k = G.f === 'bangs2' ? [.24, h * .1] : [.32, -.02]; c.bezierCurveTo(xi - .01, d * 1.4, ...k, 0, -.09); c.bezierCurveTo(-k[0], k[1], -xi + .01, d * 1.4, -xi, y0); }
  c.closePath(); c.fill(); c.save(); c.clip();
  // mechones o rizos
  if (G.rz) curls(-o, t, o, Math.max(.1, y0), .045, 170);
  else { c.lineWidth = .011; for (let i = 0; i < 46; i++) { const u = -1 + 2 * (i + rnd()) / 46, px = G.f === 'side' ? -.2 : 0; c.strokeStyle = rnd() > .45 ? light : '#00000055'; c.globalAlpha = .55; c.beginPath(); if (G.f === 'up') { c.moveTo(u * .38, .03); c.quadraticCurveTo(u * .45, t * .5, u * .4 + .05, t); } else { c.moveTo(px + u * .06, t + .02); c.bezierCurveTo(u * o * .7, t + .02, u * o * 1.05, 0, u * o * (long ? 1.02 : .95), Math.max(.2, y0)); } c.stroke(); } c.globalAlpha = 1; }
  c.restore();
  if (G.rz) { const L = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; L.push([-Math.cos(a) * (o - .02), (G.fade ? 0 : .12) + Math.sin(a) * (t - (G.fade ? 0 : .12))]); } if (!G.fade) for (let i = 0; i < 6; i++) for (const k of [-1, 1]) L.push([k * (o - .02), .1 + (y0 - .1) * i / 5]); bumps(L, .055); if (G.f === 'curl') bumps([-.3, -.18, -.06, .06, .18, .3].map(x => [x, .02 + Math.abs(x) * .1]), .055); }
}
const clampK = v => Math.max(0, Math.min(1, v));
