#!/usr/bin/env node
// Puente local de datos para NQ Academy. Sin dependencias: solo Node 18 o superior.
// Recibe operaciones, libro y velas de la fuente que tengas en tu equipo y se las pasa a la página por WebSocket.
// Escucha únicamente en 127.0.0.1: nada sale de tu máquina. No guarda ni pide usuarios, contraseñas o claves.
//
//   node bridge/puente.mjs --demo            datos de prueba (repite la última sesión guardada, no es el mercado)
//   tu_programa | node bridge/puente.mjs     tu programa escribe una línea JSON por evento en la salida estándar
//   node bridge/puente.mjs --sesiones x.json  repite en F10 las sesiones de tu archivo local (bridge/databento.mjs) en vez de las publicadas,
//                                            con el flujo real (flujo-AAAA-MM-DD.json) que haya en su misma carpeta
//   node bridge/puente.mjs --grabar C:\datos-locales\eventos   guarda en tu equipo cada operación y cada libro que llega (un archivo por día)
//   node bridge/puente.mjs --repetir eventos-AAAA-MM-DD.jsonl [--velocidad 4]   repite un día grabado evento a evento, en su orden y a su ritmo
//     [--desde 09:30] hora de Nueva York donde empieza (lo anterior se carga como historial); pausa y velocidad se controlan desde la página
//   POST http://127.0.0.1:8765/push          lo mismo, por HTTP (una línea JSON por evento)
//
// Eventos de entrada (símbolo: NQ, MNQ, ES o MES, cada uno por separado; hora en milisegundos):
//   {"type":"trade","symbol":"NQ","price":27100.25,"size":3,"side":"B","time":1796000000000}   side: B compra agresiva, A venta agresiva
//   {"type":"book","symbol":"NQ","bids":[[27100,12],[27099.75,30]],"asks":[[27100.25,9]]}
//   {"type":"bar","symbol":"NQ","t":1796000000000,"o":27090,"h":27105,"l":27088,"c":27100,"v":812}   vela de 1 minuto (para cargar historial)
import http from 'node:http';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { addFlow } from './flujo.mjs';
import { crearSupervision, fechaLocal } from './supervision.mjs';
export { avisoCorte, tocaRevisar } from './supervision.mjs';

const HOST = '127.0.0.1', MAX_BARS = 720, SYMBOLS = ['NQ', 'MNQ', 'ES', 'MES'];
const ORIGINS = new Set(['https://maikolv.github.io', 'http://localhost:4173', 'http://127.0.0.1:4173', 'chrome-extension://ekbooffidmfgjfkfigpajimbbckmkcff']); // la última es la extensión extension/ (su clave fija ese id)

// Un emisor conserva un único lote sin confirmar. Repetirlo tras perder la respuesta
// no duplica operaciones dentro de este arranque; no almacena cuerpos ni precios.
export function crearRecepcionLotes(ahora=Date.now) {
  const emisores=new Map(),estado={solicitudes:0,repeticiones:0,conflictos:0,eventos_aceptados:0,ultima_solicitud_ms:null,ultima_respuesta_ms:null,duracion_max_ms:0};
  return {estado,iniciar(){estado.solicitudes++;estado.ultima_solicitud_ms=ahora();return ahora();},procesar(id,body,ingest,inicio=ahora()){
    const terminar=(codigo,dato)=>{estado.ultima_respuesta_ms=ahora();estado.duracion_max_ms=Math.max(estado.duracion_max_ms,ahora()-inicio);return {codigo,dato};};
    let clave,numero,hash;
    if(id){const m=/^([a-f0-9]{32}):([1-9]\d{0,15})$/.exec(id);if(!m||!Number.isSafeInteger(+m[2]))return terminar(400,{error:'Lote inválido'});clave=m[1];numero=+m[2];hash=crypto.createHash('sha256').update(body).digest('hex');const previo=emisores.get(clave);
      if(previo&&numero<=previo.numero){if(numero===previo.numero&&hash!==previo.hash){estado.conflictos++;return terminar(409,{error:'Identidad de lote reutilizada con otro cuerpo'});}estado.repeticiones++;return terminar(200,{accepted:numero===previo.numero?previo.accepted:0,repetido:true});}}
    const accepted=body.split('\n').filter(l=>l.trim()).map(ingest).filter(Boolean).length;estado.eventos_aceptados+=accepted;
    if(clave){emisores.delete(clave);emisores.set(clave,{numero,hash,accepted});while(emisores.size>256)emisores.delete(emisores.keys().next().value);}
    return terminar(200,{accepted});
  }};
}

/* ---------- Estado y normalización (funciones puras, con prueba) ---------- */
export const newState = () => ({ bars: new Map(), book: new Map(), seq: new Map(), rechazos: {}, sinHora: 0 });
const num = x => (typeof x === 'number' || (typeof x === 'string' && x.trim() !== '')) && Number.isFinite(+x) ? +x : NaN;
const levels = a => (Array.isArray(a) ? a : []).map(l => [num(l?.[0]), num(l?.[1])]).filter(l => l[0] > 0 && l[1] >= 0).slice(0, 20);
// Valida un evento de entrada y lo devuelve limpio, o null si no sirve.
export function normalize(m) {
  if (!m || typeof m !== 'object') return null;
  const symbol = String(m.symbol || '').toUpperCase(); // MNQ y MES van aparte: su volumen y su delta no son los de NQ y ES
  if (!SYMBOLS.includes(symbol)) return null;
  // v2 (fase 4): el contrato exacto viaja con el evento, y cada operación dice cuándo llegó y si la fuente no traía hora.
  const k = String(m.contract || '').toUpperCase().replace(/[^A-Z0-9./]/g, '').slice(0, 24), contract = k ? { contract: k } : {};
  if (m.type === 'trade') { const price = num(m.price), size = num(m.size), recv = Date.now(), time = num(m.time ?? recv); return price > 0 && size > 0 && time > 0 && (m.side === 'B' || m.side === 'A') ? { type: 'trade', symbol, ...contract, price, size, side: m.side, time, recv, ...(m.time == null ? { sinHora: true } : {}) } : null; }
  if (m.type === 'book') { const bids = levels(m.bids), asks = levels(m.asks); return bids.length || asks.length ? { type: 'book', symbol, ...contract, bids, asks, ...(num(m.time) > 0 ? { time: num(m.time) } : {}), recv: Date.now() } : null; }
  if (m.type === 'bar') { const b = { type: 'bar', symbol, ...contract, t: Math.floor(num(m.t) / 60000) * 60000, o: num(m.o), h: num(m.h), l: num(m.l), c: num(m.c), v: num(m.v ?? 0) || 0 }; return b.t > 0 && [b.o, b.h, b.l, b.c].every(x => x > 0) && b.h >= b.l ? b : null; }
  return null;
}
// Por qué normalize descarta un evento: se cuenta por motivo en vez de perderlo en silencio.
export function motivo(m) {
  if (!m || typeof m !== 'object') return 'NO_ES_OBJETO';
  if (!SYMBOLS.includes(String(m.symbol || '').toUpperCase())) return 'SIMBOLO_NO_ADMITIDO';
  if (m.type === 'trade') return m.side !== 'B' && m.side !== 'A' ? 'LADO_NO_INFORMADO' : 'PRECIO_O_TAMANO_INVALIDO';
  return m.type === 'book' ? 'LIBRO_VACIO' : m.type === 'bar' ? 'VELA_INVALIDA' : 'TIPO_DESCONOCIDO';
}
// Valida, numera y cuenta: cada evento aceptado lleva `seq`, la secuencia que asigna ESTE puente por símbolo (no es la de CME).
export function track(state, m) {
  const e = normalize(m); if (!e) { const r = motivo(m); state.rechazos[r] = (state.rechazos[r] || 0) + 1; return null; }
  e.seq = (state.seq.get(e.symbol) || 0) + 1; state.seq.set(e.symbol, e.seq); if (e.sinHora) state.sinHora++; apply(state, e); return e;
}
// Aplica un evento ya normalizado al estado: las operaciones construyen la vela del minuto.
export function apply(state, e) {
  if (e.type === 'book') { state.book.set(e.symbol, e); return; }
  const bars = state.bars.get(e.symbol) || []; state.bars.set(e.symbol, bars);
  if (e.type === 'bar') { const i = bars.findIndex(b => b.t === e.t), b = { t: e.t, o: e.o, h: e.h, l: e.l, c: e.c, v: e.v }; if (i >= 0) bars[i] = b; else { bars.push(b); bars.sort((x, y) => x.t - y.t); } }
  else { const t = Math.floor(e.time / 60000) * 60000, last = bars[bars.length - 1];
    if (last && last.t === t) { last.h = Math.max(last.h, e.price); last.l = Math.min(last.l, e.price); last.c = e.price; last.v += e.size; }
    else if (!last || t > last.t) bars.push({ t, o: e.price, h: e.price, l: e.price, c: e.price, v: e.size }); }
  if (bars.length > MAX_BARS) bars.splice(0, bars.length - MAX_BARS);
}
// Repetición con reloj virtual: avanza al ritmo real × velocidad y se puede pausar. Nunca entrega un evento antes de su momento.
// Lo anterior a «desde» se carga de golpe como historial (es pasado respecto al punto de arranque). Las horas se trasladan a «ahora»
// en minutos enteros, así cada vela conserva su minuto original.
export const VELOCIDADES = [0.5, 1, 2, 4, 8, 16, 32];
export function crearRepeticion(lines, now, { desde = 0, velocidad = 1 } = {}) {
  const ev = lines.map(l => { try { return typeof l === 'string' ? JSON.parse(l) : l; } catch { return null; } }).filter(e => e && (e.type === 'trade' || e.type === 'book') && (e.recv ?? e.time) > 0);
  let prev = 0; const t = ev.map(e => (prev = Math.max(prev, e.recv ?? e.time))); // orden de llegada al puente; nada se adelanta al anterior
  const inicio = t.length ? Math.min(Math.max(desde || 0, t[0] + 300000), t.at(-1)) : 0, // al menos 5 minutos de historial: la página pide 5 velas para arrancar
    shift = Math.round((now - inicio) / 60000) * 60000;
  const out = e => { const { seq, recv, sinHora, ...rest } = e; return { ...rest, time: (sinHora ? recv : e.time ?? recv) + shift }; };
  let i = 0, v = inicio, pausa = false, vel = VELOCIDADES.includes(velocidad) ? velocidad : 1;
  const hasta = lim => { const r = []; while (i < ev.length && t[i] <= lim) r.push(out(ev[i++])); return r; };
  return {
    calentar: () => hasta(inicio - 1),
    avanzar(ms) { if (!pausa && i < ev.length) { v += ms * vel; if (t[i] - v > 120000) v = t[i] - 1000; } return hasta(v); }, // hueco de más de 2 min sin eventos (mercado cerrado o grabación cortada): se salta
    control(m) { if (m.accion === 'pausa') pausa = true; else if (m.accion === 'sigue') pausa = false; else if (m.accion === 'velocidad' && VELOCIDADES.includes(+m.valor)) vel = +m.valor; },
    estado: () => ({ type: 'repeticion', pausa, velocidad: vel, hora: Math.min(v, t.at(-1) || 0), desde: t[0] || 0, hasta: t.at(-1) || 0, fin: i >= ev.length, total: ev.length, hechos: i })
  };
}
// Hora de Nueva York «HH:MM» del día en que empieza la grabación, en milisegundos; 0 si no se entiende.
export function horaNY(hhmm, ref) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '')); if (!m || !ref) return 0;
  const d = new Date(ref).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), guess = Date.parse(d + 'T' + m[1].padStart(2, '0') + ':' + m[2] + ':00Z');
  const ny = Date.parse(new Date(guess).toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T') + 'Z');
  return guess + (guess - ny);
}
// Archivo de la página que corresponde a una ruta pedida, o null si la ruta intenta salir de la carpeta o no es de la página.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
export function staticFile(url) {
  let p; try { p = decodeURIComponent(String(url).split('?')[0]); } catch { return null; }
  if (p === '/') p = '/index.html';
  const publica = /^\/(index\.html|manifest\.webmanifest|(data|assets)\/[\w.-]+)$/.test(p) || /^\/audio\/[a-z0-9-]+\.m4a$/.test(p);
  const herramienta = /^\/herramientas\/riesgo\.(html|css|js)$/.test(p) || /^\/scripts\/(confluencia|indicadores|riesgo|clc|alertas|contratos|panel-clc|motor-alertas|reglas-alertas|despacho-alertas|registro-alertas|fuente-datos)\.mjs$/.test(p) || p === '/bridge/calendario.mjs' || p === '/assets/fonts/IBMPlexMono-Regular.woff2';
  if ((!publica && !herramienta) || p.includes('..') || !TYPES[path.extname(p)]) return null;
  return { file: path.join(ROOT, p), type: TYPES[path.extname(p)] };
}
// Trama de texto de WebSocket (servidor a cliente, sin máscara).
export function frame(text) {
  const p = Buffer.from(text), n = p.length, h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x81, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]);
  return Buffer.concat([h, p]);
}
// Lee las tramas completas de un búfer del cliente (siempre enmascaradas). Devuelve los mensajes y lo que sobra.
export function parseFrames(buf) {
  const out = [];
  while (buf.length >= 2) {
    const op = buf[0] & 15, masked = buf[1] & 128; let n = buf[1] & 127, off = 2;
    if (n === 126) { if (buf.length < 4) break; n = buf.readUInt16BE(2); off = 4; } else if (n === 127) { if (buf.length < 10) break; n = Number(buf.readBigUInt64BE(2)); off = 10; }
    if (!masked || n > 65536) return { out, rest: Buffer.alloc(0), bad: true };
    if (buf.length < off + 4 + n) break;
    const mask = buf.subarray(off, off + 4), data = Buffer.from(buf.subarray(off + 4, off + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
    out.push({ op, data }); buf = buf.subarray(off + 4 + n);
  }
  return { out, rest: buf };
}

/* ---------- Servidor ---------- */
const PAGES = 'https://maikolv.github.io/nq-academy/data/', FRESH = ['market.json', 'calendar.json', 'feed.json', 'news.json', 'streams.json', 'alerts.json', 'holidays.json', 'cot.json'];
// Añade a las sesiones propias las publicadas que sean posteriores a la última, y las de ES si faltan.
export function addLater(own, pub) {
  const last = own.sessions.reduce((a, s) => (s.date > a ? s.date : a), ''), more = (pub.sessions || []).filter(s => s.date > last); own.sessions.push(...more);
  if (!own.sessionsES && pub.sessionsES) own.sessionsES = pub.sessionsES; return more.length;
}
// Solo sonido, sin ventana: el usuario opera en ese horario y nada debe taparle la pantalla. El detalle queda en puente.log.
export function avisar() {
  if (process.platform !== 'win32') return Promise.resolve({ ok: false, detalle: 'requiere Windows' });
  return new Promise(resolve => {
    const hijo = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', '$ErrorActionPreference = "Stop"; [System.Media.SystemSounds]::Exclamation.Play(); Start-Sleep -Milliseconds 1000'], { stdio: 'ignore', windowsHide: true });
    hijo.once('error', e => resolve({ ok: false, detalle: e.message }));
    hijo.once('exit', codigo => resolve({ ok: codigo === 0, detalle: codigo === 0 ? 'audibilidad no verificada' : 'salida ' + codigo }));
  });
}
function main() {
  const args = process.argv.slice(2), demo = args.includes('--demo'), arg = n => args.includes(n) ? args[args.indexOf(n) + 1] || '' : '', grabar = arg('--grabar') && path.resolve(arg('--grabar')), repetir = arg('--repetir') && path.resolve(arg('--repetir')), own = args.includes('--sesiones') ? path.resolve(args[args.indexOf('--sesiones') + 1] || '') : '';
  let port = args.includes('--port') ? Number(arg('--port')) : 8765;
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Puerto inválido');
  if (own && !(fs.existsSync(own) && fs.statSync(own).isFile())) { console.error('No encuentro el archivo de --sesiones.'); process.exitCode = 1; return; }
  // Las sesiones propias se preparan una vez al arrancar: para ver datos nuevos se reinicia el puente.
  let mine = null; if (own) { try { const d = addFlow(JSON.parse(fs.readFileSync(own, 'utf8')), path.dirname(own), m => console.error(m)); mine = Buffer.from(JSON.stringify(d)); console.error(`${d.sessions.length} sesiones tuyas, ${d.sessions.filter(s => s.flow).length} con flujo real.`); } catch (e) { console.error('No pude leer el archivo de --sesiones: ' + e.message); process.exitCode = 1; return; } }
  // Mercado, calendario y noticias se toman de la página publicada (se actualiza sola); sin internet se sirve la copia de esta carpeta.
  const fresh = new Map(), pages = async f => { const c = fresh.get(f); if (c && Date.now() - c.at < 300000) return c.data; let data = c && c.data || null; try { const r = await fetch(PAGES + f, { signal: AbortSignal.timeout(4000) }); if (r.ok) { const t = await r.text(); JSON.parse(t); data = Buffer.from(t); } } catch { /* sin conexión */ } fresh.set(f, { at: Date.now(), data }); return data; };
  if (mine && !demo) pages('replay.json').then(b => { if (!b) return; const d = JSON.parse(mine), n = addLater(d, JSON.parse(b)); if (n) { mine = Buffer.from(JSON.stringify(d)); console.error(`Añadidas ${n} sesiones más recientes de la página publicada.`); } });
  if (repetir && !(fs.existsSync(repetir) && fs.statSync(repetir).isFile())) { console.error('No encuentro el archivo de --repetir.'); process.exitCode = 1; return; }
  if (grabar) fs.mkdirSync(grabar, { recursive: true });
  // shortcut: sin rotación ni límite de tamaño; un día de libro puede pesar cientos de MB, borra los archivos viejos a mano.
  let out = null, outDay = '', errorGrabacion=null; const rec = e => { if (!grabar || repetir || demo || e.type === 'bar') return; const day = fechaLocal(e.recv);
    if (day !== outDay) { if (out) out.end(); outDay = day; out = fs.createWriteStream(path.join(grabar, `eventos-${day}.jsonl`), { flags: 'a' }); out.on('error', err => {errorGrabacion={hora_ms:Date.now(),mensaje:err.message};console.error('No pude grabar: ' + err.message);}); out.write(JSON.stringify({ type: 'inicio', recv: Date.now() }) + '\n'); } // un solo flujo: las líneas quedan en el orden de llegada
    out.write(JSON.stringify(e) + '\n'); };
  const state = newState(), clients = new Set(), feed = {}; let count = 0, rep = null;
  const recepcion=crearRecepcionLotes(),retardo=monitorEventLoopDelay({resolution:20});retardo.enable();
  const supervision = Boolean(grabar && !repetir && !demo), iniciado = new Date().toISOString();
  // Los niveles son una lectura opcional: no se cargan durante el arranque ni
  // participan de la recepción/escritura. Una carga fallida solo afecta a su GET.
  let cargaNiveles=null;
  const obtenerNiveles=()=>cargaNiveles||(cargaNiveles=import('./niveles-sesion.mjs').then(m=>m.crearServicioNiveles({grabar})));
  const supervisor = crearSupervision({ grabar, activo: supervision, sonido: avisar });
  if (supervision) { void supervisor.pulso(); setInterval(() => { void supervisor.pulso(); }, 30000); }
  const send = (c, obj) => { try { c.sock.write(frame(JSON.stringify(obj))); } catch { clients.delete(c); } };
  const ingest = raw => { let m; try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return false; } const e = track(state, m); if (!e) return false;
    count++; if (e.type !== 'bar') {
      supervisor.recibido(e);
      const f = feed[e.symbol] || (feed[e.symbol] = { ultimo_tick_ms: null, latencia_ms: null, ultimo_evento_ms: null });
      f.ultimo_evento_ms = e.recv;
      // Solo lo recibido en cinta/libro identifica el activo; un historial no cambia el vencimiento vivo.
      const vencimiento = /^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(e.contract || '');
      f.contrato_vencimiento = vencimiento?.[1] === e.symbol ? e.contract : null;
      f.vencimiento_recibido_ms = f.contrato_vencimiento ? e.recv : null;
      if (e.type === 'trade') { f.ultimo_tick_ms = e.recv; f.latencia_ms = e.sinHora ? null : Math.max(0, e.recv - e.time); }
    } rec(e); if (e.type !== 'bar') for (const c of clients) if (c.symbol === e.symbol) send(c, e); return true; };

  const server = http.createServer((req, res) => {
    if(req.method==='GET'&&req.url==='/niveles-sesion'){
      const origen=req.headers.origin;if(origen&&!ORIGINS.has(origen)&&origen!==`http://${HOST}:${port}`){res.writeHead(403);return res.end();}
      const responder=(dato,codigo)=>{res.writeHead(codigo??(dato.estado==='CALCULANDO'?202:200),{'content-type':'application/json','cache-control':'no-store',...(origen?{'access-control-allow-origin':origen,vary:'Origin'}:{})});res.end(JSON.stringify({...dato,activos:Object.fromEntries(SYMBOLS.map(s=>[s,feed[s]?.contrato_vencimiento||null]))}));};
      if(!supervision){responder({estado:'INACTIVO',contratos:{}});return;}
      void obtenerNiveles().then(s=>responder(s.consultar())).catch(()=>{cargaNiveles=null;responder({estado:'ERROR',motivo:'No se pudo cargar el lector local de niveles',contratos:{}},503);});return;
    }
    if (req.url === '/diario-snapshot') {
      const origen = req.headers.origin || '', permitido = ORIGINS.has(origen) || origen === `http://${HOST}:${port}`;
      if (!supervision || !permitido) { res.writeHead(403); return res.end(); }
      const cors = { 'access-control-allow-origin': origen, vary: 'Origin' };
      if (req.method === 'OPTIONS') { res.writeHead(204, { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type' }); return res.end(); }
      if (req.method !== 'POST') { res.writeHead(405, cors); return res.end(); }
      const partes = []; let bytes = 0, excedido = false;
      req.on('data', b => { bytes += b.length; if (bytes > 1000000) { if (!excedido) { excedido = true; res.writeHead(413, cors); res.end(); } } else if (!excedido) partes.push(b); });
      req.on('end', async () => { if (excedido) return; try {
        const { guardarSnapshot } = await import('./diario-local.mjs');
        const resultado = await guardarSnapshot(path.dirname(grabar), JSON.parse(Buffer.concat(partes).toString('utf8')));
        res.writeHead(200, { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(resultado));
      } catch { res.writeHead(400, cors); res.end('Diario local no guardado'); } }); return;
    }
    if (req.url === '/alertas' && req.method === 'POST') {
      const origen = req.headers.origin || '', permitido = ORIGINS.has(origen) || origen === `http://${HOST}:${port}`;
      if (!supervision || !permitido) { res.writeHead(403); return res.end(); }
      let cuerpo = ''; req.on('data', b => { cuerpo += b; if (cuerpo.length > 16384) req.destroy(); });
      req.on('end', async () => { try {
        const p = JSON.parse(cuerpo); if (p.datos_sinteticos !== false) throw new Error('Las alertas de prueba no se graban como mercado');
        const { guardarAlerta } = await import('./alertas-locales.mjs'); await guardarAlerta(path.dirname(grabar), p);
        res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': origen, vary: 'Origin' }); res.end('{"registrada":true}');
      } catch { res.writeHead(400, { 'access-control-allow-origin': origen, vary: 'Origin' }); res.end('Alerta no registrada'); } }); return;
    }
    if (req.url === '/alertas' && req.method === 'OPTIONS') {
      const origen = req.headers.origin || '';
      if (!supervision || !(ORIGINS.has(origen) || origen === `http://${HOST}:${port}`)) { res.writeHead(403); return res.end(); }
      res.writeHead(204, { 'access-control-allow-origin': origen, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'Origin' }); return res.end();
    }
    if (req.method === 'POST' && req.url === '/push') { let body = '';
      if (req.headers.origin) { res.writeHead(403); res.end(); return; } // un navegador siempre manda Origin: así ninguna página web puede inyectar precios
      const llegada=recepcion.iniciar();
      req.on('data', d => { body += d; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => { const r=recepcion.procesar(req.headers['x-nqa-lote'],body,ingest,llegada);res.writeHead(r.codigo, { 'content-type': 'application/json' });res.end(JSON.stringify(r.dato)); }); return; }
    const sf = req.method === 'GET' && req.url !== '/estado' ? staticFile(req.url) : null; if (mine && sf && sf.file === path.join(ROOT, 'data', 'replay.json')) { res.writeHead(200, { 'content-type': sf.type, 'cache-control': 'no-store' }); return res.end(mine); }
    if(sf?.type==='audio/mp4')return fs.stat(sf.file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end();}const rango=req.headers.range,m=rango&&/^bytes=(\d*)-(\d*)$/.exec(rango);let desde=0,hasta=stat.size-1;
      if(rango){if(!m||!m[1]&&!m[2]){res.writeHead(416,{'content-range':`bytes */${stat.size}`});return res.end();}desde=m[1]?+m[1]:Math.max(0,stat.size- +m[2]);hasta=m[1]&&m[2]?Math.min(+m[2],hasta):hasta;if(desde>hasta||desde>=stat.size){res.writeHead(416,{'content-range':`bytes */${stat.size}`});return res.end();}}
      res.writeHead(rango?206:200,{'content-type':sf.type,'accept-ranges':'bytes','content-length':hasta-desde+1,...(rango?{'content-range':`bytes ${desde}-${hasta}/${stat.size}`}:{})});const flujo=fs.createReadStream(sf.file,{start:desde,end:hasta});flujo.on('error',()=>res.destroy());res.on('close',()=>flujo.destroy());flujo.pipe(res);
    });
    if (sf && !demo && FRESH.includes(path.relative(path.join(ROOT, 'data'), sf.file))) return pages(path.basename(sf.file)).then(b => { try { const d = b || fs.readFileSync(sf.file); res.writeHead(200, { 'content-type': sf.type, 'cache-control': 'no-store' }); res.end(d); } catch { res.writeHead(404); res.end(); } });
    if (sf) return fs.readFile(sf.file, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': sf.type, 'cache-control': 'no-store' }); res.end(data); });
    if (req.url !== '/estado') { res.writeHead(404); return res.end(); }
    if (req.headers.origin && !ORIGINS.has(req.headers.origin) && req.headers.origin !== `http://${HOST}:${port}`) { res.writeHead(403); return res.end(); }
    const cors = req.headers.origin ? { 'access-control-allow-origin': req.headers.origin, vary: 'Origin' } : {};
    const inicioLocal = new Date(iniciado).toLocaleString('es-MX', { hour12: false });
    if (String(req.headers.accept || '').includes('application/json')) {
      res.writeHead(200, { ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      const feedEstado = Object.fromEntries(Object.entries(feed).map(([symbol, f]) => { const corte = supervisor.estado.por_contrato[symbol].corte_activo; return [symbol, { ...f, corte_activo: corte, degradado: corte }]; }));
      return res.end(JSON.stringify({ inicio_local: inicioLocal, inicio_utc: iniciado, ahora_ms: Date.now(), eventos_recibidos: count, feed: feedEstado, supervision: supervisor.estado, corte_activo: supervisor.estado.corte_activo,transporte:{...recepcion.estado,retardo_max_event_loop_ms:Math.round(retardo.max/1e6)},grabacion:{pendiente_bytes:out?.writableLength||0,error:errorGrabacion} }));
    }
    res.writeHead(200, { ...cors, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    res.end(`Puente local de NQ Academy\nInicio (hora local): ${inicioLocal}\nInicio (UTC): ${iniciado}\n${supervisor.texto()}Eventos recibidos: ${count}\nPáginas conectadas: ${clients.size}\nVelas ${SYMBOLS.map(s => `${s}: ${(state.bars.get(s) || []).length}`).join(' · ')}\nOperaciones sin hora de la fuente: ${state.sinHora}\nRechazados: ${Object.entries(state.rechazos).map(([k, n]) => `${k} ${n}`).join(' · ') || 'ninguno'}\n`);
  });
  server.on('upgrade', (req, sock) => {
    const key = req.headers['sec-websocket-key'], origin = req.headers.origin || '';
    if (!key || !(ORIGINS.has(origin) || origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}`)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; } // solo la página de la academia puede leer el puente
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    const c = { sock, symbol: '' }; let buf = Buffer.alloc(0); clients.add(c);
    sock.on('data', d => { const r = parseFrames(Buffer.concat([buf, d])); buf = r.rest; if (r.bad) return sock.destroy();
      for (const f of r.out) { if (f.op === 8) return sock.end(Buffer.from([0x88, 0])); if (f.op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, f.data.length]), f.data.subarray(0, 125)])); continue; } if (f.op !== 1) continue;
        let m; try { m = JSON.parse(f.data.toString()); } catch { continue; }
        if (m.type === 'repeticion' && rep) { rep.control(m); const st = rep.estado(); for (const k of clients) if (k.symbol) send(k, { ...st, symbol: k.symbol }); continue; }
        if (m.type === 'subscribe' && SYMBOLS.includes(m.symbol)) { c.symbol = m.symbol; send(c, { type: 'history', symbol: c.symbol, source: demo || repetir ? 'demo' : 'local', bars: state.bars.get(c.symbol) || [] }); const k = state.book.get(c.symbol); if (k) send(c, k); } } });
    const bye = () => clients.delete(c); sock.on('close', bye); sock.on('error', bye);
  });
  server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${port} ya está en uso: seguramente el puente ya está abierto en otra pestaña. Ciérralo allí con Ctrl+C y vuelve a intentarlo.` : e.message); process.exit(1); });
  server.listen(port, HOST, () => { port = server.address().port; console.error(`Abre la página en http://${HOST}:${port}/#sim\nPuente escuchando en ws://${HOST}:${port}${demo ? ' · MODO DEMO: datos de prueba, no son el mercado' : ' · esperando eventos por la entrada estándar o por POST /push'}`); });

  if (!process.stdin.isTTY) readline.createInterface({ input: process.stdin }).on('line', ingest);
  if (demo) startDemo(ingest);
  // shortcut: carga el archivo entero en memoria; para días de más de ~500 MB habrá que leerlo por líneas.
  if (repetir) { const lines = fs.readFileSync(repetir, 'utf8').split('\n'), first = lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).find(x => x && x.recv);
    rep = crearRepeticion(lines, Date.now(), { desde: horaNY(arg('--desde'), first && first.recv), velocidad: +arg('--velocidad') || 1 });
    const pre = rep.calentar(); pre.forEach(ingest); const st0 = rep.estado();
    console.error(`REPETICIÓN de ${st0.total} eventos grabados: no es el mercado de ahora. ${pre.length} cargados como historial; la página controla pausa y velocidad.`);
    let last = Date.now(), fin = false; setInterval(() => { const n = Date.now(); rep.avanzar(n - last).forEach(ingest); last = n; const st = rep.estado(); if (st.fin && !fin) { fin = true; console.error('Repetición terminada.'); } }, 50);
    setInterval(() => { const st = rep.estado(); for (const c of clients) if (c.symbol) send(c, { ...st, symbol: c.symbol }); }, 1000); }
}
// Demo: repite la última sesión guardada como si pasara ahora, con operaciones y libro sintéticos. Sirve para probar la conexión.
function startDemo(ingest) {
  const R = JSON.parse(fs.readFileSync(new URL('../data/replay.json', import.meta.url), 'utf8'));
  for (const [symbol, list] of [['NQ', R.sessions], ['MNQ', R.sessions], ['ES', R.sessionsES], ['MES', R.sessionsES]]) {
    const bars = (list || []).at(-1)?.bars.map(s => s.split(',').map(Number)); if (!bars || bars.length < 60) continue;
    const now = Math.floor(Date.now() / 60000) * 60000, hist = bars.slice(0, 120), tick = 0.25;
    hist.forEach((b, i) => ingest({ type: 'bar', symbol, t: now - (hist.length - i) * 60000, o: b[1], h: b[2], l: b[3], c: b[4], v: b[5] }));
    let i = 120, step = 0, last = hist.at(-1)[4];
    setInterval(() => { const b = bars[i % bars.length], path = [b[1], b[2], b[3], b[4]], target = path[step % 4], price = Math.round((last + (target - last) * 0.5) / tick) * tick, side = price >= last ? 'B' : 'A';
      ingest({ type: 'trade', symbol, price, size: 1 + Math.floor(Math.random() * 5), side, time: Date.now() });
      ingest({ type: 'book', symbol, bids: [0, 1, 2, 3, 4].map(k => [price - (k + 1) * tick, 5 + Math.floor(Math.random() * 40)]), asks: [0, 1, 2, 3, 4].map(k => [price + (k + 1) * tick, 5 + Math.floor(Math.random() * 40)]) });
      last = price; if (++step % 8 === 0) i++; }, 500);
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) main();
