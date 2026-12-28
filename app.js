{
const $ = id => document.getElementById(id), KEY = 'cara-a-cara-1';
const css = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('es', o);
const num = v => v.toLocaleString('es', { maximumFractionDigits: 2 });
const areaName = a => AREAS.find(x => x[0] === a)[1];

let S = { scans: [], done: {}, prefs: { skin: 'normal', min: 5, focus: 'auto' } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = { ...S, ...o, prefs: { ...S.prefs, ...o.prefs } }; } catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };
let cur = S.scans.at(-1) || null, metric = null, openArea = null, photo = null, lines = true;

let toastT;
function toast(text, label, fn) {
  const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toastT);
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  toastT = setTimeout(() => t.hidden = true, label ? 8000 : 3500);
}

/* ---------- dibujo ---------- */
const meshXY = (w, h) => { const k = h / 20.5; return i => [w / 2 + CANON[i][0] * k, h * .5 + (CANON[i][1] + .4) * k]; };
function drawMesh(cv, lines) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, at = meshXY(w, h);
  c.clearRect(0, 0, w, h); c.strokeStyle = css('--ink'); c.lineWidth = w / 700;
  for (const [a, b] of MESH_E) {
    const z = (CANON[a][2] + CANON[b][2]) / 2; c.globalAlpha = Math.max(.14, Math.min(.75, .5 - z * .055));
    c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke();
  }
  c.globalAlpha = 1; drawLines(c, w, at, lines, css('--blue'));
}
function drawLines(c, w, at, lines, col) {
  c.lineCap = 'round';
  for (const pass of [0, 1]) for (const [a, b] of lines) {
    const p = at(a), q = at(b); c.strokeStyle = c.fillStyle = pass ? col : '#fff'; c.lineWidth = w / (pass ? 130 : 70);
    c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke();
    for (const r of [p, q]) { c.beginPath(); c.arc(...r, w / (pass ? 75 : 55), 0, 7); c.fill(); }
  }
}
const linesFor = () => metric ? M.find(m => m.id === metric).lines : openArea ? M.filter(m => m.area === openArea).flatMap(m => m.lines) : [];
const at = (s, w, h) => i => [(s.mir ? 1 - s.pts[i * 2] / 1e4 : s.pts[i * 2] / 1e4) * w, s.pts[i * 2 + 1] / 1e4 * h];
function drawStage() {
  const cv = $('cv'), c = cv.getContext('2d');
  if (!cur) return drawMesh(cv, [[10, 152], [234, 454], [33, 133], [362, 263], [129, 358], [61, 291], [172, 397]]);
  if (!photo) return;
  c.drawImage(photo, 0, 0, cv.width, cv.height);
  if (lines) drawLines(c, cv.width, at(cur, cv.width, cv.height), linesFor(), '#2036dc');
}
function drawHalves() {
  const w = 480, h = 600, p = at(cur, w, h);
  const top = p(168), bot = p(152), cx = (top[0] + bot[0] + p(2)[0]) / 3, rot = Math.atan2(bot[0] - top[0], bot[1] - top[1]);
  const base = document.createElement('canvas'); base.width = w; base.height = h;
  const b = base.getContext('2d'); b.translate(w / 2, h / 2); b.rotate(rot); b.scale(1.18, 1.18); b.translate(-cx, -h / 2); b.drawImage(photo, 0, 0, w, h);
  [0, 1, 2].forEach(k => {
    const cv = $('s' + k), c = cv.getContext('2d'); cv.width = w; cv.height = h;
    if (!k) return c.drawImage(photo, 0, 0, w, h);
    const sx = k === 1 ? 0 : w / 2;
    c.drawImage(base, sx, 0, w / 2, h, sx, 0, w / 2, h);
    c.translate(w, 0); c.scale(-1, 1); c.drawImage(base, sx, 0, w / 2, h, sx, 0, w / 2, h);
  });
}

const figCols = () => ({ body: css('--ink'), arm: css('--figarm'), far: css('--figfar'), on: css('--blue'), prop: css('--soft'), hole: css('--bg'), ink: css('--ink') });
// miniaturas fijas de cada ejercicio, en el momento de más esfuerzo
function thumbs(el) { const c = figCols(); el.querySelectorAll('canvas[data-f]').forEach(cv => { const id = cv.dataset.f; (FIG[id] ? drawFig : drawFace)(cv, id, FACE[id]?.circle || FACE[id]?.slide ? .4 : 1, c); }); }

/* ---------- análisis ---------- */
function busy(t, f, k = 'busy') { $(k).hidden = !t; if (t) { $(k + 'T').textContent = t; $(k + 'B').style.width = (f || 0) * 100 + '%'; } }
function fail(t) { busy(); $('err').textContent = t; $('err').hidden = !t; }
async function bytes(url, onb) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status);
  const rd = r.body.getReader(), out = []; let v;
  while (!(v = await rd.read()).done) { out.push(v.value); onb(v.value.length); }
  return new Blob(out);
}
const url = f => new URL(f, document.baseURI).href, tasks = {}; let base;
// Carga común (vision.js + wasm) y un modelo por tipo: cara o cuerpo.
function getTask(kind, k) {
  return tasks[kind] ||= (async () => {
    const [file, mb, cls, opt] = kind === 'face' ? ['face.task', 3.8, 'FaceLandmarker', { numFaces: 3, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true }] : ['pose.task', 9.4, 'PoseLandmarker', { numPoses: 1, outputSegmentationMasks: true }];
    const total = mb + (base ? 0 : 9.4); let got = 0;
    const step = n => { got += n; busy(`Preparando el analizador: ${num(Math.round(got / 1e5) / 10)} de ${num(Math.round(total * 10) / 10)} MB. Solo la primera vez.`, Math.min(.9, got / 1e6 / total), k); };
    base ||= Promise.all([import(url('vision.js')), bytes(url('wasm.wasm'), step)]);
    const [[V, wasm], model] = await Promise.all([base.catch(e => { base = null; throw e; }), bytes(url(file), step)]);
    const buf = new Uint8Array(await model.arrayBuffer());
    const make = bin => V[cls].createFromOptions({ wasmLoaderPath: url('wasm.js'), wasmBinaryPath: bin }, { baseOptions: { modelAssetBuffer: buf.slice() }, runningMode: 'IMAGE', ...opt });
    try { return await make(URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }))); } catch { return make(url('wasm.wasm')); }
  })().catch(e => { delete tasks[kind]; throw e; });
}

async function analyse(src, sw, sh, cam) {
  fail(''); $('err').hidden = true;
  const k = Math.min(1, 1400 / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(src, 0, 0, w, h);
  let det;
  try { busy('Preparando el analizador', .02); det = await getTask('face'); }
  catch (e) { console.error(e); return fail('No se pudo cargar el analizador. Revisa la conexión y vuelve a intentarlo.'); }
  busy('Midiendo', .95); await new Promise(r => setTimeout(r, 40));
  let r; try { r = det.detect(cv); } catch (e) { console.error(e); return fail('No se pudo leer esa foto. Prueba con otra.'); }
  if (!r.faceLandmarks.length) return fail('No encuentro una cara. Prueba de frente, más cerca y con más luz.');
  const size = l => Math.abs(l[454].x - l[234].x), n = r.faceLandmarks.reduce((b, l, i, a) => size(l) > size(a[b]) ? i : b, 0);
  const lm = r.faceLandmarks[n], st = straighten(lm, w, h, r.facialTransformationMatrixes[n].data), skin = readSkin(ctx, lm, w, h);
  if (Math.abs(st.yaw) > 25) return fail('La cara está demasiado girada para medirla. Mira de frente a la cámara.');
  const sh_ = Object.fromEntries(r.faceBlendshapes[n].categories.map(c => [c.categoryName, c.score])), q = [];
  if (Math.abs(st.yaw) > 8) q.push('La cara está algo girada: la simetría sale menos fiable.');
  if (Math.abs(st.pitch) > 13) q.push('La cabeza está inclinada: cambian las proporciones a lo largo.');
  if ((sh_.mouthSmileLeft + sh_.mouthSmileRight) / 2 > .45) q.push('Sonríes: cambian labios, nariz y mejillas.');
  if (sh_.jawOpen > .2) q.push('Tienes la boca abierta: cambian mentón y labios.');
  if (Math.max(sh_.eyeBlinkLeft, sh_.eyeBlinkRight) > .55) q.push('Los ojos salen medio cerrados.');
  if (skin.light < 35) q.push('Hay poca luz: la lectura de la piel es poco fiable.');
  if (size(lm) * w > Math.min(w, h) * .62) q.push('La cara está muy cerca de la cámara: el móvil agranda la nariz y estrecha la cara. Hazla con el brazo estirado o con zoom.');
  if (skin.side > 11) q.push('La luz viene de un lado: cambia la lectura de la piel.');
  if (size(lm) * w < 170) q.push('La cara sale pequeña: acércate para medir con más detalle.');
  if (r.faceLandmarks.length > 1) q.push('Hay varias caras: se ha medido la más grande.');
  const m = measure(st.P, skin);
  // recorte 4:5 alrededor de la cara
  const xs = lm.map(p => p.x * w), ys = lm.map(p => p.y * h), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const ch = Math.max((y1 - y0) * 1.5, (x1 - x0) * 1.4 * 1.25), cw = ch * .8, cx = (x0 + x1) / 2 - cw / 2, cy = (y0 + y1) / 2 - ch * .54;
  const out = document.createElement('canvas'); out.width = 800; out.height = 1000; const o = out.getContext('2d');
  o.fillStyle = '#ffc7ba'; o.fillRect(0, 0, 800, 1000); o.imageSmoothingQuality = 'high'; o.drawImage(src, -cx * 800 / cw, -cy * 1000 / ch, w * 800 / cw, h * 1000 / ch);
  const scan = { t: Date.now(), ...m, q, mir: cam ? S.prefs.mirCam ?? true : S.prefs.mirFile ?? false, cam: !!cam, img: out.toDataURL('image/jpeg', .85), pts: lm.flatMap(p => [Math.round((p.x * w - cx) / cw * 1e4), Math.round((p.y * h - cy) / ch * 1e4)]) };
  S.scans.push(scan); busy();
  if (!persist() && !(await shrink())) toast('No se pudo guardar: el navegador no deja o está lleno. Borra escaneos antiguos.');
  metric = null; openArea = null; await show(scan); $('scan').scrollIntoView({ block: 'start' });
}
// Si no cabe, baja la resolución de las fotos antiguas antes de rendirse.
async function shrink() {
  for (const s of S.scans.slice(0, -1)) if (s.img.length > 9e4) { const im = new Image(); im.src = s.img; try { await im.decode(); } catch { continue; } const c = document.createElement('canvas'); c.width = 480; c.height = 600; c.getContext('2d').drawImage(im, 0, 0, 480, 600); s.img = c.toDataURL('image/jpeg', .72); if (persist()) return true; }
  return persist();
}
async function show(s) {
  cur = s; photo = null;
  if (s) { const im = new Image(); im.src = s.img; try { await im.decode(); } catch {} if (cur !== s) return; photo = document.createElement('canvas'); photo.width = 800; photo.height = 1000; const c = photo.getContext('2d'); if (s.mir) { c.translate(800, 0); c.scale(-1, 1); } c.drawImage(im, 0, 0, 800, 1000); }
  render();
}

/* ---------- escáner ---------- */
function fillScan() {
  const has = !!cur; $('scan').classList.toggle('empty', !has); $('intro').hidden = has; $('result').hidden = !has; $('more').hidden = !has; $('copy').hidden = $('goL').hidden = $('stB').hidden = !has;
  $('pickT').textContent = has ? 'Escanear otra foto' : 'Elegir foto'; drawStage(); if (!has) return;
  const by = Object.entries(cur.areas).sort((a, b) => b[1] - a[1]);
  $('total').textContent = cur.total;
  $('rTitle').textContent = `${areaName(by[0][0])}, lo más equilibrado`;
  $('rSub').textContent = `Sobre 100, del ${fmt(cur.t, { day: 'numeric', month: 'long' })}. Lo que más se aparta: ${areaName(by.at(-1)[0]).toLowerCase()}.`;
  $('warn').hidden = !cur.q.length; $('warn').innerHTML = '<b>Conviene repetir la foto</b><ul></ul>';
  for (const t of cur.q) { const li = document.createElement('li'); li.textContent = t; $('warn').lastChild.append(li); }
  $('areas').innerHTML = AREAS.filter(a => cur.areas[a[0]] != null).map(([a, n]) => `<details name="z" data-a="${a}" ${a === openArea ? 'open' : ''}><summary>${n}<span class="bar"><i style="width:${+cur.areas[a]}%"></i></span><b>${+cur.areas[a]}</b></summary>` +
    M.filter(m => m.area === a && cur.items[m.id]).map(m => {
      const [v, sc] = cur.items[m.id], lo = m.lo === 0 && !m.low ? 0 : m.lo - m.tol * 2, hi = m.hi + m.tol * 2, pc = x => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100));
      const txt = v < m.lo ? m.low : v > m.hi ? m.high : 'Dentro del rango de referencia';
      return `<button class="m" data-m="${m.id}" aria-pressed="${m.id === metric}"><span>${m.name}<em>${num(+v)}${m.unit === '×' ? '' : (m.unit === '%' ? ' ' : '') + m.unit}</em></span><div class="rng"><i style="left:${pc(m.lo)}%;right:${100 - pc(m.hi)}%"></i><u style="left:${pc(v)}%"></u></div><small>${txt}. Nota ${+sc}</small></button>`;
    }).join('') + '</details>').join('');
  $('mir').textContent = cur.mir ? 'Verme como me ven' : 'Verme como en el espejo';
  const tips = M.filter(m => cur.items[m.id] && TIPS[m.id]).map(m => [m, ...cur.items[m.id]]).filter(([m, v]) => v < m.lo || v > m.hi).sort((a, b) => a[2] - b[2]).map(([m, v]) => [m, TIPS[m.id][v < m.lo ? 0 : 1]]).filter(t => t[1]).slice(0, 6);
  $('tips').innerHTML = tips.map(([m, t]) => `<div class="tip"><b>${areaName(m.area)}: ${m.name.toLowerCase()}</b><p>${t}</p></div>`).join('') || '<p>Tus medidas caen en los rangos de referencia. No hay nada que compensar.</p>';
  if (photo) { drawHalves(); looks(); }
}
$('areas').addEventListener('toggle', e => {
  const d = e.target; if (!d.dataset?.a) return;
  if (d.open) { if (openArea !== d.dataset.a) { openArea = d.dataset.a; metric = null; } }
  else if (openArea === d.dataset.a) { openArea = null; metric = null; }
  press(); drawStage();
}, true);
const press = () => document.querySelectorAll('.m').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === metric));
$('areas').addEventListener('click', e => { const b = e.target.closest('.m'); if (!b) return; metric = metric === b.dataset.m ? null : b.dataset.m; press(); drawStage(); });
$('how').textContent = `Son ${M.length} medidas: proporciones, ángulos, diferencias entre lados y cinco lecturas de la piel. Cada una se compara con un rango aproximado de referencia: 86 o más es estar dentro. Los rangos son orientativos y no recogen bien todas las edades y orígenes.`;

async function openFile(f, done, bad) {
  const im = new Image(), u = URL.createObjectURL(f); im.src = u;
  try { await im.decode(); } catch { URL.revokeObjectURL(u); return bad('Este navegador no puede abrir esa imagen. Prueba con JPG o PNG.'); }
  await done(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(u);
}
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f, analyse, fail); };
let stream, camDone, camSecs; const stopCam = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; $('cnt').textContent = ''; };
async function openCam(done, bad, body) {
  camDone = done; camSecs = body ? 10 : 3; $('camBox').classList.toggle('body', !!body);
  $('camP').textContent = body ? 'Apoya el móvil a la altura de la cadera. Tienes 10 segundos para colocarte a 2 o 3 metros.' : 'Aleja el móvil un brazo, coloca la cara en el óvalo y mira a la cámara. Más cerca, la lente deforma la cara.';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } } });
    $('vid').srcObject = stream; $('camD').showModal(); await $('vid').play();
  } catch { stopCam(); if ($('camD').open) $('camD').close(); bad('La cámara no está disponible aquí. Elige una foto: en el móvil suele dejarte hacer una en el momento.'); }
}
$('camB').onclick = () => openCam((a, b, c) => analyse(a, b, c, true), fail);
$('mir').onclick = () => { cur.mir = !cur.mir; S.prefs[cur.cam ? 'mirCam' : 'mirFile'] = cur.mir; persist(); show(cur); };
$('lin').onclick = () => { lines = !lines; $('lin').textContent = lines ? 'Ocultar líneas' : 'Ver líneas'; drawStage(); };
$('camD').onclose = stopCam; $('camX').onclick = () => $('camD').close();
$('shot').onclick = async () => {
  $('shot').disabled = true;
  for (let i = camSecs; i && stream; i--) { $('cnt').textContent = i; await new Promise(r => setTimeout(r, camSecs > 3 ? 1000 : 800)); }
  $('shot').disabled = false; if (!stream) return;
  const v = $('vid'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
  $('camD').close(); camDone(c, c.width, c.height);
};
$('copy').onclick = async () => {
  const t = [`Cara a cara, ${fmt(cur.t, { dateStyle: 'long' })}`, `Nota: ${cur.total}/100`, ...AREAS.filter(a => cur.areas[a[0]] != null).flatMap(([a, n]) => ['', `${n}: ${cur.areas[a]}`, ...M.filter(m => m.area === a && cur.items[m.id]).map(m => `- ${m.name}: ${num(cur.items[m.id][0])} ${m.unit === '×' ? '' : m.unit} (nota ${cur.items[m.id][1]})`)])].join('\n');
  try { await navigator.clipboard.writeText(t); toast('Informe copiado'); } catch { toast('El navegador no deja copiar'); }
};

/* ---------- cortes y barba ---------- */
const L0 = S.prefs.look = { len: 'todos', type: 'l', color: 'castano', beard: true, skin: null, ...S.prefs.look }; let pickH, pickB, allCuts = false, lookKey;
for (const k of ['len', 'type', 'color']) { $('l-' + k).value = L0[k]; $('l-' + k).onchange = e => { L0[k] = e.target.value; if (k !== 'color') pickH = null; persist(); looks(); }; }
const TONES = [[250, 224, 205], [240, 203, 178], [226, 182, 150], [205, 156, 120], [178, 126, 90], [146, 97, 67], [112, 72, 50], [78, 50, 38]];
$('l-skin').innerHTML = TONES.map((t, i) => `<button style="background:rgb(${t})" aria-label="Tono de piel ${i + 1} de 8"></button>`).join('');
$('l-skin').onclick = e => { const i = [...$('l-skin').children].indexOf(e.target); if (i >= 0) { L0.skin = i; persist(); looks(); } };
$('l-beard').checked = L0.beard; $('l-beard').onchange = e => { L0.beard = e.target.checked; pickB = null; persist(); looks(); };
function looks() {
  if (lookKey !== cur.t) { lookKey = cur.t; pickH = pickB = null; }
  const C = cutsFor(cur.items, L0.len, L0.type), P = faceUnits(cur.pts, cur.mir), x = photo.getContext('2d'), p = at(cur, 800, 1000), sh = SHAPES[C.shape]; let T;
  // La luz engaña: si la persona no ha elegido tono, se parte del más parecido a la mediana de la foto.
  if (L0.skin == null) {
    const px = []; for (const i of [50, 280, 151]) { const [a, b] = p(i), d = x.getImageData(Math.max(0, a - 12), Math.max(0, b - 12), 24, 24).data; for (let j = 0; j < d.length; j += 4) px.push([d[j], d[j + 1], d[j + 2]]); }
    const m = [0, 1, 2].map(k => px.map(q => q[k]).sort((a, b) => a - b)[px.length >> 1]), D = t => t.reduce((q, v, k) => q + (v - m[k]) ** 2, 0); T = TONES.reduce((a, b) => D(b) < D(a) ? b : a);
  } else T = TONES[L0.skin];
  $('l-skin').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', TONES[i] === T));
  if (!C.hair.some(h => h.id === pickH)) pickH = C.hair[0]?.id; if (!L0.beard) pickB = 'afeitado'; pickB ??= C.beard[0].id;
  $('lkT').textContent = `Cortes para una cara ${sh[0].toLowerCase()}`; $('lkP').textContent = sh[1] + ' El dibujo usa las proporciones de tu cara, no es una foto. Elige tu tono de piel, porque la luz de la foto engaña.';
  const draw = (cv, h, b) => drawLook(cv, P, h, b, T, L0.color, css('--card')), hs = C.hair.slice(0, allCuts ? 99 : 6), bs = C.beard.slice(0, allCuts ? 99 : 4);
  draw($('lkCv'), pickH, pickB);
  const info = (o, id, why, i, j) => `<h3>${o[id][0]}</h3><p>${why}</p><p><b>Qué pedir:</b> ${o[id][i]}</p><p><b>Cuidado:</b> ${o[id][j]}</p>`;
  $('lkI').innerHTML = `<div>${info(HAIR, pickH, C.hair.find(h => h.id === pickH).why, 4, 5)}</div>` + (L0.beard ? `<div>${info(BEARD, pickB, C.beard.find(b => b.id === pickB).why, 2, 3)}</div>` : '');
  const card = (id, name, on, k, i) => `<button class="lk" data-${k}="${id}" aria-pressed="${on}"><canvas width="240" height="300" aria-hidden="true"></canvas><span>${name}</span>${i < 2 ? '<small>De lo que mejor encaja</small>' : ''}</button>`;
  $('lkH').innerHTML = hs.map((h, i) => card(h.id, HAIR[h.id][0], h.id === pickH, 'h', i)).join(''); $('lkB').innerHTML = bs.map((b, i) => card(b.id, BEARD[b.id][0], b.id === pickB, 'b', i)).join('');
  $('lkH').querySelectorAll('button').forEach(b => draw(b.firstChild, b.dataset.h, 'afeitado')); $('lkB').querySelectorAll('button').forEach(b => draw(b.firstChild, pickH, b.dataset.b));
  $('lkBw').hidden = !L0.beard; $('lkM').textContent = allCuts ? 'Ver solo los que mejor encajan' : 'Ver todos';
}
$('lkM').onclick = () => { allCuts = !allCuts; looks(); };
for (const [w, k] of [['lkH', 'h'], ['lkB', 'b']]) $(w).onclick = e => { const id = e.target.closest('button')?.dataset[k]; if (!id) return; if (k === 'h') pickH = id; else pickB = id; looks(); $(w).querySelector(`[data-${k}="${id}"]`).focus(); };
$('goL').onclick = () => $('looks').scrollIntoView();

/* ---------- plan ---------- */
const FOCUS = Object.keys(EX_FOR).filter(a => a !== 'piel' && a !== 'armonia');
$('focus').innerHTML = '<option value="auto">La de menor nota</option>' + FOCUS.map(a => `<option value="${a}">${areaName(a)}</option>`).join('');
for (const k of ['skin', 'min', 'focus']) { $(k).value = S.prefs[k]; $(k).onchange = e => { S.prefs[k] = k === 'min' ? +e.target.value : e.target.value; persist(); fillPlan(); }; }
function fillPlan() {
  const last = S.scans.at(-1), p = buildPlan(last, S.prefs), k = dayKey(new Date()), done = S.done[k] || [];
  const all = [...p.am, ...p.pm].map(x => x[0]).concat(p.ex), n = all.filter(x => done.includes(x)).length;
  $('pSub').textContent = last ? 'Hecho a partir de tu último escaneo.' : 'Plan básico. Escanea una foto para adaptarlo a tu cara.';
  let streak = 0; const d = new Date(); if (!done.length) d.setDate(d.getDate() - 1);
  while (S.done[dayKey(d)]?.length) { streak++; d.setDate(d.getDate() - 1); }
  $('pBar').style.width = n / all.length * 100 + '%';
  $('pCount').textContent = `${n} de ${all.length} hechos` + (streak ? `. ${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}` : '');
  const li = ([id, t, s]) => `<label class="chk"><input type="checkbox" id="k-${id}" data-k="${id}" ${done.includes(id) ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`;
  $('am').innerHTML = p.am.map(li).join(''); $('pm').innerHTML = p.pm.map(li).join('');
  $('exs').innerHTML = p.ex.map(e => `<div class="ex"><canvas class="thumb" width="220" height="264" data-f="${e}" aria-hidden="true"></canvas><div><b>${EX[e][0]}</b><br><small>${EX[e][5]} ${EX[e][2]} veces, ${EX[e][3]} segundos.</small></div><button class="${done.includes(e) ? '' : 'alt'}" data-e="${e}">${done.includes(e) ? 'Hecho' : 'Ver y hacer'}</button></div>`).join('');
  thumbs($('exs'));
}
function mark(id, on) { const k = dayKey(new Date()), s = new Set(S.done[k] || []); on ? s.add(id) : s.delete(id); S.done[k] = [...s]; persist(); fillPlan(); }
$('plan').addEventListener('change', e => { const k = e.target.dataset.k; if (k) { mark(k, e.target.checked); $('k-' + k)?.focus(); } });
let ex, tick;
$('exs').onclick = e => {
  const id = e.target.dataset.e; if (!id) return; ex = { id, rep: 1, left: 0, rest: false };
  const x = EX[id]; $('exN').textContent = x[0]; $('exS').innerHTML = x[4].map(t => `<li>${t}</li>`).join('');
  $('exT').textContent = x[3]; $('exR').textContent = `${x[2]} repeticiones`; $('exGo').textContent = 'Empezar'; $('exD').showModal();
  animate($('exCv'), id, figCols, (n, loop) => $('exPh').textContent = loop ? 'Sigue el movimiento sin parar' : ['', 'Haz el gesto', 'Mantén', 'Suelta despacio'][n]);
};
const halt = () => { clearInterval(tick); tick = null; };
$('exGo').onclick = () => {
  if (tick) { halt(); $('exGo').textContent = 'Seguir'; return; }
  const x = EX[ex.id]; if (!ex.left) ex.left = x[3]; $('exGo').textContent = 'Pausa';
  const paint = () => { $('exT').textContent = ex.left; const t = ex.rest ? 'Descansa' : `Repetición ${ex.rep} de ${x[2]}`; if ($('exR').textContent !== t) $('exR').textContent = t; };
  paint(); tick = setInterval(() => {
    if (--ex.left <= 0) {
      if (ex.rest) { ex.rest = false; ex.rep++; ex.left = x[3]; }
      else if (ex.rep >= x[2]) { halt(); $('exD').close(); mark(ex.id, true); return toast('Ejercicio terminado'); }
      else { ex.rest = true; ex.left = 3; }
    } paint();
  }, 1000);
};
$('exD').onclose = () => { halt(); stopAnim($('exCv')); }; $('exX').onclick = () => $('exD').close();

/* ---------- progreso ---------- */
$('gA').innerHTML = '<option value="total">Nota general</option>' + AREAS.map(a => `<option value="${a[0]}">${a[1]}</option>`).join('');
$('gA').onchange = () => chart();
const val = (s, a) => a === 'total' ? s.total : s.areas[a];
function chart() {
  const L = S.scans, a = $('gA').value, svg = $('chart'), w = svg.clientWidth, h = 240; svg.style.display = L.length ? '' : 'none'; if (!w || !L.length) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const vs = L.map(s => +val(s, a)), lo = Math.max(0, Math.floor((Math.min(...vs) - 8) / 10) * 10), t0 = L[0].t, t1 = L.at(-1).t;
  const X = i => L.length < 2 ? w / 2 : 44 + (w - 84) * (t1 > t0 ? (L[i].t - t0) / (t1 - t0) : i / (L.length - 1)), Y = v => 24 + (h - 60) * (1 - (v - lo) / (100 - lo));
  svg.innerHTML = [lo, (lo + 100) / 2, 100].map(v => `<line x1="34" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".18"/><text x="0" y="${Y(v) + 5}">${v}</text>`).join('') +
    `<polyline points="${vs.map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round"/>` +
    vs.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="6" fill="var(--blue)"><title>${fmt(L[i].t)}: ${v}</title></circle>`).join('') +
    `<text x="${X(vs.length - 1)}" y="${Y(vs.at(-1)) - 12}" text-anchor="middle" style="fill:var(--ink);font-weight:600;font-size:17px">${vs.at(-1)}</text>` +
    (L.length > 1 ? `<text x="44" y="${h - 6}">${fmt(t0)}</text><text x="${w}" y="${h - 6}" text-anchor="end">${fmt(t1)}</text>` : `<text x="${w / 2}" y="${h - 6}" text-anchor="middle">${fmt(t0)}</text>`);
}
const roC = new ResizeObserver(() => chart()); roC.observe($('chart'));
function fillProg() {
  const L = S.scans, last = L.at(-1); $('gMore').hidden = L.length < 2; $('gL').hidden = !L.length;
  if (!L.length) { $('gT').textContent = 'Aún no hay escaneos'; $('gP').textContent = 'Haz el primero y repítelo cada semana para ver aquí la evolución.'; }
  else {
    const nx = new Date(last.t); nx.setDate(nx.getDate() + 7); const due = Date.now() >= nx, d = L.length > 1 ? last.total - L.at(-2).total : null;
    $('gT').textContent = d == null ? `Empiezas en ${last.total}` : d ? `${Math.abs(d)} ${Math.abs(d) === 1 ? 'punto' : 'puntos'} ${d > 0 ? 'más' : 'menos'} que la última vez` : 'Igual que la última vez';
    $('gP').textContent = due ? 'Ya toca repetir el escaneo semanal.' : `Próximo escaneo: ${fmt(nx, { weekday: 'long', day: 'numeric', month: 'long' })}.`;
  }
  const o = L.map((s, i) => `<option value="${i}">${fmt(s.t, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</option>`).join('');
  $('cA').innerHTML = $('cB').innerHTML = o; if (L.length > 1) { $('cA').value = 0; $('cB').value = L.length - 1; compare(); }
  $('list').innerHTML = L.map((s, i) => `<div class="d" style="align-items:center"><span>${fmt(s.t, { dateStyle: 'long' })}: <b>${+s.total}</b></span><button class="link" data-v="${i}">Ver</button><button class="link" data-x="${i}">Borrar</button></div>`).reverse().join('') || '<p>Ninguno todavía.</p>';
  chart();
}
function compare() {
  const a = S.scans[$('cA').value], b = S.scans[$('cB').value]; $('iA').src = a.img; $('iB').src = b.img; $('iA').style.transform = a.mir ? 'scaleX(-1)' : ''; $('iB').style.transform = b.mir ? 'scaleX(-1)' : '';
  $('diff').innerHTML = [['total', 'Nota general'], ...AREAS].map(([k, n]) => { const x = +val(a, k), y = +val(b, k), d = y - x; return `<div class="d"><span>${n}</span><span>${x} a ${y}</span><b>${d > 0 ? '+' : ''}${d}</b></div>`; }).join('');
}
$('cA').onchange = $('cB').onchange = compare;
$('list').onclick = e => {
  const { v, x } = e.target.dataset;
  if (v != null) { metric = openArea = null; show(S.scans[v]); go('escaner'); }
  if (x != null) { const [s] = S.scans.splice(x, 1); persist(); show(S.scans.at(-1) || null); toast('Escaneo borrado', 'Deshacer', () => { S.scans.push(s); S.scans.sort((a, b) => a.t - b.t); persist(); show(S.scans.at(-1)); }); }
};
const okScan = s => s && [s.t, s.total].every(Number.isFinite) && /^data:image\/jpeg;base64,[\w+/=]+$/.test(s.img) && Array.isArray(s.pts) && s.pts.length === 956 && s.pts.every(Number.isFinite) && Array.isArray(s.q) &&
  AREAS.every(a => Number.isFinite(s.areas?.[a[0]])) && M.every(m => Array.isArray(s.items?.[m.id]) && s.items[m.id].every(Number.isFinite));
$('load').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const o = JSON.parse(await f.text()), have = new Set(S.scans.map(s => s.t)), add = o.scans.filter(s => okScan(s) && !have.has(s.t)).map(s => ({ ...s, mir: !!s.mir, cam: !!s.cam }));
    S.scans = [...S.scans, ...add].sort((a, b) => a.t - b.t);
    for (const [k, v] of Object.entries(o.done || {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(v)) S.done[k] = [...new Set([...(S.done[k] || []), ...v.map(String)])];
    const gotBody = window.Fisico?.restore(o.body);
    const ok = persist(); await show(S.scans.at(-1) || null); toast(ok ? `${add.length} escaneos recuperados${gotBody ? ' y tu plan físico' : ''}` : 'Recuperado, pero no cabe en el navegador');
  } catch { toast('Ese archivo no es una copia de Cara a cara'); }
};
(async () => {
  const inClaude = !!window.claude?.use, dl = inClaude ? await window.claude.use('downloads').catch(() => null) : null;
  if (inClaude && !dl) return;
  $('save').hidden = false;
  $('save').onclick = async () => {
    const data = new Blob([JSON.stringify({ scans: S.scans, done: S.done, body: S.body })], { type: 'application/json' }), filename = `cara-a-cara-${dayKey(new Date())}.json`;
    if (dl) { try { await dl.save({ filename, data }); } catch { toast('No se guardó la copia'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click();
  };
})();

/* ---------- navegación ---------- */
const TABS = ['escaner', 'plan', 'fisico', 'progreso'];
function go(t, push = true) {
  if (!TABS.includes(t)) t = 'escaner';
  for (const x of TABS) { $(x).hidden = x !== t; $('t-' + x).setAttribute('aria-selected', x === t); }
  if (push && location.hash.slice(1) !== t) location.hash = t; if (t === 'progreso') chart(); if (t === 'fisico') window.Fisico?.show(); scrollTo(0, 0);
}
for (const t of TABS) $('t-' + t).onclick = () => go(t);
addEventListener('hashchange', () => go(location.hash.slice(1), false));
function render() { fillScan(); fillPlan(); fillProg(); }
new MutationObserver(() => cur || drawStage()).observe(document.documentElement, { attributeFilter: ['data-theme'] });
new MutationObserver(() => { fillPlan(); window.Fisico?.show(); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => cur || drawStage());
// Instalable y sin conexión cuando se aloja en su propia web (no dentro de claude.ai).
if (!window.claude && isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.App = { S, $, persist, toast, busy, getTask, openFile, openCam, figCols, thumbs, dayKey, fmt, num };
go(location.hash.slice(1), false); show(cur);
}
