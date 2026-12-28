// Medidas faciales. Todo se calcula con los 478 puntos del rostro, sin enviar nada fuera.
// P = puntos [x,y,z] ya enderezados: x hacia la derecha de la imagen, y hacia abajo.
// "Izquierda" y "derecha" en los textos son las de la imagen.
const AREAS = [
  ['armonia', 'Armonía general', 'Proporciones del conjunto y simetría.'],
  ['cejas', 'Cejas', 'Forma, inclinación y altura.'],
  ['ojos', 'Ojos', 'Tamaño, separación e inclinación.'],
  ['nariz', 'Nariz', 'Anchura, longitud y alineación.'],
  ['labios', 'Labios', 'Anchura, volumen y equilibrio.'],
  ['pomulos', 'Pómulos', 'Anchura, altura y equilibrio.'],
  ['mandibula', 'Mandíbula', 'Anchura, ángulo y definición frontal.'],
  ['menton', 'Mentón', 'Altura, anchura y centrado.'],
  ['piel', 'Piel', 'Tono, rojez, textura y ojeras en la foto.'],
];

const PAIRS = [[33,263],[133,362],[159,386],[145,374],[70,300],[105,334],[107,336],[129,358],[61,291],[37,267],[234,454],[116,345],[172,397],[136,365],[150,379],[148,377],[127,356]];

function geometry(P) {
  // quita la inclinación que quede: las parejas de puntos deben quedar, en promedio, a la misma altura
  const [sx, sy] = PAIRS.reduce((s, [a, b]) => [s[0] + P[b][0] - P[a][0], s[1] + P[b][1] - P[a][1]], [0, 0]);
  const n = Math.hypot(sx, sy), co = sx / n, si = sy / n;
  P = P.map(p => [p[0] * co + p[1] * si, p[1] * co - p[0] * si, p[2]]);
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const dy = (a, b) => P[b][1] - P[a][1];
  const midY = (a, b) => (P[a][1] + P[b][1]) / 2;
  const W = d(234, 454), H = d(10, 152);
  const cx = PAIRS.reduce((s, [a, b]) => s + (P[a][0] + P[b][0]) / 2, 0) / PAIRS.length;
  const eyeW = (d(33, 133) + d(263, 362)) / 2;
  const eyeH = (d(159, 145) + d(386, 374)) / 2;
  const inter = d(133, 362);
  // grados positivos = el extremo exterior está más alto
  const tilt = (inn, out) => Math.atan2(P[inn][1] - P[out][1], Math.abs(P[out][0] - P[inn][0])) * 180 / Math.PI;
  const angle = (a, b, c) => {
    const u = [P[a][0]-P[b][0], P[a][1]-P[b][1]], v = [P[c][0]-P[b][0], P[c][1]-P[b][1]];
    return Math.acos((u[0]*v[0] + u[1]*v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI;
  };
  // diferencia entre un punto y el reflejo de su pareja, en % del ancho de la cara
  const asym = pairs => pairs.reduce((s, [a, b]) => s + Math.hypot(2 * cx - P[a][0] - P[b][0], P[a][1] - P[b][1]), 0) / pairs.length / W * 100;
  const off = i => Math.abs(P[i][0] - cx) / W * 100;
  return { P, d, dy, midY, W, H, cx, eyeW, eyeH, inter, tilt, angle, asym, off };
}

// id, zona, nombre, unidad, mínimo, máximo, tolerancia, cálculo, texto si es bajo, texto si es alto, líneas a dibujar
const M = [
  ['cara_ratio','armonia','Largo y ancho de la cara','×',1.12,1.34,.13,g=>g.H/g.W,'Cara más ancha que la referencia','Cara más alargada que la referencia',[[10,152],[234,454]]],
  ['tercios','armonia','Tercio medio frente al inferior','×',.76,1.02,.14,g=>(g.P[2][1]-g.midY(105,334))/g.dy(2,152),'Tercio inferior más largo que el medio','Tercio medio más largo que el inferior',[[9,2],[2,152]]],
  ['quintos','armonia','Ojo respecto al ancho de la cara','%',17.3,21,2.2,g=>g.eyeW/g.W*100,'Ojos pequeños para el ancho de la cara','Ojos grandes para el ancho de la cara',[[33,133],[362,263],[234,454]]],
  ['fwhr','armonia','Ancho frente a altura media','×',1.62,1.98,.2,g=>g.W/(g.P[0][1]-g.midY(105,334)),'Zona media alta y estrecha','Zona media baja y ancha',[[234,454],[9,0]]],
  ['simetria','armonia','Diferencia entre lados','%',0,2.8,2.6,g=>g.asym(PAIRS),'','Se aprecia diferencia entre los dos lados',[[10,152],[33,263],[61,291],[172,397]]],
  ['eje','armonia','Desvío de la línea central','%',0,1.6,1.8,g=>(g.off(4)+g.off(2)+g.off(0)+g.off(152))/4,'','Nariz, boca o mentón se apartan del centro',[[10,4],[4,0],[0,152]]],

  ['ceja_incl','cejas','Inclinación','°',-13,1,6,g=>(g.tilt(107,70)+g.tilt(336,300))/2,'Cejas planas o caídas hacia fuera','Cejas muy inclinadas hacia arriba',[[107,70],[336,300]]],
  ['ceja_alt','cejas','Distancia al ojo','×',.54,.86,.16,g=>(g.dy(105,159)+g.dy(334,386))/2/g.eyeW,'Cejas muy cerca del ojo','Cejas muy separadas del ojo',[[105,159],[334,386]]],
  ['ceja_largo','cejas','Longitud frente al ojo','×',1.3,1.8,.25,g=>(g.d(107,46)+g.d(336,276))/2/g.eyeW,'Cejas cortas respecto al ojo','Cejas largas respecto al ojo',[[107,46],[336,276]]],
  ['ceja_sep','cejas','Separación entre cejas','×',.7,.95,.14,g=>g.d(107,336)/g.inter,'Cejas muy juntas','Cejas muy separadas',[[107,336]]],
  ['ceja_sim','cejas','Diferencia entre las dos','%',0,3,2.8,g=>g.asym([[70,300],[105,334],[107,336]]),'','Una ceja está más alta o más abierta que la otra',[[70,300],[107,336]]],

  ['ojo_forma','ojos','Apertura','×',.24,.4,.07,g=>g.eyeH/g.eyeW,'Ojos poco abiertos en la foto','Ojos muy abiertos en la foto',[[159,145],[386,374]]],
  ['ojo_incl','ojos','Inclinación del ojo','°',0,7,4,g=>(g.tilt(133,33)+g.tilt(362,263))/2,'Extremo exterior a la misma altura o más bajo','Extremo exterior muy elevado',[[133,33],[362,263]]],
  ['ojo_sep','ojos','Separación entre ojos','×',1.12,1.45,.14,g=>g.inter/g.eyeW,'Ojos más juntos que la referencia','Ojos más separados que la referencia',[[133,362]]],
  ['pupilas','ojos','Distancia entre pupilas','%',42,48,3.5,g=>g.d(468,473)/g.W*100,'Pupilas cercanas para el ancho de la cara','Pupilas separadas para el ancho de la cara',[[468,473]]],
  ['ojo_tam','ojos','Diferencia de apertura','%',0,10,10,g=>Math.abs(g.d(159,145)-g.d(386,374))/g.eyeH*100,'','Un ojo sale más abierto que el otro',[[159,145],[386,374]]],
  ['ojo_sim','ojos','Diferencia de posición','%',0,2.4,2.4,g=>g.asym([[33,263],[133,362]]),'','Un ojo está algo más alto o más al exterior',[[33,263]]],

  ['nariz_ancho','nariz','Ancho frente a separación de ojos','×',.98,1.36,.16,g=>g.d(129,358)/g.inter,'Nariz estrecha respecto a los ojos','Nariz ancha respecto a los ojos',[[129,358],[133,362]]],
  ['nariz_largo','nariz','Longitud en la cara','%',26,32,3.2,g=>g.dy(168,2)/g.H*100,'Nariz corta para la cara','Nariz larga para la cara',[[168,2]]],
  ['nariz_prop','nariz','Ancho frente a longitud','×',.72,1,.12,g=>g.d(129,358)/g.dy(168,2),'Nariz alargada y estrecha','Nariz corta y ancha',[[129,358],[168,2]]],
  ['nariz_eje','nariz','Alineación','°',0,2.6,2.6,g=>Math.abs(Math.atan2(g.P[4][0]-g.P[168][0],g.P[4][1]-g.P[168][1]))*180/Math.PI,'','La punta se desvía del puente',[[168,4]]],
  ['nariz_sim','nariz','Diferencia entre aletas','%',0,2.5,2.5,g=>g.asym([[129,358]]),'','Una aleta está más alta o más abierta',[[129,2],[2,358]]],

  ['boca_nariz','labios','Boca frente a nariz','×',1.2,1.56,.16,g=>g.d(61,291)/g.d(129,358),'Boca estrecha respecto a la nariz','Boca ancha respecto a la nariz',[[61,291],[129,358]]],
  ['labio_prop','labios','Labio inferior frente al superior','×',1.05,1.9,.35,g=>g.d(14,17)/g.d(0,13),'Labio superior con más peso','Labio inferior con mucho más peso',[[0,13],[14,17]]],
  ['labio_vol','labios','Volumen frente a anchura','×',.2,.38,.07,g=>(g.d(14,17)+g.d(0,13))/g.d(61,291),'Labios finos para su anchura','Labios muy gruesos para su anchura',[[0,17],[61,291]]],
  ['comisuras','labios','Inclinación de las comisuras','°',-9,3,6,g=>Math.atan2(g.P[13][1]-g.midY(61,291),g.d(61,291)/2)*180/Math.PI,'Comisuras hacia abajo','Comisuras muy elevadas, quizá sonreías',[[61,13],[13,291]]],
  ['filtrum','labios','Espacio entre nariz y labio','%',15.5,26,4,g=>g.dy(2,0)/g.dy(2,152)*100,'Espacio corto','Espacio largo',[[2,0]]],
  ['boca_sim','labios','Diferencia entre lados','%',0,2.8,2.7,g=>g.asym([[61,291],[37,267]]),'','Una comisura está más alta o más afuera',[[61,291]]],

  ['pom_mand','pomulos','Pómulos frente a mandíbula','×',1.17,1.32,.08,g=>g.d(234,454)/g.d(172,397),'Pómulos y mandíbula de ancho parecido','Pómulos mucho más anchos que la mandíbula',[[234,454],[172,397]]],
  ['pom_sien','pomulos','Pómulos frente a sienes','×',.985,1.03,.03,g=>g.d(234,454)/g.d(127,356),'Sienes más anchas que los pómulos','Pómulos mucho más anchos que las sienes',[[234,454],[127,356]]],
  ['pom_alt','pomulos','Altura del pómulo','%',32,45,6,g=>(g.midY(116,345)-g.midY(33,263))/(g.P[2][1]-g.midY(33,263))*100,'Pómulos muy altos','Pómulos bajos',[[116,345]]],
  ['pom_sim','pomulos','Diferencia entre lados','%',0,2.8,2.7,g=>g.asym([[234,454],[116,345]]),'','Un pómulo está más alto o más abierto',[[116,345]]],

  ['mand_ancho','mandibula','Mandíbula en la cara','%',76,86,5,g=>g.d(172,397)/g.W*100,'Mandíbula estrecha','Mandíbula ancha',[[172,397]]],
  ['mand_ang','mandibula','Ángulo visto de frente','°',144,157,7,g=>(g.angle(93,172,150)+g.angle(323,397,379))/2,'Ángulo marcado, contorno cuadrado','Ángulo suave, contorno redondeado',[[93,172],[172,150],[323,397],[397,379]]],
  ['mand_pend','mandibula','Pendiente hacia el mentón','°',32,44,6,g=>(g.tilt(148,172)+g.tilt(377,397))/2,'Línea casi horizontal','Línea muy inclinada',[[148,172],[377,397]]],
  ['mand_sim','mandibula','Diferencia entre lados','%',0,3.2,3,g=>g.asym([[172,397],[136,365],[150,379]]),'','Un lado de la mandíbula está más bajo o más abierto',[[172,152],[152,397]]],

  ['ment_alt','menton','Altura en el tercio inferior','%',42,57,7,g=>g.dy(17,152)/g.dy(2,152)*100,'Mentón corto','Mentón largo',[[17,152]]],
  ['ment_ancho','menton','Ancho frente a la boca','×',.6,1.05,.2,g=>g.d(176,400)/g.d(61,291),'Mentón afinado','Mentón ancho',[[176,400],[61,291]]],
  ['ment_eje','menton','Centrado','%',0,2.2,2.3,g=>g.off(152),'','El mentón se aparta del centro',[[9,152]]],
  ['ment_sim','menton','Diferencia entre lados','%',0,3,3,g=>g.asym([[148,377],[176,400]]),'','Un lado del mentón está más bajo',[[176,152],[152,400]]],

  ['piel_tono','piel','Uniformidad del tono','',0,5,5,(g,s)=>s.even,'','Hay zonas de la cara con tonos distintos',[[50,280],[151,200]]],
  ['piel_rojez','piel','Rojez localizada','',0,3.5,4,(g,s)=>s.red,'','Mejillas o nariz más rojas que la frente',[[50,280]]],
  ['piel_text','piel','Textura','',0,2.6,2.4,(g,s)=>s.tex,'','Se ve relieve, poros o marcas',[[50,205],[280,425]]],
  ['piel_ojera','piel','Contorno de ojos','',0,8,8,(g,s)=>s.under,'','La zona bajo el ojo es más oscura que la mejilla',[[230,118],[450,347]]],
  ['piel_brillo','piel','Brillo','%',0,3,8,(g,s)=>s.shine,'','Zonas brillantes en frente o nariz',[[151,4]]],
].map(([id, area, name, unit, lo, hi, tol, fn, low, high, lines]) => ({ id, area, name, unit, lo, hi, tol, fn, low, high, lines }));

// 100 en el centro del rango (o sin diferencia), 86 en el borde, y baja con suavidad fuera de él.
const scoreOf = (m, v) => {
  const c = m.lo === 0 && !m.low ? 0 : (m.lo + m.hi) / 2, half = m.hi - c, x = Math.abs(v - c);
  return Math.round(x <= half ? 100 - 14 * (x / half) ** 2 : 30 + 56 * Math.exp(-0.5 * ((x - half) / m.tol) ** 2));
};

function measure(P, skin) {
  const g = geometry(P), items = {};
  for (const m of M) {
    if (m.area === 'piel' && !skin) continue;
    const v = m.fn(g, skin);
    if (Number.isFinite(v)) items[m.id] = [+v.toFixed(2), scoreOf(m, v)];
  }
  const areas = {};
  for (const [a] of AREAS) {
    const s = M.filter(m => m.area === a && items[m.id]).map(m => items[m.id][1]);
    if (s.length) areas[a] = Math.round(s.reduce((x, y) => x + y, 0) / s.length);
  }
  const all = Object.values(areas);
  return { items, areas, total: Math.round(all.reduce((x, y) => x + y, 0) / all.length) };
}

// Endereza la cabeza con la matriz de pose y devuelve también los giros en grados.
function straighten(lm, w, h, m) {
  const c = [0, 1, 2].map(i => { const v = [m[4*i], m[4*i+1], m[4*i+2]], n = Math.hypot(...v); return v.map(k => k / n); });
  const P = lm.map(p => {
    const q = [p.x * w, -p.y * h, -p.z * w];
    const r = c.map(v => v[0]*q[0] + v[1]*q[1] + v[2]*q[2]);
    return [r[0], -r[1], -r[2]];
  });
  const deg = 180 / Math.PI;
  return { P, yaw: Math.atan2(c[2][0], c[2][2]) * deg, pitch: Math.asin(-c[2][1]) * deg, roll: Math.atan2(c[0][1], c[0][0]) * deg };
}

// Lee pequeños parches de piel en la foto (espacio Lab).
function readSkin(ctx, lm, w, h) {
  const px = i => [lm[i].x * w, lm[i].y * h];
  const fw = Math.hypot(px(234)[0] - px(454)[0], px(234)[1] - px(454)[1]);
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const patch = (i, k) => {
    const r = Math.max(2, Math.round(fw * k)), [x, y] = px(i), n = 2 * r + 1;
    const D = ctx.getImageData(Math.round(x) - r, Math.round(y) - r, n, n).data;
    const L = []; let a = 0, b = 0, hot = 0;
    for (let j = 0; j < D.length; j += 4) {
      const R = lin(D[j]), G = lin(D[j+1]), B = lin(D[j+2]);
      const X = f((.4124*R + .3576*G + .1805*B) / .9505), Y = f(.2126*R + .7152*G + .0722*B), Z = f((.0193*R + .1192*G + .9505*B) / 1.089);
      const l = 116 * Y - 16; L.push(l); a += 500 * (X - Y); b += 200 * (Y - Z); if (l > 92) hot++;
    }
    let t = 0, c = 0; // contraste entre vecinos: textura sin contar sombras suaves
    for (let yy = 0; yy < n; yy++) for (let xx = 0; xx + 2 < n; xx++) { t += Math.abs(L[yy*n+xx] - L[yy*n+xx+2]); c++; }
    return { L: L.reduce((s, v) => s + v, 0) / L.length, a: a / L.length, b: b / L.length, t: t / c, hot: hot / L.length * 100 };
  };
  const mean = (l, k) => l.reduce((s, p) => s + p[k], 0) / l.length;
  const cheeks = [patch(50, .045), patch(280, .045)], fore = [patch(151, .045), patch(108, .035), patch(337, .035)];
  const nose = patch(4, .03), under = [patch(230, .018), patch(450, .018)];
  const all = [...cheeks, ...fore], sd = k => { const u = mean(all, k); return Math.sqrt(all.reduce((s, p) => s + (p[k] - u) ** 2, 0) / all.length); };
  return {
    even: Math.hypot(sd('L') * .6, sd('a'), sd('b')),
    red: Math.max(0, Math.max(mean(cheeks, 'a'), nose.a) - mean(fore, 'a')),
    tex: mean(all, 't'),
    under: Math.max(0, mean(cheeks, 'L') - mean(under, 'L')),
    shine: mean([...fore, nose], 'hot'),
    light: mean(all, 'L'), side: Math.abs(cheeks[0].L - cheeks[1].L),
  };
}
