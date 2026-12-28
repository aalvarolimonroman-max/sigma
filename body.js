// Cálculos del modo Físico. Son fórmulas de estimación conocidas, no mediciones clínicas.
const PHYS = {
  definido: ['Definido', 'Poca grasa, músculo marcado', { h: 12, m: 21 }],
  atletico: ['Atlético', 'Equilibrio entre músculo y grasa', { h: 15, m: 24 }],
  musculoso: ['Musculoso', 'Más volumen y fuerza', { h: 15, m: 25 }],
  mantener: ['Mantener y tonificar', 'Mismo peso, mejor forma', null],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const bmi = (w, h) => w / (h / 100) ** 2;

function bodyFat(p, sc) {
  const w = p.weight, man = p.sex === 'h', dB = clamp(1.2 * bmi(w, p.height) + .23 * p.age - (man ? 16.2 : 5.4), man ? 5 : 12, 55);
  const navy = m => {
    const x = man ? 495 / (1.0324 - .19077 * Math.log10(m.waist - m.neck) + .15456 * Math.log10(p.height)) - 450
      : 495 / (1.29579 - .35004 * Math.log10(m.waist + m.hip - m.neck) + .221 * Math.log10(p.height)) - 450;
    return Number.isFinite(x) && x > 2 && x < 60 ? x : null;
  };
  const t = p.tape, tn = t && t.waist && t.neck && (man || t.hip) ? navy(t) : null;
  if (tn) return { v: tn, err: 4, how: 'con tus medidas de cinta' };
  const s = sc && navy(sc);
  if (s) { const k = sc.side ? .5 : .3; return { v: s * k + dB * (1 - k), err: sc.side ? 5 : 6, how: sc.side ? 'con tus dos fotos, tu altura y tu peso' : 'con tu foto, tu altura y tu peso' }; }
  return { v: dB, err: 7, how: 'solo con tu altura, peso y edad' };
}

function suggest(p, bf, phys) {
  const w = p.weight, H2 = (p.height / 100) ** 2, lean = w * (1 - bf / 100), goal = PHYS[phys][2]?.[p.sex]; let t = w;
  if (phys === 'musculoso') t = bf > goal + 7 ? lean / (1 - (goal + 2) / 100) : (lean + (p.sex === 'h' ? 5 : 3)) / (1 - Math.min(bf + 1, goal + 3) / 100);
  else if (goal) t = bf > goal + 2 ? lean / (1 - goal / 100) : (lean + (p.sex === 'h' ? 3 : 2)) / (1 - goal / 100);
  t = Math.max(t, w * .88); // como mucho, un 12 % por etapa
  return Math.round(clamp(t, 19.5 * H2, Math.max(27.5 * H2, Math.min(w, 30 * H2))) * 2) / 2;
}
const targetLimits = p => { const h = (p.height / 100) ** 2; return [Math.ceil(19 * h), Math.floor(30 * h)]; };

function energy(p, w) {
  const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'h' ? 5 : -161);
  return { bmr, tdee: bmr * ({ baja: 1.3, media: 1.45, alta: 1.62 }[p.act] + .025 * p.days) };
}
// Ritmo e ingesta: el plazo pedido manda, pero dentro de límites prudentes.
function makePlan(p, w, target, weeks) {
  const { bmr, tdee } = energy(p, w), diff = target - w; let rate = 0, kcal = tdee, mode = 'mantener', capped = false;
  if (Math.abs(diff) >= 1) {
    const want = Math.abs(diff) / Math.max(1, weeks);
    if (diff < 0) {
      mode = 'bajar'; const floor = Math.max(bmr, p.sex === 'h' ? 1500 : 1300), max = Math.min(w * (bmi(w, p.height) >= 30 ? .009 : .007), Math.min(tdee * .25, Math.max(0, tdee - floor)) * 7 / 7700);
      rate = -Math.min(want, max); capped = want > max * 1.02; kcal = tdee + rate * 7700 / 7;
    } else {
      mode = 'subir'; const max = w * { nuevo: .0035, medio: .0025, avanzado: .0015 }[p.level]; rate = Math.min(want, max); capped = want > max * 1.02;
      kcal = tdee + Math.max(150, rate * 6000 / 7);
    }
  } else if (p.phys !== 'mantener') { mode = 'recomponer'; kcal = tdee - 120; }
  const need = rate ? Math.ceil(Math.abs(diff / rate) - .01) : weeks, end = rate ? w + rate * Math.min(weeks, need) : w;
  const ref = Math.min(w, 26 * (p.height / 100) ** 2), prot = ref * (p.diet === 'todo' ? 1.8 : 1.7), fat = Math.max(ref * .8, kcal * .25 / 9);
  return { mode, rate, kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), fat: Math.round(fat), carb: Math.round(Math.max(60, (kcal - prot * 4 - fat * 9) / 4)), need, end, capped, tdee, bmr };
}

/* ---------- entreno ---------- */
// nombre, grupo, lugares (c casa sin material, m mancuernas, g gimnasio), evitar con, pasos, fallo común
const BEX = {
  silla: ['Sentadilla a silla', 'pierna', 'cmg', '', ['Pies al ancho de los hombros, silla detrás.', 'Lleva la cadera atrás hasta rozar el asiento.', 'Sube empujando el suelo.'], 'Dejarse caer en la silla.'],
  sentadilla: ['Sentadilla', 'pierna', 'c', 'rodilla', ['Pies al ancho de los hombros.', 'Baja con la cadera atrás y el pecho alto.', 'Rodillas en la línea de los pies. Sube fuerte.'], 'Que las rodillas se vayan hacia dentro.'],
  goblet: ['Sentadilla con mancuerna', 'pierna', 'm', 'rodilla', ['Sujeta la mancuerna pegada al pecho.', 'Baja entre las piernas, espalda recta.', 'Sube sin despegar los talones.'], 'Echar el peso hacia las puntas.'],
  barra: ['Sentadilla con barra', 'pierna', 'g', 'rodilla espalda hombro', ['Barra sobre el trapecio, no sobre el cuello.', 'Coge aire, aprieta el abdomen y baja.', 'Sube sin adelantar el pecho.'], 'Cargar peso antes de dominar la bajada.'],
  zancada: ['Zancada', 'pierna2', 'cmg', 'rodilla', ['Da un paso largo.', 'Baja recto hasta casi tocar con la rodilla de atrás.', 'Empuja con el talón de delante. Cambia de lado.'], 'Inclinar el tronco hacia delante.'],
  rumano: ['Peso muerto rumano', 'cadera', 'mg', 'espalda', ['Peso pegado a los muslos, rodillas algo flexionadas.', 'Lleva la cadera atrás con la espalda recta.', 'Sube apretando glúteos.'], 'Redondear la espalda.'],
  puente: ['Puente de glúteos', 'cadera', 'cm', '', ['Tumbado, pies cerca de los glúteos.', 'Sube la cadera hasta alinear hombros y rodillas.', 'Aprieta un segundo arriba.'], 'Arquear la zona lumbar.'],
  hipthrust: ['Empuje de cadera en banco', 'cadera', 'g', '', ['Espalda alta apoyada en el banco.', 'Sube la cadera hasta quedar en horizontal.', 'Barbilla recogida y baja despacio.'], 'Empujar con la espalda y no con los glúteos.'],
  flexion: ['Flexión', 'pecho', 'c', 'hombro', ['Manos algo más abiertas que los hombros.', 'Cuerpo recto, baja el pecho al suelo.', 'Codos a 45 grados. Sube fuerte.'], 'Dejar caer la cadera.'],
  flexionalta: ['Flexión con manos en alto', 'pecho', 'cm', '', ['Apoya las manos en un banco o mesa firme.', 'Baja el pecho al borde con el cuerpo recto.', 'Empuja hasta estirar los brazos.'], 'Usar un mueble que se mueva.'],
  banca: ['Press de banca', 'pecho', 'mg', 'hombro', ['Tumbado, pies en el suelo y hombros atrás.', 'Baja el peso a los lados del pecho.', 'Sube sin chocar arriba.'], 'Abrir los codos del todo.'],
  hombro: ['Press de hombros', 'hombro', 'mg', 'hombro', ['De pie, abdomen firme.', 'Empuja el peso por encima de la cabeza.', 'Baja hasta la altura de las orejas.'], 'Arquear la espalda al subir.'],
  pike: ['Flexión en V invertida', 'hombro', 'c', 'hombro', ['Cadera alta, cuerpo en V invertida.', 'Baja la cabeza hacia el suelo, por delante de las manos.', 'Empuja hasta estirar.'], 'Convertirla en una flexión normal.'],
  remo: ['Remo inclinado', 'espalda', 'mg', 'espalda', ['Tronco inclinado y espalda recta.', 'Lleva los codos hacia la cadera.', 'Junta los omóplatos y baja lento.'], 'Tirar con impulso del tronco.'],
  remomesa: ['Remo bajo una barra o mesa', 'espalda', 'c', '', ['Cuélgate de una mesa muy firme, cuerpo recto.', 'Lleva el pecho hacia el borde.', 'Baja despacio. Dobla rodillas si cuesta.'], 'Usar una mesa que pueda volcar.'],
  dominada: ['Dominada', 'espalda2', 'g', 'hombro', ['Agarre algo más abierto que los hombros.', 'Sube llevando los codos abajo.', 'Baja controlando. Usa banda o máquina asistida si hace falta.'], 'Balancear las piernas.'],
  jalon: ['Jalón al pecho', 'espalda2', 'g', '', ['Sentado, muslos bien sujetos.', 'Lleva la barra a la parte alta del pecho.', 'Deja subir despacio.'], 'Echarse muy atrás.'],
  curl: ['Curl de bíceps', 'brazo', 'mg', '', ['Codos pegados al cuerpo.', 'Sube el peso sin mover los hombros.', 'Baja en dos segundos.'], 'Balancear la espalda.'],
  triceps: ['Extensión de tríceps', 'brazo', 'mg', 'hombro', ['Peso detrás de la cabeza, codos arriba.', 'Estira los brazos.', 'Baja sin abrir los codos.'], 'Mover los codos.'],
  talones: ['Elevación de talones', 'gemelo', 'cmg', '', ['De pie, apoyo ligero en la pared.', 'Sube los talones todo lo que puedas.', 'Baja lento.'], 'Rebotar abajo.'],
  plancha: ['Plancha', 'core', 'cmg', 'hombro', ['Codos bajo los hombros.', 'Aprieta abdomen y glúteos.', 'Respira sin perder la línea.'], 'Hundir la zona lumbar.'],
  bicho: ['Brazo y pierna contrarios, tumbado', 'core', 'cmg', '', ['Boca arriba, brazos y rodillas arriba.', 'Estira un brazo y la pierna contraria.', 'La zona lumbar no se despega del suelo.'], 'Ir demasiado rápido.'],
  perro: ['Brazo y pierna contrarios, a gatas', 'core', 'cmg', '', ['Manos bajo hombros, rodillas bajo cadera.', 'Estira un brazo y la pierna contraria.', 'Mantén dos segundos y cambia.'], 'Girar la cadera.'],
  caminar: ['Caminata rápida', 'cardio', 'cmg', '', ['Paso vivo: puedes hablar, pero no cantar.', 'Balancea los brazos.', 'Sube el ritmo los últimos minutos.'], 'Empezar demasiado fuerte.'],
};
const DAYS = {
  2: [['Cuerpo entero A', 'pierna pecho espalda core'], ['Cuerpo entero B', 'cadera hombro espalda2 core']],
  3: [['Cuerpo entero A', 'pierna pecho espalda core'], ['Cuerpo entero B', 'cadera hombro espalda2 brazo'], ['Cuerpo entero C', 'pierna2 pecho espalda core']],
  4: [['Torso A', 'pecho espalda hombro brazo'], ['Pierna A', 'pierna cadera gemelo core'], ['Torso B', 'espalda2 pecho hombro brazo'], ['Pierna B', 'pierna2 cadera gemelo core']],
  5: [['Empuje', 'pecho hombro brazo core'], ['Tirón', 'espalda espalda2 brazo core'], ['Pierna', 'pierna cadera pierna2 gemelo'], ['Torso', 'pecho espalda hombro brazo'], ['Pierna y abdomen', 'cadera pierna gemelo core']],
};
function training(p, mode, shape) {
  const bad = p.pain || [], pl = p.place;
  const pick = (g, n) => {
    const L = Object.entries(BEX).filter(([k, e]) => e[1] === g && e[2].includes(pl) && !e[3].split(' ').some(x => bad.includes(x))).map(e => e[0]);
    if (g === 'pierna' && L.length > 1 && p.level !== 'nuevo') L.splice(L.indexOf('silla'), 1);
    if (g === 'pecho' && p.level === 'nuevo' && pl === 'c') L.sort((a, b) => (b === 'flexionalta') - (a === 'flexionalta'));
    if (g === 'espalda2' && p.level === 'nuevo') L.sort((a, b) => (b === 'jalon') - (a === 'jalon'));
    if (L.length) return L[n % L.length];
    const alt = { espalda2: 'espalda', brazo: 'espalda', pierna2: 'pierna', hombro: 'pecho', espalda: 'core', pecho: 'core' }[g]; return alt && pick(alt, n);
  };
  const sets = p.level === 'nuevo' ? 3 : 4, reps = mode === 'subir' ? '8 a 12' : '10 a 15', seen = {};
  return DAYS[p.days].map(([name, gs]) => {
    const ids = []; for (const g of gs.split(' ')) { const id = pick(g, seen[g] = (seen[g] ?? -1) + 1); if (id && !ids.includes(id)) ids.push(id); }
    const ex = ids.map(id => { const g = BEX[id][1]; return { id, sets: sets + (shape === g.replace('2', '') ? 1 : 0), reps: id === 'plancha' ? '20 a 40 s' : g === 'core' ? '8 por lado' : id === 'zancada' ? '8 a 10 por lado' : g === 'gemelo' ? '15 a 20' : pl === 'c' ? '8 a 20' : reps, rest: g === 'core' || g === 'gemelo' ? 45 : mode === 'subir' ? 90 : 60 }; });
    if (mode !== 'subir') ex.push({ id: 'caminar', sets: 1, reps: mode === 'bajar' ? '20 min' : '10 min', rest: 0 });
    return { name, ex };
  });
}

/* ---------- comida ---------- */
// nombre, kcal, proteína, hidratos, grasa por 100 g (en crudo o tal como se compra), mínimo, máximo, etiquetas
const FOOD = {
  huevo: ['huevo', 143, 12.6, .7, 9.5, 60, 240, 'huevo'], yogur: ['yogur griego natural', 97, 9, 3.6, 5, 125, 300, 'lacteo'], batido: ['queso fresco batido', 46, 8, 3.5, .2, 150, 400, 'lacteo'], sojay: ['yogur de soja', 50, 4, 2.5, 2.3, 125, 350, 'soja vegano'], tofud: ['tofu revuelto', 125, 13, 2, 7.5, 80, 250, 'soja vegano'],
  avena: ['avena', 372, 13, 60, 7, 20, 110, 'gluten vegano'], pan: ['pan integral', 247, 11, 42, 3.5, 30, 160, 'gluten vegano'], arrozt: ['tortitas de arroz', 385, 8, 81, 3, 15, 80, 'vegano'], maiz: ['copos de maíz sin azúcar', 370, 7.5, 82, 1, 20, 90, 'vegano'],
  platano: ['plátano', 89, 1.1, 20, .3, 120, 120, 'vegano'], manzana: ['manzana', 52, .3, 11.5, .2, 150, 150, 'vegano'], fresas: ['fresas', 32, .7, 5.7, .3, 150, 150, 'vegano'], naranja: ['naranja', 47, .9, 9.4, .1, 160, 160, 'vegano'],
  nueces: ['nueces', 654, 15, 7, 65, 0, 40, 'fruto vegano'], almendra: ['almendras', 579, 21, 9, 50, 0, 40, 'fruto vegano'], aguacate: ['aguacate', 160, 2, 2, 15, 0, 130, 'vegano'], pipas: ['pipas de calabaza', 559, 30, 5, 49, 0, 40, 'vegano'],
  pollo: ['pechuga de pollo', 110, 23, 0, 1.5, 80, 280, 'carne'], pavo: ['pavo', 108, 23.5, 0, 1.2, 80, 280, 'carne'], ternera: ['ternera magra', 135, 21, 0, 5.5, 80, 250, 'carne'], merluza: ['merluza', 78, 17, 0, 1, 100, 320, 'pescado'], salmon: ['salmón', 205, 20, 0, 13.5, 80, 220, 'pescado'], atun: ['atún al natural escurrido', 110, 25, 0, 1, 60, 180, 'pescado'],
  tofu: ['tofu firme', 140, 15, 2, 8, 100, 300, 'soja vegano'], tex: ['soja texturizada', 340, 50, 20, 2, 25, 80, 'soja vegano'], lenteja: ['lentejas secas', 340, 24, 50, 1.5, 50, 120, 'vegano'], garbanzo: ['garbanzos secos', 364, 20, 50, 6, 50, 120, 'vegano'],
  arroz: ['arroz', 355, 7, 78, .8, 0, 170, 'vegano'], patata: ['patata', 77, 2, 17, .1, 0, 600, 'vegano'], pasta: ['pasta integral', 350, 13, 65, 2.5, 0, 170, 'gluten vegano'], quinoa: ['quinoa', 368, 14, 58, 6, 0, 160, 'vegano'], boniato: ['boniato', 86, 1.6, 18, .1, 0, 550, 'vegano'],
  brocoli: ['brócoli', 34, 2.8, 4, .4, 200, 200, 'vegano'], ensalada: ['ensalada variada', 20, 1.2, 3, .2, 200, 200, 'vegano'], calabacin: ['calabacín', 17, 1.2, 2, .3, 200, 200, 'vegano'], judias: ['judías verdes', 31, 1.8, 4, .2, 200, 200, 'vegano'], pimiento: ['pimientos', 27, 1, 4.6, .3, 200, 200, 'vegano'], espinaca: ['espinacas', 23, 2.9, 1.4, .4, 150, 150, 'vegano'],
  aceite: ['aceite de oliva', 884, 0, 0, 100, 3, 35, 'vegano'],
};
const MEALS = [
  ['Desayuno', .25, 'huevo yogur batido tofud sojay', 'pan avena arrozt maiz', 'aguacate nueces almendra pipas', 'fresas platano naranja manzana'],
  ['Comida', .35, 'pollo lenteja merluza ternera garbanzo pavo salmon tofu tex', 'arroz patata pasta quinoa boniato', 'aceite', 'ensalada brocoli pimiento judias espinaca calabacin'],
  ['Merienda', .13, 'batido yogur atun sojay tofud', 'pan arrozt avena', 'almendra nueces pipas aguacate', 'manzana naranja platano fresas'],
  ['Cena', .27, 'merluza huevo pavo atun tofu salmon pollo tex', 'patata boniato quinoa arroz pasta', 'aceite', 'calabacin espinaca ensalada judias brocoli pimiento'],
];
function menuDay(p, plan, day, swaps = {}) {
  const no = p.avoid || [], ok = k => { const t = FOOD[k][7].split(' '); if (t.some(x => no.includes(x))) return false; return p.diet === 'todo' || t.includes('vegano') || (p.diet === 'vegetariana' && (t.includes('huevo') || t.includes('lacteo'))); };
  const from = (s, n) => { let L = s.split(' ').filter(ok); if (p.diet === 'todo') { const M = L.filter(k => !FOOD[k][7].includes('soja')); if (M.length) L = M; } return L.length ? L[n % L.length] : null; };
  return MEALS.map(([name, share, ...groups], mi) => {
    const n = day + mi * 2 + (swaps[`${day}-${mi}`] || 0) * 3, T = [plan.prot * share, plan.carb * share, plan.fat * share];
    const ids = groups.map((g, gi) => from(g, n + gi)), g = ids.map(k => k ? (FOOD[k][5] === FOOD[k][6] ? FOOD[k][5] : 0) : 0);
    const sum = (m, skip) => ids.reduce((s, k, i) => s + (k && i !== skip ? FOOD[k][m] * g[i] / 100 : 0), 0);
    for (let it = 0; it < 40; it++) [0, 1, 2].forEach(i => { const k = ids[i]; if (k) g[i] = clamp((T[i] - sum(i + 2, i)) / FOOD[k][i + 2] * 100, FOOD[k][5], FOOD[k][6]); });
    // cuadra las calorías: primero con el hidrato, luego con la grasa y la proteína
    for (const i of [1, 2, 0, 1]) { const k = ids[i]; if (k) g[i] = clamp(g[i] - (sum(1, -1) - plan.kcal * share) / FOOD[k][1] * 100, FOOD[k][5], FOOD[k][6]); }
    ids.forEach((k, i) => { if (k) { const st = k === 'huevo' ? 60 : i === 2 ? (k === 'aceite' ? 1 : 5) : k === 'pan' || k === 'arrozt' ? 10 : 5; g[i] = Math.round(g[i] / st) * st; } });
    const items = ids.map((k, i) => [k, g[i]]).filter(x => x[0] && x[1] > 0);
    return { name, items, tot: [1, 2, 3, 4].map(m => sum(m, -1)) };
  });
}
const amount = (k, g) => k === 'huevo' ? `${g / 60} ${g > 60 ? 'huevos' : 'huevo'}` : k === 'aceite' ? `${Math.round(g / 5) || 1} ${Math.round(g / 5) > 1 ? 'cucharaditas' : 'cucharadita'} de aceite de oliva` : `${g} g de ${FOOD[k][0]}`;

/* ---------- progreso estimado ---------- */
const DAY = 864e5, toDay = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
// Parte del último peso real y suma, día a día, el ritmo del plan según lo que has marcado.
function estimate(B, todayKey) {
  const G = B.goal, W = B.weights.filter(w => toDay(w[0]) <= toDay(todayKey)).sort((a, b) => toDay(a[0]) - toDay(b[0])), last = W.at(-1), t = toDay(todayKey), log = {};
  for (const [k, v] of Object.entries(B.log)) log[toDay(k)] = v;
  const trainAdh = d => { let n = 0; for (let i = 0; i < 7; i++) if (log[d - i]?.train != null) n++; return Math.min(1, n / Math.min(B.prof.days, Math.max(1, Math.round((Math.min(7, d - toDay(G.d0) + 1)) * B.prof.days / 7)))); };
  let w = last ? last[1] : G.w0; const from = Math.max(last ? toDay(last[0]) : toDay(G.d0), toDay(G.d0)), pts = [[from, w]];
  for (let d = from; d < t; d++) { const f = log[d]?.food ?? 0; w += G.rate / 7 * (G.rate > 0 ? Math.min(f, .3 + .7 * trainAdh(d)) : f); pts.push([d + 1, w]); }
  const start = toDay(G.d0), n = Math.max(1, Math.min(t - start + 1, 28)); let food = 0, tr = 0;
  for (let d = t - n + 1; d <= t; d++) { food += log[d]?.food ?? 0; if (log[d]?.train != null) tr++; }
  const fa = food / n, ta = Math.min(1, tr / Math.max(1, Math.round(n * B.prof.days / 7))), diff = G.target - G.w0;
  const done = Math.abs(diff) < 1 ? clamp((t - start) / 7 / G.weeks * (fa + ta) / 2, 0, 1) : clamp((w - G.w0) / diff, 0, 1);
  const planned = G.rate ? (G.rate < 0 ? Math.max : Math.min)(G.target, G.w0 + G.rate * (t - start) / 7) : G.w0;
  const left = Math.abs(G.target - w), speed = Math.abs(G.rate) * (G.rate > 0 ? Math.min(fa, .3 + .7 * ta) : fa);
  const eta = Math.abs(diff) < 1 ? null : left < .3 ? 0 : speed > .02 ? left / speed : Infinity;
  // de los kilos cambiados, cuánto se supone grasa
  const ch = w - G.w0, fatShare = ch < 0 ? .7 + .2 * ta : .65 - .3 * ta, bf = (G.w0 * G.bf / 100 + ch * fatShare) / w * 100;
  return { w, pts, fa, ta, done, planned, eta, bf, n };
}
// Compara lo que dice la báscula con lo previsto y propone un ajuste de calorías.
function adjust(B) {
  const W = B.weights.filter(w => toDay(w[0]) >= toDay(B.goal.adjAt || B.goal.d0)).sort((a, b) => toDay(a[0]) - toDay(b[0])); if (W.length < 3 || !B.goal.rate) return null;
  const x = W.map(w => toDay(w[0])), span = x.at(-1) - x[0]; if (span < 14) return null;
  let fed = 0; for (let d = x[0]; d < x.at(-1); d++) fed += Object.entries(B.log).find(([k]) => toDay(k) === d)?.[1].food ?? 0; if (fed / span < .7) return null;
  const mx = x.reduce((a, b) => a + b) / x.length, my = W.reduce((a, b) => a + b[1], 0) / W.length, sl = x.reduce((s, v, i) => s + (v - mx) * (W[i][1] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0) * 7;
  const gap = sl - B.goal.rate; if (Math.abs(gap) < .15) return { sl, d: 0 }; return { sl, d: clamp(Math.round(-gap * 7700 / 7 / 2 / 50) * 50, -200, 200) };
}

/* ---------- lectura de la foto de cuerpo ---------- */
function ellipse(a, b) { a /= 2; b /= 2; const h = ((a - b) / (a + b)) ** 2; return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); }
// mask: Float32Array w×h con la probabilidad de que sea la persona. L: 33 puntos en 0..1
function silhouette(mask, w, h, asp, L) {
  const mid = (a, b) => [(L[a].x + L[b].x) / 2, (L[a].y + L[b].y) / 2], S = mid(11, 12), H = mid(23, 24);
  const on = (x, y) => mask[y * w + x] > .5, x0 = Math.max(0, Math.floor((Math.min(...L.map(p => p.x)) - .08) * w)), x1 = Math.min(w - 1, Math.ceil((Math.max(...L.map(p => p.x)) + .08) * w));
  let top = -1, bot = -1; for (let y = 0; y < h; y++) { let n = 0; for (let x = x0; x <= x1; x++) if (on(x, y)) n++; if (n > 1) { if (top < 0 && y > (L[0].y - .25) * h) top = y; if (top >= 0 && y < (Math.max(L[27].y, L[28].y, L[31].y, L[32].y) + .05) * h) bot = y; } }
  const run = (fy, cx) => { const y = clamp(Math.round(fy * h), 0, h - 1); let c = clamp(Math.round(cx * w), 0, w - 1), a = c, b = c; if (!on(c, y)) return null; while (a > 0 && on(a - 1, y)) a--; while (b < w - 1 && on(b + 1, y)) b++;
    // borde con decimales
    const e = (o, i) => { const u = mask[y * w + o] ?? 0, v = mask[y * w + i]; return v > u ? clamp((v - .5) / (v - u), 0, 1) : 0; }; return [(a - (a > 0 ? e(a - 1, a) : 0)) / w, (b + (b < w - 1 ? e(b + 1, b) : 0)) / w]; };
  const scan = (y0, y1, best) => { let r = null; for (let i = 0; i <= 24; i++) { const f = i / 24, y = y0 + (y1 - y0) * f, q = run(y, S[0] + (H[0] - S[0]) * clamp((y - S[1]) / (H[1] - S[1]), -.2, 1)); if (q && (!r || best(q[1] - q[0], r[1] - r[0]))) r = [...q, y]; } return r; };
  return { top: top / h, bot: (bot + 1) / h, asp, S, H, scan, run };
}
function readFront(sil, L, cm) {
  const T = sil.H[1] - sil.S[1], px = sil.bot - sil.top, W = r => r && (r[1] - r[0]) * sil.asp / px * cm, at = y => (y - sil.top) / px, mouth = (L[9].y + L[10].y) / 2;
  const neck = sil.scan(mouth + (sil.S[1] - mouth) * .35, mouth + (sil.S[1] - mouth) * .8, (a, b) => a < b), waist = sil.scan(sil.S[1] + T * .5, sil.S[1] + T * .85, (a, b) => a < b), hip = sil.scan(sil.H[1] - T * .05, sil.H[1] + T * .2, (a, b) => a > b);
  // los puntos marcan la articulación: un 11 % más por lado aproxima el borde del hombro
  const ex = Math.abs(L[11].x - L[12].x) * .11, sh = [Math.min(L[11].x, L[12].x) - ex, Math.max(L[11].x, L[12].x) + ex, sil.S[1]], shW = (sh[1] - sh[0]) * sil.asp / px * cm;
  const tilt = Math.atan2(L[11].y - L[12].y, Math.abs(L[11].x - L[12].x) * sil.asp) * 180 / Math.PI;
  return { neck: W(neck), waist: W(waist), hip: W(hip), sho: shW, tilt, rows: { neck: at(neck?.[2]), waist: at(waist?.[2]), hip: at(hip?.[2]) }, lines: { sho: sh, waist, hip } };
}

/* ---------- suplementos ---------- */
// Devuelve [nombre, veredicto, texto] según objetivo y dieta. Ninguno es necesario para avanzar.
function supplements(p, plan) {
  const dairy = !(p.avoid || []).includes('lacteo') && p.diet !== 'vegana', soy = !(p.avoid || []).includes('soja'), L = [];
  L.push(['Creatina monohidrato', 'La que más compensa', 'De 3 a 5 g al día, todos los días y a cualquier hora, también los de descanso. Ayuda a ganar fuerza y músculo si entrenas. No hace falta fase de carga. La báscula puede subir de 0,5 a 2 kg las primeras semanas por agua en el músculo: no es grasa.']);
  L.push(['Proteína en polvo', 'Solo si no llegas con la comida', `Tu meta es de ${plan.prot} g de proteína al día y el menú ya la busca sin batidos. Si un día te quedas corto, un cazo de unos 30 g aporta de 20 a 25 g. Te vale ${dairy ? 'la de suero' : soy ? 'una vegetal, de soja o de guisante con arroz' : 'una vegetal de guisante con arroz'}.`]);
  if (p.diet === 'vegana') L.push(['Vitamina B12', 'Necesaria en dieta vegana', 'Sin alimentos animales no llegas con la comida. Pregunta la dosis en la farmacia o a tu médico.']);
  else if (p.diet === 'vegetariana') L.push(['Vitamina B12', 'Conviene revisarla', 'En dieta vegetariana puede quedarse corta. Consulta si necesitas suplemento.']);
  if (p.diet !== 'todo' || (p.avoid || []).includes('pescado')) L.push(['Omega 3', 'Opcional', 'Puede interesarte si no comes pescado. Hay versiones de algas.']);
  L.push(['Cafeína', 'Opcional', 'Un café unos 45 minutos antes de entrenar puede ayudarte a rendir. Evítala por la tarde si te quita el sueño, y con ansiedad, tensión alta o problemas de corazón.']);
  L.push(['Vitamina D y hierro', 'Solo con análisis', 'Tómalos si una analítica dice que te faltan. El hierro de más hace daño.']);
  return L;
}
