{
const { S, $, persist, toast, busy, getTask, openFile, openCam, figCols, thumbs, dayKey, fmt, num } = window.App;
const DEF = { prof: { sex: 'h', act: 'baja', level: 'nuevo', days: 3, place: 'c', diet: 'todo', avoid: [], pain: [], phys: 'atletico', weeks: 12, tape: {} }, shots: {}, scans: [], weights: [], log: {}, swaps: {}, loads: {}, goal: null };
S.body = { ...DEF, ...S.body, prof: { ...DEF.prof, ...S.body?.prof } }; let B = S.body, P = B.prof, sub = B.goal ? 'hoy' : null, back = 0, ses = null, mDay = null;
const n1 = v => num(Math.round(v * 10) / 10), kg = v => n1(v) + ' kg', today = () => { const d = new Date(); d.setDate(d.getDate() - back); return dayKey(d); }, now = () => dayKey(new Date());
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const save = () => { if (!persist()) toast('No se pudo guardar: el navegador no deja o está lleno.'); };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const ready = () => P.age >= 18 && P.age <= 90 && P.height >= 130 && P.height <= 220 && P.weight >= 35 && P.weight <= 250;
const scan = () => B.shots.front && B.shots.front.m ? merge() : null;
const weightNow = () => B.weights.length ? [...B.weights].sort((a, b) => a[0] < b[0] ? -1 : 1).at(-1)[1] : P.weight;

/* ---------- datos ---------- */
const chip = (type, name, v, label, on) => `<label><input type="${type}" name="${name}" id="${name}-${v}" value="${v}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
$('p-avoid').innerHTML = [['lacteo', 'Lácteos'], ['gluten', 'Gluten'], ['huevo', 'Huevo'], ['fruto', 'Frutos secos'], ['pescado', 'Pescado'], ['soja', 'Soja']].map(([v, l]) => chip('checkbox', 'avoid', v, l, P.avoid.includes(v))).join('');
$('p-pain').innerHTML = [['rodilla', 'Rodilla'], ['espalda', 'Espalda'], ['hombro', 'Hombro']].map(([v, l]) => chip('checkbox', 'pain', v, l, P.pain.includes(v))).join('');
$('p-phys').innerHTML = Object.entries(PHYS).map(([k, [a, b]]) => chip('radio', 'phys', k, `<b>${a}</b><br>${b}`, P.phys === k)).join('');
const NUMS = ['age', 'height', 'weight', 'weeks', 'target'];
function fields() {
  for (const k of ['sex', 'act', 'level', 'days', 'place', 'diet', ...NUMS]) $('p-' + k).value = P[k] ?? ''; for (const k of ['neck', 'waist', 'hip']) $('t-' + k).value = P.tape[k] ?? ''; $('p-med').checked = !!P.med;
  for (const [g, L] of [['avoid', P.avoid], ['pain', P.pain], ['phys', [P.phys]]]) document.querySelectorAll(`[name=${g}]`).forEach(i => i.checked = L.includes(i.value));
}
$('f-datos').addEventListener('change', e => {
  const t = e.target, v = t.value, x = v === '' ? null : +v; if (t.type === 'file') return;
  if (t.id === 'p-med') P.med = t.checked;
  else if (t.name === 'avoid' || t.name === 'pain') P[t.name] = [...document.querySelectorAll(`[name=${t.name}]:checked`)].map(i => i.value);
  else if (t.name === 'phys') { P.phys = v; P.target = null; $('p-target').value = ''; }
  else if (t.id.startsWith('t-')) P.tape[t.id.slice(2)] = x > +t.min && x < +t.max ? x : null;
  else { const k = t.id.slice(2); P[k] = k === 'days' || NUMS.includes(k) ? x : v; if (['weight', 'height', 'sex', 'age'].includes(k)) { P.target = null; $('p-target').value = ''; } }
  if (B.goal && ['days', 'place', 'pain', 'level'].some(k => t.id === 'p-' + k || t.name === k)) ses = null;
  save(); goalPrev(); nums();
});
function nums() {
  const m = scan(), has = ready(), bf = has && bodyFat(P, m), out = [];
  if (bf) out.push([`${Math.round(bf.v)} %`, `grasa estimada, ±${bf.err}`]);
  if (m) out.push([Math.round(m.waist), 'cm de cintura'], [Math.round(m.hip), 'cm de cadera'], [num(Math.round(m.sho / (m.wWaist) * 100) / 100), 'hombros entre cintura']);
  if (has) out.push([n1(bmi(P.weight, P.height)), 'índice de masa corporal']);
  $('bNums').innerHTML = out.map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`).join('');
  const notes = []; if (bf) notes.push(`Grasa calculada ${bf.how}.`); if (m && !m.side) notes.push('Añade la foto de lado para afinar cintura y cadera.');
  if (m && Math.abs(m.tilt) > 2.5) notes.push('Un hombro sale más alto que el otro: puede ser la postura de la foto. Si se repite, cuida el remo a un brazo y la postura.');
  if (!has && B.shots.front) notes.push('Rellena altura, peso y edad para ver tus medidas.');
  $('bHow').textContent = notes.join(' '); $('bDel').hidden = !B.shots.front && !B.shots.side; shots();
}
// Une frente y lado. Las anchuras se guardan como fracción de la altura del cuerpo.
function merge() {
  const f = B.shots.front.m, s = B.shots.side?.m, H = P.height || 170, man = P.sex === 'h';
  const D = { neck: 1, waist: man ? .78 : .74, hip: man ? .74 : .72 }, o = { side: !!s, tilt: f.tilt, sho: f.sho * H, wWaist: f.waist * H, wHip: f.hip * H };
  for (const k of ['neck', 'waist', 'hip']) { const w = f[k] * H, d = s && s[k] > f[k] * .5 && s[k] < f[k] * 1.5 ? s[k] * H : w * D[k]; o[k] = ellipse(w, d); }
  return o;
}
async function shoot(kind, src, sw, sh) {
  $('bErr').hidden = true; const bad = t => { busy('', 0, 'bBusy'); $('bErr').textContent = t; $('bErr').hidden = false; };
  const k = Math.min(1, 1000 / Math.max(sw, sh)), cv = document.createElement('canvas'); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  let det; try { busy('Preparando el analizador', .02, 'bBusy'); det = await getTask('pose', 'bBusy'); } catch (e) { console.error(e); return bad('No se pudo cargar el analizador. Revisa la conexión y vuelve a intentarlo.'); }
  busy('Midiendo', .95, 'bBusy'); await new Promise(r => setTimeout(r, 40));
  let r, mask, mw, mh; try { r = det.detect(cv); const m = r.segmentationMasks?.[0]; if (m) { mask = m.getAsFloat32Array().slice(); mw = m.width; mh = m.height; } } catch (e) { console.error(e); return bad('No se pudo leer esa foto. Prueba con otra.'); }
  const L = r.landmarks[0]; if (!L || !mask) return bad('No encuentro a una persona. Prueba con más luz y un fondo despejado.');
  const feet = kind === 'front' ? [27, 28] : [L[27].visibility > L[28].visibility ? 27 : 28];
  if (feet.some(i => L[i].y > .985 || L[i].visibility < .4) || L[0].y < .02) return bad('No sale el cuerpo entero. Aléjate hasta que se vean la cabeza y los pies.');
  const asp = cv.width / cv.height, sil = silhouette(mask, mw, mh, asp, L), W = Math.abs(L[11].x - L[12].x) * asp, T = Math.abs(sil.H[1] - sil.S[1]);
  if (sil.bot - sil.top < .4) return bad('Sales muy pequeño o no estás de pie. Acércate un poco y ponte recto.');
  if (kind === 'front' && W < T * .45) return bad('Pareces de lado. Para esta foto mira a la cámara.');
  if (kind === 'front' && (Math.abs(L[27].x - L[28].x) * asp > (sil.bot - sil.top) * .3 || L[15].y < sil.S[1] || L[16].y < sil.S[1])) return bad('Ponte de pie y recto, con los pies al ancho de los hombros y los brazos abajo.');
  if (kind === 'side' && W > T * .5) return bad('Pareces de frente. Para esta foto gira el cuerpo entero hacia un lado.');
  if (kind === 'side' && !B.shots.front) return bad('Haz primero la foto de frente.');
  let m, lines;
  if (kind === 'front') { m = readFront(sil, L, 1); lines = m.lines; if (![m.neck, m.waist, m.hip].every(v => v > .03 && v < .6)) return bad('No distingo bien la silueta. Usa ropa ajustada, separa los brazos y busca un fondo liso.'); }
  else { const R = B.shots.front.m.rows, at = y => sil.top + y * (sil.bot - sil.top); m = {}; lines = {}; for (const q of ['neck', 'waist', 'hip']) { const cx = sil.S[0] + (sil.H[0] - sil.S[0]) * clamp((at(R[q]) - sil.S[1]) / T, 0, 1), u = sil.run(at(R[q]), cx); if (u) { m[q] = (u[1] - u[0]) * asp / (sil.bot - sil.top); lines[q] = [...u, at(R[q])]; } } }
  // recorte 3:4 del cuerpo
  const hh = (sil.bot - sil.top) * cv.height * 1.1, ww = hh * .75, cx = sil.H[0] * cv.width - ww / 2, cy = (sil.top + sil.bot) / 2 * cv.height - hh / 2, o = document.createElement('canvas'); o.width = 360; o.height = 480; const c = o.getContext('2d');
  c.fillStyle = '#ffc7ba'; c.fillRect(0, 0, 360, 480); c.drawImage(cv, -cx * 360 / ww, -cy * 480 / hh, cv.width * 360 / ww, cv.height * 480 / hh);
  const ln = Object.entries(lines).filter(e => e[1] && e[0] !== 'neck').map(([q, u]) => [q, (u[0] * cv.width - cx) / ww, (u[1] * cv.width - cx) / ww, (u[2] * cv.height - cy) / hh].map(v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v));
  delete m.lines; B.shots[kind] = { t: Date.now(), img: o.toDataURL('image/jpeg', .75), m, ln }; if (kind === 'front') delete B.shots.side;
  if (B.goal) snap(); busy('', 0, 'bBusy'); save(); nums(); goalPrev();
}
// guarda el resultado del día para comparar más adelante
function snap() { const m = scan(); if (!m || !ready()) return; const k = now(), e = { d: k, waist: m.waist, hip: m.hip, bf: bodyFat({ ...P, weight: weightNow() }, m).v, img: B.shots.front.img }; B.scans = [...B.scans.filter(s => s.d !== k), e].slice(-26); }
function shots() {
  for (const [id, k] of [['shF', 'front'], ['shL', 'side']]) {
    const cv = $(id), c = cv.getContext('2d'), s = B.shots[k], W = 360, H = 480;
    if (!s) { const C = figCols(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.far; c.globalAlpha = .3; c.fillRect(0, 0, W, H); c.globalAlpha = 1; guide(c, k, C); continue; }
    const im = new Image(); im.onload = () => {
      if (B.shots[k] !== s) return; c.drawImage(im, 0, 0, W, H); c.lineCap = 'round';
      let ly = -99;
      for (const [q, x0, x1, y] of s.ln) { for (const [w, col] of [[7, '#fff'], [4, '#2036dc']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0 * W, y * H); c.lineTo(x1 * W, y * H); c.stroke(); }
        c.font = '600 17px Figtree,sans-serif'; const t = { sho: 'Hombros', waist: 'Cintura', hip: 'Cadera' }[q], w = c.measureText(t).width + 14, X = Math.min(x1 * W + 12, W - w - 4); c.fillStyle = '#2036dc'; c.beginPath(); ly = Math.max(y * H, ly + 30); c.roundRect(X, ly - 13, w, 26, 8); c.fill(); c.fillStyle = '#fff'; c.fillText(t, X + 7, ly + 6); }
    }; im.src = s.img;
  }
}
// silueta de cómo colocarse
function guide(c, k, C) {
  c.strokeStyle = c.fillStyle = C.body; c.lineCap = c.lineJoin = 'round'; const ln = (w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); };
  c.beginPath(); c.ellipse(180, 72, 25, 31, 0, 0, 7); c.fill(); ln(22, [180, 95], [180, 125]);
  if (k === 'front') { c.beginPath(); c.moveTo(130, 128); c.lineTo(230, 128); c.lineTo(214, 205); c.lineTo(222, 250); c.lineTo(138, 250); c.lineTo(146, 205); c.fill(); ln(19, [134, 136], [110, 200], [96, 262]); ln(19, [226, 136], [250, 200], [264, 262]); ln(32, [156, 248], [152, 330]); ln(24, [152, 330], [148, 415]); ln(32, [204, 248], [208, 330]); ln(24, [208, 330], [212, 415]); }
  else { ln(48, [178, 142], [180, 235]); ln(40, [180, 240], [182, 330]); ln(28, [182, 330], [176, 412]); ln(14, [176, 422], [204, 424]); c.strokeStyle = C.arm; ln(18, [178, 142], [172, 200], [192, 258]); }
  c.font = '600 20px Figtree,sans-serif'; c.textAlign = 'center'; c.fillStyle = C.ink; c.fillText(k === 'front' ? 'De frente' : 'De lado', 180, 462); c.textAlign = 'start';
}
const err = t => { $('bErr').textContent = t; $('bErr').hidden = false; };
for (const [id, cam, k] of [['bf', 'bcf', 'front'], ['bl', 'bcl', 'side']]) { const go = (...a) => shoot(k, ...a); $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f, go, err); }; $(cam).onclick = () => openCam(go, err, true); }
$('bDel').onclick = () => { const old = B.shots; B.shots = {}; save(); nums(); goalPrev(); toast('Fotos quitadas', 'Deshacer', () => { B.shots = old; save(); nums(); goalPrev(); }); };

/* ---------- figura con otro peso ---------- */
let vTo = null, vFor = '';
function vista() {
  const ok = ready() && !P.med; $('vBox').hidden = !ok; if (!ok) return;
  const w = P.weight, m = scan(), bf = bodyFat(P, m).v, [a, b] = targetLimits(P), lo = Math.min(a, w), hi = Math.max(b, w), key = [w, P.height, P.phys, P.target, P.sex].join();
  const r = $('vW'); r.min = Math.floor(lo); r.max = Math.ceil(hi); if (key !== vFor) { vFor = key; vTo = P.target || suggest(P, bf, P.phys); } vTo = clamp(vTo, +r.min, +r.max); r.value = vTo;
  const now = bodyShape(P, m, bf), to = projectBody(P, now, bf, vTo, P.level), cv = $('vCv'), c = cv.getContext('2d'), L = S.prefs.look || {}, skin = [[250, 224, 205], [240, 203, 178], [226, 182, 150], [205, 156, 120], [178, 126, 90], [146, 97, 67], [112, 72, 50], [78, 50, 38]][L.skin ?? 3];
  const col = { skin: `rgb(${skin})`, shade: `rgb(${skin.map(v => Math.round(v * .62))})`, hair: COLORS[L.color || 'castano'][0], wear: '#2036dc' }, F = figCols();
  c.clearRect(0, 0, 960, 1080); drawBody(c, now, 250, 90, 940, { ...col, wear: F.arm }); drawBody(c, to, 710, 90, 940, col); if (Math.abs(vTo - w) >= 1) drawBody(c, now, 710, 90, 940, col, F.ink);
  c.fillStyle = F.ink; c.font = '700 40px Gabarito,sans-serif'; c.textAlign = 'center'; c.fillText(`Hoy, ${kg(w)}`, 250, 52); c.fillText(`Con ${kg(vTo)}`, 710, 52); c.textAlign = 'start';
  const d = vTo - w, pl = makePlan(P, w, vTo, 1), sg = v => (v > 0 ? '+' : '') + n1(v) + '\u00a0kg'; $('vL').textContent = `Peso: ${kg(vTo)}`;
  $('vN').innerHTML = [[Math.round(to.bf) + '\u00a0%', 'grasa estimada'], [sg(to.dl), 'músculo y agua'], [sg(to.df), 'grasa']].map(([x, y]) => `<div><b>${x}</b><small>${y}</small></div>`).join('');
  const ch = v => `${v < 0 ? 'pierde' : 'gana'} unos ${kg(Math.abs(v))}`;
  $('vTxt').value = `Soy mayor de edad y la persona de esta foto soy yo. Edítala para simular cómo se vería mi cuerpo pasando de ${kg(w)} a ${kg(vTo)}, con ${P.height} cm de altura. En el cambio, mi cuerpo ${ch(to.dl)} de masa magra y ${ch(to.df)} de grasa, y queda en torno al ${Math.round(to.bf)} % de grasa corporal. ` + (d > 0 ? 'Reparte el músculo de forma natural entre hombros, pecho, espalda, brazos y piernas. ' : 'Reduce sobre todo cintura y abdomen, de forma natural. ') + 'Hazlo realista, sin exagerar y como resultado de meses de entrenamiento sin fármacos. Mantén mi cara, mi piel, mi pelo, mi altura, la postura, la ropa deportiva, la luz y el fondo.';
  const mon = pl.need / 4.35; $('vP').textContent = Math.abs(d) < 1 ? 'Mueve la barra para ver el cambio. La línea discontinua será tu silueta de hoy.' : `${d > 0 ? 'Ganar' : 'Perder'} ${kg(Math.abs(d))} a un ritmo sano lleva unas ${pl.need} semanas${mon > 3 ? `, unos ${Math.round(mon)} meses` : ''}. La línea discontinua es tu silueta de hoy.` + (d > 0 && mon > 14 ? ' El músculo se gana cada vez más despacio, así que puede tardar más.' : '');
}
$('vCopy').onclick = async () => { try { await navigator.clipboard.writeText($('vTxt').value); toast('Texto copiado'); } catch { $('vTxt').focus(); $('vTxt').select(); toast('Copia el texto seleccionado'); } };
$('vW').oninput = e => { vTo = +e.target.value; vista(); };
$('vGo').onclick = () => { P.target = vTo; const n = Math.abs(vTo - P.weight) < 1 ? 12 : makePlan(P, P.weight, vTo, 1).need; P.weeks = clamp(n, 4, 104); fields(); save(); goalPrev(); $('gBox').scrollIntoView(); };

/* ---------- objetivo ---------- */
function goalPrev() {
  vista();
  const ok = ready() && !P.med; $('gBox').hidden = !ready() && !P.med; $('gGo').hidden = !ok; $('gGo').textContent = B.goal ? 'Rehacer mi plan desde hoy' : 'Crear mi plan';
  if (P.med) { $('gPrev').textContent = 'Con lo que has marcado no te doy calorías ni metas de peso.'; $('gNote').textContent = 'Habla antes con tu médico o nutricionista para que el plan sea seguro. Los ejemplos de ejercicios y el escáner de cara siguen disponibles.'; return; }
  if (!ready()) return;
  const w = P.weight, bf = bodyFat(P, scan()).v, sug = suggest(P, bf, P.phys), [lo, hi] = targetLimits(P); $('p-target').placeholder = n1(sug) + ' sugerido';
  let t = P.target || sug, note = []; if (P.target && P.target < Math.min(lo, w)) { t = Math.min(lo, w); note.push(`Para tu altura no planteo bajar de ${lo} kg.`); } if (P.target && P.target > Math.max(hi, w)) { t = Math.max(hi, w); note.push(`Para tu altura no planteo subir de ${hi} kg.`); }
  if (bmi(w, P.height) < 18.5 && t < w) { t = w; note.push('Tu peso ya es bajo para tu altura: no planteo perder más.'); }
  const wk = clamp(Math.round(P.weeks || 12), 4, 104), pl = makePlan(P, w, t, wk);
  $('gPrev').textContent = pl.mode === 'mantener' || pl.mode === 'recomponer' ? `Mantener unos ${kg(w)} y cambiar grasa por músculo durante ${wk} semanas.` : pl.capped ? `En ${wk} semanas es realista llegar a ${kg(pl.end)}. Para ${kg(t)} harían falta unas ${pl.need}.` : `De ${kg(w)} a ${kg(t)} en ${Math.min(wk, pl.need)} semanas es realista.`;
  if (pl.capped) note.push('El ritmo está limitado para no perder músculo ni ganar grasa de más.'); $('gNote').textContent = note.join(' '); return { t, wk, pl, bf };
}
$('gGo').onclick = () => {
  const g = goalPrev(); if (!g) return; const old = B.goal; B.goal = { d0: now(), w0: P.weight, target: g.t, weeks: g.wk, bf: g.bf, phys: P.phys, adj: 0, ...g.pl }; B.weights = [...B.weights.filter(w => w[0] !== now()), [now(), P.weight]]; snap(); ses = null; back = 0; save(); sub = 'hoy'; show(); scrollTo(0, 0); toast(old ? 'Plan rehecho' : 'Plan creado');
};
$('fStart').onclick = () => { sub = 'datos'; show(); $('f-datos').scrollIntoView(); };

/* ---------- plan vigente ---------- */
const plan = () => { // recalcula la comida con el peso real más reciente y conserva el ritmo
  const G = B.goal, w = weightNow(), p = { ...P, weight: w }, e = energy(p, w), base = energy(p, G.w0), k = Math.max(G.kcal + (e.tdee - base.tdee) + G.adj, G.rate < 0 ? Math.max(e.bmr, P.sex === 'h' ? 1500 : 1300) : 0), kcal = Math.round(k / 10) * 10;
  return { kcal, prot: G.prot, fat: G.fat, carb: Math.round(Math.max(60, (kcal - G.prot * 4 - G.fat * 9) / 4)) };
};
const focus = () => { const m = scan(); return m && m.sho / m.wWaist < (P.sex === 'h' ? 1.3 : 1.2) ? 'espalda' : null; };
const week = () => training(P, B.goal.mode, focus());
const nextSes = () => { const L = Object.entries(B.log).filter(([k, v]) => v.train != null && k < today()).sort((a, b) => a[0] < b[0] ? -1 : 1).at(-1); return L ? (L[1].train + 1) % P.days : 0; };
const setLog = (o) => { const k = today(), l = { ...B.log[k], ...o }; for (const x in l) if (l[x] == null) delete l[x]; if (Object.keys(l).length) B.log[k] = l; else delete B.log[k]; save(); show(); };
const numsHtml = L => L.map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`).join('');
const macros = p => [[num(p.kcal), 'kcal'], [p.prot + ' g', 'proteína'], [p.carb + ' g', 'hidratos'], [p.fat + ' g', 'grasa']];
const dow = () => (new Date().getDay() + 6) % 7;

function show() {
  const G = B.goal && !P.med ? B.goal : null; if (!G && sub !== 'datos') sub = null; if ($('fisico').hidden) return;
  $('fIntro').hidden = !!G || sub === 'datos'; $('fHead').hidden = !G && sub !== 'datos'; $('fSub').hidden = !G; for (const s of ['datos', 'hoy', 'entreno', 'comida', 'avance']) $('f-' + s).hidden = s !== sub;
  $('fSub').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === sub));
  if (!$('fIntro').hidden) animate($('fHero'), 'sentadilla', () => { const c = figCols(); return { ...c, hole: css2('--blush') }; }); else stopAnim($('fHero'));
  $('fBar').parentNode.hidden = $('fBt').hidden = !G;
  if (G) head(); else { $('fT').textContent = 'Primero, cuéntame de ti'; $('fP').textContent = 'Todo se guarda solo en este navegador.'; }
  ({ datos: () => { fields(); nums(); goalPrev(); }, hoy, entreno, comida, avance })[sub]?.();
}
const css2 = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
function head() {
  const G = B.goal, E = estimate(B, now()), wk = Math.min(G.weeks, Math.floor((toDay(now()) - toDay(G.d0)) / 7) + 1), flat = Math.abs(G.target - G.w0) < 1;
  $('fT').textContent = E.done >= .995 ? 'Has llegado a tu objetivo' : `Llevas un ${Math.round(E.done * 100)} % del camino`;
  $('fP').textContent = `${PHYS[G.phys][0]}, semana ${wk} de ${G.weeks}. ` + (flat ? 'El avance se estima con tus entrenos y tu comida.' : `Hoy rondas los ${kg(E.w)} y vas hacia ${kg(G.target)}.`);
  $('fBar').style.width = E.done * 100 + '%'; const st = streak(); $('fBt').textContent = st ? `${plural(st, 'día seguido', 'días seguidos')} apuntando` : 'Apunta el día de hoy para mover la estimación';
}
function streak() { let n = 0; const d = new Date(); if (!B.log[dayKey(d)]) d.setDate(d.getDate() - 1); while (B.log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
$('fSub').onclick = e => { const s = e.target.dataset.s; if (s) { sub = s; back = 0; show(); } };

function hoy() {
  const l = B.log[today()] || {}, W = week(), i = l.train ?? nextSes(), p = plan(); $('hD').textContent = back ? 'Ayer' : 'Hoy, ' + fmt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }); $('hY').textContent = back ? 'Volver a hoy' : 'Apuntar ayer';
  $('hFood').innerHTML = [[1, 'Sí'], [.5, 'A medias'], [0, 'No']].map(([v, t]) => chip('radio', 'food', v, t, l.food === v)).join('');
  $('hTr').innerHTML = `<label class="chk"><input type="checkbox" id="hT" ${l.train != null ? 'checked' : ''}><span><b>Entreno: ${W[i % W.length].name}</b><small>${W[i % W.length].ex.map(e => BEX[e.id][0]).join(', ')}. ${P.days} días por semana, los que mejor te vengan.</small></span></label>`;
  $('hN').innerHTML = numsHtml(macros(p)); $('hM').innerHTML = menuDay(P, p, (dow() - back + 7) % 7, B.swaps).map(m => `<div class="meal"><b>${m.name}</b><p>${m.items.map(([k, g]) => amount(k, g)).join(', ')}</p></div>`).join('');
  const w = B.weights.find(x => x[0] === today()); $('fKg').value = w ? w[1] : '';
}
$('hFood').onchange = e => { setLog({ food: +e.target.value }); $('food-' + e.target.value)?.focus(); };
$('hTr').onchange = e => { setLog({ train: e.target.checked ? nextSes() : null }); $('hT').focus(); };
$('hY').onclick = () => { back = back ? 0 : 1; hoy(); };
$('hKg').onclick = () => { const v = +$('fKg').value; if (!(v >= 35 && v <= 250)) return toast('Escribe un peso entre 35 y 250 kg'); const k = today(); B.weights = [...B.weights.filter(w => w[0] !== k), [k, v]]; save(); show(); toast('Peso guardado. La estimación parte ahora de aquí.'); };

function entreno() {
  const W = week(); ses ??= B.log[now()]?.train ?? nextSes(); ses %= W.length; const f = focus();
  $('eP').textContent = `${plural(W.length, 'sesión', 'sesiones')} por semana, con un día de descanso entre las duras si puedes. Calienta 5 minutos. Cuando completes todas las repeticiones, sube un poco el peso o la dificultad.` + (f ? ' Llevas una serie extra de espalda para ganar anchura arriba, según tu escaneo.' : '');
  $('eS').innerHTML = W.map((s, i) => chip('radio', 'ses', i, s.name, i === ses)).join('');
  $('eL').innerHTML = W[ses].ex.map(e => `<div class="ex"><canvas class="thumb wide" width="260" height="260" data-f="${e.id}" aria-hidden="true"></canvas><div><b>${BEX[e.id][0]}</b><br><small>${e.sets > 1 ? `${e.sets} series de ` : ''}${e.reps}${B.loads[e.id] ? `. Última vez: ${kg(B.loads[e.id])}` : ''}</small></div><button class="alt" data-b="${e.id}">Ver ejemplo</button></div>`).join(''); thumbs($('eL'));
  const done = B.log[now()]?.train === ses; $('eDone').textContent = done ? 'Hecho hoy. Desmarcar' : 'Marcar como hecho hoy';
}
$('eS').onchange = e => { ses = +e.target.value; entreno(); $('ses-' + ses).focus(); };
$('eDone').onclick = () => { back = 0; setLog({ train: B.log[now()]?.train === ses ? null : ses }); };
let restT; const stopRest = () => { clearInterval(restT); restT = null; };
$('eL').onclick = e => {
  const id = e.target.dataset.b; if (!id) return; const x = BEX[id], s = week()[ses].ex.find(q => q.id === id);
  $('bN').textContent = x[0]; $('bS').innerHTML = x[4].map(t => `<li>${t}</li>`).join(''); $('bE').innerHTML = `<b>Fallo común:</b> ${x[5]}`; $('bR').textContent = `${s.sets > 1 ? s.sets + ' series de ' : ''}${s.reps}${s.rest ? `, ${s.rest} segundos de descanso` : ''}`;
  $('bKgL').hidden = !FIG[id].w && !FIG[id].bar; $('bKg').value = B.loads[id] || ''; $('bKg').onchange = v => { const n = +v.target.value; if (n > 0 && n <= 500) B.loads[id] = n; else delete B.loads[id]; save(); };
  const lab = () => $('bRest').textContent = `Descansar ${s.rest} s`; $('bRest').hidden = !s.rest; lab();
  $('bRest').onclick = () => { if (restT) { stopRest(); return lab(); } const end = Date.now() + s.rest * 1000, f = () => { const l = Math.ceil((end - Date.now()) / 1000); if (l <= 0) { stopRest(); lab(); toast('A por la siguiente serie'); } else $('bRest').textContent = `Descansa: ${l}`; }; restT = setInterval(f, 250); f(); };
  $('bD').showModal(); const still = id === 'plancha', cyc = id === 'caminar';
  animate($('bCv'), id, () => ({ ...figCols(), hole: css2('--card') }), n => $('bPh').textContent = cyc ? 'Paso continuo' : still ? 'Mantén la postura y respira' : ['', 'Baja o tira controlando', 'Un instante aquí', 'Vuelve despacio'][n] );
};
$('bD').onclose = () => { stopRest(); stopAnim($('bCv')); entreno(); }; $('bX').onclick = () => $('bD').close();

function comida() {
  const p = plan(), G = B.goal; mDay ??= dow(); $('cN').innerHTML = numsHtml(macros(p));
  $('cP').textContent = { bajar: 'Comes algo menos de lo que gastas, con proteína alta para conservar músculo.', subir: 'Comes algo más de lo que gastas para poder ganar músculo.', recomponer: 'Comes casi lo que gastas, con proteína alta, para cambiar grasa por músculo.', mantener: 'Comes lo que gastas.' }[G.mode];
  $('cD').innerHTML = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d, i) => chip('radio', 'md', i, d, i === mDay)).join('');
  $('cM').innerHTML = menuDay(P, p, mDay, B.swaps).map((m, i) => `<div class="meal"><div><b>${m.name}</b><button class="link" data-w="${mDay}-${i}">Cambiar</button></div><ul>${m.items.map(([k, g]) => `<li>${amount(k, g)}</li>`).join('')}</ul><small>${num(Math.round(m.tot[0]))} kcal, ${Math.round(m.tot[1])} g de proteína</small></div>`).join('');
  $('cX').innerHTML = supplements(P, p).map(([a, b, c]) => `<div class="tip"><b>${a}</b><br><small>${b}</small><p>${c}</p></div>`).join('');
  const T = {}; for (let d = 0; d < 7; d++) for (const m of menuDay(P, p, d, B.swaps)) for (const [k, g] of m.items) T[k] = (T[k] || 0) + g;
  $('cL').innerHTML = Object.entries(T).map(([k, g]) => `<li>${k === 'huevo' ? amount(k, g) : `${FOOD[k][0]}: ${g >= 1000 ? n1(g / 1000) + ' kg' : g + ' g'}`}</li>`).join('');
}
$('cD').onchange = e => { mDay = +e.target.value; comida(); $('md-' + mDay).focus(); };
$('cM').onclick = e => { const k = e.target.dataset.w; if (k) { B.swaps[k] = (B.swaps[k] || 0) + 1; save(); comida(); document.querySelector(`[data-w="${k}"]`).focus(); } };

function avance() {
  const G = B.goal, E = estimate(B, now()), d = E.w - E.planned, pace = Math.abs(d) < .4 ? 'al ritmo previsto' : (d < 0) === (G.rate < 0) ? `${kg(Math.abs(d))} por delante de lo previsto` : `${kg(Math.abs(d))} por detrás de lo previsto`;
  $('aT').textContent = G.rate ? `Vas ${pace}` : 'Tu constancia manda';
  $('aP').textContent = E.eta == null ? 'Tu objetivo no es cambiar de peso: mira la grasa estimada, las fotos y cuánto levantas.' : E.eta === 0 ? 'Ya estás en el peso objetivo.' : E.eta === Infinity ? 'Aún no hay suficientes días apuntados para darte una fecha.' : `Si sigues como en los últimos ${plural(E.n, 'día', 'días')}, llegas hacia el ${fmt(Date.now() + E.eta * 7 * DAY, { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  $('aN').innerHTML = numsHtml([[kg(E.w), 'peso estimado hoy'], [Math.round(E.bf) + ' %', 'grasa estimada'], [Math.round(E.fa * 100) + ' %', 'comida cumplida'], [Math.round(E.ta * 100) + ' %', 'entrenos cumplidos']]);
  const A = adjust(B), a = $('aA'); a.hidden = !A; if (A) { a.textContent = A.d ? `La báscula marca ${n1(A.sl)} kg por semana y el plan pedía ${n1(G.rate)}. Conviene ${A.d > 0 ? 'subir' : 'bajar'} ${Math.abs(A.d)} kcal al día. ` : 'La báscula confirma el plan. No cambies nada.'; if (A.d) { const b = document.createElement('button'); b.className = 'alt'; b.textContent = 'Aplicar ajuste'; b.style.marginTop = '10px'; b.style.display = 'block'; b.onclick = () => { G.adj = clamp(G.adj + A.d, -300, 400); G.adjAt = now(); save(); show(); toast('Calorías ajustadas'); }; a.append(b); } }
  $('aW').innerHTML = [...B.weights].sort((a, b) => a[0] < b[0] ? 1 : -1).map(([k, w]) => `<div class="d"><span>${fmt(fromKey(k), { dateStyle: 'long' })}</span><b>${kg(+w)}</b><button class="link" style="min-height:0;padding:0" data-dw="${k}">Borrar</button></div>`).join('') || '<p>Ninguno todavía.</p>';
  $('aS').innerHTML = [...B.scans].reverse().map(s => `<div class="d" style="align-items:center;grid-template-columns:54px 1fr"><img alt="" src="${s.img}" style="width:54px;border-radius:8px"><span>${fmt(fromKey(s.d), { dateStyle: 'long' })}<br><small>Cintura ${Math.round(s.waist)} cm, grasa ${Math.round(s.bf)} %</small></span></div>`).join('') || '<p>Escanea tu cuerpo en "Mis datos" cada dos o cuatro semanas.</p>';
  curve(E);
}
$('aW').onclick = e => { const k = e.target.dataset.dw; if (!k) return; const old = B.weights; B.weights = old.filter(w => w[0] !== k); save(); show(); toast('Peso borrado', 'Deshacer', () => { B.weights = old; save(); show(); }); };
function curve(E) {
  const G = B.goal, svg = $('aC'), w = svg.clientWidth, h = 240; if (!w) return; const s = toDay(G.d0), t = toDay(now()), end = Math.max(s + G.weeks * 7, t + 1), wt = B.weights.map(x => [toDay(x[0]), x[1]]).filter(x => x[0] >= s).sort((a, b) => a[0] - b[0]);
  const pl = d => G.rate ? (G.rate < 0 ? Math.max : Math.min)(G.target, G.w0 + G.rate * (d - s) / 7) : G.w0, band = d => .5 + Math.abs(pl(d) - G.w0) * .2, all = [pl(end) - band(end), pl(end) + band(end), G.w0 + .5, G.w0 - .5, E.w, ...wt.map(x => x[1])], lo = Math.floor(Math.min(...all)), hi = Math.ceil(Math.max(...all));
  const X = d => 40 + (w - 56) * (d - s) / (end - s), Y = v => 16 + (h - 52) * (1 - (v - lo) / (hi - lo)), D = []; for (let i = 0; i <= 24; i++) D.push(s + (end - s) * i / 24); const ln = L => L.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = [lo, (lo + hi) / 2, hi].map(v => `<line x1="38" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".15"/><text x="0" y="${Y(v) + 5}">${n1(v)}</text>`).join('') +
    `<polygon points="${ln([...D.map(d => [d, pl(d) + band(d)]), ...[...D].reverse().map(d => [d, pl(d) - band(d)])])}" fill="var(--blush)" opacity=".7"/><polyline points="${ln(D.map(d => [d, pl(d)]))}" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="5 5"/>` +
    `<polyline points="${ln([[s, G.w0], ...wt, ...E.pts].filter(p => p[0] >= s).sort((a, b) => a[0] - b[0]))}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round"/>` + wt.map(([d, v]) => `<circle cx="${X(d)}" cy="${Y(v)}" r="5" fill="var(--bg)" stroke="var(--blue)" stroke-width="3"/>`).join('') + `<circle cx="${X(t)}" cy="${Y(E.w)}" r="6" fill="var(--blue)"/>` +
    `<text x="${w - 4}" y="${Y(pl(end)) + (G.rate > 0 ? 20 : -10)}" text-anchor="end">Previsto: ${kg(pl(end))}</text><text x="40" y="${h - 6}">${fmt(fromKey(G.d0))}</text><text x="${w}" y="${h - 6}" text-anchor="end">${fmt(end * DAY + DAY / 2)}</text>`;
}
const roA = new ResizeObserver(() => { if (sub === 'avance' && B.goal && !$('fisico').hidden) curve(estimate(B, now())); }); roA.observe($('aC'));

// Recupera una copia: solo si no hay plan aquí, y rechazando lo que no tenga la forma esperada.
const IMG = /^data:image\/jpeg;base64,[\w+/=]+$/, KEY = /^\d{4}-\d\d-\d\d$/, fin = Number.isFinite;
function restore(o) {
  if (!o || B.goal || !o.prof) return false; const G = o.goal;
  if (G && (!KEY.test(G.d0) || !PHYS[G.phys] || !['bajar', 'subir', 'recomponer', 'mantener'].includes(G.mode) || !['w0', 'target', 'weeks', 'bf', 'rate', 'kcal', 'prot', 'fat', 'carb', 'adj'].every(k => fin(G[k])))) return false;
  const q = {}, sel = k => [...$('p-' + k).options].map(x => x.value); for (const k of ['sex', 'act', 'level', 'place', 'diet']) q[k] = sel(k).includes(o.prof[k]) ? o.prof[k] : DEF.prof[k]; for (const k of NUMS) q[k] = fin(o.prof[k]) ? o.prof[k] : null;
  q.days = [2, 3, 4, 5].includes(o.prof.days) ? o.prof.days : 3; q.med = !!o.prof.med; q.phys = PHYS[o.prof.phys] ? o.prof.phys : 'atletico'; for (const k of ['avoid', 'pain']) q[k] = Array.isArray(o.prof[k]) ? o.prof[k].map(String) : [];
  q.tape = {}; for (const k of ['neck', 'waist', 'hip']) if (fin(o.prof.tape?.[k])) q.tape[k] = o.prof.tape[k];
  P = B.prof = q; if (G && !KEY.test(G.adjAt)) delete G.adjAt; B.goal = G || null; B.weights = (o.weights || []).filter(w => KEY.test(w[0]) && fin(w[1])); B.log = {};
  for (const [k, v] of Object.entries(o.log || {})) if (KEY.test(k)) { const l = {}; if ([0, .5, 1].includes(v.food)) l.food = v.food; if (Number.isInteger(v.train) && v.train >= 0 && v.train < 5) l.train = v.train; B.log[k] = l; }
  B.scans = (o.scans || []).filter(s => KEY.test(s.d) && IMG.test(s.img) && fin(s.waist) && fin(s.bf)); B.loads = Object.fromEntries(Object.entries(o.loads || {}).filter(([k, v]) => BEX[k] && fin(v))); B.swaps = {}; ses = null; sub = G ? 'hoy' : null; show(); return true;
}
window.Fisico = { show, restore }; show();
}
