// Vigila el puente local y avisa por Telegram de posibles entradas y de fallos. Solo lee y avisa: no conoce cuentas ni órdenes.
// El token y el chat se leen de las variables de entorno del usuario; nunca se escriben ni se muestran.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { partesZona, sesionDia } from './calendario.mjs'; import { crearPaper, estadistica } from './paper.mjs';
const MIN = 60000, PUENTE = '127.0.0.1:8765', DATOS = 'C:/datos-locales', NIVELES = /^(PDH|PDL|PDC|POC|VWAP|Pivote|Asia (High|Low)|Londres (High|Low))$/;
const espera = ms => new Promise(r => setTimeout(r, ms)), tick = v => Math.round(v * 4) / 4, n2 = v => v.toFixed(2);

export async function enviarTelegram(texto, { env = process.env, pedir = fetch, intentos = 3, pausa = espera } = {}) {
  const token = env.FUTUROSLAB_TELEGRAM_TOKEN, chat = env.FUTUROSLAB_TELEGRAM_CHAT; if (!token || !chat) return false;
  for (let i = 1; i <= intentos; i++) { if (i > 1) await pausa(2000 * i);
  try { const r = await pedir(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: texto }), signal: AbortSignal.timeout(10000) }); if (r.ok) return true; if (r.status >= 400 && r.status < 500 && r.status !== 429) return false; }
  catch { /* se reintenta */ } } return false; // el error de red incluye la dirección con el token: no se registra
}

// Lee el aviso por la salida de audio predeterminada de Windows (el Echo, si está emparejado por Bluetooth). El texto viaja en una variable, nunca dentro de la orden.
export function textoVoz(t) { return t.replace(/\n\nNiveles del MNQ:[\s\S]*$/, '').replace(/Sin validar[\s\S]*$/, 'Revísala tú.').replace(/[^\p{L}\p{N}\s.,:;$%()¿?¡!/-]/gu, '').replace(/·/g, ',').replace(/\bSL\b/g, 'estop').replace(/\bTP\b/g, 'objetivo').replace(/\$(\d+)/g, '$1 dólares').replace(/\.00\b/g, '').replace(/\s+/g, ' ').trim(); }
export function hablar(t, { lanzar = spawn } = {}) {
  const orden = "Add-Type -AssemblyName System.Speech;$v=New-Object System.Speech.Synthesis.SpeechSynthesizer;$e=$v.GetInstalledVoices()|Where-Object{$_.Enabled -and $_.VoiceInfo.Culture.Name -like 'es-*'}|Sort-Object{$_.VoiceInfo.Culture.Name -ne 'es-MX'}|Select-Object -First 1;if($e){$v.SelectVoice($e.VoiceInfo.Name)};$p=New-Object System.Speech.Synthesis.PromptBuilder;$p.AppendBreak([TimeSpan]::FromSeconds(1.5));$p.AppendText($env:NQA_VOZ);$v.Speak($p)";
  return new Promise(ok => { const p = lanzar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', orden], { windowsHide: true, stdio: 'ignore', timeout: 60000, env: { ...process.env, NQA_VOZ: textoVoz(t) } }); p.on('error', () => ok(false)); p.on('exit', c => ok(c === 0)); });
}

// Nueva York 09:00–16:00 y Asia 17:50–24:00, hora de Nueva York, en días con sesión.
export function enVentana(t) {
  const p = partesZona(t, 'America/New_York'), m = +p.hour * 60 + +p.minute, dia = d => new Date(Date.UTC(+p.year, +p.month - 1, +p.day + d)).toISOString().slice(0, 10), abre = d => { const s = sesionDia(d); return s?.calendario_validado && !s.sin_sesion ? s : null; };
  const hoy = abre(dia(0)); if (hoy && m >= 540 && t < hoy.cierre_ms) return { nombre: 'Nueva York', apertura: hoy.inicio_ms };
  return m >= 1070 && abre(dia(1)) ? { nombre: 'Asia', apertura: t - (m - 1080) * MIN - t % MIN } : null;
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

// Dos pérdidas seguidas en una misma cuenta, en orden de cierre. Con dos cuentas a la vez, la misma operación no cuenta doble.
export function dosPerdidas(ops) {
  const cuentas = new Map(); for (const o of ops) { if (!Number.isFinite(o.neto)) continue; const l = cuentas.get(o.cuenta) || []; l.push(o); cuentas.set(o.cuenta, l); }
  return [...cuentas.values()].some(l => l.sort((a, b) => a.cierre - b.cierre).some((o, i) => i && o.neto < 0 && l[i - 1].neto < 0));
}

// Mismos números que el panel de ATAS (bridge/atas/Orden.cs), con la entrada en el precio actual y además el deslizamiento.
export function textoEntrada(a, { StopPts = 20, R = 2, Riesgo = 100, Costo: comision = 2, Max = 3, LimiteDia = 200, DeslizTicks = 1, MinR = 1.5 } = {}, niveles = []) {
  const Costo = comision + DeslizTicks * 2 * 0.5, uno = StopPts * 2 + Costo, n = Math.min(Max, Math.floor(Math.min(Riesgo, LimiteDia) / uno)), sl = tick(a.precio - a.dir * StopPts), tp = tick(a.precio + a.dir * StopPts * R);
  const hora = new Date(a.t).toLocaleTimeString('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false });
  const estorbo = niveles.filter(v => NIVELES.test(v.nombre) && a.dir * (v.precio - a.precio) > 1 && a.dir * (v.precio - a.precio) < StopPts * MinR).sort((x, y) => a.dir * (x.precio - y.precio))[0];
  return [`🔎 POSIBLE ${a.dir === 1 ? 'LARGO' : 'CORTO'} · MNQ · ${hora}`, `${a.setup} en ${a.nivel} ${n2(a.precioNivel)}${a.regimen ? ' · ' + a.regimen.toLowerCase() : ''}`,
    n > 0 ? `Precio ${n2(a.precio)}\nReferencia: SL ${n2(sl)} · TP ${n2(tp)}\n${n} MNQ: pierdes $${Math.round(n * uno)} o ganas $${Math.round(n * (StopPts * R * 2 - Costo))}, con costo y deslizamiento` : `Precio ${n2(a.precio)} · no cabe ni un contrato en tu riesgo`,
    ...(Math.abs(a.precio - a.extremo) >= StopPts ? [`Ojo: el extremo está a ${n2(Math.abs(a.precio - a.extremo))} puntos, más que tu stop`] : []), ...(estorbo ? [`Ojo: ${estorbo.nombre} ${n2(estorbo.precio)} queda antes de ${MinR}R`] : []),
    'Sin validar y sin mirar el gamma. Revísala tú: no se envió ninguna orden.'].join('\n');
}

export function textoNiveles(lista) { const v = lista.filter(n => NIVELES.test(n.nombre)).sort((a, b) => b.precio - a.precio); return v.length ? '\n\nNiveles del MNQ:\n' + v.map(n => `${n.nombre} ${n2(n.precio)}${n.parcial ? ' (parcial)' : ''}`).join('\n') : ''; }
function discoBajo(raiz = 'C:/') { try { const d = fs.statfsSync(raiz), gb = d.bavail * d.bsize / 2 ** 30; return gb < 15 ? `\n\n⚠️ Quedan ${Math.floor(gb)} GB en el disco: la grabación puede pararse.` : ''; } catch { return ''; } }

export function noticiaCerca(eventos, t, antes = 10, despues = 5) { return (eventos || []).find(e => { const d = Date.parse(e.d) - t; return d <= antes * MIN && d >= -despues * MIN; }) || null; }

// shortcut: el diario estaba vacío al escribir esto; si ATAS nombra los campos de otra forma se avisa, no se adivina.
export function leerDiario(r) {
  if (!Array.isArray(r?.items)) throw Error('Diario sin lista');
  return r.items.map(o => { const k = Object.fromEntries(Object.entries(o).map(([n, v]) => [n.toLowerCase(), v])), bruto = [k.netpnl, k.pnl, k.pnlmoney, k.moneypnl, k.profit].find(v => v != null), neto = Number(typeof bruto === 'object' ? bruto.money ?? bruto.value ?? bruto.amount : bruto), cierre = Date.parse(k.closetime ?? k.closetimeutc);
    if (!Number.isFinite(neto) || bruto === '' || !Number.isFinite(cierre)) throw Error('Diario con otra forma'); return { cuenta: String(k.accountid ?? k.account?.id ?? ''), neto, cierre }; });
}
// Operaciones cerradas del diario de ATAS. Solo lectura.
async function operacionesAtas(desde) {
  const { conAtas } = await import('./abrir-sesion.mjs'); const r = await conAtas(usar => usar('journal_get_trades', { from: new Date(desde).toISOString(), limit: 200 }));
  return leerDiario(r);
}

export async function vigilar({ ahora = Date.now, enviar = enviarTelegram, voz = hablar, operaciones = operacionesAtas, max = 8, puente = PUENTE, datos = DATOS, paso = 15000 } = {}) {
  for (let i = 0; !enVentana(ahora()); i++) { if (i >= 70) return 'fuera de horario'; await espera(MIN); }
  const inicio = ahora(), sesion = enVentana(inicio), det = crearDetector(), dichos = new Set(), json = async (r, h) => (await fetch(`http://${puente}${r}`, { headers: h, signal: AbortSignal.timeout(10000) })).json();
  const log = t => fs.appendFileSync(path.join(datos, 'telegram.log'), `${new Date().toISOString()} ${t.replaceAll('\n', ' | ')}\n`), decir = async t => { if (conVoz) cola = cola.then(() => voz(t)).then(x => { if (!x) log('SIN VOZ'); }); const ok = await enviar(t); log(`${ok ? 'ENVIADO' : 'NO ENVIADO'} ${t}`); };
  let conVoz = false, cola = Promise.resolve(), ajustes = {}, eventos = null, lista = [], ultimo = 0, hueco = -Infinity, cortado = false, ws = null, enviados = 0; const descartes = {}, mudos = new Set(); try { const c = JSON.parse(fs.readFileSync(path.join(datos, 'sesion.json'), 'utf8').replace(/^\uFEFF/, '')); ajustes = { ...c.panel, ...c.avisos }; conVoz = c.voz === true; } catch { /* valores de partida */ }
  const paper = crearPaper({ reglas: ajustes, guardar: o => { try { fs.appendFileSync(path.join(datos, 'paper.jsonl'), JSON.stringify(o) + '\n'); } catch { log('PAPER no guardado'); } } });
  // El día de operar empieza a las 18:00 de Nueva York. La pausa dura hasta el siguiente.
  const desde = sesion.apertura - (sesion.nombre === 'Asia' ? 0 : 15.5 * 60 * MIN); let pausa = false, leido = null;
  const revisarPerdidas = async () => { if (pausa) return true; try { pausa = dosPerdidas(await operaciones(desde)); leido = true; } catch { if (leido !== false) log('SIN RESULTADOS de ATAS: no puedo contar pérdidas'); leido = false; } if (pausa) await decir('🛑 Dos pérdidas seguidas. Hoy no te aviso de más entradas. Sigo avisando de noticias y fallos.'); return pausa; };
  const conectar = () => { ws = new WebSocket(`ws://${puente}/`, { headers: { origin: `http://${puente}` } }); ws.onopen = () => ws.send(JSON.stringify({ type: 'subscribe', symbol: 'MNQ' })); ws.onerror = () => {}; ws.onclose = () => { ws = null; };
    ws.onmessage = async m => { let e; try { e = JSON.parse(m.data); } catch { return; } if (e.type !== 'trade' || e.symbol !== 'MNQ') return; const ya = ahora(); if (ultimo && ya - ultimo > MIN) hueco = ya; ultimo = ya; paper.precio(e.price, e.time ?? e.recv);
      for (const a of det.operacion(e)) { const no = motivoDescarte(a, { edad: ya - (e.time ?? e.recv), sinCorte: ya - hueco, eventos }) || (pausa ? 'pausa por 2 pérdidas seguidas' : null); paper.abrir(a, e.price, e.time ?? e.recv, no); if (no) { descartes[no] = (descartes[no] || 0) + 1; log(`DESCARTADO (${no}) ${a.setup} ${a.dir === 1 ? 'largo' : 'corto'} en ${a.nivel} ${a.precio}`); continue; } if (await revisarPerdidas()) { descartes['pausa por 2 pérdidas seguidas'] = (descartes['pausa por 2 pérdidas seguidas'] || 0) + 1; continue; } if (++enviados > max) { if (enviados === max + 1) await decir(`Ya van ${max} avisos en esta sesión. No envío más: demasiadas señales es ruido.`); continue; } await decir(textoEntrada(a, ajustes, lista)); } }; };
  for (let i = 0; enVentana(ahora()); i++) {
    if (!ws) conectar(); const t = ahora(), falta = sesion.apertura - t;
    if (i % 4 === 0) { try { const v = await json('/niveles-sesion'), c = Object.values(v.contratos || {}).find(x => x.simbolo === 'MNQ'); if (c) { lista = c.niveles.map(n => ({ ...n, nombre: n.sesion === 'Londres' ? 'Londres ' + n.nombre : n.nombre })); det.niveles(lista); } } catch { /* el corte lo avisa la falta de datos */ } }
    if (i % 20 === 0 && !pausa) await revisarPerdidas();
    if (i % 60 === 0) { try { eventos = (await json('/data/calendar.json')).events || []; } catch { /* sin calendario no se avisan entradas */ } }
    if (falta > 0 && falta <= 5 * MIN && !dichos.has('abre')) { dichos.add('abre'); await decir(`🔔 ${sesion.nombre} abre en ${Math.ceil(falta / MIN)} min. ${ultimo ? 'Datos llegando.' : 'Aún no llegan operaciones.'} Recuerda: cada orden la confirmas tú.${pausa ? '\n🛑 Ya van dos pérdidas seguidas hoy: no avisaré de entradas.' : leido === false ? '\n⚠️ No puedo leer tus resultados en ATAS: las dos pérdidas seguidas las vigilas tú.' : ''}${lista.length && lista.every(n => n.parcial) ? '\n⚠️ Todos los niveles son parciales: hoy no habrá avisos de entrada.' : ''}${textoNiveles(lista)}${discoBajo()}`); }
    const nota = noticiaCerca(eventos, t, 10, 0); if (nota && !dichos.has(nota.d + nota.t)) { dichos.add(nota.d + nota.t); await decir(`📰 Noticia en ${Math.max(1, Math.ceil((Date.parse(nota.d) - t) / MIN))} min: ${nota.t}. Mejor no entrar pegado a ella.`); }
    const quieto = t - Math.max(ultimo, sesion.apertura, inicio); if (!cortado && quieto > 3 * MIN) { cortado = true; await decir('⛔ Llevo 3 minutos sin operaciones del MNQ. Revisa ATAS y la conexión de Lucid.'); } else if (cortado && ultimo && t - ultimo < MIN) { cortado = false; await decir('✅ Volvieron los datos del MNQ.'); }
    // Los otros tres contratos: ES y MES respiran más de noche, por eso cinco minutos.
    if (i % 4 === 0 && !cortado && t - Math.max(sesion.apertura, inicio) > 5 * MIN) { try { const f = (await json('/estado', { accept: 'application/json' })).feed || {}, faltan = ['NQ', 'ES', 'MES'].filter(s => t - (f[s]?.ultimo_tick_ms || 0) > 5 * MIN && !mudos.has(s)); for (const s of [...mudos]) if (t - (f[s]?.ultimo_tick_ms || 0) < MIN) mudos.delete(s); if (faltan.length) { faltan.forEach(s => mudos.add(s)); await decir(`⚠️ No llegan operaciones de ${faltan.join(', ')}. Revisa que ATAS esté en el perfil NQA 1.`); } } catch { /* puente apagado: lo cubre el aviso del MNQ */ } }
    await espera(paso);
  }
  paper.terminar(ahora()); const sim = estadistica(paper.cerradas.filter(o => !o.motivo)), otras = estadistica(paper.cerradas.filter(o => o.motivo));
  const total = Object.values(descartes).reduce((s, v) => s + v, 0); await decir(`🏁 Terminó la sesión: ${Math.min(enviados, max)} avisos y ${total} lecturas descartadas.${total ? '\n' + Object.entries(descartes).map(([k, v]) => `${v} · ${k}`).join('\n') : ''}\nPaper, 1 MNQ simulado: avisadas ${sim.n} ($${sim.neto.toFixed(2)}); descartadas ${otras.n} ($${otras.neto.toFixed(2)}).`);
  ws?.close(); await cola; return 'fin de sesión';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--prueba') console.log(await enviarTelegram('✅ NQ Academy conectada. Por aquí te avisaré de posibles entradas del MNQ, noticias y fallos de datos. Nunca envío órdenes: cada una la confirmas tú.') ? 'enviado' : 'no enviado');
  else if (process.argv[2] === '--voz') console.log(await hablar('Prueba de voz de la academia. Por aquí oirás tus avisos.') ? 'leído' : 'no se pudo leer');
  else { console.log(await vigilar()); process.exit(0); }
}
