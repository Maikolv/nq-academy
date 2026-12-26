// Une las piezas de src/ en una sola página. Uso: node scripts/build.mjs
import fs from 'node:fs';
// Conserva el mismo HTML al compilar con un checkout CRLF de Windows o LF de CI.
const r = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const j = (f, d) => { try { return JSON.parse(r(f)); } catch { return d; } };
// Apuntes y afirmaciones extra sacados de las listas (data/notes.json)
function extra() { const n = j('data/notes.json', { videos: [], facts: [] });
  return 'const NOTES = ' + JSON.stringify(n.videos) + ';\nfor (const x of ' + JSON.stringify(n.facts) + ') { if (!FACTS[x.lv]) continue; if (x.v) FACTS[x.lv].V.push(x.v); else if (x.f && x.fix) FACTS[x.lv].F.push([x.f, x.fix]); }'; }
const today = new Date().toISOString().slice(0, 10);
const js = [`const UPDATED = "${today}";`, `let HOLIDAYS = ${JSON.stringify(j('data/holidays.json', {}))};`, `let MARKET = ${JSON.stringify(j('data/market.json', {}))};`,
  r('src/content1.js'), r('src/content2.js'), r('src/quiz.js'), extra(), 'let LIVE = ' + JSON.stringify(j('data/streams.json', {})) + ';', 'let CAL = ' + JSON.stringify(j('data/calendar.json', {})) + ';', 'let ACADEMY_NOTES = /*ACADEMY*/[];', r('src/extras.js'), r('src/content3.js'), r('src/extras2.js'), r('src/content4.js'), r('src/volumen.js'), r('src/subasta.js'), r('src/conceptos.js'), r('src/glosario.js'), r('src/figuras.js'), r('src/ui2.js'), r('src/flujo.js'), 'let NEWS = ' + JSON.stringify(j('data/news.json', {})) + ';', 'let ALERTS = ' + JSON.stringify(j('data/alerts.json', {})) + ';', r('src/panel.js'), r('src/diario.js'), r('src/dia.js'), r('src/misreglas.js'), r('src/sync.js'), r('src/voz.js'), r('src/diaria.js'), r('src/auto.js'), r('src/reglas.js'), r('src/cobertura.js'), 'let REPLAY = /*REPLAY*/{};', r('src/sim.js'), r('src/estrategia.js'), r('src/sesion.js'), r('src/vivo.js'), r('src/motor.js'), r('src/observatorio.js'), r('src/engine.js')].join('\n');
// Los comentarios que ocupan líneas enteras se quedan en src/ y no viajan en la página: unos 45 KB menos.
const page = r('src/shell.html') + '<script src="assets/diario-import.js"></script>\n<script src="assets/documentos-locales.js"></script>\n<script>\n' + js.replace(/^[ \t]*\/\/ .*\n/gm, '').replace(/^\/\*[\s\S]*?\*\/[ \t]*\n/gm, '').replace(/<\/script/gi, '<\\/script') + '\n</script>\n';
// El importador se distribuye como asset local: mantiene ligera la página principal.
fs.copyFileSync('src/diario-import.js', 'assets/diario-import.js');
fs.copyFileSync('src/documentos-locales.js', 'assets/documentos-locales.js');
fs.writeFileSync('index.html', '<!doctype html>\n<html lang="es">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="description" content="Terminal de estudio de futuros del Nasdaq: order flow, teoría de subasta, gamma y riesgo. Lección diaria, exámenes que cambian en cada intento, calculadoras y diario de operaciones.">\n<meta name="theme-color" content="#000000">\n<link rel="icon" href="assets/favicon.ico" sizes="48x48">\n<link rel="icon" href="assets/logo.svg" type="image/svg+xml">\n<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">\n<link rel="icon" type="image/png" sizes="192x192" href="assets/icon-192.png">\n<link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">\n<meta name="application-name" content="NQ Academy">\n<meta name="apple-mobile-web-app-title" content="NQ Academy">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<meta name="msapplication-TileColor" content="#000000">\n<meta name="msapplication-TileImage" content="assets/icon-192.png">\n<link rel="manifest" href="manifest.webmanifest">\n<meta property="og:type" content="website">\n<meta property="og:title" content="NQ Academy">\n<meta property="og:description" content="Lee el flujo. Opera con reglas. Guía de order flow, subasta y gamma para futuros del Nasdaq.">\n<meta property="og:url" content="https://maikolv.github.io/nq-academy/">\n<meta property="og:image" content="https://maikolv.github.io/nq-academy/assets/og.png">\n<meta name="twitter:card" content="summary_large_image">\n<style>body{margin:0}</style>\n' + page);
// La página pública pide los apuntes de las clases al abrir la biblioteca (data/academy.json); la copia privada no puede pedir archivos y los lleva dentro.
fs.writeFileSync('../index.html', page.replace('<script src="assets/diario-import.js"></script>', () => '<script>\n' + r('src/diario-import.js').replace(/<\/script/gi, '<\\/script') + '\n</script>').replace('<script src="assets/documentos-locales.js"></script>', () => '<script>\n' + r('src/documentos-locales.js').replace(/<\/script/gi, '<\\/script') + '\n</script>').replace('/*ACADEMY*/[]', () => JSON.stringify(j('data/academy.json', [])).replace(/<\/script/gi, '<\\/script')).replace('/*CATALOGO*/null', () => JSON.stringify(j('data/catalogo.json', null)).replace(/<\/script/gi, '<\\/script')).replace('/*REPLAY*/{}', () => JSON.stringify(j('data/replay.json', {})).replace(/<\/script/gi, '<\\/script'))); // copia sin cabecera para la página privada
fs.mkdirSync('extension', { recursive: true }); fs.writeFileSync('extension/reglas.js', r('src/reglas.js')); fs.writeFileSync('extension/cobertura.js', r('src/cobertura.js'));
{ const s = r('src/sync.js'); fs.writeFileSync('extension/sync-base.js', '// Generado por scripts/build.mjs desde src/sync.js: dirección del perfil, clave publicable y llamada. No editar aquí.\n' + s.slice(s.indexOf('const SYNC_URL'), s.indexOf('const syncState'))); } // la extensión de Chrome usa el mismo archivo
console.log('ok', page.length, 'bytes');
// Motor puro empaquetado para la raíz aislada de Chrome. Nunca incluye transporte de perfil ni datos.
const modulosCLC = [
  ['contratos', 'scripts/contratos.mjs', '', 'INSTRUMENTOS,claveContrato,ajustesContrato,estadoContrato,identidadContrato,crearArchivoContratos,avisoRollover,exposicionIndices'],
  ['calendario', 'bridge/calendario.mjs', '', 'ZONA_NY,ZONA_ARCHIVOS,partesZona,fechaMexico,diaAnterior,instanteNY,EXCEPCIONES_SESION,sesionDia'],
  ['clc', 'scripts/clc.mjs', 'const {INSTRUMENTOS,ajustesContrato}=contratos;const {sesionDia,fechaMexico,partesZona,ZONA_NY}=calendario;', 'PLAYBOOKS,rvolMismaFranja,aperturaRespectoValor,evaluarCLC'],
  ['riesgo', 'scripts/riesgo.mjs', 'const {INSTRUMENTOS}=contratos;', 'PERFILES,MODOS_BE,AVISO_ANTI_LAG,calcularBE,progresoDiario,calcularRiesgo'],
  ['alertas', 'scripts/alertas.mjs', 'const {INSTRUMENTOS}=contratos;const {partesZona,sesionDia,fechaMexico,ZONA_NY}=calendario;', 'dedupKey,evaluarAlerta,crearDespachador']
];
const motorCLC = '// Generado por scripts/build.mjs; editar solo módulos fuente.\n' + modulosCLC.map(([nombre, archivo, dependencias, nombres]) => {
  const cuerpo = r(archivo).replace(/^import .*;\n/gm, '').replace(/^export \{.*\} from .*;\n/gm, '').replace(/\bexport (?=(?:const|function|async function)\b)/g, '');
  return `const ${nombre}=(()=>{${dependencias}\n${cuerpo}\nreturn {${nombres}};})();\n`;
}).join('\n') + modulosCLC.map(([nombre, , , nombres]) => `export const {${nombres}}=${nombre};`).join('\n') + '\n';
fs.writeFileSync('extension/clc-motor.mjs', motorCLC);
// Mismos módulos canónicos, con imports dentro de la raíz aislada de la extensión.
for(const nombre of ['reglas-alertas','motor-alertas','despacho-alertas','registro-alertas','fuente-datos']){
 const cuerpo=r('scripts/'+nombre+'.mjs').replace(/'\.\/(contratos|clc|riesgo)\.mjs'/g,"'./clc-motor.mjs'").replace(/'\.\.\/bridge\/calendario\.mjs'/g,"'./clc-motor.mjs'");
 fs.writeFileSync('extension/'+nombre+'.mjs','// Generado por scripts/build.mjs; editar solo scripts/'+nombre+'.mjs.\n'+cuerpo);
}
fs.mkdirSync('extension/fonts', { recursive: true });
for (const f of ['IBMPlexMono-Regular.woff2', 'OFL.txt']) fs.copyFileSync('assets/fonts/' + f, 'extension/fonts/' + f);
// El panel compartido se añade en su propia tanda. Chrome no puede importar fuera de extension/.
if (fs.existsSync('scripts/panel-clc.mjs')) fs.writeFileSync('extension/panel-clc.mjs', r('scripts/panel-clc.mjs').replace(/^import .*;\n/gm, '') .replace(/^\/\/ DEPENDENCIAS_CLC$/m, "import {evaluarCLC,calcularRiesgo,crearDespachador,progresoDiario,INSTRUMENTOS,claveContrato,avisoRollover} from './clc-motor.mjs';\nimport {evaluarEscaner,AVISO_ALERTAS,presentarAlerta,vencimientoRecibido} from './motor-alertas.mjs';\nimport {crearMotorAlertas} from './despacho-alertas.mjs';\nimport {crearFuenteDatos,TIPOS_FUENTE} from './fuente-datos.mjs';\nimport {crearRegistroAlertas} from './registro-alertas.mjs';"));
