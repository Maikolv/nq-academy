// Laboratorio del escáner (fase 8): recorre una grabación evento a evento y mide qué hizo el precio después de que una lista se cumplió.
// Solo usa lo ocurrido hasta cada evento (sin mirar al futuro). No decide nada ni tiene órdenes: mide las reglas que tú escribes.
//   node bridge/laboratorio.mjs C:\datos-locales\eventos\eventos-2026-12-17.jsonl [más.jsonl] [--simbolo MNQ] [--reglas mis-reglas.json] [--salida C:\datos-locales\resultados-plantillas.md]
// --reglas: archivo JSON { "reglas": [...], "cfg": { "Lista": { "sl": 15, "tp": 40, "dir": 1 } } }. Sin él, usa las plantillas de ejemplo.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import readline from 'node:readline';
// En Windows, relative devuelve una ruta absoluta si las unidades difieren.
export function salidaExterna(salida, repo=REPO, rutas=path) {
  const relativo=rutas.relative(repo,salida);
  return relativo==='..'||relativo.startsWith('..'+rutas.sep)||rutas.isAbsolute(relativo);
}
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VENTANAS = [1, 5, 15]; // minutos
const MAXV = 15 * 60000;
// Las mismas funciones que usan la página y la extensión: una sola fuente para medidas, reglas y profundidad.
export const cargaReglas = () => vm.runInNewContext(fs.readFileSync(path.join(REPO, 'src/reglas.js'), 'utf8') + '\n' + fs.readFileSync(path.join(REPO, 'src/cobertura.js'), 'utf8') + '\n({ regEval, regMedidas, regNorm, regCfg, regNiveles, REG_PLANTILLAS, REG_PLANTILLAS_CFG, libNuevo, libTrade, libBook, libMedidas, cobNuevo, cobPaso, cobResumen })', { Intl });
const fNY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const nyMin = ms => { const [h, m] = fNY.format(new Date(ms)).split(':'); return +h * 60 + +m; };
const horaNY = ms => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'medium' }).format(new Date(ms));

export function labNuevo(R, reglas, cfg, sym = 'MNQ') {
  return { R, reglas: R.regNorm(reglas), cfg: cfg || {}, sym, bars: [], flow: { cvd: 0, mDelta: 0, mTs: 0 }, book: null, lib: R.libNuevo(), seg: 0, llenas: {}, ult: {}, abiertas: [], filas: [], cob: { ...R.cobNuevo(), auto: true } };
}
// Un evento de la grabación. Primero actualiza lo ya abierto con el precio nuevo; después evalúa las listas, una vez por segundo.
export function labEvento(S, e) {
  if (!e) return;
  if (e.type === 'inicio') { S.lib = S.R.libNuevo(); S.book = null; return; } // tras un corte no se compara el libro viejo con el nuevo
  if (e.symbol !== S.sym) return; const t = +e.time || +e.recv; if (!(t > 0)) return;
  const contrato=e.contract||e.contrato_vencimiento,concreto=new RegExp('^'+S.sym+'[FGHJKMNQUVXZ]\\d{1,4}$').test(contrato||'');
  if(concreto){if(S.contrato&&S.contrato!==contrato){S.bars=[];S.flow={cvd:0,mDelta:0,mTs:0};S.book=null;S.lib=S.R.libNuevo();S.abiertas=[];S.llenas={};S.ult={};S.seg=0;}S.contrato=contrato;}else if(S.contrato)return;
  if (e.type === 'trade') {
    const px = +e.price, sz = +e.size; if (!(px > 0 && sz > 0)) return;
    S.R.libTrade(S.lib, px, sz, e.side, t);
    const mt = Math.floor(t / 60000) * 60000, sg = e.side === 'B' ? 1 : -1, f = S.flow; if (mt !== f.mTs) { f.mTs = mt; f.mDelta = 0; } f.cvd += sg * sz; f.mDelta += sg * sz;
    const last = S.bars[S.bars.length - 1];
    if (last && last.ts === mt) { last[2] = Math.max(last[2], px); last[3] = Math.min(last[3], px); last[4] = px; last[5] += sz; }
    else if (!last || mt > last.ts) { const b = [nyMin(t), px, px, px, px, sz]; b.ts = mt; S.bars.push(b); if (S.bars.length > 1500) S.bars.shift(); }
    S.abiertas = S.abiertas.filter(a => t - a.t <= MAXV);
    for (const a of S.abiertas) { const dt = t - a.t, fav = a.dir * (px - a.entrada);
      for (const v of VENTANAS) if (dt <= v * 60000) { a.fav[v] = Math.max(a.fav[v], fav); a.con[v] = Math.max(a.con[v], -fav); }
      if (!a.primero) a.primero = fav >= a.tpPts ? 'TP' : -fav >= a.slPts ? 'SL' : ''; }
  } else if (e.type === 'book') {
    const s = a => (Array.isArray(a) ? a : []).slice(0, 10).reduce((x, l) => x + (+l[1] || 0), 0), b = s(e.bids), a = s(e.asks);
    S.R.libBook(S.lib, e.bids, e.asks, t); S.book = { imb: b + a > 0 ? (b - a) / (b + a) : NaN, ...S.R.libMedidas(S.lib, t) };
  } else return;
  const seg = Math.floor(t / 1000); if (seg === S.seg || !S.bars.length) return; S.seg = seg;
  const med = S.R.regMedidas(S.bars, S.flow, S.book), res = S.R.regEval(S.reglas, med, S.cfg);
  S.R.cobPaso(S.cob, res, S.bars, t); // movimiento de más de 30 puntos en 5 minutos sin ninguna lista cumplida
  for (const n of Object.keys(res.listas)) { const l = res.listas[n], llena = l.si === l.total;
    // Cuenta al pasar de «no se cumple» a «se cumple», y como mucho una vez por minuto por lista.
    if (llena && !S.llenas[n] && t - (S.ult[n] || 0) >= 60000) { const c = S.R.regCfg(S.cfg, n), nv = S.R.regNiveles(med.precio, c);
      const objetivo=S.cfg[n]?.objetivo,lado=objetivo==='arriba'?'LONG':objetivo==='abajo'?'SHORT':null;
      const a = { lista: n, lado, id_alerta:null, contrato_vencimiento:S.contrato||null, t, entrada: med.precio, sl: nv.sl, sl_efectivo:nv.sl, tp: nv.tp, tp1:nv.tp, dir: c.dir, slPts: c.sl, tpPts: c.tp, fav: { 1: 0, 5: 0, 15: 0 }, con: { 1: 0, 5: 0, 15: 0 }, primero: '' };
      S.ult[n] = t; S.abiertas.push(a); S.filas.push(a); }
    S.llenas[n] = llena; }
}
const n2 = x => (Math.round(x * 100) / 100).toLocaleString('en-US');
export function labInforme(filas, archivos, sym, sin = []) {

  const listas = [...new Set(filas.map(f => f.lista))], media = (a, k, v) => a.length ? n2(a.reduce((x, f) => x + f[k][v], 0) / a.length) : '—';
  return `# Resultados de las plantillas del escáner · ${sym}

Datos de CME grabados en este equipo. Uso personal: no publicar.
Archivos: ${archivos.map(a => path.basename(a)).join(', ')}

Cómo leerlo: cada fila es un momento en que la lista pasó a cumplirse completa. «A favor» y «en contra» son los puntos máximos que el precio recorrió hacia el objetivo y hacia la invalidación en 1, 5 y 15 minutos. «Primero» dice qué nivel tocó antes en 15 minutos. El VWAP y el CVD arrancan donde empieza la grabación. Es una medición de lo ocurrido, no una recomendación.

## Resumen por lista

| Lista | Veces | TP primero | SL primero | Ninguno | A favor medio 15 min | En contra medio 15 min |
|---|---|---|---|---|---|---|
${listas.map(l => { const a = filas.filter(f => f.lista === l), c = k => a.filter(f => f.primero === k).length; return `| ${l} | ${a.length} | ${c('TP')} | ${c('SL')} | ${c('')} | ${media(a, 'fav', 15)} | ${media(a, 'con', 15)} |`; }).join('\n') || '| (ninguna lista se cumplió) | 0 | | | | | |'}

## Resumen por lado

Los registros sin lado explícito quedan en SIN_DIRECCION; no se les inventa una dirección.

| Lado | Veces | TP primero | SL primero | Ninguno | A favor medio 15 min | En contra medio 15 min |
|---|---|---|---|---|---|---|
${['LONG','SHORT',null].map(lado=>{const a=filas.filter(f=>(f.lado??null)===lado),c=k=>a.filter(f=>f.primero===k).length;return `| ${lado??'SIN_DIRECCION'} | ${a.length} | ${c('TP')} | ${c('SL')} | ${c('')} | ${media(a,'fav',15)} | ${media(a,'con',15)} |`;}).join('\n')}

## Cada vez que se cumplió

| Lista | Hora NY | Entrada | SL | TP | Favor 1 | Contra 1 | Favor 5 | Contra 5 | Favor 15 | Contra 15 | Primero |
|---|---|---|---|---|---|---|---|---|---|---|---|
${filas.map(f => `| ${f.lista} | ${horaNY(f.t)} | ${n2(f.entrada)} | ${n2(f.sl)} | ${n2(f.tp)} | ${VENTANAS.map(v => `${n2(f.fav[v])} | ${n2(f.con[v])}`).join(' | ')} | ${f.primero || '—'} |`).join('\n')}

## Movimientos sin cobertura

Movimientos de más de 30 puntos en 5 minutos en los que ninguna lista se cumplió. La «regla propuesta» describe lo que medía el escáner en ese momento; es un borrador para ajustar y volver a medir aquí, no una recomendación.

| Día | Movimientos sin cobertura |
|---|---|
${archivos.map(a => `| ${path.basename(a)} | ${sin.filter(m => m.dia === path.basename(a)).length} |`).join('\n')}

| Día | Hora NY | Puntos | Qué medía el escáner | Regla propuesta |
|---|---|---|---|---|
${sin.map(m => `| ${m.dia} | ${horaNY(m.t)} | ${n2(m.pts)} | ${m.que || ''} | ${m.regla || '—'} |`).join('\n')}
`;
}
async function main() {
  if(process.argv.includes('--auditar-alertas')){const {mainAuditoria}=await import('./auditar-alertas.mjs');await mainAuditoria(process.argv.slice(2));return;}
  if (process.argv.includes('--comparar-ciclos') || process.argv.includes('--comparar-be')) { const { mainComparacion } = await import('./comparar-ciclos-cli.mjs'); await mainComparacion(process.argv.slice(2)); return; }
  const args = process.argv.slice(2), opt = n => args.includes(n) ? args[args.indexOf(n) + 1] : '', archivos = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
  if (!archivos.length) { console.error('Uso: node bridge/laboratorio.mjs <grabación.jsonl> [más.jsonl] [--simbolo MNQ] [--reglas reglas.json] [--salida archivo.md]'); process.exit(1); }
  const salida = path.resolve(opt('--salida') || 'C:\\datos-locales\\resultados-plantillas.md');
  if (!salidaExterna(salida)) { console.error('El informe lleva datos de CME: no se guarda dentro del repositorio. Usa C:\\datos-locales.'); process.exit(1); }
  const R = cargaReglas(), propio = opt('--reglas') ? JSON.parse(fs.readFileSync(opt('--reglas'), 'utf8')) : null, sym = opt('--simbolo') || 'MNQ', filas = [], sin = [];
  for (const a of archivos) { const S = labNuevo(R, propio ? propio.reglas : R.REG_PLANTILLAS, propio ? propio.cfg : R.REG_PLANTILLAS_CFG, sym);
    for await (const l of readline.createInterface({ input: fs.createReadStream(a) })) { if (!l) continue; let e; try { e = JSON.parse(l); } catch { continue; } labEvento(S, e); }
    filas.push(...S.filas); sin.push(...S.cob.movs.map(m => ({ ...m, dia: path.basename(a) }))); }
  fs.writeFileSync(salida, labInforme(filas, archivos, sym, sin));
  console.log(R.cobResumen({ hist: filas.map(f => ({ lista: f.lista, fin: f.primero })) }, { movs: sin }));
  console.log(`${filas.length} veces se cumplió alguna lista. Informe: ${salida}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) main();
