// Rutinas, ejercicios y consejos. Texto propio.
const EX = {
  cuello: ['Cabeza atrás y cuello largo', 'mandibula', 5, 10, ['Siéntate con la espalda recta y mira al frente.', 'Lleva la cabeza hacia atrás sin subir la barbilla.', 'Mantén y suelta despacio.'], 'Trabaja la postura del cuello.'],
  lengua: ['Lengua al paladar', 'menton', 6, 10, ['Cierra los labios sin apretar los dientes.', 'Apoya toda la lengua en el paladar.', 'Presiona suave mientras respiras por la nariz.'], 'Activa la zona bajo el mentón.'],
  masetero: ['Soltar la mandíbula', 'mandibula', 4, 20, ['Pon las yemas sobre el músculo, delante de las orejas.', 'Deja la boca entreabierta.', 'Haz círculos lentos. Para si duele.'], 'Relaja si aprietas los dientes.'],
  mejillas: ['Mejillas arriba', 'pomulos', 8, 8, ['Forma una O alargada con la boca.', 'Sonríe solo con la parte alta de las mejillas.', 'Mantén y relaja.'], 'Trabaja los músculos de la mejilla.'],
  aire: ['Aire de lado a lado', 'pomulos', 6, 10, ['Llena las mejillas de aire.', 'Pásalo de una a otra con los labios cerrados.', 'Mantén los hombros sueltos.'], 'Mueve los dos lados por igual.'],
  labios: ['Labios juntos', 'labios', 8, 6, ['Junta los labios como para decir "m".', 'Aprieta suave y mantén.', 'Suelta y estira en una sonrisa corta.'], 'Trabaja el contorno de la boca.'],
  comisura: ['Sonrisa lenta', 'labios', 8, 8, ['Mírate en un espejo.', 'Sube las dos comisuras a la vez, sin abrir la boca.', 'Baja despacio.'], 'Practica mover los dos lados a la par.'],
  cejas: ['Subir cejas con resistencia', 'cejas', 8, 6, ['Pon los dedos justo encima de las cejas.', 'Sube las cejas contra una presión ligera.', 'Relaja la frente del todo.'], 'Ayuda a notar y soltar la tensión de la frente.'],
  parpados: ['Ojos: cerrar y abrir', 'ojos', 8, 6, ['Cierra los ojos sin arrugar la nariz.', 'Aprieta muy suave.', 'Ábrelos y mira lejos.'], 'Descansa la vista después de pantallas.'],
  drenaje: ['Masaje suave hacia fuera', 'ojos', 4, 15, ['Usa crema para no tirar de la piel.', 'Desliza del centro de la cara a las orejas.', 'Baja por el cuello con muy poca presión.'], 'Puede bajar la hinchazón de la mañana un rato.'],
};
// zona -> ejercicios
const EX_FOR = { cejas: ['cejas'], ojos: ['drenaje', 'parpados'], nariz: ['drenaje'], labios: ['labios', 'comisura'], pomulos: ['mejillas', 'aire'], mandibula: ['cuello', 'masetero'], menton: ['lengua', 'cuello'], armonia: ['comisura', 'cuello'], piel: ['drenaje'] };

const CLEAN = { normal: 'un gel suave', seca: 'una leche o crema limpiadora', grasa: 'un gel suave en espuma', sensible: 'un limpiador sin perfume' };
const CREAM = { normal: 'crema ligera', seca: 'crema densa, con ceramidas o glicerina', grasa: 'gel hidratante sin aceites', sensible: 'crema sin perfume' };

function buildPlan(scan, prefs) {
  const s = scan ? scan.items : {}, bad = id => s[id] && s[id][1] < 86;
  const am = [['am_limpia', 'Limpiar la cara', `Agua tibia y ${CLEAN[prefs.skin]}.`]];
  if (bad('piel_ojera')) am.push(['am_frio', 'Frío bajo los ojos', 'Dos minutos con una cuchara fría envuelta en tela.']);
  if (bad('piel_brillo') && prefs.skin !== 'sensible') am.push(['am_niac', 'Niacinamida', 'Unas gotas antes de la crema para controlar el brillo.']);
  am.push(['am_crema', 'Hidratar', `Una capa de ${CREAM[prefs.skin]}.`]);
  am.push(['am_sol', 'Protector solar 30 o más', 'Cara, orejas y cuello. Es lo que más ayuda a mantener el tono uniforme.']);
  const pm = [['pm_limpia', 'Limpiar la cara', 'Quita protector solar y suciedad del día.']];
  if (bad('piel_text') && prefs.skin !== 'sensible') pm.push(['pm_text', 'Exfoliante suave, dos noches por semana', 'Ácido láctico o salicílico en baja concentración. Descansa si irrita.']);
  if (bad('piel_rojez') || prefs.skin === 'sensible') pm.push(['pm_calma', 'Calmar la rojez', 'Pantenol o centella. Evita agua muy caliente y perfumes.']);
  if (bad('piel_tono')) pm.push(['pm_tono', 'Igualar el tono', 'Ácido azelaico en baja concentración, noches alternas.']);
  pm.push(['pm_crema', 'Hidratar', `Una capa de ${CREAM[prefs.skin]}.`]);
  pm.push(['pm_dormir', 'Dormir de 7 a 9 horas', 'Se nota en las ojeras y la hinchazón.']);
  const order = scan ? Object.entries(scan.areas).filter(a => a[0] !== 'piel').sort((a, b) => a[1] - b[1]).map(a => a[0]) : ['mandibula', 'pomulos', 'labios', 'ojos'];
  if (prefs.focus && prefs.focus !== 'auto') order.unshift(prefs.focus);
  const ex = []; let sec = 0;
  for (const a of [...order, ...Object.keys(EX_FOR)]) for (const e of EX_FOR[a]) {
    const t = EX[e][2] * (EX[e][3] + 3);
    if (!ex.includes(e) && sec + t <= prefs.min * 60) { ex.push(e); sec += t; }
  }
  return { am, pm, ex, sec };
}

// consejos de estilo según medida: [si es bajo, si es alto]
const TIPS = {
  cara_ratio: ['Volumen arriba y lados cortos alargan la cara.', 'Flequillo o volumen a los lados acortan la cara.'],
  tercios: ['Una barba corta y pareja, si la llevas, evita alargar más la zona baja.', 'Algo de barba o un corte que acabe en la mandíbula equilibra la zona baja.'],
  simetria: ['', 'Una raya al lado o un corte asimétrico disimula diferencias entre lados.'],
  ceja_incl: ['Rellena un poco el arco y limpia por debajo del extremo.', 'Suaviza el arco y no depiles más por debajo.'],
  ceja_alt: ['Limpia solo el borde inferior para abrir la mirada.', 'Deja crecer el borde inferior.'],
  ceja_largo: ['Alarga el extremo con lápiz, en línea con la aleta de la nariz y el final del ojo.', 'Recorta un poco el extremo.'],
  ceja_sep: ['Limpia el centro hasta la altura del lagrimal.', 'Deja crecer el inicio o rellénalo con lápiz.'],
  ceja_sim: ['', 'Iguala primero la ceja más baja. Compara siempre con la cara relajada.'],
  ojo_forma: ['Repite la foto con los ojos descansados. Rizar las pestañas abre la mirada.', 'Relaja la mirada en la próxima foto.'],
  ojo_sep: ['Gafas con puente claro y pestañas marcadas hacia fuera.', 'Gafas con puente oscuro y marcado.'],
  nariz_ancho: ['', 'Gafas algo anchas y con puente bajo equilibran la zona.'],
  nariz_largo: ['Gafas con puente alto.', 'Gafas con puente bajo acortan la nariz a la vista.'],
  labio_vol: ['Bálsamo a diario y un perfilador de tu tono dan más cuerpo.', 'Un acabado mate los suaviza.'],
  comisuras: ['Revisa si tensas la boca en reposo. Prueba el ejercicio "Sonrisa lenta".', 'Repite la foto sin sonreír.'],
  pom_mand: ['Un corte con volumen arriba marca más los pómulos.', 'Algo de barba o largo a la altura de la mandíbula da equilibrio.'],
  mand_ancho: ['Barba con más largo en los lados ensancha la mandíbula.', 'Barba más larga en el mentón y corta a los lados la afina.'],
  mand_ang: ['Capas suaves alrededor de la cara redondean el contorno.', 'Una barba perfilada o un corte recto marca el ángulo.'],
  ment_alt: ['Una perilla o barba corta alarga el mentón.', 'Evita la barba puntiaguda.'],
  piel_rojez: ['', 'Si la rojez no se va en semanas, consulta en dermatología.'],
  piel_ojera: ['', 'Un corrector de tono melocotón disimula el azul de las ojeras.'],
};

const SHAPES = {
  ovalada: ['Ovalada', 'Admite casi cualquier corte. Gafas tan anchas como la cara.'],
  redonda: ['Redonda', 'Volumen arriba, lados cortos. Gafas rectangulares.'],
  cuadrada: ['Cuadrada', 'Capas o textura arriba. Gafas redondas u ovaladas.'],
  alargada: ['Alargada', 'Volumen a los lados o flequillo. Gafas altas.'],
  corazon: ['Corazón', 'Largo medio y volumen bajo. Gafas ligeras y sin marco grueso arriba.'],
};
function shapeOf(items) {
  const v = k => items[k][0];
  if (v('cara_ratio') > 1.28) return 'alargada';
  if (v('mand_ancho') < 79) return 'corazon';
  if (v('mand_ang') < 150) return 'cuadrada';
  if (v('cara_ratio') < 1.18) return 'redonda';
  return 'ovalada';
}
