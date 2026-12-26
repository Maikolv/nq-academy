// Genera docs/notebooklm/: un resumen de estudio por unidad (piso) a partir de las lecciones de src/, para subirlo a NotebookLM.
// No cambia las lecciones: solo las lee. Uso: node scripts/notebooklm.mjs
import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), r = f => fs.readFileSync(path.join(REPO, f), 'utf8');
export function cargar() {
  const src = 'var lecciones=function(){},MARKET={},HOLIDAYS={},LIVE={},CAL={},ACADEMY_NOTES=[],UPDATED="";\n' + ['content1', 'content2', 'quiz', 'extras', 'content3', 'extras2', 'content4', 'volumen', 'subasta', 'conceptos', 'glosario'].map(f => r(`src/${f}.js`)).join('\n');
  const ctx = { document: { addEventListener() {} }, localStorage: { getItem() { return null; } }, console, addEventListener() {}, Intl, Math, Date };
  vm.runInNewContext(src + '\n;globalThis.__o={LEVELS,FACTS,GLOSS}', ctx); return ctx.__o;
}
const ENT = { '&gt;': '>', '&lt;': '<', '&amp;': '&', '&nbsp;': ' ', '&times;': '×', '&quot;': '"', '&#39;': "'" };
export const texto = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, e => ENT[e] || e).replace(/[ \t]+/g, ' ').trim();
// Piezas de una lección: bloques de ejemplo (<pre>), puntos (listas, filas de tabla) y frases de los párrafos.
export function piezas(h) {
  const pre = [...String(h).matchAll(/<pre>([\s\S]*?)<\/pre>/g)].map(m => texto(m[1].replace(/\n/g, '\u0001')).replace(/\u0001/g, '\n').trim()), resto = String(h).replace(/<pre>[\s\S]*?<\/pre>/g, '');
  const puntos = [...resto.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => texto(m[1]));
  for (const f of resto.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) { const c = [...f[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => texto(m[1])).filter(Boolean); if (c.length > 1) puntos.push(c.join(' — ')); }
  const frases = [...resto.matchAll(/<p>([\s\S]*?)<\/p>/g)].flatMap(m => texto(m[1]).split(/(?<=[.!?»])\s+(?=[A-ZÁÉÍÓÚ¿«])/)).filter(x => x.length > 25);
  return { pre, puntos, frases };
}
const REGLA = /\bregla\b|patr[oó]n|setup|gatillo|\bsi\b.*,|cuando |nunca|siempre|no se opera|solo se|stop|objetivo/i, NUM = /\d[\d.,]*\s*(?:%|pts|puntos|contratos|ticks?|\$|x\b|min)|\$\s?\d|\d[\d,]*\.\d\d|\d{2,}/;
// Ejemplo sencillo por unidad, para las lecciones que no traen cifras propias. Aritmética del contrato y del curso; no son datos de mercado.
const EJ_UNIDAD = {
  n0: 'El NQ vale $20 por punto y el MNQ $2. Si el precio sube de 27,000 a 27,010 (10 puntos, 40 ticks de 0.25), 1 NQ gana $200 y 1 MNQ gana $20.',
  n1: 'En una sesión de 100,000 contratos, el área de valor reúne cerca del 70 %: unos 70,000. Si va de 27,020 a 27,080 con el POC en 27,050, un precio de 27,095 está 15 puntos por encima del valor.',
  n2: 'Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.',
  n3: 'Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.',
  n4: 'Con un riesgo máximo de $100 por operación en MNQ ($2 por punto), un stop de 25 puntos arriesga $50 por contrato: caben 2 contratos. Con objetivo de 50 puntos la relación es 2 a 1.',
};
export function leccion(L, n, lv) {
  const p = piezas(L.h), todo = [...p.puntos, ...p.frases], uniq = a => [...new Set(a)];
  const clave = uniq([...todo, 'Error que evita: ' + texto(L.err), 'Para practicar: ' + texto(L.haz), 'Idea central: ' + texto(L.s)]).slice(0, Math.max(5, Math.min(8, todo.length))), reglas = uniq(todo.filter(x => REGLA.test(x))).slice(0, 5);
  const conNum = p.pre.find(x => /\d/.test(x)), ej = conNum ? '```\n' + conNum + '\n```' : uniq(todo.filter(x => NUM.test(x))).slice(0, 2).map(x => '- ' + x).join('\n');
  return `## ${n}. ${texto(L.t)}

**En simple:** ${texto(L.s)}

### Puntos clave
${clave.map(x => '- ' + x).join('\n')}

### Reglas y patrones que enseña
${reglas.map(x => '- ' + x).join('\n') || '- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.'}
- **Error típico:** ${texto(L.err)}

### Ejemplo con números
${ej || '- Ejemplo de la unidad (esta lección no trae cifras propias): ' + (EJ_UNIDAD[lv] || '')}

### Autoevaluación
1. Explica con tus palabras: ${texto(L.t).replace(/\.$/, '')}. — *Respuesta:* ${texto(L.s)}
2. ¿Cuál es el error típico en este tema? — *Respuesta:* ${texto(L.err)}
3. Ejercicio: ${texto(L.haz)}
`;
}
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function unidad(lv, facts) {
  const f = facts || { V: [], F: [] };
  return `# ${lv.name}

> Resumen de estudio de NQ Academy para repasar en audio. Sale de las lecciones públicas del curso y no las sustituye. Es material educativo: no es una recomendación de compra o venta.

**Meta de la unidad:** ${texto(lv.goal)}

**Lecciones (${lv.lessons.length}):** ${lv.lessons.map((l, i) => `${i + 1}. ${texto(l.t)}`).join(' · ')}

${lv.lessons.map((l, i) => leccion(l, i + 1, lv.id)).join('\n')}
## Repaso de la unidad: ¿verdadero o falso?
${[...(f.V || []).slice(0, 4).map(v => `- ${texto(v)} — **Verdadero.**`), ...(f.F || []).slice(0, 4).map(x => `- ${texto(x[0])} — **Falso.** ${texto(x[1])}`)].join('\n')}
`;
}
// Solo extrae copias de texto visibles: no evalúa la interfaz, el perfil ni datos del mercado.
export function recursos() {
  const {GLOSS}=cargar(),engine=r('src/engine.js'),sim=r('src/sim.js');
  const extraer=(src,re)=>{const m=src.match(re);if(!m)throw Error('Cambió el texto público de un recurso: '+re);return texto(m[1]);};
  const def=t=>{const v=GLOSS.find(g=>g[0]===t);if(!v)throw Error('Falta término público: '+t);return texto(v[1]);};
  const tp=engine.slice(engine.indexOf('function tpsl()'),engine.indexOf('async function loadAcademyNotes'));
  const introTp=extraer(tp,/<p class="dim">(Escribe los precios[\s\S]*?)<\/p>/);
  const reglasTp=[...tp.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m=>texto(m[1]));
  const etiquetasTp=[...tp.matchAll(/\$\{inp\("[^"]+", "([^"]+)"/g)].map(m=>m[1]);
  const bib=engine.slice(engine.indexOf('function biblioteca()'),engine.indexOf('function glosario()'));
  const introBib=extraer(bib,/<p class="dim">(Lo esencial de cada video[\s\S]*?)<\/p>/);
  const temasBib=[...bib.matchAll(/<h2>([^<$]+)<\/h2>/g)].map(m=>texto(m[1])).slice(0,7);
  const ejemploBib=extraer(bib,/<p class="dim">(Los 34 primeros[\s\S]*?)<\/p>/);
  const usoCuaderno=extraer(engine,/(Copia aquí lo que te responda NotebookLM[\s\S]*?)<\/p>/);
  const introSim=extraer(sim,/<p[^>]*>(<b>En vivo<\/b> el precio[\s\S]*?)<\/p>/);
  const limitesSim=extraer(sim,/<p[^>]*>(Una orden límite se ejecuta[\s\S]*?)<\/p>/);
  const etiquetasSim=[...new Set([...sim.matchAll(/\$\{inp\("[^"]+", "([^"]+)"/g)].map(m=>m[1]))].slice(0,6);
  const valoresSim=[...sim.matchAll(/"((?:MNQ|NQ|MES|ES) · (?:micro|mini) [^"]+)"/g)].map(m=>m[1]);
  const secciones=[
    {titulo:'Glosario',resumen:extraer(engine,/id="cmd" placeholder="([^"]+)"/),puntos:GLOSS.slice(0,8).map(g=>texto(g[0])+': '+texto(g[1])),reglas:[def('Delta (order flow)'),def('Delta estimado'),def('CVD')],ejemplos:[def('MNQ / NQ'),def('Tick')]},
    {titulo:'Dónde poner el TP y el SL',resumen:introTp,puntos:[introTp,...reglasTp,...etiquetasTp.slice(0,2)],reglas:reglasTp,ejemplos:reglasTp.filter(x=>/\d/.test(x))},
    {titulo:'Biblioteca',resumen:introBib,puntos:temasBib,reglas:[usoCuaderno,introBib],ejemplos:[ejemploBib]},
    {titulo:'Simulador',resumen:introSim,puntos:[...etiquetasSim,extraer(sim,/<summary[^>]*>(Realismo y límites)<\/summary>/)],reglas:[limitesSim,extraer(sim,/<p[^>]*>(Revisa las reglas que tú escribes[\s\S]*?)<\/p>/)],ejemplos:valoresSim}
  ];
  const lista=a=>a.map(x=>'- '+x).join('\n');
  return `# Recursos · Glosario, TP/SL, Biblioteca y simulador

> Resumen de estudio de NQ Academy para repasar en audio. Reproduce textos del glosario y de las herramientas públicas; no añade reglas ni datos de mercado.

**Fuentes de la página:** Glosario (F7), TP/SL (F4), Biblioteca (F6) y Práctica (F10).

${secciones.map((s,i)=>`## ${i+1}. ${s.titulo}

**En simple:** ${s.resumen}

### Puntos clave
${lista(s.puntos)}

### Reglas y patrones que enseña
${lista(s.reglas)}

### Ejemplo con números
${lista(s.ejemplos)}

### Autoevaluación
1. ¿Qué muestra ${s.titulo}? — *Respuesta:* ${s.resumen}
2. ¿Qué límite o distinción explica la página? — *Respuesta:* ${s.reglas[0]}
3. ¿Qué cifras presenta este recurso? — *Respuesta:* ${s.ejemplos[0]}
`).join('\n')}
## Glosario completo
${GLOSS.map(g=>`### ${texto(g[0])}\n${texto(g[1])}\n`).join('\n')}
`;
}
export function generar() {
  const { LEVELS, FACTS } = cargar(), dir = path.join(REPO, 'docs/notebooklm'); fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^unidad-.*\.md$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const filas = LEVELS.map((lv, i) => { const nombre = `unidad-${i}-${slug(lv.name.replace(/^Piso \d+ · /, ''))}.md`; fs.writeFileSync(path.join(dir, nombre), unidad(lv, FACTS[lv.id])); return { nombre, lv }; });
  const nombreRecursos='unidad-5-recursos.md';fs.writeFileSync(path.join(dir,nombreRecursos),recursos());
  filas.push({nombre:nombreRecursos,lv:{name:'Recursos · Glosario, TP/SL, Biblioteca y simulador',goal:'Textos de las herramientas públicas.',lessons:[]}});
  fs.writeFileSync(path.join(dir, 'README.md'), `# Fuentes para NotebookLM · NQ Academy

Resúmenes de estudio para generar un podcast de repaso. Hay ${filas.length} fuentes: ${LEVELS.length} unidades y ${LEVELS.reduce((a, l) => a + l.lessons.length, 0)} lecciones, más la guía de recursos (glosario, TP/SL, Biblioteca y simulador). Cada lección y recurso trae: la idea en simple, puntos clave, reglas y patrones, un ejemplo con números y tres preguntas de autoevaluación.

No contienen datos de mercado en vivo ni grabaciones: solo lo que ya enseña la página. Se regeneran con \`node scripts/notebooklm.mjs\`.

## Orden de estudio
${filas.map((x, i) => `${i + 1}. [${x.lv.name}](${x.nombre}) — ${x.lv.lessons.length?x.lv.lessons.length+' lecciones.':'4 recursos.'} ${texto(x.lv.goal)}`).join('\n')}

## Cómo subirlas
1. Abre notebooklm.google.com con tu cuenta de Google y crea un cuaderno nuevo.
2. Arrastra los ${filas.length} archivos \`unidad-*.md\` a la ventana de fuentes (o «Añadir fuente» → «Subir archivos»).
3. En el panel «Studio», pulsa «Vista de audio» (Audio Overview) y elige español en «Personalizar».
4. Para un episodio por unidad, deja marcada una sola fuente antes de generar.
`);
  return filas;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) { const f = generar(); console.log(f.length + ' fuentes en docs/notebooklm: ' + f.map(x => x.nombre).join(', ')); }
