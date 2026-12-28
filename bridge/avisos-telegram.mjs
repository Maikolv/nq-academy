// Vigila el puente local y avisa por Telegram de posibles entradas y de fallos. Solo lee y avisa: no conoce cuentas ni órdenes.
// El token y el chat se leen de las variables de entorno del usuario; nunca se escriben ni se muestran.
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { partesZona, sesionDia } from './calendario.mjs'; import { crearPaper, estadistica, lecturaSombra } from './paper.mjs';
import { errorAjustesAvisos } from './ajustes-avisos.mjs'; import { avisoContrato } from './contrato.mjs'; import { NIVELES, claro, crearCruces, crearPulso, crearSesion, filasWidgets, nivelesPanel, textoCierre, textoCruce, noticiaClara, quien, textoTablero, recorrido, textoRecorrido } from './tablero.mjs'; import { filasMacro, leerDias, leerMacro, rangoDia } from './mercado.mjs';
const MIN = 60000, PUENTE = '127.0.0.1:8765', DATOS = 'C:/datos-locales', PUBLICADO = 'https://maikolv.github.io/nq-academy/data/', CALENDARIO = PUBLICADO + 'calendar.json';
const espera = ms => new Promise(r => setTimeout(r, ms)), tick = v => Math.round(v * 4) / 4, n2 = v => v.toFixed(2);

// AbortSignal.timeout no bastó: una petición quedó abierta más de cinco minutos (27-dic). Este reloj siempre suelta la espera.
const limite = (p, ms, v = null) => new Promise(ok => { const h = setTimeout(ok, ms, v), fin = x => { clearTimeout(h); ok(x); }; p.then(fin, () => fin(v)); });

export const enviarTelegram = async (texto, op) => !!await telegram('sendMessage', { text: texto }, op);
// Devuelve el resultado de Telegram, false si lo rechazó o null si no hubo respuesta.
export async function telegram(metodo, cuerpo, { env = process.env, pedir = fetch, intentos = 3, pausa = espera, tope = 12000 } = {}) {
  const token = env.FUTUROSLAB_TELEGRAM_TOKEN, chat = env.FUTUROSLAB_TELEGRAM_CHAT; if (!token || !chat) return null;
  for (let i = 1; i <= intentos; i++) { if (i > 1) await pausa(2000 * i);
  try { const x = await limite((async () => { const r = await pedir(`https://api.telegram.org/bot${token}/${metodo}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, ...cuerpo }), signal: AbortSignal.timeout(10000) }); if (r.ok) return (await r.json?.().catch(() => null))?.result ?? true; if (r.status >= 400 && r.status < 500 && r.status !== 429) return false; return null; })(), tope); if (x !== null) return x; }
  catch { /* se reintenta */ } } return null; // el error de red incluye la dirección con el token: no se registra
}

// Lee el aviso por la salida de audio predeterminada de Windows (el Echo, si está emparejado por Bluetooth). El texto viaja en una variable, nunca dentro de la orden.
export function textoVoz(t) { return t.replace(/\n\nNiveles del MNQ:[\s\S]*$/, '').replace(/Sin validar[\s\S]*$/, 'Revísala tú.').replace(/[^\p{L}\p{N}\s.,:;$%()¿?¡!/-]/gu, '').replace(/·/g, ',').replace(/\bSL\b/g, 'estop').replace(/\bTP\b/g, 'objetivo').replace(/\$(\d+)/g, '$1 dólares').replace(/\.00\b/g, '').replace(/\s+/g, ' ').trim(); }
export function hablar(t, { lanzar = spawn } = {}) {
  const orden = "Add-Type -AssemblyName System.Speech;$v=New-Object System.Speech.Synthesis.SpeechSynthesizer;$e=$v.GetInstalledVoices()|Where-Object{$_.Enabled -and $_.VoiceInfo.Culture.Name -like 'es-*'}|Sort-Object{$_.VoiceInfo.Culture.Name -ne 'es-MX'}|Select-Object -First 1;if($e){$v.SelectVoice($e.VoiceInfo.Name)};$p=New-Object System.Speech.Synthesis.PromptBuilder;$p.AppendBreak([TimeSpan]::FromSeconds(1.5));$p.AppendText($env:NQA_VOZ);$v.Speak($p)";
  return new Promise(ok => { const p = lanzar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', orden], { windowsHide: true, stdio: 'ignore', timeout: 60000, env: { ...process.env, NQA_VOZ: textoVoz(t) } }); p.on('error', () => ok(false)); p.on('exit', c => ok(c === 0)); });
}

// Sin huecos: Asia 17:50–02:30, Londres 02:30–09:00 y Nueva York 09:00–16:00, hora de Nueva York, en días con sesión.
export function enVentana(t) {
  const p = partesZona(t, 'America/New_York'), m = +p.hour * 60 + +p.minute, dia = d => new Date(Date.UTC(+p.year, +p.month - 1, +p.day + d)).toISOString().slice(0, 10), abre = d => { const s = sesionDia(d); return s?.calendario_validado && !s.sin_sesion ? s : null; };
  const hoy = abre(dia(0)); if (hoy && m >= 540 && t < hoy.cierre_ms) return { nombre: 'Nueva York', apertura: hoy.inicio_ms };
  if (hoy && m >= 150 && m < 540) return { nombre: 'Londres', apertura: t - (m - 180) * MIN - t % MIN }; if (hoy && m < 150) return { nombre: 'Asia', apertura: t - (m + 360) * MIN - t % MIN };
  return m >= 1070 && abre(dia(1)) ? { nombre: 'Asia', apertura: t - (m - 1080) * MIN - t % MIN } : null;
}

export function siguienteSesion({ nombre, apertura }) {
  if (nombre === 'Asia') return { nombre: 'Londres', t: apertura + 9 * 60 * MIN }; if (nombre === 'Londres') return { nombre: 'Nueva York', t: apertura + 6.5 * 60 * MIN };
  for (let d = 0; d < 7; d++) { const t = apertura + (8.5 + 24 * d) * 60 * MIN; if (enVentana(t)?.nombre === 'Asia') return { nombre: 'Asia', t }; } return null;
}

// Velas de un minuto con delta y tres lecturas de las lecciones. shortcut: umbrales de partida sin calibrar; revisarlos con la fase 8.
export function crearDetector() {
  let velas = [], niveles = [], act = null, pv = 0, vol = 0; const roturas = new Map(), dados = new Map();
  const evaluar = () => {
    const sal = [], b = velas.at(-1), p = velas.at(-2), prev = velas.slice(-23, -3); if (prev.length < 10) return sal;
    const media = prev.reduce((s, v) => s + v.v, 0) / prev.length, w = velas.slice(-3), antes = velas.at(-4);
    for (const N of niveles) for (const d of [1, -1]) { // d=1: largo; todo se mira «a favor de d»
      const L = N.precio, x = v => d * (v - L), malo = v => d === 1 ? v.l : v.h, bueno = v => d === 1 ? v.h : v.l, k = N.nombre + d; let s = null, extremo = null;
      const lejos = Math.min(...w.map(v => x(malo(v))));
      if (x(antes.c) > 0 && lejos <= -1 && lejos >= -30 && x(b.c) >= 1 && w.some(v => x(malo(v)) < 0 && v.v >= 1.5 * media && -d * v.delta >= .25 * v.v)) { s = 'Stop run y reclaim'; extremo = L + d * lejos; }
      else if (x(malo(p)) <= 3 && x(malo(p)) >= -1 && x(p.c) > 0 && p.v >= 2 * media && -d * p.delta >= .25 * p.v && d * b.delta > 0 && d * (b.c - p.c) > 0 && x(malo(b)) >= -1) { s = 'Absorción en un nivel'; extremo = malo(p); }
      if (x(p.c) <= 0 && x(b.c) >= 3 && b.v >= 1.5 * media) roturas.set(k, { t: b.t, max: x(bueno(b)) });
      else if (roturas.has(k)) {
        const r = roturas.get(k); if (x(b.c) < 0 || b.t - r.t > 30 * MIN) roturas.delete(k);
        else if (r.max >= 10 && x(malo(b)) <= 3 && x(b.c) >= 1) { s ??= 'Ruptura y retesteo'; extremo ??= malo(b); roturas.delete(k); }
        else r.max = Math.max(r.max, x(bueno(b)));
      }
      if (!s || b.t - (dados.get(k) ?? -Infinity) < 30 * MIN) continue; dados.set(k, b.t);
      sal.push({ setup: s, dir: d, nivel: N.nombre, parcial: N.parcial, precioNivel: L, precio: b.c, extremo, t: b.t + MIN });
    }
    const regimen = sal.length ? clasificar(velas, niveles) : null; return sal.slice(0, 1).map(a => ({ ...a, regimen })); // niveles juntos dan la misma lectura: un solo aviso
  };
  return {
    regimen() { return clasificar(velas, niveles); },
    niveles(l) { niveles = l.filter(n => NIVELES.test(n.nombre)); },
    operacion(e) {
      const t = Math.floor((e.time ?? e.recv) / MIN) * MIN; let sal = []; if (!(e.price > 0 && e.size > 0) || act && t < act.t) return sal;
      pv += e.price * e.size; vol += e.size;
      if (act && t > act.t) { velas.push({ ...act, vwap: pv / vol }); if (t - act.t > 10 * MIN) { velas = []; pv = vol = 0; } velas = velas.slice(-150); sal = evaluar(); act = null; }
      act ??= { t, h: e.price, l: e.price, v: 0, delta: 0 }; act.h = Math.max(act.h, e.price); act.l = Math.min(act.l, e.price); act.c = e.price; act.v += e.size; act.delta += e.side === 'B' ? e.size : e.side === 'A' ? -e.size : 0; return sal;
    },
  };
}

// Régimen con velas de un minuto. Gana la primera condición que se cumple. Sin validar: los umbrales se revisan con la fase 8.
export function clasificar(velas, niveles, { Volatil = 2, Cruces = 3 } = {}) {
  const c5 = []; for (const v of velas) { const t = Math.floor(v.t / (5 * MIN)), u = c5.at(-1); if (u?.t === t) { u.h = Math.max(u.h, v.h); u.l = Math.min(u.l, v.l); u.c = v.c; u.vwap = v.vwap; u.n++; } else c5.push({ t, h: v.h, l: v.l, c: v.c, vwap: v.vwap, n: 1 }); }
  const u5 = velas.slice(-5), previas = c5.slice(0, -1).filter(v => v.n >= 4).slice(-12); if (previas.length < 4 || u5.length < 5) return 'SIN CLASIFICAR';
  const rangos = previas.map(v => v.h - v.l).sort((a, b) => a - b), mediana = rangos[rangos.length >> 1], ahora5 = Math.max(...u5.map(v => v.h)) - Math.min(...u5.map(v => v.l));
  if (ahora5 > Volatil * mediana) return 'NO OPERAR';
  const n = k => niveles.find(x => x.nombre === k)?.precio, [a, b] = c5.filter(v => v.n >= 4).slice(-2), delta = velas.slice(-10).reduce((s, v) => s + v.delta, 0);
  for (const [alto, bajo] of [['PDH', 'PDL'], ['Asia High', 'Asia Low'], ['Londres High', 'Londres Low']]) { const H = n(alto), L = n(bajo);
    if (H && a.c > H && b.c > H && b.c > b.vwap && delta > 0) return 'TENDENCIA ALCISTA';
    if (L && a.c < L && b.c < L && b.c < b.vwap && delta < 0) return 'TENDENCIA BAJISTA'; }
  const hora = velas.slice(-60); let cruces = 0; for (let i = 1; i < hora.length; i++) if ((hora[i].c > hora[i].vwap) !== (hora[i - 1].c > hora[i - 1].vwap)) cruces++;
  const c = velas.at(-1).c; return n('PDH') && n('PDL') && c < n('PDH') && c > n('PDL') && cruces >= Cruces ? 'RANGO' : 'SIN CLASIFICAR';
}

// Motivo por el que una lectura NO se avisa, o null si pasa todos los filtros.
export function motivoDescarte(a, { edad = 0, sinCorte = Infinity, eventos = [] } = {}) {
  if (edad > 5000) return 'dato atrasado'; if (sinCorte < 5 * MIN) return 'corte de datos reciente';
  if (!eventos) return 'calendario sin cargar'; if (noticiaCerca(eventos, a.t)) return 'noticia cerca';
  if (a.parcial) return 'nivel parcial'; if (a.regimen === 'NO OPERAR') return 'volatilidad fuera de lo normal';
  const permitido = a.setup === 'Ruptura y retesteo' ? a.regimen === (a.dir === 1 ? 'TENDENCIA ALCISTA' : 'TENDENCIA BAJISTA') : a.regimen === 'RANGO'; if (!permitido) return 'régimen no adecuado: ' + (a.regimen || 'SIN CLASIFICAR').toLowerCase();
  return null;
}

// Resolver todas las compuertas antes de etiquetar el experimento contrafactual.
// reservarAviso comprueba e incrementa el cupo sin esperas: dos lecturas concurrentes no comparten plaza.
export async function motivoFinalLectura(a, { contexto, pausado, revisarPerdidas, reservarAviso }) {
  const previo = motivoDescarte(a, contexto); if (previo) return previo;
  if (pausado() || await revisarPerdidas()) return 'pausa por 2 pérdidas seguidas';
  return reservarAviso() ? null : 'límite de avisos';
}

export async function calendarioParaAvisos(recibir) {
  try {
    const r = await recibir();
    if (!Array.isArray(r?.events) || r.events.some(e => !e || typeof e.d !== 'string' || !Number.isFinite(Date.parse(e.d)))) return null;
    return r.events;
  } catch { return null; } // Un refresco fallido invalida la copia anterior, no autoriza avisos sin calendario.
}

// Dos pérdidas seguidas en una misma cuenta, en orden de cierre. Con dos cuentas a la vez, la misma operación no cuenta doble.
// Scratch: un resultado de ese tamaño o menor (una comisión suelta, una salida en cero) no suma ni rompe la racha.
export function dosPerdidas(ops, scratch = 0) {
  const cuentas = new Map(); for (const o of ops) { if (!Number.isFinite(o.neto) || Math.abs(o.neto) <= scratch) continue; const l = cuentas.get(o.cuenta) || []; l.push(o); cuentas.set(o.cuenta, l); }
  return [...cuentas.values()].some(l => l.sort((a, b) => a.cierre - b.cierre).some((o, i) => i && o.neto < 0 && l[i - 1].neto < 0));
}

// Mismos números que el panel de ATAS (bridge/atas/Orden.cs), con la entrada en el precio actual y además el deslizamiento.
export function textoEntrada(a, ajustes = {}, niveles = []) {
  const error = errorAjustesAvisos(ajustes); if (error) return 'AVISO OMITIDO: ' + error + '. Revisa la configuración; no se calculó una propuesta.';
  if (!a || ![a.precio, a.precioNivel, a.t].every(Number.isFinite) || a.precio <= 0 || a.precioNivel <= 0 || ![1, -1].includes(a.dir) || !Number.isFinite(new Date(a.t).getTime())) return 'AVISO OMITIDO: lectura numérica inválida; no se calculó una propuesta.';
  const { StopPts = 20, R = 2, Riesgo = 100, Costo: comision = 2, Max = 3, LimiteDia = 200, DeslizTicks = 1, MinR = 1.5 } = ajustes;
  const Costo = comision + DeslizTicks * 2 * 0.5, uno = StopPts * 2 + Costo, n = Math.min(Max, Math.floor(Math.min(Riesgo, LimiteDia) / uno)), sl = tick(a.precio - a.dir * StopPts), tp = tick(a.precio + a.dir * StopPts * R);
  if (![sl, tp].every(Number.isFinite) || a.dir * (a.precio - sl) <= 0 || a.dir * (tp - a.precio) <= 0) return 'AVISO OMITIDO: stop u objetivo no representable al tick; no se calculó una propuesta.';
  const hora = new Date(a.t).toLocaleTimeString('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false });
  const estorbo = niveles.filter(v => NIVELES.test(v.nombre) && a.dir * (v.precio - a.precio) > 1 && a.dir * (v.precio - a.precio) < StopPts * MinR).sort((x, y) => a.dir * (x.precio - y.precio))[0];
  const N = claro(a.nivel) + ' ' + n2(a.precioNivel), largo = a.dir === 1, paso = { 'Stop run y reclaim': largo ? `Bajó de ${N}, hizo saltar los stops y volvió a subir.` : `Subió de ${N}, hizo saltar los stops y volvió a bajar.`, 'Absorción en un nivel': largo ? `Vendieron mucho en ${N} y el precio no bajó.` : `Compraron mucho en ${N} y el precio no subió.`, 'Ruptura y retesteo': largo ? `Superó ${N}, regresó a probarlo y aguantó.` : `Perdió ${N}, regresó a probarlo y no pudo volver.` }[a.setup] || `${a.setup} en ${N}`;
  return [`${largo ? '🟢 POSIBLE COMPRA (largo)' : '🔴 POSIBLE VENTA (corto)'} · MNQ · ${hora}`, `Qué pasó: ${paso}`, ...(a.compra == null ? [] : [`Ahora ${quien(a.compra)} (${a.compra}% compras)`]),
    ...(n > 0 ? [`Precio: ${n2(a.precio)}`, `Stop: ${n2(sl)} · pierdes $${Math.round(n * uno)}`, `Objetivo: ${n2(tp)} · ganas $${Math.round(n * (StopPts * R * 2 - Costo))}`, `Contratos: ${n} MNQ, con costos incluidos`] : [`Precio ${n2(a.precio)} · no cabe ni un contrato en tu riesgo`]),
    ...(Math.abs(a.precio - a.extremo) >= StopPts ? [`Ojo: el extremo está a ${n2(Math.abs(a.precio - a.extremo))} puntos, más que tu stop`] : []), ...(estorbo ? [`Ojo: ${claro(estorbo.nombre)} ${n2(estorbo.precio)} queda antes de ${MinR} veces tu riesgo`] : []),
    `Estrategia: ${claro(a.setup)}${a.regimen ? `, porque el mercado está ${a.regimen === 'RANGO' ? 'de lado' : 'en tendencia'}` : ''}`, 'Datos: ATAS con Lucid (Rithmic), en vivo', 'Sin validar. Revísala tú: no se envió ninguna orden.'].join('\n');
}

export function textoNiveles(lista) { const v = lista.filter(n => NIVELES.test(n.nombre)).sort((a, b) => b.precio - a.precio); return v.length ? '\n\nNiveles del MNQ:\n' + v.map(n => `${claro(n.nombre)} ${n2(n.precio)}${n.parcial ? ' (parcial)' : ''}`).join('\n') : ''; }
function discoBajo(raiz = 'C:/') { try { const d = fs.statfsSync(raiz), gb = d.bavail * d.bsize / 2 ** 30; return gb < 15 ? `\n\n⚠️ Quedan ${Math.floor(gb)} GB en el disco: la grabación puede pararse.` : ''; } catch { return ''; } }

export function noticiaCerca(eventos, t, antes = 10, despues = 5) { return (eventos || []).find(e => { const d = Date.parse(e.d) - t; return d <= antes * MIN && d >= -despues * MIN; }) || null; }

// shortcut: el diario estaba vacío al escribir esto; si ATAS nombra los campos de otra forma se avisa, no se adivina.
export function leerDiario(r) {
  if (!Array.isArray(r?.items)) throw Error('Diario sin lista');
  return r.items.map(o => { const k = Object.fromEntries(Object.entries(o).map(([n, v]) => [n.toLowerCase(), v])), bruto = [k.netpnl, k.pnl, k.pnlmoney, k.moneypnl, k.profit].find(v => v != null), neto = Number(typeof bruto === 'object' ? bruto.money ?? bruto.value ?? bruto.amount : bruto), cierre = Date.parse(k.closetime ?? k.closetimeutc);
    if (!Number.isFinite(neto) || bruto === '' || !Number.isFinite(cierre)) throw Error('Diario con otra forma'); return { cuenta: String(k.accountid ?? k.account?.id ?? ''), neto, cierre }; });
}
// El diario de ATAS solo tiene lo operado dentro de ATAS. El saldo de la cuenta cambia se opere donde se opere: cada cambio entre dos momentos sin posición es una operación cerrada.
// shortcut: dos operaciones completas entre dos lecturas cuentan como una, y un retiro contaría como pérdida; pasar a ejecuciones si Rithmic las entrega.
export function resultadosPorSaldo(previo, cuentas, posiciones, t, desde) {
  if (!Array.isArray(cuentas) || !cuentas.length || !Array.isArray(posiciones)) throw Error('Sin cuentas conectadas');
  const e = previo?.desde === desde ? structuredClone(previo) : { desde, saldos: {}, ops: [] };
  for (const c of cuentas) {
    if (![c.balance, c.closedPnL].every(Number.isFinite) || !(c.balance > 0)) throw Error('Cuenta sin saldo'); if (posiciones.some(p => p.accountId === c.accountId && +(p.volume ?? 1) !== 0)) continue;
    const k = crypto.createHash('sha256').update(String(c.accountId)).digest('hex').slice(0, 12), a = e.saldos[k] ?? { saldo: c.balance - c.closedPnL, cerrado: 0 }, neto = Math.round((c.balance - a.saldo || c.closedPnL - a.cerrado) * 100) / 100; // si el saldo tarda, vale lo cerrado
    if (neto) e.ops.push({ cuenta: k, neto, cierre: t }); e.saldos[k] = { saldo: c.balance, cerrado: c.closedPnL };
  }
  return e;
}
// Solo lectura. El archivo es local y no guarda el número de cuenta.
let linea = null;
async function operacionesAtas(desde, scratch) {
  linea ??= (await import('./abrir-sesion.mjs')).lineaAtas(); const f = path.join(DATOS, 'resultados.json'); let previo = null; try { previo = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* primera lectura del día */ }
  const [diario, c, p] = await linea.leer(async usar => [await usar('journal_get_trades', { from: new Date(desde).toISOString(), limit: 200 }), await usar('accounts_list'), await usar('positions_list')]);
  const e = resultadosPorSaldo(previo, c.items, p.items, Date.now(), desde); fs.writeFileSync(f, JSON.stringify(e)); const propias = leerDiario(diario); return dosPerdidas(propias, scratch) ? propias : e.ops;
}

// Lectura que no pasó por el tipo de mercado: se cuenta aparte, sin precios de orden, para que nadie la confunda con una entrada.
export function textoObservacion(a, motivo) { return `👀 EN OBSERVACIÓN, no es entrada · MNQ ${n2(a.precio)}\n${a.dir === 1 ? 'Podría subir' : 'Podría bajar'}: ${claro(a.setup).toLowerCase()} en ${claro(a.nivel)} ${n2(a.precioNivel)}\nNo cumple: ${motivo.startsWith('volatilidad') ? 'se mueve demasiado' : 'el mercado no acompaña'}. Míralo, sin prisa.`; }
const contextoPublicado = async () => { const j = async f => { try { const r = await fetch(PUBLICADO + f, { signal: AbortSignal.timeout(10000) }); return r.ok ? await r.json() : null; } catch { return null; } }, [m, cot, fed, dias] = await Promise.all([leerMacro(), j('cot.json'), j('news.json'), leerDias().catch(() => null)]); return { m, cot, fed, dias }; };

export async function vigilar({ ahora = Date.now, enviar = enviarTelegram, voz = hablar, operaciones = operacionesAtas, max = 8, puente = PUENTE, datos = DATOS, paso = 15000, espera: tope = 60000, tg = enviar === enviarTelegram ? telegram : async () => null, contexto = enviar === enviarTelegram ? contextoPublicado : async () => null, calendario = async () => (await fetch(CALENDARIO, { signal: AbortSignal.timeout(10000) })).json() } = {}) {
  for (let i = 0; !enVentana(ahora()); i++) { if (i >= 70) return 'fuera de horario'; await espera(MIN); }
  for (const [f, pon] of [[tg, x => { tg = x; }], [enviar, x => { enviar = x; }], [calendario, x => { calendario = x; }], [contexto, x => { contexto = x; }], [voz, x => { voz = x; }]]) pon((...a) => limite(f(...a), tope));
  const inicio = ahora(), sesion = enVentana(inicio), det = crearDetector(), dichos = new Set(), json = (r, h) => limite(fetch(`http://${puente}${r}`, { headers: h, signal: AbortSignal.timeout(10000) }).then(x => x.json()), 12000);
  const log = t => fs.appendFileSync(path.join(datos, 'telegram.log'), `${new Date().toISOString()} ${t.replaceAll('\n', ' | ')}\n`), decir = async (t, fijar = 0) => { if (conVoz && (h => h >= 8 && h < 23)(+partesZona(ahora(), 'America/Mexico_City').hour)) cola = cola.then(() => voz(t)).then(x => { if (!x) log('SIN VOZ'); }); const m = fijar ? await tg('sendMessage', { text: t }) : null, ok = !!m || await enviar(t); if (m?.message_id) { await tg('pinChatMessage', { message_id: m.message_id, disable_notification: true }, { intentos: 1 }); fijados.push({ id: m.message_id, hasta: ahora() + fijar }); recordar(); } log(`${ok ? 'ENVIADO' : 'NO ENVIADO'} ${t}`); return ok; };
  let conVoz = false, cola = Promise.resolve(), ajustes = {}, eventos = null, lista = [], ultimo = 0, hueco = -Infinity, cortado = false, ws = null, enviados = 0, limiteAnunciado = false; const descartes = {}, mudos = new Set(); try { const c = JSON.parse(fs.readFileSync(path.join(datos, 'sesion.json'), 'utf8').replace(/^\uFEFF/, '')); ajustes = { ...c.panel, ...c.avisos }; conVoz = c.voz === true; } catch { /* valores de partida */ }
  const errorDeAjustes = errorAjustesAvisos(ajustes);
  if (errorDeAjustes) log('AVISOS Y PAPER OMITIDOS: ' + errorDeAjustes);
  const paper = errorDeAjustes ? null : crearPaper({ reglas: ajustes, guardar: o => { try { fs.appendFileSync(path.join(datos, 'paper.jsonl'), JSON.stringify(o) + '\n'); } catch { log('PAPER no guardado'); } } });
  const scratch = ajustes.Scratch >= 0 && Number.isFinite(ajustes.Scratch) ? ajustes.Scratch : 2; // USD; por defecto, el costo de ida y vuelta de un MNQ
  const sombra = (a, e, motivo, entregado) => { try { fs.appendFileSync(path.join(datos, 'sombra.jsonl'), JSON.stringify(lecturaSombra(a, { precio: e.price, t: e.time ?? e.recv, contrato: e.contract ?? null, motivo, entregado })) + '\n'); } catch { log('SOMBRA no guardada'); } };
  // Un solo mensaje que se va editando, sin sonido. Al reiniciar en la misma sesión se sigue usando el mismo.
  const pulso = crearPulso(), extras = new Map(), archivoTablero = path.join(datos, 'tablero.json'), clave = sesion.nombre + sesion.apertura; let precio = null, tablero = null, ultimoTexto = '', fijados = [], viejo = null, entrada = null, cruce = null, giro = null, ctx = null, observadas = 0; try { const x = JSON.parse(fs.readFileSync(archivoTablero, 'utf8')); fijados = x.fijados || []; if (x.clave === clave) tablero = x.id; else viejo = x.id; } catch { /* primer tablero */ }
  const recordar = () => { try { fs.writeFileSync(archivoTablero, JSON.stringify({ clave, id: tablero ?? viejo, fijados })); } catch { /* al reiniciar habrá otro */ } }, siguiente = siguienteSesion(sesion), rango = crearSesion(sesion.apertura), cruza = crearCruces();
  const soltar = async (t, todo) => { for (const f of fijados.filter(x => todo || t > x.hasta)) await tg('unpinChatMessage', { message_id: f.id }, { intentos: 1 }); const n = fijados.length; fijados = todo ? [] : fijados.filter(x => t <= x.hasta); if (n !== fijados.length) recordar(); };
  const estado = t => { let opciones = null; try { opciones = JSON.parse(fs.readFileSync(path.join(datos, 'opciones.json'), 'utf8')); } catch { /* sin opciones */ }
    return { t, precio, niveles: lista, pulso, rango: rango.leer(), regimen: det.regimen(), entrada, opciones, eventos, pausa, ajustes, dia: rangoDia(ctx?.dias, desde), macro: ctx ? filasMacro(ctx.m, t, precio, ctx.cot, ctx.fed) : [] }; };
  const pintar = async t => {
    const text = textoTablero({ ...estado(t), sesion: sesion.nombre, apertura: sesion.apertura, siguiente, cruce, giro, ajustes, vivo: ultimo && t - ultimo < 2 * MIN }); if (text === ultimoTexto) return;
    if (tablero) { const r = await tg('editMessageText', { message_id: tablero, text }, { intentos: 1 }); if (r) ultimoTexto = text; if (r !== false) return; viejo = tablero; } // sin red se reintenta al minuto; solo un rechazo pide otro mensaje
    const nuevo = await tg('sendMessage', { text, disable_notification: true }, { intentos: 1 }); if (!nuevo?.message_id) return; tablero = nuevo.message_id; ultimoTexto = text; if (viejo) { await tg('unpinChatMessage', { message_id: viejo }, { intentos: 1 }); viejo = null; } recordar(); await tg('pinChatMessage', { message_id: tablero, disable_notification: true }, { intentos: 1 }); };
  const acompanar = s => { if (extras.get(s)) return; const w = new WebSocket(`ws://${puente}/`, { headers: { origin: `http://${puente}` } }); extras.set(s, w); w.onopen = () => w.send(JSON.stringify({ type: 'subscribe', symbol: s })); w.onerror = () => {}; w.onclose = () => extras.delete(s); w.onmessage = m => { try { const e = JSON.parse(m.data); if (e.type === 'trade' && e.symbol === s) pulso.operacion(e); } catch { /* mensaje ajeno */ } }; };
  // El día de operar empieza a las 18:00 de Nueva York. La pausa dura hasta el siguiente.
  const desde = sesion.apertura - { Asia: 0, Londres: 9, 'Nueva York': 15.5 }[sesion.nombre] * 60 * MIN; let pausa = false, leido = null;
  // Una sola lectura a la vez, y nunca frena al tablero. Si ATAS tarda más de 15 s se sigue con lo último que se supo.
  let vivo = null, leyendo = null; const revisarPerdidas = () => leyendo ??= leerPerdidas().finally(() => { leyendo = null; }), leerPerdidas = async () => { if (pausa) return true; let causa = 'tardó más de 15 s'; try { const ops = await limite(Promise.resolve().then(() => operaciones(desde, scratch)).catch(e => { causa = String(e?.message || e).replace(/[\w-]*\d{4,}[\w-]*/g, '…').slice(0, 80); }), Math.min(tope, 15000)); pausa = dosPerdidas(ops, scratch); if (leido === false) log('RESULTADOS leídos otra vez'); leido = true; } catch { if (leido !== false) log(`SIN RESULTADOS de ATAS (${causa}): no puedo contar pérdidas`); leido = false; } if (pausa) await decir('🛑 Dos pérdidas seguidas. Hoy no te aviso de más entradas. Sigo avisando de noticias y fallos.'); return pausa; };
  const conectar = () => { ws = new WebSocket(`ws://${puente}/`, { headers: { origin: `http://${puente}` } }); ws.onopen = () => ws.send(JSON.stringify({ type: 'subscribe', symbol: 'MNQ' })); ws.onerror = () => {}; ws.onclose = () => { ws = null; };
    ws.onmessage = async m => { let e; try { e = JSON.parse(m.data); } catch { return; } if (e.type === 'history') rango.velas(e.bars); if (e.type !== 'trade' || e.symbol !== 'MNQ') return; const ya = ahora(); if (ultimo && ya - ultimo > MIN) hueco = ya; ultimo = ya; precio = e.price; vivo = e.contract || vivo; rango.precio(e.price, e.time ?? e.recv, e.size); pulso.operacion(e); paper?.precio(e.price, e.time ?? e.recv);
      for (const a of det.operacion(e)) {
        if (errorDeAjustes) { descartes[errorDeAjustes] = (descartes[errorDeAjustes] || 0) + 1; sombra(a, e, errorDeAjustes, false); continue; }
        const no = await motivoFinalLectura(a, { contexto: { edad: ya - (e.time ?? e.recv), sinCorte: ya - hueco, eventos }, pausado: () => pausa, revisarPerdidas, reservarAviso: () => { if (enviados >= max) return false; enviados++; return true; } });
        paper.abrir(a, e.price, e.time ?? e.recv, no); if (no) sombra(a, e, no, false);
        if (no && /^(volatilidad|régimen)/.test(no) && observadas < max && !pausa && !(await revisarPerdidas())) { observadas++; const x = textoObservacion(a, no); log(`${await enviar(x) ? 'ENVIADO' : 'NO ENVIADO'} ${x}`); }
        if (no) { descartes[no] = (descartes[no] || 0) + 1; log(`DESCARTADO (${no}) ${a.setup} ${a.dir === 1 ? 'largo' : 'corto'} en ${a.nivel} ${a.precio}`); if (no === 'límite de avisos' && !limiteAnunciado) { limiteAnunciado = true; await decir(`Ya van ${max} avisos intentados en esta sesión. No envío más: demasiadas señales es ruido.`); } continue; }
        entrada = { ...a, t: ya }; sombra(a, e, null, await decir(textoEntrada({ ...a, compra: pulso.presion('MNQ', 5, e.time ?? e.recv)?.compra }, ajustes, lista), 15 * MIN)); await pintar(ahora());
      } }; };
  for (let i = 0; enVentana(ahora())?.nombre === sesion.nombre; i++) {
    if (!ws) conectar(); acompanar('NQ'); acompanar('ES'); const t = ahora(), falta = sesion.apertura - t;
    if (i % 4 === 0) { try { const v = await json('/niveles-sesion'), c = Object.values(v.contratos || {}).find(x => x.simbolo === 'MNQ'); if (c) { lista = c.niveles.map(n => ({ ...n, nombre: n.sesion === 'Londres' ? 'Londres ' + n.nombre : n.nombre })); } } catch { /* el corte lo avisa la falta de datos */ }
      try { lista = nivelesPanel(JSON.parse(fs.readFileSync(path.join(datos, 'panel.json'), 'utf8')), 'MNQ', t) || lista; } catch { /* sin panel: los del puente */ } det.niveles(lista); }
    if (i % 8 === 0 && !pausa) revisarPerdidas();
    if (i % 60 === 0) eventos = await calendarioParaAvisos(calendario) ?? await calendarioParaAvisos(() => json('/data/calendar.json')); // la copia local puede ir días por detrás
    if (falta > 0 && falta <= 5 * MIN && !dichos.has('abre')) { dichos.add('abre'); await decir(`🔔 ${sesion.nombre} abre en ${Math.ceil(falta / MIN)} min. ${ultimo ? 'Datos llegando.' : 'Aún no llegan operaciones.'} Recuerda: cada orden la confirmas tú.${pausa ? '\n🛑 Ya van dos pérdidas seguidas hoy: no avisaré de entradas.' : leido === false ? '\n⚠️ No puedo leer tus resultados en ATAS: las dos pérdidas seguidas las vigilas tú.' : ''}${lista.length && lista.every(n => n.parcial) ? '\n⚠️ Todos los niveles son parciales: hoy no habrá avisos de entrada.' : ''}${textoNiveles(lista)}${discoBajo()}`); }
    if (!dichos.has('contrato') && t > sesion.apertura && ultimo) { dichos.add('contrato'); const x = avisoContrato(t, vivo); if (x) await decir(x); }
    const nota = noticiaCerca(eventos, t, 10, 0); if (nota && !dichos.has(nota.d + nota.t)) { dichos.add(nota.d + nota.t); await decir(`📰 Noticia en ${Math.max(1, Math.ceil((Date.parse(nota.d) - t) / MIN))} min: ${noticiaClara(nota.t)}. Mejor no entrar pegado a ella.`); }
    const quieto = t - Math.max(ultimo, sesion.apertura, inicio); if (!cortado && quieto > 3 * MIN) { cortado = true; await decir('⛔ Llevo 3 minutos sin operaciones del MNQ. Revisa ATAS y la conexión de Lucid.'); } else if (cortado && ultimo && t - ultimo < MIN) { cortado = false; await decir('✅ Volvieron los datos del MNQ.'); }
    // Los otros tres contratos: ES y MES respiran más de noche, por eso cinco minutos.
    if (i % 4 === 0 && !cortado && t - Math.max(sesion.apertura, inicio) > 5 * MIN) { try { const f = (await json('/estado', { accept: 'application/json' })).feed || {}, faltan = ['NQ', 'ES', 'MES'].filter(s => t - (f[s]?.ultimo_tick_ms || 0) > 5 * MIN && !mudos.has(s)); for (const s of [...mudos]) if (t - (f[s]?.ultimo_tick_ms || 0) < MIN) mudos.delete(s); if (faltan.length) { faltan.forEach(s => mudos.add(s)); await decir(`⚠️ No llegan operaciones de ${faltan.join(', ')}. Revisa que ATAS esté en el perfil NQA 1.`); } } catch { /* puente apagado: lo cubre el aviso del MNQ */ } }
    const g = t > sesion.apertura ? pulso.cambio(t) : null; if (g) giro = { ...g, t }; if (g && !cortado) await decir(`🔄 CAMBIO DE PRESIÓN: ahora ${quien(g.compra)} (${g.compra}% compras en 5 min). MNQ ${n2(precio)}. No es una entrada; míralo en el gráfico.`);
    const c = precio && !cortado && t > sesion.apertura ? cruza(precio, lista) : null; if (c) { cruce = { ...c, t }; await decir(`📌 ${sesion.nombre}: el precio ${textoCruce(c)}. Espera a ver si aguanta o regresa. MNQ ${n2(precio)}.`); }
    const G = precio && !cortado && !pausa && !errorDeAjustes && t > sesion.apertura ? recorrido(estado(t)) : null; if (G?.si && !dichos.has('grande' + G.lado)) { dichos.add('grande' + G.lado); await decir(textoRecorrido(G, precio)); }
    await soltar(t); if (i % 4 === 0 || g || c) await pintar(ahora());
    if (precio && t - ultimo < 2 * MIN) try { fs.writeFileSync(path.join(datos, 'widgets.txt'), filasWidgets(estado(t))); } catch { /* ATAS avisa si el archivo se queda viejo */ }
    // El mensaje de respaldo de la nube sobra en cuanto este equipo vuelve.
    if (i % 40 === 0) { contexto().then(x => { ctx = x ? { ...x, dias: x.dias ?? ctx?.dias } : ctx; }); /* sin esperar: solo es contexto */ const f = (await tg('getChat', {}, { intentos: 1 }))?.pinned_message; if (f?.text?.startsWith('📴')) await tg('unpinChatMessage', { message_id: f.message_id }, { intentos: 1 }); }
    await espera(paso);
  }
  paper?.terminar(ahora()); const cerradas = paper?.cerradas || [], sim = estadistica(cerradas.filter(o => !o.motivo)), otras = estadistica(cerradas.filter(o => o.motivo));
  const total = Object.values(descartes).reduce((s, v) => s + v, 0); await decir(`🏁 Terminó la sesión: ${enviados} avisos intentados y ${total} lecturas descartadas.${total ? '\n' + Object.entries(descartes).map(([k, v]) => `${v} · ${k}`).join('\n') : ''}\nPaper, 1 MNQ simulado: elegibles para aviso ${sim.n} ($${sim.neto.toFixed(2)}); descartadas ${otras.n} ($${otras.neto.toFixed(2)}).`);
  await soltar(ahora(), true); if (tablero) await tg('editMessageText', { message_id: tablero, text: textoCierre({ sesion: sesion.nombre, rango: rango.leer(), avisos: enviados, siguiente }) });
  for (const w of extras.values()) w.close(); ws?.close(); await cola; return 'fin de sesión';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--prueba') console.log(await enviarTelegram('✅ NQ Academy conectada. Por aquí te avisaré de posibles entradas del MNQ, noticias y fallos de datos. Nunca envío órdenes: cada una la confirmas tú.') ? 'enviado' : 'no enviado');
  else if (process.argv[2] === '--voz') console.log(await hablar('Prueba de voz de la academia. Por aquí oirás tus avisos.') ? 'leído' : 'no se pudo leer');
  else if (process.argv[2] === '--enviar') { const t = fs.readFileSync(0, 'utf8').replace(/\*\*/g, '').trim(); console.log(t && t.length <= 4000 && await enviarTelegram(t) ? 'enviado' : 'no enviado'); } // texto de los análisis programados, por la entrada estándar
  else (async () => { let r; do { r = await vigilar(); console.log(r); } while (r === 'fin de sesión'); process.exit(0); })(); // sin await: abrir-sesion.mjs importa este archivo y se bloquearían
}
