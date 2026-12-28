// Figura ilustrada con las proporciones de la persona, hoy y con otro peso. Es un dibujo orientativo, no una foto retocada.
// Todas las medidas son semianchuras en fracción de la altura.
function bodyShape(p, m, bf) {
  const man = p.sex === 'h', H = p.height, k = Math.sqrt(bmi(p.weight, H) / (man ? 23 : 21.5)), mus = Math.sqrt(p.weight * (1 - bf / 100) / (H / 100) ** 2 / (man ? 19 : 15.5));
  const near = (v, d) => v ? clamp(v, d * .82, d * 1.35) : d, D = man ? { sho: .127, waist: .078, hip: .092 } : { sho: .112, waist: .068, hip: .099 };
  const s = { neck: (man ? .034 : .028) * mus, sho: near(m && m.sho / H / 2, D.sho * (.5 + .5 * mus)), waist: near(m && m.wWaist / H / 2, D.waist * k), hip: near(m && m.wHip / H / 2, D.hip * (.45 + .55 * k)) };
  return { ...s, chest: s.sho * (man ? .79 : .77), arm: (man ? .029 : .024) * (.4 * k + .6 * mus), fore: (man ? .0235 : .02) * mus, thigh: (man ? .05 : .053) * (.5 * k + .5 * mus), calf: (man ? .033 : .032) * mus, bf, man };
}
// Reparto aproximado del cambio de peso si se entrena y se come según el plan.
function projectBody(p, s, bf, to, level) {
  const w = p.weight, d = to - w, share = d < 0 ? .88 : { nuevo: .35, medio: .45, avanzado: .55 }[level], df = d * share, dl = d - df, L = w * (1 - bf / 100), r = dl / L;
  const g = (a, b) => 1 + a * r + b * df / w, nbf = (w * bf / 100 + df) / to * 100;
  return { ...s, neck: s.neck * g(.5, .5), sho: s.sho * g(.6, .25), chest: s.chest * g(.7, .45), waist: s.waist * g(.15, 1.15), hip: s.hip * g(.25, .7), arm: s.arm * g(1.15, .7), fore: s.fore * g(.7, .35), thigh: s.thigh * g(.85, .7), calf: s.calf * g(.6, .35), bf: nbf, dl, df };
}
function drawBody(c, s, x, y, H, col, ghost) {
  const P = (a, b) => [x + a * H, y + b * H], curve = L => { const n = L.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.moveTo(...P(...m(L[n - 1], L[0]))); L.forEach((q, i) => c.quadraticCurveTo(...P(...q), ...P(...m(q, L[(i + 1) % n])))); c.closePath(); };
  // extremidad: puntos del eje con su grosor hacia fuera y hacia dentro
  const limb = (k, L) => { const o = [], n = []; L.forEach(([a, b, out, inn]) => { o.push([k * (a + out), b]); n.unshift([k * (a - inn), b]); }); return [...o, ...n]; };
  const S = s.sho, A = s.arm, F = s.fore, T = s.thigh, ax = S - A * 1.05, lx = Math.max(s.hip - T * .98, T * .92);
  const arm = [[ax - .01, .172, .004, .01], [ax, .19, A * 1.06, A], [ax + .008, .225, A * 1.12, A], [ax + .016, .285, A, A * 1.02], [ax + .024, .345, A * .74, A * .78], [ax + .031, .385, F * 1.02, F * .95], [ax + .041, .445, F * .68, F * .66], [ax + .046, .478, .0125, .0125], [ax + .05, .505, .017, .015], [ax + .051, .545, .009, .009]];
  const leg = [[lx, .47, T * .9, T * .7], [lx, .52, T * 1.02, T * .93], [lx - .001, .585, T, T * .92], [lx - .005, .66, T * .8, T * .74], [lx - .008, .725, .0315, .031], [lx - .008, .785, s.calf * 1.04, s.calf], [lx - .009, .86, s.calf * .76, s.calf * .7], [lx - .01, .94, .0185, .018], [lx - .002, .985, .027, .021], [lx, .995, .024, .02]];
  const half = [[s.neck, .115], [s.neck, .15], [S * .5, .168], [S * .84, .183], [S * .88, .215], [s.chest, .265], [s.chest * .62 + s.waist * .38, .33], [s.waist, .395], [s.waist * .5 + s.hip * .5, .44], [s.hip, .49], [s.hip * .96, .525], [.02, .54]];
  const torso = [...half, ...[...half].reverse().map(([a, b]) => [-a, b])], parts = [limb(1, leg), limb(-1, leg), limb(1, arm), limb(-1, arm), torso];
  if (ghost) { // solo el contorno exterior: se traza todo y se borra lo de dentro
    const o = document.createElement('canvas'); o.width = c.canvas.width; o.height = c.canvas.height; const main = c; c = o.getContext('2d');
    c.strokeStyle = ghost; c.lineWidth = H / 80; c.setLineDash([H / 60, H / 75]); for (const L of parts) { curve(L); c.stroke(); }
    c.globalCompositeOperation = 'destination-out'; for (const L of parts) { curve(L); c.fill(); } main.drawImage(o, 0, 0); return;
  }
  c.fillStyle = col.skin; for (const L of parts) { curve(L); c.fill(); }
  // ropa deportiva
  c.save(); curve(torso); c.clip(); c.fillStyle = col.wear; c.fillRect(...P(-.3, .455), .6 * H, .2 * H); if (!s.man) { c.beginPath(); c.moveTo(...P(-.3, .225)); c.quadraticCurveTo(...P(0, .262), ...P(.3, .225)); c.lineTo(...P(.3, .325)); c.lineTo(...P(-.3, .325)); c.fill(); c.lineWidth = .017 * H; c.strokeStyle = col.wear; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(...P(k * S * .52, .165)); c.lineTo(...P(k * S * .5, .25)); c.stroke(); } } c.restore();
  for (const k of [-1, 1]) { c.save(); curve(limb(k, leg)); c.clip(); c.fillStyle = col.wear; c.fillRect(...P(-.3, .45), .6 * H, .165 * H); c.restore(); }
  // sombras de músculo: más visibles cuanta menos grasa
  const see = clamp(((s.man ? 24 : 33) - s.bf) / 13, .1, 1), abs = clamp(((s.man ? 17 : 24) - s.bf) / 7, 0, 1), line = (al, w, ...q) => { c.globalAlpha = al; c.lineWidth = w * H; c.beginPath(); c.moveTo(...P(...q[0])); for (let i = 1; i < q.length; i += 2) c.quadraticCurveTo(...P(...q[i]), ...P(...q[i + 1])); c.stroke(); };
  c.strokeStyle = col.shade; c.lineCap = 'round';
  for (const k of [-1, 1]) {
    line(.55 * see + .15, .004, [k * .012, .178], [k * S * .3, .172], [k * S * .62, .18]);
    if (s.man) line(.8 * see, .005, [k * .008, .262], [k * s.chest * .6, .283], [k * s.chest * .88, .235]);
    line(.7 * see, .004, [k * (ax - A * .55), .235], [k * (ax + A * .1), .262], [k * (ax + A * .75), .232]); line(.5 * see, .004, [k * (ax + .012 - A * .5), .335], [k * (ax + .02), .35], [k * (ax + .024 + A * .4), .338]);
    line(.55 * see, .004, [k * (lx - T * .35), .665], [k * (lx - .012), .7], [k * (lx + T * .1), .672]); line(.45 * see, .004, [k * (lx - .012), .765], [k * (lx - .002), .81], [k * (lx - .01), .85]);
    line(.7 * abs, .004, [k * s.waist * .62, .345], [k * s.waist * .55, .4], [k * s.waist * .72, .452]);
  }
  line(.35 * see + .35 * abs, .004, [0, s.man ? .21 : .335], [0, .33], [0, .425]); if (abs) for (const v of s.man ? [.31, .345, .38] : [.35, .385]) line(.6 * abs, .0035, [-s.waist * .46, v], [0, v + .008], [s.waist * .46, v]);
  c.globalAlpha = .8; c.fillStyle = col.shade; c.beginPath(); c.ellipse(...P(0, .425), .003 * H, .005 * H, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  // cabeza sin rasgos
  c.fillStyle = col.shade; c.globalAlpha = .5; c.beginPath(); c.ellipse(...P(0, .128), s.neck * .95 * H, .012 * H, 0, 0, Math.PI); c.fill(); c.globalAlpha = 1;
  c.fillStyle = col.hair; c.beginPath(); c.ellipse(...P(0, .058), .046 * H, .058 * H, 0, 0, 7); c.fill(); if (!s.man) { c.beginPath(); c.ellipse(...P(0, .003), .021 * H, .019 * H, 0, 0, 7); c.fill(); }
  c.fillStyle = col.skin; c.beginPath(); c.ellipse(...P(0, .074), .0405 * H, .056 * H, 0, 0, 7); c.fill();
}
