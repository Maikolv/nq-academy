#!/usr/bin/env node
// Fase 5: sesión RTH 09:30–16:00 America/New_York, sin huecos >60 s. Archivos por día México.
// Solo lee un archivo de tu equipo. No descarga ni compra nada.
//   node bridge/revisar-dia.mjs C:\\datos-locales\\eventos\\eventos-AAAA-MM-DD.jsonl [--simbolo MNQ]
import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sesionDia } from './calendario.mjs';

const CORTE = 60000;
// eventos: líneas ya leídas como objeto. ini y fin en milisegundos. El silencio antes del primer evento y después del último también cuenta como corte.
export function crearRevision(ini, fin, simbolo) {
  const r = { operaciones: 0, libros: 0, primero: null, ultimo: null, cortes: [] }; let p = ini, terminado = false;
  const corte = (a, b) => { if (b - a > CORTE) r.cortes.push({ desde: a, hasta: b, duracion_ms: b - a, minutos: Math.round((b - a) / 6000) / 10 }); };
  return { evento(e) {
    if (terminado) throw new Error('La revisión ya terminó.');
    if (!e || (e.type !== 'trade' && e.type !== 'book') || !(e.recv >= ini && e.recv < fin) || (simbolo && e.symbol !== simbolo)) return;
    if (e.type === 'trade') r.operaciones++; else r.libros++;
    if (r.primero == null) r.primero = e.recv; r.ultimo = Math.max(r.ultimo ?? ini, e.recv); corte(p, e.recv); p = Math.max(p, e.recv);
  }, resultado() {
    if (terminado) return r; terminado = true;
    corte(p, fin); r.completa = r.cortes.length === 0;
    r.duracion_grabada_ms = r.primero == null ? 0 : r.ultimo - r.primero;
    r.tiempo_cubierto_ms = fin - ini - r.cortes.reduce((s, c) => s + c.duracion_ms, 0);
    return r;
  } };
}
export function revisarDia(eventos, ini, fin, simbolo) {
  const lector = crearRevision(ini, fin, simbolo); for (const e of eventos) lector.evento(e); return lector.resultado();
}
export async function revisarArchivo(archivo, simbolo) {
  const v = ventana(archivo.split(/[\\/]/).pop()); if (!v) throw new Error('Día sin sesión o nombre de archivo inválido.');
  const lector = crearRevision(v[0], v[1], simbolo);
  for await (const l of readline.createInterface({ input: fs.createReadStream(archivo) })) { try { lector.evento(JSON.parse(l)); } catch { /* línea cortada: no se convierte en dato válido */ } }
  return lector.resultado();
}
// La configuración local de certificación manda sobre el selector primario del CLI.
// Así el supervisor ya cargado puede certificar cuatro contratos sin reiniciarse.
export function contratosRequeridos(archivo,defecto=['MNQ']){
 const f=path.join(path.dirname(path.dirname(path.resolve(archivo))),'fase5-config.json');
 if(!fs.existsSync(f))return defecto;
 const p=JSON.parse(fs.readFileSync(f,'utf8')),a=p.contratos;
 if(p.version!==1||!Array.isArray(a)||!a.length||a.some(s=>!['NQ','MNQ','ES','MES'].includes(s))||new Set(a).size!==a.length)throw Error('Configuración Fase 5 inválida; no se certifica el día');
 return a;
}
export async function revisarContratos(archivo,simbolos=contratosRequeridos(archivo)){
 const v=ventana(path.basename(archivo));if(!v||!simbolos.length||simbolos.some(s=>!['NQ','MNQ','ES','MES'].includes(s)))throw Error('Día o contratos inválidos');
 const lectores=Object.fromEntries(simbolos.map(s=>[s,crearRevision(v[0],v[1],s)]));
 for await(const l of readline.createInterface({input:fs.createReadStream(archivo)})){let e;try{e=JSON.parse(l);}catch{continue;}lectores[e?.symbol]?.evento(e);}
 const calendario=sesionDia(/\d{4}-\d{2}-\d{2}/.exec(path.basename(archivo))[0]),por_contrato=Object.fromEntries(Object.entries(lectores).map(([s,r])=>{const q=r.resultado();return [s,{...q,completa:q.completa&&calendario.calendario_validado}];}));
 return {completa:Object.values(por_contrato).every(r=>r.completa),por_contrato};
}
// El nombre es día México; los archivos originales 16/17-dic conservan nombre UTC.
export function ventana(nombre) {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(nombre); if (!m) return null;
  const dia = m[0], s = sesionDia(dia); if (!s || s.sin_sesion) return null;
  return [s.inicio_ms, s.cierre_ms];
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const f = process.argv[2], i = process.argv.indexOf('--simbolo'), sim = i > 0 ? process.argv[i + 1] : '', v = f && ventana(f.split(/[\\/]/).pop());
  if (!f || !fs.existsSync(f) || !v) { console.error('Uso: node bridge/revisar-dia.mjs <eventos-AAAA-MM-DD.jsonl> [--simbolo MNQ]'); process.exit(1); }
  const requeridos=contratosRequeridos(f,[sim||'MNQ']),revision=await revisarContratos(f,requeridos), h = t => t == null ? 'ninguno' : new Date(t).toLocaleTimeString('es', { hour12: false, timeZone: 'America/Mexico_City' });
  const calendario = sesionDia(/\d{4}-\d{2}-\d{2}/.exec(f.split(/[\\/]/).pop())[0]);
  console.log((revision.completa ? 'COMPLETA' : 'INCOMPLETA') + ': sesión de ' + h(v[0]) + ' a ' + h(v[1]) + ' America/Mexico_City · ' + requeridos.join(' / '));
  if (calendario.advertencia) console.log('Calendario: ' + calendario.advertencia + '; no certifica COMPLETA.');
  for(const [contrato,r]of Object.entries(revision.por_contrato)){
  console.log('\n'+contrato+' · '+(r.completa?'COMPLETA':'INCOMPLETA'));
  console.log('Operaciones: ' + r.operaciones + ' · Libros: ' + r.libros + ' · Primer evento: ' + h(r.primero) + ' · Último: ' + h(r.ultimo));
  console.log('Duración entre primer y último evento: ' + (r.duracion_grabada_ms / 60000).toFixed(2) + ' min · Tiempo cubierto sin huecos >60 s: ' + (r.tiempo_cubierto_ms / 60000).toFixed(2) + ' min');
  console.log(r.cortes.length ? 'Cortes de más de 60 s:\n' + r.cortes.map(c => '  ' + h(c.desde) + ' a ' + h(c.hasta) + ' (' + c.minutos + ' min)').join('\n') : 'Sin cortes de más de 60 s.');
  }
  process.exitCode = revision.completa ? 0 : 2;
}
