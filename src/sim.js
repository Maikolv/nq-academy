/* ============ PRÁCTICA (F10): estación de paper trading sin dinero ============
   Repite minuto a minuto sesiones reales de NQ guardadas en data/replay.json. Todo es simulado en el navegador:
   órdenes a mercado, límite y stop; stop y objetivo; deslizamiento y comisiones; resultado en R.
   Reglas de ejecución (conservadoras): una orden entra en la vela siguiente a la que la tocó; si una vela toca
   stop y objetivo a la vez se asume el stop; el deslizamiento siempre juega en contra. */

// ---------- Cálculos puros (con pruebas) ----------
// ¿La vela [min, o, h, l, c, v] saca la posición? Stop antes que objetivo.
function simExit(pos, bar) {
  const [, , h, l] = bar, long = pos.dir !== "short";
  const stopHit = pos.stop > 0 && (long ? l <= pos.stop : h >= pos.stop), tgtHit = pos.target > 0 && (long ? h >= pos.target : l <= pos.target);
  return stopHit ? { exit: pos.stop, why: "stop" } : tgtHit ? { exit: pos.target, why: "objetivo" } : null;
}
// ¿La vela ejecuta una orden pendiente? Límite: el precio viene hacia ella. Stop: el precio la rompe.
function simPendingFill(o, bar) {
  const [, , h, l] = bar, long = o.dir !== "short";
  return (o.type === "limit" ? (long ? l <= o.price : h >= o.price) : (long ? h >= o.price : l <= o.price)) ? o.price : null;
}
// Agrupa velas de 1 minuto en velas de tf minutos contadas desde las 9:30.
function simAgg(bars, tf) {
  if (tf <= 1) return bars; const out = [];
  for (const b of bars) { const k = Math.floor((b[0] - 570) / tf), last = out[out.length - 1];
    if (last && last.k === k) { last[2] = Math.max(last[2], b[2]); last[3] = Math.min(last[3], b[3]); last[4] = b[4]; last[5] += b[5] || 0; }
    else { const n = [570 + k * tf, b[1], b[2], b[3], b[4], b[5] || 0]; n.k = k; out.push(n); } }
  return out;
}
// VWAP de la sesión hasta cada vela: suma(precio típico × volumen) ÷ suma(volumen).
function simVwap(bars) { let pv = 0, v = 0; return bars.map(b => { const vol = b[5] || 0; pv += (b[2] + b[3] + b[4]) / 3 * vol; v += vol; return v ? pv / v : b[4]; }); }
// Curva de resultado en R, factor de beneficio y peor caída.
function simMetrics(rs) {
  let eq = 0, peak = 0, dd = 0, win = 0, loss = 0; const curve = [];
  for (const r of rs) { eq += r; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); if (r > 0) win += r; else loss -= r; curve.push(eq); }
  return { curve, maxDD: dd, pf: loss > 0 ? win / loss : win > 0 ? Infinity : 0, total: eq };
}
// Valor del punto de cada contrato y familia de precio a la que pertenece (el micro y el mini comparten gráfico).
const SIM_VAL = { NQ: 20, MNQ: 2, ES: 50, MES: 5 }, simFam = c => (c === "ES" || c === "MES" ? "ES" : "NQ");
// Resultado neto de una operación de práctica: puntos, dólares netos de comisión y R sobre el riesgo inicial.
function simNet(t) {
  const s = t.dir === "short" ? -1 : 1, val = SIM_VAL[t.c] || 2, pts = (t.exit - t.entry) * s, risk = Math.abs(t.entry - t.stop) * val * t.qty, usd = pts * val * t.qty - (t.fee || 0) * t.qty;
  return { pts, usd, r: risk > 0 ? usd / risk : 0, risk };
}
// Mover una línea arrastrándola. kind: "stop" | "target" de una posición, o "entry" de una orden pendiente.
// El stop solo puede quedar del lado de la pérdida y el objetivo del lado de la ganancia respecto al precio actual;
// una orden límite no puede cruzar el precio (pasaría a ser otra orden).
function simDragOk(kind, price, px, dir, type) {
  const long = dir !== "short"; if (!(price > 0) || price === px) return false;
  if (kind === "stop") return long ? price < px : price > px;
  if (kind === "target") return long ? price > px : price < px;
  return type === "limit" ? (long ? price < px : price > px) : (long ? price > px : price < px);
}
// ¿Un stop completo de esta orden, con sus costes, pasaría de la pérdida máxima? left = lo que aún queda por perder.
function simOverLimit(limit, lost, risk, cost) { const left = limit - lost; return limit > 0 && risk + cost > left ? { left: Math.max(0, left), total: risk + cost } : null; }
// Estado de la cuenta de práctica: lo ya cerrado (neto de comisiones) más la posición abierta al precio actual.
function simAccount(start, trades, pos, price, run) {
  const nets = trades.map(t => ({ run: t.run, usd: simNet(t).usd })), realized = nets.reduce((a, t) => a + t.usd, 0), today = nets.filter(t => t.run === run).reduce((a, t) => a + t.usd, 0);
  const open = pos ? simNet({ ...pos, stop: pos.stop0 ?? pos.stop, exit: price, fee: 0 }) : null;
  return { start, realized, today, open, equity: start + realized + (open ? open.usd : 0) };
}
const simClock = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// Sesiones disponibles, de más antigua a más reciente. Acepta el formato antiguo (una sola) y velas como texto "m,o,h,l,c,v".
// Con un año de sesiones leerlas cuesta unos 190 ms: se guarda la última lectura. Se entrega una copia de la lista porque hay quien le quita elementos.
let simSesC = {};
function simSessions(R, fam) {
  if (simSesC.out && simSesC.R === R && simSesC.fam === fam) return [...simSesC.out];
  const parse = b => typeof b === "string" ? b.split(",").map(Number) : b;
  const list = fam === "ES" ? (R && Array.isArray(R.sessionsES) ? R.sessionsES : []) : Array.isArray(R && R.sessions) ? R.sessions : R && Array.isArray(R.bars) ? [{ date: R.date, bars: R.bars }] : [];
  const out = list.filter(s => s && Array.isArray(s.bars) && s.bars.length >= 60).map(s => ({ date: s.date, bars: s.bars.map(parse), ...(s.flow && typeof s.flow === "object" ? { flow: s.flow } : {}) })).sort((a, b) => (a.date < b.date ? -1 : 1));
  simSesC = { R, fam, out }; return [...out];
}

// ---------- Estado ----------
const SIM_SETUPS = ["Sin etiqueta", "Absorción en un nivel", "Stop run y reclaim", "Ruptura y retesteo", "Vuelta al VWAP o al valor", "Rango de apertura", "Otro"];
let SIM = null, SIMS = [];

// ---------- Modo en vivo ----------
// Precio en tiempo real del XYZ100, un perpetuo del Nasdaq-100 que cotiza las 24 horas en Hyperliquid (API pública, sin clave).
// No es el futuro NQ de CME: suele ir a pocos puntos y sirve para practicar la ejecución a la velocidad real del mercado.
const SIM_API = "https://api.hyperliquid.xyz/info", SIM_COINS = { NQ: "xyz:XYZ100", ES: "xyz:SP500" }, simCoin = () => SIM_COINS[SIM.fam] || SIM_COINS.NQ;
let SIMLIVE = { date: "", bars: [] };
const simNyMin = ms => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(x => [x.type, x.value])); return +p.hour * 60 + +p.minute; };
const simPost = body => fetch(SIM_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
// Añade un precio a las velas en vivo: actualiza la vela del minuto en curso o abre una nueva. Ignora precios atrasados.
function simLiveTick(bars, price, ms, nyMin, sz = 0) {
  const ts = Math.floor(ms / 60000) * 60000, last = bars[bars.length - 1];
  if (last && last.ts === ts) { last[2] = Math.max(last[2], price); last[3] = Math.min(last[3], price); last[4] = price; last[5] += sz; }
  else if (!last || ts > last.ts) { const b = [nyMin, price, price, price, price, sz]; b.ts = ts; bars.push(b); if (bars.length > 600) bars.shift(); }
  return bars;
}
// Pasa una vela (o un precio suelto) por la posición u orden abierta. Devuelve true si cambió algo.
function simApply(b, tag) {
  const cfg = simCfg();
  if (SIM.pos) { const x = simExit(SIM.pos, b); if (x) { simClose(x.why === "stop" ? x.exit - (SIM.pos.dir === "short" ? -1 : 1) * cfg.slip * 0.25 : x.exit, x.why + (tag || "")); return true; } }
  else if (SIM.pend) { const px = simPendingFill(SIM.pend, b); if (px != null) { simOpen(SIM.pend, px, SIM.pend.type === "stop" ? cfg.slip : 0); return true; } }
  return false;
}
function simLivePrice(price, ms, sz) {
  simLiveTick(SIMLIVE.bars, price, ms, simNyMin(ms), sz || 0); SIM.i = SIMLIVE.bars.length - 1; SIM.lastTs = ms;
  const changed = simApply([0, price, price, price, price, 0]), now = Date.now();
  if (changed || now - (SIM.savedAt || 0) > 1000) { simSave(); SIM.savedAt = now; }
  if (changed) { simDraw(); simInfo(); simStats(); }
  else if (!SIM.raf) SIM.raf = requestAnimationFrame(() => { SIM.raf = 0; if (document.getElementById("sim-cv")) { simDraw(); simInfo(); } });
}
// ¿Empezó otro día de Nueva York desde que arrancó esta práctica en vivo? Entonces la meta y los límites diarios cuentan desde cero.
const simNewDay = (run, now) => { const d = t => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" }); return d(run) !== d(now); };
// Resumen del libro: suma de los 10 mejores niveles de cada lado y su desequilibrio (−1 todo venta, +1 todo compra).
function simBookStats(bids, asks) {
  const sum = a => a.slice(0, 10).reduce((x, l) => x + (+l.sz || 0), 0), b = sum(bids), a = sum(asks);
  return { bid: bids[0] ? +bids[0].px : 0, ask: asks[0] ? +asks[0].px : 0, b, a, imb: b + a > 0 ? (b - a) / (b + a) : 0 };
}
// Acumula operaciones en el flujo: CVD, delta del minuto en curso y cinta de las últimas. side "B" = compra agresiva.
function simFlowAdd(f, trades, coin) {
  let last = 0, lastT = 0, vol = 0;
  for (const t of trades) { if (t.coin !== coin) continue; const px = +t.px, sz = +t.sz, sg = t.side === "B" ? 1 : -1; if (!(px > 0 && sz > 0) || t.time < f.since) continue;
    const mt = Math.floor(t.time / 60000) * 60000; if (mt !== f.mTs) { f.mTs = mt; f.mDelta = 0; for (const k in f.fp) if (+k < mt - 30 * 60000) delete f.fp[k]; }
    const m = (f.fp = f.fp || {})[mt] = f.fp[mt] || {}, c = m[Math.floor(px)] = m[Math.floor(px)] || [0, 0]; c[sg > 0 ? 1 : 0] += sz; // footprint del panel en vivo: por punto y minuto, última media hora
    f.cvd += sg * sz; f.mDelta += sg * sz; f.tape.unshift({ t: t.time, sg, px, sz }); last = px; lastT = t.time; vol += sz; }
  if (f.tape.length > 10) f.tape.length = 10; if (last) { f.hist.push(f.cvd); if (f.hist.length > 300) f.hist.shift(); }
  return { last, lastT, vol };
}
// Transmisión por WebSocket: cada operación mueve el precio al instante; el libro y la vela del minuto llegan por el mismo canal.
function simWsOpen() {
  if (typeof WebSocket !== "function") return; const coin = simCoin(), ws = new WebSocket("wss://api.hyperliquid.xyz/ws"); SIM.ws = ws;
  if (!SIM.flow || SIM.flow.coin !== coin) SIM.flow = { coin, cvd: 0, mTs: 0, mDelta: 0, tape: [], hist: [], since: Date.now() };
  SIM.lib = libNuevo(0); // tamaños fraccionarios: solo umbrales relativos
  ws.onopen = () => { for (const s of [{ type: "trades", coin }, { type: "l2Book", coin }, { type: "candle", coin, interval: "1m" }]) ws.send(JSON.stringify({ method: "subscribe", subscription: s })); };
  ws.onmessage = e => { if (!SIM || SIM.ws !== ws || !SIM.live) return; let m; try { m = JSON.parse(e.data); } catch (err) { return; } SIM.wsAt = Date.now();
    if (m.channel === "trades" && Array.isArray(m.data)) { for (const t of m.data) if (t.coin === coin) libTrade(SIM.lib, t.px, t.sz, t.side, +t.time); const r = simFlowAdd(SIM.flow, m.data, coin); if (r.last) simLivePrice(r.last, r.lastT, r.vol); }
    else if (m.channel === "l2Book" && m.data && m.data.coin === coin && Array.isArray(m.data.levels)) { const [bids, asks] = m.data.levels, par = a => (a || []).slice(0, 10).map(l => [+l.px, +l.sz]), bt = +m.data.time || Date.now(); libBook(SIM.lib, par(bids), par(asks), bt); SIM.book = { ...simBookStats(bids || [], asks || []), ...libMedidas(SIM.lib, bt), bids: (bids || []).slice(0, 5), asks: (asks || []).slice(0, 5) }; if (Date.now() - (SIM.flowAt || 0) > 300) { SIM.flowAt = Date.now(); simFlow(); } }
    else if (m.channel === "candle" && m.data && m.data.s === coin) { const k = m.data, b = SIMLIVE.bars[SIMLIVE.bars.length - 1]; if (b && b.ts === k.t && +k.h >= +k.l) { b[1] = +k.o; b[2] = Math.max(b[2], +k.h); b[3] = Math.min(b[3], +k.l); b[5] = +k.v || b[5]; } } };
  ws.onclose = () => { if (SIM && SIM.ws === ws) { SIM.ws = null; if (SIM.live && document.getElementById("sim-cv")) setTimeout(() => { if (SIM && SIM.live && !SIM.ws && document.getElementById("sim-cv")) simWsOpen(); }, 3000); } };
  ws.onerror = () => {};
}
const simWsLive = () => !!(SIM && SIM.ws && SIM.ws.readyState === 1 && Date.now() - (SIM.wsAt || 0) < 20000);
// Tamaño sin ceros de relleno: 3 contratos se ve «3», 0.005 se ve «0.005».
const simSz = v => String(+(+v).toFixed(3));
// Flujo real de la repetición (Databento): solo lo ocurrido hasta la vela que se ve. Sin datos para ese minuto no muestra nada.
function simRealFlow(ses, i) {
  const fl = ses && ses.flow, b = ses && ses.bars[i], q = fl && b && fl[b[0]]; if (!q) return "";
  const d = x => x.c.reduce((a, l) => a + l[2] - l[1], 0), sg = v => (v > 0 ? "up" : v < 0 ? "down" : ""), n = v => (v >= 0 ? "+" : "−") + Math.abs(v).toLocaleString("en-US"), box = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:15px">${v}</b></div>`;
  const seen = ses.bars.slice(0, i + 1).filter(x => fl[x[0]]), cvd = seen.reduce((a, x) => a + d(fl[x[0]]), 0), vol = q.c.reduce((a, l) => a + l[1] + l[2], 0), book = q.b && q.a && q.b.length && q.a.length;
  const k = book ? simBookStats(q.b.map(l => ({ px: l[0], sz: l[1] })), q.a.map(l => ({ px: l[0], sz: l[1] }))) : null, row = (l, c) => `<tr><td>${c === "up" ? l[1] : ""}</td><td class="${c}">${m2(l[0])}</td><td>${c === "down" ? l[1] : ""}</td><td class="dim">${l[2]}</td></tr>`;
  return `<h3 style="margin:12px 0 6px;color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase">Flujo real de CME · minuto ${simClock(b[0])}</h3>
  <div class="out fill" style="margin-top:0">${box("Delta del minuto", n(d(q)), sg(d(q)))}${box("Delta acumulado desde " + simClock(seen[0][0]), n(cvd), sg(cvd))}${box("Contratos con lado conocido", vol.toLocaleString("en-US"))}${q.g ? box("Operación más grande", `${q.g[1]} ${q.g[2] === "B" ? "compra" : "venta"} en ${m2(q.g[0])}`, q.g[2] === "B" ? "up" : "down") : ""}${k ? box("Libro · 10 niveles", `${k.b} compra · ${k.a} venta`) + box("Desequilibrio del libro", (k.imb >= 0 ? "+" : "−") + Math.abs(100 * k.imb).toFixed(0) + "%", sg(k.imb)) : ""}${(q.o || []).map(l => box("Orden grande en reposo", `${l[1]} ${l[2] === "B" ? "compra" : "venta"} en ${m2(l[0])}`, l[2] === "B" ? "up" : "down")).join("")}</div>
  <div class="simflow">${book ? `<div class="tw"><table><tr><th>Compra</th><th>Precio</th><th>Venta</th><th>Órdenes</th></tr>${q.a.slice(0, 10).reverse().map(l => row(l, "down")).join("")}${q.b.slice(0, 10).map(l => row(l, "up")).join("")}</table></div>` : ""}
   <div class="tw"><table><tr><th>Precio</th><th>Ventas</th><th>Compras</th><th>Delta</th></tr>${q.c.map(l => `<tr><td>${l[0].toLocaleString("en-US")}</td><td>${l[1]}</td><td>${l[2]}</td><td class="${sg(l[2] - l[1])}">${n(l[2] - l[1])}</td></tr>`).join("")}</table></div></div>
  <p class="dim" style="font-size:12.5px">Datos de CME que tú descargaste, solo en este equipo. Cada fila reúne un punto de precio. Las ventas y compras son operaciones agresivas.${book ? " El libro es la foto al cerrar el minuto." : ""}${q.o ? " Se reconstruye desde el inicio de tu descarga: faltan las órdenes anteriores que nadie tocó, sobre todo en los primeros minutos." : ""}</p>`;
}
function simFlow() {
  regPintar();
  const el = document.getElementById("sim-flow"); if (!el) return; if (!SIM.live) { el.innerHTML = simRealFlow(simSes(), SIM.i); return; }
  const f = SIM.flow || { cvd: 0, mDelta: 0, tape: [], hist: [] }, k = SIM.book, sg = v => (v > 0 ? "up" : v < 0 ? "down" : ""), n3 = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2), box = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:15px">${v}</b></div>`;
  const mn = Math.min(0, ...f.hist), mx = Math.max(0, ...f.hist), pts = f.hist.map((v, i) => `${(i / Math.max(1, f.hist.length - 1) * 300).toFixed(1)},${(30 - (v - mn) / ((mx - mn) || 1) * 28).toFixed(1)}`).join(" ");
  const hh = t => new Date(t).toLocaleTimeString("es-MX", { timeZone: "America/New_York", hour12: false });
  const lib = SIM.lib, prof = !!(k && lib && lib.fotos.length > 1 && lib.fotos.at(-1).b.length > 1), ev = prof ? lib.ev.slice(-6).reverse() : []; // con un solo nivel (sin Level 2) no hay mapa
  el.innerHTML = `<h3 style="margin:12px 0 6px;color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase">Flujo en tiempo real ${simWsLive() ? `<span class="tag">${SIM.feedSrc === "local" ? "puente local activo" : SIM.feedSrc === "demo" ? "puente · demo" : "transmisión activa"}</span>` : '<span class="tag lock">reconectando</span>'}</h3>
  <div class="out" style="margin-top:0">${box("CVD desde que conectaste", n3(f.cvd), sg(f.cvd))}${box("Delta de este minuto", n3(f.mDelta), sg(f.mDelta))}${k ? box("Mejor compra / venta", m2(k.bid) + " / " + m2(k.ask)) + box("Libro · 10 niveles", `${k.b.toFixed(1)} compra · ${k.a.toFixed(1)} venta`) + box("Desequilibrio del libro", (k.imb >= 0 ? "+" : "−") + Math.abs(100 * k.imb).toFixed(0) + "%", sg(k.imb)) + (prof ? box("Retiradas 1 min · compra / venta", `${simSz(k.retC || 0)} / ${simSz(k.retV || 0)}`) + box("Posibles icebergs · 5 min", String(k.ice || 0)) : "") : ""}</div>
  ${prof ? `<canvas id="sim-heat" height="190" role="img" aria-label="Mapa de calor del libro: órdenes en reposo por precio en los últimos 4 minutos" style="display:block;width:100%;height:190px;margin-top:6px;border:1px solid var(--line);background:#000"></canvas><p class="dim" style="font-size:12px;margin:4px 0 0">Mapa de calor de 4 minutos: <span class="up">verde</span> compra en reposo, <span class="down">rojo</span> venta; más brillo = más contratos. <b class="am">○</b> operación grande · <b style="color:#e24bd8">■</b> retirada · <b style="color:#3ec9e8">◆</b> posible iceberg.</p>${ev.length ? `<div class="tw" style="margin-top:6px"><table><tr><th>Hora NY</th><th>Qué pasó</th><th>Lado</th><th>Precio</th><th>Contratos</th></tr>${ev.map(e => `<tr><td>${hh(e.t)}</td><td>${e.k === "iceberg" ? "posible iceberg" : "retirada"}</td><td class="${e.lado === "compra" ? "up" : "down"}">${e.lado}</td><td>${m2(e.px)}</td><td>${simSz(e.sz)}</td></tr>`).join("")}</table></div>` : ""}` : ""}
  ${f.hist.length > 1 ? `<svg viewBox="0 0 300 32" preserveAspectRatio="none" role="img" aria-label="CVD en tiempo real" style="width:100%;height:42px;margin-top:6px;border:1px solid var(--line);background:var(--panel)"><polyline points="${pts}" fill="none" stroke="${f.cvd >= 0 ? "var(--up)" : "var(--down)"}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>` : ""}
  <div class="simflow">${k ? `<div class="tw"><table><tr><th>Compra</th><th>Precio</th><th>Venta</th></tr>${[...k.asks].reverse().map(l => `<tr><td></td><td class="down">${m2(+l.px)}</td><td>${simSz(l.sz)}</td></tr>`).join("")}${k.bids.map(l => `<tr><td>${simSz(l.sz)}</td><td class="up">${m2(+l.px)}</td><td></td></tr>`).join("")}</table></div>` : ""}
   <div class="tw"><table><tr><th>Hora NY</th><th>Agresor</th><th>Precio</th><th>Tamaño</th></tr>${f.tape.length ? f.tape.map(t => `<tr><td>${hh(t.t)}</td><td class="${t.sg > 0 ? "up" : "down"}">${t.sg > 0 ? "compra" : "venta"}</td><td>${m2(t.px)}</td><td>${simSz(t.sz)}</td></tr>`).join("") : '<tr><td colspan="4" class="dim">Esperando operaciones…</td></tr>'}</table></div></div>
  <p class="dim" style="font-size:12.5px">${SIM.feedSrc === "local" ? "Flujo que envía tu puente local: operaciones agresivas (CVD y delta) y órdenes en reposo (libro) de la fuente que tú conectaste." : SIM.feedSrc === "demo" ? "<b>Puente en modo demo:</b> son datos de prueba que repiten una sesión guardada. No son el mercado." : "Flujo del perpetuo en Hyperliquid, al instante: operaciones agresivas (CVD y delta), y órdenes en reposo (libro). Es el mismo tipo de lectura que enseña el piso 2, pero de este mercado, no del libro de CME."}</p>`;
  if (prof) simHeat(document.getElementById("sim-heat"), lib);
}
// Mapa de calor del libro: una columna por foto (1 por segundo) y una fila por precio; el brillo es el tamaño respecto al mayor visto.
function simHeat(cv, L) {
  if (!cv || !cv.getContext) return; const F = L.fotos, w = cv.width = cv.clientWidth || 600, h = cv.height = 190, g = cv.getContext("2d");
  let lo = Infinity, hi = -Infinity, mx = 0, paso = Infinity; for (const f of F) for (const l of [...f.b, ...f.a]) { lo = Math.min(lo, l[0]); hi = Math.max(hi, l[0]); mx = Math.max(mx, l[1]); }
  const u = F.at(-1), ps = [...u.b, ...u.a].map(l => l[0]).sort((x, y) => x - y); for (let i = 1; i < ps.length; i++) if (ps[i] > ps[i - 1]) paso = Math.min(paso, ps[i] - ps[i - 1]);
  if (!(hi > lo) || !(mx > 0) || !Number.isFinite(paso)) return;
  const filas = Math.round((hi - lo) / paso) + 1, rh = Math.max(1, h / filas), cw = w / F.length, y = px => h - ((px - lo) / paso + 1) * rh, t0 = F[0].t, x = t => (t - t0) / Math.max(1, u.t - t0) * (w - cw);
  F.forEach((f, i) => { for (const [lado, c] of [["b", "53,224,111"], ["a", "255,75,69"]]) for (const l of f[lado]) { g.fillStyle = `rgba(${c},${Math.min(1, 0.08 + 0.92 * l[1] / mx).toFixed(2)})`; g.fillRect(i * cw, y(l[0]), Math.ceil(cw), Math.ceil(rh)); } });
  for (const b of L.grandes) if (b.t >= t0 && b.px >= lo && b.px <= hi) { g.strokeStyle = "#ff9e1b"; g.lineWidth = 1.5; g.beginPath(); g.arc(x(b.t), y(b.px) + rh / 2, 5, 0, 7); g.stroke(); }
  for (const e of L.ev) if (e.t >= t0 && e.px >= lo && e.px <= hi) { g.fillStyle = e.k === "iceberg" ? "#3ec9e8" : "#e24bd8"; g.fillRect(x(e.t) - 3, y(e.px) + rh / 2 - 3, 6, 6); }
  g.fillStyle = "#8d8a7a"; g.font = "11px IBM Plex Mono, monospace"; g.fillText(m2(hi), 4, 12); g.fillText(m2(lo), 4, h - 4);
}
/* ---- Puente local: la misma vista en vivo, alimentada por un programa en el equipo del usuario (bridge/puente.mjs) ---- */
// Si la página la sirve un puente local (normal en 8765 o una repetición en 8766), se conecta a ese mismo puente.
const SIM_SELF = typeof location !== "undefined" && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && !!location.port;
const SIM_BRIDGE = SIM_SELF ? "ws://" + location.host : "ws://127.0.0.1:8765";
// Solo se acepta una dirección del propio equipo: el puente nunca apunta a otra máquina.
const simBridgeUrl = u => (/^ws:\/\/(127\.0\.0\.1|localhost)(:\d{2,5})?\/?$/.test(String(u || "").trim()) ? String(u).trim() : SIM_BRIDGE);
const simLocal = () => simCfg().feed === "local";
// Velas del puente ({t,o,h,l,c,v}) al formato del gráfico, ordenadas y sin datos rotos.
function simBridgeBars(raw) {
  return (Array.isArray(raw) ? raw : []).filter(k => k && +k.t > 0).map(k => { const b = [simNyMin(+k.t), +k.o, +k.h, +k.l, +k.c, +k.v || 0]; b.ts = Math.floor(+k.t / 60000) * 60000; return b; })
    .filter(b => b.ts > 0 && b.slice(1, 5).every(x => Number.isFinite(x) && x > 0) && b[2] >= b[3]).sort((a, b) => a.ts - b.ts).slice(-600);
}
// Barra de la repetición (fase 5): el puente repite un día grabado y la página lo pausa o cambia la velocidad. Nunca adelanta eventos.
const SIM_VEL = [0.5, 1, 2, 4, 8, 16, 32];
function simRepPaint() {
  const el = document.getElementById("sim-rep"), r = SIM && SIM.rep; if (!el) return; if (!r) { el.hidden = true; return; }
  const hora = new Date(r.hora).toLocaleTimeString("es-MX", { timeZone: "America/New_York", hour12: false }), pct = r.total ? Math.round(r.hechos / r.total * 100) : 0;
  el.hidden = false;
  el.innerHTML = `<div class="sim-rep-top"><b class="am">REPETICIÓN</b> <span class="dim">día grabado, no es el mercado de ahora</span> · <b>${hora}</b> NY · ${pct}%${r.fin ? " · terminada" : ""}</div>
  <div class="sim-rep-ctl"><button type="button" class="btn" data-rep="${r.pausa ? "sigue" : "pausa"}" ${r.fin ? "disabled" : ""}>${r.pausa ? "▶ Seguir" : "⏸ Pausa"}</button>${SIM_VEL.map(v => `<button type="button" data-rep-vel="${v}" aria-pressed="${v === r.velocidad}">×${v}</button>`).join("")}</div>
  <div class="sim-rep-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
}
if (document.addEventListener) document.addEventListener("click", e => { const b = e.target.closest("[data-rep],[data-rep-vel]"); if (!b || !SIM || !SIM.ws || SIM.ws.readyState !== 1) return;
  SIM.ws.send(JSON.stringify(b.dataset.rep ? { type: "repeticion", accion: b.dataset.rep } : { type: "repeticion", accion: "velocidad", valor: +b.dataset.repVel })); });
// Conecta con el puente y resuelve con el historial; después cada operación y cada libro llegan por el mismo canal.
function simBridgeOpen() {
  return new Promise((res, rej) => {
    let ws, ready = false; const sym = SIM.fam, sub = ["NQ", "MNQ", "ES", "MES"].includes(simCfg().c) ? simCfg().c : sym; /* el puente separa el micro del mini */ try { ws = new WebSocket(simBridgeUrl(simCfg().feedUrl)); } catch (e) { return rej(e); }
    const to = setTimeout(() => { if (!ready) { rej(new Error("sin respuesta")); try { ws.close(); } catch (e) { /* ya cerrado */ } } }, 4000);
    SIM.ws = ws; SIM.flow = { coin: sym, cvd: 0, mTs: 0, mDelta: 0, tape: [], hist: [], since: Date.now() }; SIM.book = null; SIM.lib = libNuevo();
    ws.onopen = () => ws.send(JSON.stringify({ type: "subscribe", symbol: sub }));
    ws.onmessage = e => { if (!SIM || SIM.ws !== ws) return; let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (!m || m.symbol !== sub) return; SIM.wsAt = Date.now();
      if (m.type === "history") { if (ready) return; const bars = simBridgeBars(m.bars); if (bars.length < 5) { clearTimeout(to); rej(new Error("pocas velas")); try { ws.close(); } catch (err) { /* ya cerrado */ } return; } ready = true; clearTimeout(to); SIM.feedSrc = m.source === "demo" ? "demo" : "local"; res(bars); }
      else if (m.type === "repeticion") { SIM.rep = m; simRepPaint(); }
      else if (!ready || !SIM.live) return;
      else if (m.type === "trade") { libTrade(SIM.lib, m.price, m.size, m.side, +m.time); const r = simFlowAdd(SIM.flow, [{ coin: sym, side: m.side, px: m.price, sz: m.size, time: +m.time }], sym); if (r.last) simLivePrice(r.last, r.lastT, r.vol); }
      else if (m.type === "book") { const lv = a => (Array.isArray(a) ? a : []).map(l => ({ px: l[0], sz: l[1] })), bids = lv(m.bids), asks = lv(m.asks); const bt = +m.time || Date.now(); libBook(SIM.lib, m.bids, m.asks, bt); SIM.book = { ...simBookStats(bids, asks), ...libMedidas(SIM.lib, bt), bids: bids.slice(0, 5), asks: asks.slice(0, 5) }; if (Date.now() - (SIM.flowAt || 0) > 300) { SIM.flowAt = Date.now(); simFlow(); } } };
    ws.onerror = () => {};
    ws.onclose = () => { clearTimeout(to); if (!ready) return rej(new Error("cerrado")); if (SIM && SIM.ws === ws) { SIM.ws = null; simBridgeRetry(); } };
  });
}
// El puente se cayó con la práctica en marcha: se reintenta cada 3 segundos y, al volver, se repasa lo ocurrido vela a vela.
function simBridgeRetry() {
  setTimeout(() => { if (!SIM || !SIM.live || SIM.ws || !simLocal() || !document.getElementById("sim-cv")) return;
    simBridgeOpen().then(bars => { const lastTs = SIMLIVE.bars.length ? SIMLIVE.bars[SIMLIVE.bars.length - 1].ts : 0; for (const b of bars) if (b.ts > lastTs) { SIMLIVE.bars.push(b); if (SIM.pos || SIM.pend) simApply(b, " (mientras el puente estaba caído)"); }
      SIM.i = SIMLIVE.bars.length - 1; simSay("El puente local volvió a conectar."); simPaint(); }, () => simBridgeRetry()); }, 3000);
}
async function simLiveStart() {
  simPause(); const now = Date.now(), local = simLocal();
  try {
    let bars;
    if (local) bars = await simBridgeOpen();
    else { const c = await simPost({ type: "candleSnapshot", req: { coin: simCoin(), interval: "1m", startTime: now - 720 * 60000, endTime: now } });
      bars = (Array.isArray(c) ? c : []).map(k => { const b = [simNyMin(k.t), +k.o, +k.h, +k.l, +k.c, +k.v || 0]; b.ts = k.t; return b; }).filter(b => b.slice(1, 5).every(Number.isFinite)); SIM.feedSrc = "hl"; }
    if (bars.length < 5) throw new Error("sin velas");
    SIMLIVE = { date: "vivo " + new Date(now).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), live: true, bars };
  } catch (e) { SIM.live = false; if (!SIMS.some(s => s.date === SIM.date)) Object.assign(SIM, { date: SIMS[SIMS.length - 1].date, i: 30 });
    if (SIM.ws) { const w = SIM.ws; SIM.ws = null; try { w.close(); } catch (err) { /* ya cerrado */ } }
    simSay((local ? "No se pudo conectar al puente local en " + simBridgeUrl(simCfg().feedUrl) + " o aún no tiene cinco velas. Comprueba que el puente esté iniciado y que el contrato elegido aquí (NQ o MNQ) sea el mismo que envía Quantower. Si Chrome o Edge pide acceso a aplicaciones del dispositivo o red local, puedes pulsar «Permitir» para este sitio y volver a elegir «En vivo». Si ya lo bloqueaste, revisa los permisos junto a la barra de direcciones. También puedes abrir http://127.0.0.1:8765/#sim directamente desde tu equipo." : "No se pudo conectar con los precios en vivo. Revisa tu conexión y vuelve a intentarlo.") + " Mientras tanto puedes usar la repetición." + (SIM.resume ? " Tu posición en vivo sigue guardada." : ""), false); return false; }
  if (SIM.resume) { Object.assign(SIM, SIM.resume); delete SIM.resume; }
  SIM.live = true; SIM.date = SIMLIVE.date; SIM.i = SIMLIVE.bars.length - 1;
  if (!SIM.pos && !SIM.pend && simNewDay(SIM.run, now)) SIM.run = now;
  // Lo que pasó mientras la página estaba cerrada o en otra vista: se recorre vela a vela.
  if ((SIM.pos || SIM.pend) && SIM.lastTs) for (const b of SIMLIVE.bars) if (b.ts > SIM.lastTs && (SIM.pos || SIM.pend)) simApply(b, " (mientras no mirabas)");
  SIM.liveErr = 0; SIM.lastTs = now;
  const poll = async () => { if (!document.getElementById("sim-cv") || !SIM.live) return simPause();
    if (local) { if (!simWsLive() && ++SIM.liveErr === 5) { simSay("El puente local dejó de enviar datos. Tu stop y tu objetivo no se vigilan hasta que vuelva.", false); simInfo(); } else if (simWsLive()) SIM.liveErr = 0; return; } // con el puente nunca se mezclan precios del perpetuo
    try { const m = await simPost({ type: "allMids", dex: "xyz" }), p = +m[simCoin()]; if (!(p > 0)) throw new Error("precio"); SIM.ctx = { other: +m[SIM.fam === "ES" ? SIM_COINS.NQ : SIM_COINS.ES], vix: +m["xyz:VIX"] }; SIM.liveErr = 0; if (simWsLive()) simInfo(); else simLivePrice(p, Date.now()); } // con la transmisión activa, el precio llega por ella
    catch (e) { if (++SIM.liveErr === 5) { simSay("Se perdió la conexión con los precios en vivo. Tu stop y tu objetivo no se vigilan hasta que vuelva.", false); simInfo(); } } };
  SIM.timer = setInterval(poll, 2000); poll(); if (!local) simWsOpen(); simSave(); return true;
}
const simCfg = () => ({ c: "MNQ", qty: 1, stop: 20, target: 40, speed: 600, slip: 1, fee: 1.5, limit: 0, balance: 50000, tf: 1, setup: SIM_SETUPS[0], ...(SIM_SELF ? { feed: "local" } : {}), ...store.get("nq2.simcfg", {}) });
const simSes = () => (SIM.live && SIMLIVE.bars.length ? SIMLIVE : SIMS.find(s => s.date === SIM.date) || SIMS[SIMS.length - 1]);
const simBars = () => simSes().bars;
const simSave = () => store.set("nq2.simstate", SIM.resume ? { live: true, fam: SIM.fam, date: "vivo", i: 0, run: SIM.run, ...SIM.resume } : { fam: SIM.fam, date: SIM.date, i: SIM.i, pos: SIM.pos, pend: SIM.pend, run: SIM.run, live: !!SIM.live, lastTs: SIM.lastTs || 0 });
const simPaper = () => store.get("nq2.paper", []).filter(t => [t.entry, t.stop, t.exit, t.qty].every(Number.isFinite)); // una operación sin sus precios no se puede calcular
function simSay(msg, ok) { SIM.msg = msg; SIM.msgOk = ok !== false; }
function simPause() { if (SIM) { clearInterval(SIM.timer); SIM.timer = null; if (SIM.ws) { const w = SIM.ws; SIM.ws = null; try { w.close(); } catch (e) { /* ya cerrado */ } } } }

function simRecord(exit, qty, why) {
  const p = SIM.pos, cfg = simCfg(), b = simBars()[SIM.i];
  const t = { id: Date.now() + Math.random(), run: SIM.run, day: SIM.date, c: p.c, dir: p.dir, setup: p.setup, cond: p.cond || [], entry: p.entry, stop: p.stop0, exit, qty, plan: true, note: why, fee: cfg.fee, t0: p.at, t1: b[0] }, n = simNet(t);
  store.set("nq2.paper", [...simPaper(), t].slice(-500));
  simSay(`Cerrado ${qty} ${p.c} por ${why} en ${m2(exit)}: ${m2(n.pts)} puntos, ${n.r.toFixed(2)}R, $${m2(n.usd)} netos (simulado).`, n.usd >= 0);
}
function simClose(exit, why, part) {
  const p = SIM.pos; if (!p) return; const qty = part ? Math.floor(p.qty / 2) : p.qty; if (qty < 1) return simSay("Para cerrar la mitad hacen falta al menos 2 contratos.", false);
  simRecord(exit, qty, why); if (qty >= p.qty) SIM.pos = null; else p.qty -= qty; simSave();
}
function simOpen(o, price, slipTicks) {
  const s = o.dir === "short" ? -1 : 1, entry = price + s * slipTicks * 0.25; // el deslizamiento empeora la entrada
  SIM_COND_ON.clear(); document.querySelectorAll("#sim-conds [data-cond]").forEach(c => { c.checked = false; }); // cada entrada se marca de nuevo, a conciencia
  SIM.pos = { dir: o.dir, qty: o.qty, c: o.c, setup: o.setup, cond: o.cond || [], entry, stop: entry - s * o.stopPts, stop0: entry - s * o.stopPts, target: o.targetPts > 0 ? entry + s * o.targetPts : 0, at: simBars()[SIM.i][0] };
  SIM.pend = null; simSay(`${o.dir === "short" ? "Vendiste" : "Compraste"} ${o.qty} ${o.c} en ${m2(entry)}${slipTicks ? ` (incluye ${slipTicks} tick de deslizamiento)` : ""}. Simulado.`); simSave();
}
function simAdvance() {
  if (SIM.live) return; // en vivo el tiempo lo pone el mercado
  const bars = simBars(), cfg = simCfg();
  if (SIM.i >= bars.length - 1) { simPause(); if (SIM.pos) simClose(bars[SIM.i][4], "fin de la sesión"); SIM.pend = null; simSay((SIM.msg ? SIM.msg + " " : "") + "Fin de la sesión. Elige otra o reiníciala."); simSave(); return simPaint(); }
  SIM.i++; const b = bars[SIM.i];
  if (SIM.pos) { const x = simExit(SIM.pos, b); if (x) simClose(x.why === "stop" ? x.exit - (SIM.pos.dir === "short" ? -1 : 1) * cfg.slip * 0.25 : x.exit, x.why); }
  else if (SIM.pend) { const px = simPendingFill(SIM.pend, b); if (px != null) simOpen(SIM.pend, px, SIM.pend.type === "stop" ? cfg.slip : 0); }
  simSave(); simPaint();
}

// ---------- Dibujo ----------
// Velas de las sesiones anteriores. Con un año de historial son unas 100.000: se preparan una vez por sesión y tamaño de vela, no en cada dibujo.
let simPriorC = {};
function simPrior(list, date, tf) {
  if (simPriorC.list !== list || simPriorC.date !== date || simPriorC.tf !== tf) simPriorC = { list, date, tf, out: list.filter(s => s.date < date).flatMap(s => simAgg(s.bars, tf).map((b, k) => { const c = [...b]; c.prev = s.date; c.first = k === 0; return c; })) };
  return simPriorC.out;
}
// Eje de precios tras el ajuste manual: yzoom estira o encoge el rango alrededor de su centro y yoff lo desplaza (en puntos).
function simYView(hi, lo, yoff, yzoom) {
  const z = Math.max(0.2, Math.min(8, yzoom || 1)), mid = (hi + lo) / 2 + (yoff || 0), half = (hi - lo) / 2 * z;
  return { hi: mid + half, lo: mid - half };
}
function simDraw() {
  const cv = document.getElementById("sim-cv"); if (!cv || !SIM) return;
  const all = simBars(), seen = all.slice(0, SIM.i + 1), tf = simCfg().tf, cur = simAgg(seen, tf), dpr = window.devicePixelRatio || 1;
  // A la izquierda de la sesión que se repite quedan las sesiones anteriores completas: se llega a ellas arrastrando el gráfico.
  const prior = SIM.live ? [] : simPrior(SIMS, SIM.date, tf);
  const agg = prior.length ? [...prior, ...cur] : cur, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  SIM.zoom = clamp(SIM.zoom || 120, 20, 600); SIM.off = clamp(SIM.off || 0, 0, Math.max(0, agg.length - 10)); SIM.total = agg.length;
  const n = SIM.off || SIM.zoomSet ? SIM.zoom : Math.min(SIM.zoom, Math.max(45, cur.length)), end = agg.length - SIM.off, view = agg.slice(Math.max(0, end - n), end);
  const W = cv.clientWidth, H = cv.clientHeight || 420; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), p = SIM.pos, o = SIM.pend;
  const vw = simVwap(seen), prev = SIM.live ? null : SIMS[SIMS.findIndex(s => s.date === SIM.date) - 1], or = seen.filter(b => b[0] < 600), levels = [];
  if (!SIM.live && SIM.i >= 29 && or.length) levels.push([Math.max(...or.map(b => b[2])), "máx. apertura 30 min", css("--info")], [Math.min(...or.map(b => b[3])), "mín. apertura 30 min", css("--info")]);
  if (prev) levels.push([Math.max(...prev.bars.map(b => b[2])), "máx. sesión previa", css("--dim")], [Math.min(...prev.bars.map(b => b[3])), "mín. sesión previa", css("--dim")], [prev.bars[prev.bars.length - 1][4], "cierre previo", css("--dim")]);
  let hi = Math.max(...view.map(b => b[2])), lo = Math.min(...view.map(b => b[3]));
  for (const v of [p && p.entry, p && p.stop, p && p.target, o && o.price]) if (v > 0) { hi = Math.max(hi, v); lo = Math.min(lo, v); }
  const pad = (hi - lo) * 0.08 || 1; hi += pad; lo -= pad;
  if (SIM.yoff || (SIM.yzoom && SIM.yzoom !== 1)) ({ hi, lo } = simYView(hi, lo, SIM.yoff, SIM.yzoom));
  const PW = W - 74, VH = 46, CH = H - VH - 20, y = v => 6 + (hi - v) / (hi - lo) * CH, bw = PW / n, maxV = Math.max(1, ...view.map(b => b[5] || 0));
  g.fillStyle = css("--panel"); g.fillRect(0, 0, W, H); g.font = "11px monospace"; g.textBaseline = "middle";
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g.strokeStyle = css("--line"); g.beginPath(); g.moveTo(0, y(v)); g.lineTo(PW, y(v)); g.stroke(); g.fillStyle = css("--dim"); g.fillText(v.toFixed(2), PW + 6, y(v)); }
  const line = (v, col, label, dash) => { if (!(v > lo && v < hi)) return; g.strokeStyle = col; g.setLineDash(dash || [5, 4]); g.beginPath(); g.moveTo(0, y(v)); g.lineTo(PW, y(v)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillText(label, 6, y(v) - 7); };
  SIM.view = { hi, lo, CH, PW }; // para convertir un clic en precio
  const plan = p ? { e: p.entry, s: p.stop, t: p.target } : o ? { e: o.price, s: o.price - (o.dir === "short" ? -1 : 1) * o.stopPts, t: o.targetPts > 0 ? o.price + (o.dir === "short" ? -1 : 1) * o.targetPts : 0 } : null;
  if (plan) { const zone = (a, b, col) => { if (!(a > 0 && b > 0)) return; const y1 = Math.max(6, Math.min(y(a), y(b))), y2 = Math.min(6 + CH, Math.max(y(a), y(b))); if (y2 > y1) { g.globalAlpha = 0.13; g.fillStyle = col; g.fillRect(0, y1, PW, y2 - y1); g.globalAlpha = 1; } };
    zone(plan.e, plan.s, css("--down")); zone(plan.e, plan.t, css("--up")); }
  for (const [v, label, col] of levels) line(v, col, label, [2, 5]);
  SIM.bw = bw;
  view.forEach((b, k) => { const newDay = b.first || (!b.prev && k > 0 && view[k - 1].prev); // separador entre sesiones
    if (newDay) { g.strokeStyle = css("--amber-dim"); g.setLineDash([3, 4]); g.beginPath(); g.moveTo(k * bw, 0); g.lineTo(k * bw, H - 16); g.stroke(); g.setLineDash([]); g.fillStyle = css("--dim"); g.fillText(b.prev || SIM.date, k * bw + 4, 12); } });
  view.forEach((b, k) => { const x = k * bw + bw / 2, up = b[4] >= b[1]; g.strokeStyle = g.fillStyle = css(up ? "--up" : "--down"); g.globalAlpha = b.prev ? 0.6 : 1;
    g.beginPath(); g.moveTo(x, y(b[2])); g.lineTo(x, y(b[3])); g.stroke(); g.fillRect(x - bw * 0.35, Math.min(y(b[1]), y(b[4])), bw * 0.7, Math.max(1, Math.abs(y(b[1]) - y(b[4]))));
    g.globalAlpha = b.prev ? 0.25 : 0.45; const vh = (b[5] || 0) / maxV * VH; g.fillRect(x - bw * 0.35, H - 16 - vh, bw * 0.7, vh); g.globalAlpha = 1; });
  if (SIM.off > 0) { g.fillStyle = css("--amber"); g.fillText(`Viendo el pasado · ${SIM.off} velas atrás`, PW - 210, H - 24); }
  // VWAP: un punto por vela visible, tomado del último minuto de cada vela agregada
  const idxOf = new Map(seen.map((b, k) => [b[0], k])), lastSeen = seen[seen.length - 1][0];
  g.strokeStyle = css("--amber"); g.lineWidth = 1.5; g.beginPath(); let started = false;
  view.forEach((b, k) => { if (b.prev) return; const v = vw[idxOf.get(Math.min(b[0] + tf - 1, lastSeen)) ?? seen.length - 1], x = k * bw + bw / 2; if (v > lo && v < hi) { if (started) g.lineTo(x, y(v)); else g.moveTo(x, y(v)); started = true; } });
  g.stroke(); g.lineWidth = 1; const lastV = vw[vw.length - 1]; if (lastV > lo && lastV < hi) { g.fillStyle = css("--amber"); g.fillText("VWAP", PW - 38, y(lastV) - 8); }
  if (p) { const live = simNet({ ...p, stop: p.stop0, exit: seen[seen.length - 1][4], fee: 0 }), col = css(live.usd > 0 ? "--up" : live.usd < 0 ? "--down" : "--dim"), txt = `${live.usd >= 0 ? "+" : "−"}$${Math.abs(live.usd).toFixed(2)} · ${live.pts >= 0 ? "+" : ""}${live.pts.toFixed(2)} pts · ${live.r.toFixed(2)}R`;
    if (p.entry > lo && p.entry < hi) { g.font = "bold 12px monospace"; const tw = g.measureText(txt).width + 12; g.fillStyle = col; g.fillRect(PW - tw - 4, y(p.entry) - 9, tw, 18); g.fillStyle = "#000"; g.fillText(txt, PW - tw + 2, y(p.entry)); g.font = "11px monospace"; }
    line(p.entry, css("--fg"), "entrada " + p.entry.toFixed(2)); line(p.stop, css("--down"), "stop " + p.stop.toFixed(2)); line(p.target, css("--up"), "objetivo " + p.target.toFixed(2)); }
  if (o) { line(o.price, css("--amber"), `${o.type === "limit" ? "límite" : "stop"} ${o.dir === "short" ? "venta" : "compra"} ${o.price.toFixed(2)}`); line(plan.s, css("--down"), "stop " + plan.s.toFixed(2)); line(plan.t, css("--up"), "objetivo " + plan.t.toFixed(2)); }
  if (plan && plan.t > 0) { g.fillStyle = css("--fg"); g.fillText(`R:B 1 : ${(Math.abs(plan.t - plan.e) / Math.abs(plan.e - plan.s)).toFixed(2)}`, PW - 92, 14); }
  g.fillStyle = css("--dim"); g.textBaseline = "alphabetic"; [0, Math.floor(view.length / 2), view.length - 1].forEach(k => g.fillText(simClock(view[k][0]), Math.min(PW - 30, k * bw), H - 3));
}
function simInfo() {
  if (!document.getElementById("sim-cv")) return; // una respuesta tardía (conexión en vivo, puente) puede llegar cuando ya se salió de la vista
  const bars = simBars(), b = bars[SIM.i], p = SIM.pos, o = SIM.pend, box = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:15px">${v}</b></div>`, vw = simVwap(bars.slice(0, SIM.i + 1)).pop();
  let extra = box("Posición", "Sin posición");
  if (p) { const n = simNet({ ...p, stop: p.stop0, exit: b[4], fee: 0 }); extra = box("Posición", `${p.dir === "short" ? "Corto" : "Largo"} ${p.qty} ${p.c} · ${m2(p.entry)}`) + box("Resultado abierto", `${n.pts >= 0 ? "+" : ""}${m2(n.pts)} pts · ${n.r.toFixed(2)}R · $${m2(n.usd)}`, n.pts > 0 ? "up" : n.pts < 0 ? "down" : ""); }
  else if (o) extra = box("Orden pendiente", `${o.type === "limit" ? "Límite" : "Stop"} de ${o.dir === "short" ? "venta" : "compra"} · ${o.qty} ${o.c} en ${m2(o.price)}`, "am");
  document.getElementById("sim-info").innerHTML = `<div class="out" style="margin-top:8px">${SIM.live ? box("Modo", SIM.liveErr >= 5 ? "Sin conexión" : "● En vivo", SIM.liveErr >= 5 ? "down" : "up") : ""}${box("Hora de Nueva York", simClock(b[0]))}${box(SIM.live && SIM.feedSrc === "hl" ? (SIM.fam === "ES" ? "Precio S&P 500 (perp.)" : "Precio Nasdaq-100 (perp.)") : `Precio ${SIM.fam}`, m2(b[4]))}${SIM.live && SIM.ctx && SIM.ctx.other > 0 ? box(SIM.fam === "ES" ? "Nasdaq-100 (perp.)" : "S&P 500 (perp.)", m2(SIM.ctx.other)) + (SIM.ctx.vix > 0 ? box("VIX (perp.)", m2(SIM.ctx.vix)) : "") : ""}${box("VWAP", m2(vw))}${box("Frente al VWAP", (b[4] >= vw ? "+" : "") + m2(b[4] - vw) + " pts", b[4] >= vw ? "up" : "down")}${extra}</div>${SIM.msg ? `<div class="verdict ${SIM.msgOk ? "go" : "no"}" role="status">${SIM.msg}</div>` : ""}`;
  const acc = simAccount(simCfg().balance, simPaper(), p, b[4], SIM.run), money = v => `${v >= 0 ? "+" : "−"}$${m2(Math.abs(v))}`, tone = v => (v > 0 ? "up" : v < 0 ? "down" : "");
  const pnl = document.getElementById("sim-pnl");
  if (pnl) pnl.innerHTML = `<div class="simpnl"><div class="big ${acc.open ? tone(acc.open.usd) : ""}"><small>Resultado abierto</small><b>${acc.open ? money(acc.open.usd) : "Sin posición"}</b>${acc.open ? `<span>${acc.open.pts >= 0 ? "+" : ""}${m2(acc.open.pts)} pts · ${acc.open.r.toFixed(2)}R</span>` : ""}</div>
   <div><small>Realizado en esta práctica</small><b class="${tone(acc.today)}">${money(acc.today)}</b></div><div><small>Realizado total</small><b class="${tone(acc.realized)}">${money(acc.realized)}</b></div>
   <div><small>Saldo de la cuenta de práctica</small><b class="${tone(acc.equity - acc.start)}">$${m2(acc.equity)}</b></div>${store.get("nq2.strategyOn", false) && stratGet().goal > 0 ? `<div><small>Meta diaria · $${m2(stratGet().goal)}</small><b class="${tone(acc.today)}">${Math.max(0, Math.round(100 * acc.today / stratGet().goal))}%</b><div class="bar" style="margin-top:4px"><i style="width:${Math.max(0, Math.min(100, 100 * acc.today / stratGet().goal)).toFixed(0)}%"></i></div></div>` : ""}</div>`;
  const dis = (id, v) => { const e = document.getElementById(id); if (e) e.disabled = v; };
  dis("sim-now", !SIM.off && !SIM.yoff && (SIM.yzoom || 1) === 1);
  dis("sim-buy", !!p || !!o); dis("sim-sell", !!p || !!o); dis("sim-close", !p); dis("sim-half", !p || p.qty < 2); dis("sim-be", !p); dis("sim-cancel", !o);
  for (const id of ["sim-play", "sim-next", "sim-skip", "sim-reset", "sim-rand", "sim-date"]) dis(id, !!SIM.live);
  document.getElementById("sim-play").textContent = SIM.live ? "● En vivo" : SIM.timer ? "⏸ Pausa" : "▶ Reproducir";
  document.getElementById("sim-prog").style.width = SIM.live ? "100%" : (100 * SIM.i / (bars.length - 1)).toFixed(1) + "%";
  const md = document.getElementById("sim-mode"); if (md && document.activeElement !== md) md.value = SIM.live ? "live" : "replay";
  simFlow();
}
// Condiciones que se pueden marcar antes de entrar. Se guardan con la operación para medir después cuál acompaña a tus aciertos.
const SIM_CONDS = [["vwap", "A favor del VWAP"], ["nivel", "En un nivel marcado antes de la sesión"], ["absor", "Vi absorción o un delta que no avanza"], ["gamma", "A favor del régimen de gamma del día"], ["hora", "Dentro de mi horario"], ["plan", "Estaba en mi plan antes de abrir"]];
const SIM_COND_ON = new Set();
const SIM_COND_LIMIT = 10, SIM_COND_TEXT = 60;
function simConditionList(saved) {
  if (!Array.isArray(saved)) return SIM_CONDS;
  const seen = new Set(), list = [];
  let active = 0;
  for (const row of saved) {
    if (!Array.isArray(row)) continue;
    const [id, name, retired] = row;
    const label = typeof name === "string" ? name.trim().slice(0, SIM_COND_TEXT) : "";
    if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id) || !label || seen.has(id)) continue;
    if (retired !== true && active >= SIM_COND_LIMIT) continue;
    seen.add(id);
    if (retired !== true) active++;
    list.push([id, label, retired === true]);
  }
  return list;
}

function simEditCondition(list, action, id, text = "") {
  const label = text.trim();
  const row = list.find(c => c[0] === id);
  if (action === "retire" && row && !row[2]) return list.map(c => c === row ? [id, c[1], true] : c);
  if (!label || label.length > SIM_COND_TEXT) return null;
  if (action === "rename" && row && !row[2]) return list.map(c => c === row ? [id, label] : c);
  if (action === "add" && /^[\w-]{1,64}$/.test(id) && !row && list.filter(c => !c[2]).length < SIM_COND_LIMIT) return [...list, [id, label]];
  return null;
}

function simConditionsHtml(list) {
  return list.filter(c => !c[2]).map(([id, label]) =>
    `<label><input type="checkbox" data-cond="${esc(id)}" ${SIM_COND_ON.has(id) ? "checked" : ""}> ${esc(label)}</label>`
  ).join("") || '<p class="dim">Añade una condición en «Realismo y límites».</p>';
}

function simConditionsEditor(list) {
  const active = list.filter(c => !c[2]);
  return `${active.map(([id, label]) => `<form class="row" data-condition-id="${esc(id)}"><input name="condition" aria-label="Nombre de la condición" value="${esc(label)}" maxlength="${SIM_COND_TEXT}" required><button class="btn ghost" type="submit">Renombrar</button><button class="btn ghost" type="button" data-retire-cond>Quitar</button></form>`).join("")}
    ${active.length < SIM_COND_LIMIT ? `<form class="row" data-condition-add><input name="condition" aria-label="Nueva condición" maxlength="${SIM_COND_TEXT}" required><button class="btn ghost" type="submit">Añadir</button></form>` : '<p class="dim">Ya tienes 10 condiciones activas.</p>'}`;
}
// Por cada condición: resultado de las operaciones que la tenían marcada frente a las que no. Solo cuentan las operaciones guardadas con casillas.
function simByCond(rows, conds) {
  const tagged = rows.filter(t => Array.isArray(t.cond)), sum = a => ({ n: a.length, win: a.length ? a.filter(t => t.r > 0).length / a.length : 0, exp: a.length ? a.reduce((x, t) => x + t.r, 0) / a.length : 0 });
  return conds.map(([k, label, retired]) => ({ k, label: retired ? label + " (retirada)" : label,
    on: sum(tagged.filter(t => t.cond.includes(k))), off: sum(tagged.filter(t => !t.cond.includes(k))), retired: retired === true
  })).filter(c => !c.retired || c.on.n > 0);
}
// Intervalo de Wilson al 95 % para un porcentaje de aciertos: entre qué valores puede estar el real con esta muestra.
function simWinCI(w, n) {
  if (!(n > 0)) return null; const z = 1.96, p = w / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return { p, lo: Math.max(0, c - h), hi: Math.min(1, c + h) };
}
// Lo que dice la muestra frente al acierto mínimo para no perder: pérdida media ÷ (ganancia media + pérdida media), en R ya con comisiones.
function simEdge(rs) {
  const wins = rs.filter(r => r > 0), rest = rs.filter(r => r <= 0), avg = a => a.reduce((x, y) => x + y, 0) / a.length; if (!wins.length || !rest.length) return null;
  const aw = avg(wins), al = -avg(rest); if (!(al > 0)) return null;
  const be = al / (aw + al), ci = simWinCI(wins.length, rs.length), gap = Math.abs(ci.p - be);
  return { be, ci, aw, al, state: ci.lo > be ? "sobre" : ci.hi < be ? "bajo" : "duda", need: gap > 0.005 ? Math.ceil(1.96 * 1.96 * ci.p * (1 - ci.p) / (gap * gap)) : Infinity };
}
// Agrupa operaciones (con su R ya calculado) y resume cada grupo: cuántas, aciertos, total y esperanza en R.
function simGroups(rows, key) {
  const by = new Map(); for (const t of rows) { const k = key(t); if (k == null) continue; if (!by.has(k)) by.set(k, []); by.get(k).push(t.r); }
  return [...by].map(([k, a]) => { const total = a.reduce((x, y) => x + y, 0); return { k, n: a.length, win: a.filter(x => x > 0).length / a.length, total, exp: total / a.length }; });
}
const SIM_MIN_N = 5; // con menos operaciones un grupo todavía no dice nada
function simStats() {
  const list = simPaper().map(t => ({ ...t, ...simNet(t) })), run = list.filter(t => t.run === SIM.run), el = document.getElementById("sim-stats"); if (!el) return;
  const b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}">${v}</b></div>`, sg = x => (x > 0 ? "up" : x < 0 ? "down" : ""), r2 = x => (x > 0 ? "+" : "") + x.toFixed(2) + "R";
  const block = (rows, title) => { if (!rows.length) return ""; const m = simMetrics(rows.map(t => t.r)), wins = rows.filter(t => t.r > 0).length, usd = rows.reduce((a, t) => a + t.usd, 0), hold = rows.reduce((a, t) => a + Math.max(0, (t.t1 || 0) - (t.t0 || 0)), 0) / rows.length;
    const mn = Math.min(0, ...m.curve), mx = Math.max(0, ...m.curve), pts = m.curve.map((v, i) => `${(i / Math.max(1, m.curve.length - 1) * 300).toFixed(1)},${(30 - (v - mn) / ((mx - mn) || 1) * 28).toFixed(1)}`).join(" ");
    return `<h3 style="margin:14px 0 6px;color:var(--amber);font-size:12px;letter-spacing:.08em;text-transform:uppercase">${title}</h3><div class="out" style="margin-top:0">${b("Operaciones", rows.length)}${b("Aciertos", Math.round(100 * wins / rows.length) + "%")}${b("Esperanza", r2(m.total / rows.length), sg(m.total))}${b("Total", r2(m.total), sg(m.total))}${b("Neto simulado", "$" + m2(usd), sg(usd))}${b("Factor de beneficio", isFinite(m.pf) ? m.pf.toFixed(2) : "∞")}${b("Peor caída", "−" + m.maxDD.toFixed(2) + "R")}${b("Duración media", Math.round(hold) + " min")}</div>
    ${rows.length > 1 ? `<svg viewBox="0 0 300 32" preserveAspectRatio="none" role="img" aria-label="Curva de resultado acumulado en R" style="width:100%;height:46px;margin-top:6px;border:1px solid var(--line);background:var(--panel)"><polyline points="${pts}" fill="none" stroke="${m.total >= 0 ? "var(--up)" : "var(--down)"}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>` : ""}${(e => { if (!e) return ""; const pc = x => Math.round(100 * x) + "%";
      return `<p class="dim" style="font-size:12.5px;margin:6px 0 0">Aciertos ${pc(e.ci.p)} en ${rows.length} operaciones: con esta muestra el valor real puede estar entre ${pc(e.ci.lo)} y ${pc(e.ci.hi)} (95 %). Con tu ganancia media (+${e.aw.toFixed(2)}R) y tu pérdida media (−${e.al.toFixed(2)}R) hace falta más de ${pc(e.be)} para no perder. ${e.state === "sobre" ? "Todo el intervalo queda por encima: en esta muestra el resultado se distingue de la suerte." : e.state === "bajo" ? "Todo el intervalo queda por debajo: con estas reglas la práctica pierde y no parece casualidad." : "El intervalo cruza ese mínimo: todavía no se distingue de la suerte." + (isFinite(e.need) && e.need > rows.length ? ` Con esta diferencia harían falta unas ${e.need} operaciones para saberlo.` : "")}</p>`; })(simEdge(rows.map(t => t.r)))}`; };
  const tbl = (title, head, g) => `<div class="tw"><table><caption style="text-align:left;color:var(--amber);font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:0 0 6px">${title}</caption><tr><th>${head}</th><th>Ops.</th><th>Aciertos</th><th>Esperanza</th><th>Total R</th></tr>${g.map(x => `<tr${x.n < SIM_MIN_N ? ' class="dim"' : ""}><td>${esc(x.k)}</td><td>${x.n}</td><td>${Math.round(100 * x.win)}%</td><td class="${x.n < SIM_MIN_N ? "" : sg(x.exp)}">${r2(x.exp)}</td><td class="${x.n < SIM_MIN_N ? "" : sg(x.total)}">${r2(x.total)}</td></tr>`).join("")}</table></div>`;
  const bySetup = simGroups(list, t => t.setup || "Sin etiqueta").sort((a, c) => c.n - a.n), byHour = simGroups(list, t => (t.t0 ? String(Math.floor(t.t0 / 60)).padStart(2, "0") + ":00" : null)).sort((a, c) => (a.k < c.k ? -1 : 1)), byDir = simGroups(list, t => (t.dir === "short" ? "Cortos" : "Largos"));
  el.innerHTML = !list.length ? '<p class="dim">Aún no hay operaciones de práctica. Las métricas aparecen con la primera.</p>'
    : `${block(run, "Esta repetición")}${block(list, "Toda tu práctica")}
    <div class="grid fill" style="margin-top:12px;align-items:flex-start">${tbl("Por setup", "Setup", bySetup)}${byHour.length ? tbl("Por hora de entrada · Nueva York", "Hora", byHour) : ""}${tbl("Por dirección", "Dirección", byDir)}</div>
    ${(g => { const any = g.some(x => x.on.n + x.off.n > 0), cell = (x, weak) => `<td>${x.n}</td><td>${x.n ? Math.round(100 * x.win) + "%" : "—"}</td><td class="${weak || !x.n ? "" : sg(x.exp)}">${x.n ? r2(x.exp) : "—"}</td>`;
      return !any ? '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Marca las casillas de «¿Qué se cumple ahora?» antes de cada entrada y aquí verás, con tus operaciones, qué condiciones acompañan a tus aciertos.</p>'
        : `<div class="tw" style="margin-top:12px"><table><caption style="text-align:left;color:var(--amber);font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:0 0 6px">Por condición marcada al entrar</caption><tr><th rowspan="2">Condición</th><th colspan="3">Con ella</th><th colspan="3">Sin ella</th></tr><tr><th>Ops.</th><th>Aciertos</th><th>Esperanza</th><th>Ops.</th><th>Aciertos</th><th>Esperanza</th></tr>${g.map(x => { const weak = x.on.n < SIM_MIN_N || x.off.n < SIM_MIN_N; return `<tr${weak ? ' class="dim"' : ""}><td>${esc(x.label)}</td>${cell(x.on, weak)}${cell(x.off, weak)}</tr>`; }).join("")}</table></div>
    <p class="dim" style="font-size:12.5px;margin:6px 0 0">Cada fila compara tus operaciones con la casilla marcada frente a las que no la tenían. Atenuada = menos de ${SIM_MIN_N} operaciones en alguno de los dos lados. Muestra qué acompaña a tus resultados en la práctica; no demuestra que sea la causa.</p>`; })(simByCond(list, simConditionList(store.get("nq2.conds", null))))}
    <p class="dim" style="font-size:12.5px;margin:6px 0 0">Esperanza = R medio por operación, ya con comisiones. Las filas atenuadas tienen menos de ${SIM_MIN_N} operaciones: todavía no dicen nada. Son resultados de práctica simulada, no una predicción.</p>
    <div class="tw" style="margin-top:10px"><table><tr><th>Sesión</th><th>Hora</th><th>Operación</th><th>Entrada</th><th>Salida</th><th>Puntos</th><th>R</th><th>$ neto</th><th>Motivo</th></tr>${list.slice(-10).reverse().map(t => `<tr><td>${esc(t.day)}</td><td>${t.t0 ? simClock(t.t0) : ""}</td><td>${t.dir === "short" ? "Corto" : "Largo"} ${t.qty} ${esc(t.c)}</td><td>${m2(t.entry)}</td><td>${m2(t.exit)}</td><td class="${sg(t.pts)}">${m2(t.pts)}</td><td>${t.r.toFixed(2)}</td><td class="${sg(t.usd)}">${m2(t.usd)}</td><td>${esc(t.note || "")}</td></tr>`).join("")}</table></div>`;
}
function simRisk() {
  const el = document.getElementById("sim-risk"); if (!el) return; const v = id => parseFloat(String(document.getElementById("sim-" + id).value).replace(/,/g, "")) || 0;
  const val = SIM_VAL[document.getElementById("sim-c").value] || 2, qty = Math.floor(v("qty")), risk = v("stop") * val * qty, cfg = simCfg();
  el.innerHTML = qty >= 1 && v("stop") > 0 ? `Riesgo de esta orden: <b>$${m2(risk)}</b>${v("target") > 0 ? ` · objetivo a <b>${(v("target") / v("stop")).toFixed(2)}R</b>` : " · sin objetivo"} · comisión $${m2(cfg.fee * qty)}.` : "Pon contratos y un stop para ver el riesgo.";
}
function simPaint() { simDraw(); simInfo(); simStats(); }

// Escáner de reglas (src/reglas.js) con lo que se ve en la práctica: velas hasta la actual y, en vivo, flujo y libro.
// Seguimiento de avisos y modo «sin cobertura»: se reinician al cambiar de práctica. En vivo el reloj es el real; en repetición, una vela = un minuto.
function regLeerContrato(tipo, defecto) { const s = simCfg().c; return store.get(regContratoClave(tipo, s), s === 'MNQ' ? store.get('nq2.' + tipo, defecto) : defecto); }
let regG = null, regC = null, regDe = null, regVivo = null, regRes = null, regF = "";
function regPintar() { const o = document.getElementById("reg-out"); if (!o || !SIM) return; const vivo = !!SIM.live; if (regDe !== SIM || regVivo !== vivo) { regDe = SIM; regVivo = vivo; regG = vivo ? regSegSuma(regSegNuevo(), regLeerContrato('avisos', []), Date.now()) : regSegNuevo(); regC = cobNuevo(); regF = regFirma(regG); }
  const bars = simBars().slice(0, SIM.i + 1), t = vivo ? Date.now() : cobTiempo(SIM.date, bars); regRes = regEval(regLeerContrato('reglas', []), regMedidas(bars, SIM.live ? SIM.flow : null, SIM.live ? SIM.book : null), regLeerContrato('reglasCfg', {}));
  regSeguir(regG, regRes, t); cobPaso(regC, regRes, bars, t); if (cobAuto(regC, Date.now(), vivo)) console.log(cobResumen(regG, regC));
  // Solo en vivo se guardan: los avisos de una repetición no son historial.
  if (vivo && regF !== regFirma(regG)) { regF = regFirma(regG); store.set(regContratoClave('avisos', simCfg().c), regAvisosUnir(regG.hist, regLeerContrato('avisos', []))); } regPon(o, regResultHtml(regRes, regG)); const c = document.getElementById("cob-out"); if (c) regPon(c, cobHtml(regC, regRes, regG)); }
// ---------- Vista ----------
function sim() {
  const fam = simFam(simCfg().c);
  SIMS = simSessions(REPLAY, fam);
  if (!SIMS.length && fam === "ES") { store.set("nq2.simcfg", { ...simCfg(), c: "MNQ" }); return sim(); } // aún no hay sesiones de ES guardadas
  if (SIM && SIM.fam !== fam) { simPause(); SIM = null; SIMLIVE = { date: "", bars: [] }; }
  if (!SIMS.length) { $("#app").innerHTML = `<h1>Práctica · paper trading</h1><p class="dim">${typeof replayState !== "undefined" && replayState === "cargando" ? "Cargando las sesiones de práctica…" : "La página pública ya no publica velas de CME para practicar. Abre la práctica desde tu puente local (http://127.0.0.1:8765/#sim) con tus propias sesiones, o desde tu copia privada."}</p>`; return; }
  const cfg = simCfg(), saved0 = store.get("nq2.simstate", null), saved = saved0 && (saved0.fam || "NQ") === fam ? saved0 : null;
  if (SIM) simPause();
  const wantLive = SIM ? !!SIM.live || !!SIM.resume : !!(saved && saved.live);
  if (!SIM && saved && saved.live) SIM = { date: SIMS[SIMS.length - 1].date, i: 30, pos: null, pend: null, run: saved.run || Date.now(), timer: null, msg: "", msgOk: true, resume: { pos: saved.pos || null, pend: saved.pend || null, lastTs: saved.lastTs || 0 } };
  if (SIM && SIM.live && !SIMLIVE.bars.length) SIM.live = false;
  if (!SIM) { const ok = saved && SIMS.some(s => s.date === saved.date); SIM = ok ? { ...saved, timer: null, msg: saved.pos || saved.pend ? "Retomas la práctica donde la dejaste." : "", msgOk: true } : { date: SIMS[SIMS.length - 1].date, i: 30, pos: null, pend: null, run: Date.now(), timer: null, msg: "", msgOk: true }; }
  if (!SIM.live && !SIMS.some(s => s.date === SIM.date)) Object.assign(SIM, { date: SIMS[SIMS.length - 1].date, i: 30, pos: null, pend: null });
  SIM.fam = fam; SIM.i = Math.max(0, Math.min(SIM.i, simBars().length - 1));
  const inp = (id, l, v, extra) => `<label>${l}<input id="sim-${id}" inputmode="decimal" value="${v}" ${extra || ""}></label>`, st = 'style="padding:7px 10px;border:1px solid var(--line);background:var(--panel2);cursor:pointer"';
  const opt = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("");
  const conditions = simConditionList(store.get("nq2.conds", null));
  $("#app").innerHTML = `<h1>Práctica · paper trading sin dinero</h1>
  <p class="dim">Dos modos: <b>en vivo</b>, con el precio moviéndose en tiempo real, y <b>repetición</b> de ${REPLAY && REPLAY.synthetic ? "sesiones <b>simuladas</b> (generadas en tu navegador: no son el mercado; para sesiones reales abre la práctica desde tu puente local)" : "sesiones reales de NQ"} minuto a minuto. En los dos operas contratos simulados: nada de esto toca una cuenta real. Atajos: <kbd>Espacio</kbd> reproducir, <kbd>→</kbd> siguiente vela, <kbd>B</kbd> comprar, <kbd>S</kbd> vender, <kbd>C</kbd> cerrar.</p>
  <div class="simgrid"><section>
   <div class="row" style="margin:0 0 8px"><label class="dim" style="font-size:11px;letter-spacing:.06em;text-transform:uppercase">Modo <select id="sim-mode" ${st}>${opt([["replay", "Repetición de una sesión"], ["live", "En vivo · tiempo real"]], wantLive ? "live" : "replay")}</select></label>
    <label class="dim" style="font-size:11px;letter-spacing:.06em;text-transform:uppercase">Sesión <select id="sim-date" ${st}>${opt(SIMS.map(s => [s.date, `${s.date} · ${s.bars.length} min`]).reverse(), SIM.date)}</select></label>
    <label class="dim" style="font-size:11px;letter-spacing:.06em;text-transform:uppercase">Velas <select id="sim-tf" ${st}>${opt([[1, "1 minuto"], [5, "5 minutos"], [15, "15 minutos"]], cfg.tf)}</select></label>
    <button type="button" id="sim-rand" ${st}>Sesión y punto al azar</button></div>
   <div id="sim-pnl" aria-live="polite"></div>
   <canvas id="sim-cv" style="width:100%;height:420px;display:block;border:1px solid var(--line)" role="img" aria-label="Gráfico de velas de la sesión repetida, con volumen, VWAP y niveles"></canvas>
   <div class="bar" style="margin-top:4px" aria-hidden="true"><i id="sim-prog" style="width:0"></i></div>
   <div class="row" style="margin-top:8px" role="group" aria-label="Marcar precios en el gráfico"><span class="dim" style="font-size:11px;letter-spacing:.06em;text-transform:uppercase">Marcar en el gráfico</span>${[["entry", "Entrada"], ["stop", "Stop loss"], ["target", "Take profit"]].map(([k, t]) => `<button type="button" data-simtool="${k}" aria-pressed="false" ${st}>${t}</button>`).join("")}<button type="button" id="sim-zin" aria-label="Acercar" ${st}>＋</button><button type="button" id="sim-zout" aria-label="Alejar" ${st}>－</button><button type="button" id="sim-now" ${st}>Centrar · ir al presente</button><span class="dim" id="sim-toolmsg" style="font-family:var(--sans)">Elige una herramienta y haz clic en el gráfico. Arrastra el gráfico en cualquier dirección: a los lados para ver sesiones anteriores, arriba y abajo para mover los precios. La rueda o ＋ － acercan; Mayús + rueda estira el eje de precios; doble clic lo centra. Las líneas de stop, objetivo y orden también se arrastran.</span></div>
   <div class="row" style="margin-top:8px"><button type="button" class="btn" id="sim-play">▶ Reproducir</button><button type="button" id="sim-next" ${st}>Siguiente vela</button><button type="button" id="sim-skip" ${st}>+15 min</button><button type="button" id="sim-reset" ${st}>Reiniciar sesión</button>
    <select id="sim-speed" aria-label="Velocidad" ${st}>${opt([[1000, "1 vela por segundo"], [600, "Rápido"], [250, "Muy rápido"], [80, "Máximo"]], cfg.speed)}</select></div>
   <div id="sim-info"></div>
   <p class="dim" style="font-size:12.5px"><b>En vivo</b> el precio es el de un perpetuo que cotiza las 24 horas en Hyperliquid (Nasdaq-100 para NQ y MNQ, S&P 500 para ES y MES); llega por transmisión, operación a operación, y si la transmisión se corta se consulta cada 2 segundos. No son los futuros de CME: suelen ir a pocos puntos. El micro y el mini de cada índice comparten gráfico; cambia el valor del punto. Tu stop y tu objetivo se vigilan mientras esta vista esté abierta; al volver, se repasa lo que ocurrió entretanto. Línea ámbar: VWAP de la sesión. Punteadas azules: máximo y mínimo de los primeros 30 minutos. Punteadas grises: máximo, mínimo y cierre de la sesión anterior. Barras de abajo: volumen.</p></section>
  <section><h2 style="margin-top:0">Orden simulada</h2>
   <div class="row" style="margin:0 0 8px"><button type="button" class="btn" data-auto="sim">⚙ Calcular con el mercado</button></div><div data-auto-out="sim" role="status"></div>
   <form class="calc" id="sim-form" onsubmit="return false"><label>Setup<select id="sim-setup">${opt(SIM_SETUPS.map(s => [s, s]), cfg.setup)}</select></label><label>Contrato<select id="sim-c">${opt([["MNQ", "MNQ · micro Nasdaq · $2 por punto"], ["NQ", "NQ · mini Nasdaq · $20 por punto"], ["MES", "MES · micro S&P 500 · $5 por punto"], ["ES", "ES · mini S&P 500 · $50 por punto"]], cfg.c)}</select></label>
    ${inp("qty", "Contratos", cfg.qty)}${inp("stop", "Stop (puntos)", cfg.stop)}${inp("target", "Objetivo (puntos, 0 = sin objetivo)", cfg.target)}
    <label>Tipo de orden<select id="sim-type">${opt([["market", "A mercado"], ["auto", "En el precio marcado"], ["limit", "Límite (mejor precio)"], ["stop", "Stop (ruptura)"]], "market")}</select></label>${inp("price", "Precio de la orden", "", 'placeholder="solo límite o stop"')}</form>
   <p class="dim" id="sim-risk" style="margin:8px 0 0"></p>
   <fieldset id="sim-conds" style="border:1px solid var(--line);margin:10px 0 0;padding:8px 10px 10px"><legend style="font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--amber);padding:0 6px">¿Qué se cumple ahora? · márcalo antes de entrar</legend><div id="sim-condition-checks" class="sim-condition-checks">${simConditionsHtml(conditions)}</div></fieldset>
   <div class="row"><button type="button" class="btn" id="sim-buy" style="background:var(--up)">Comprar</button><button type="button" class="btn" id="sim-sell" style="background:var(--down)">Vender</button><button type="button" id="sim-cancel" ${st}>Cancelar orden</button></div>
   <div class="row" style="margin-top:8px"><button type="button" id="sim-close" ${st}>Cerrar todo</button><button type="button" id="sim-half" ${st}>Cerrar la mitad</button><button type="button" id="sim-be" ${st}>Stop a la entrada</button></div>
   <details class="box" style="margin-top:12px"><summary style="cursor:pointer">Realismo y límites</summary><form class="calc" id="sim-cfg" onsubmit="return false" style="margin-top:10px">${inp("slip", "Deslizamiento (ticks) en mercado y stop", cfg.slip)}${inp("fee", "Comisión ida y vuelta por contrato ($)", cfg.fee)}${inp("limit", "Pérdida máxima por repetición ($, 0 = sin límite)", cfg.limit)}${inp("balance", "Saldo inicial de la cuenta de práctica ($)", cfg.balance)}<label>Fuente del modo en vivo<select id="sim-feed"><option value="hl" ${cfg.feed === "local" ? "" : "selected"}>Perpetuo en Hyperliquid (sin instalar nada)</option><option value="local" ${cfg.feed === "local" ? "selected" : ""}>Puente local en este equipo</option></select></label><label>Dirección del puente local<input id="sim-feedUrl" value="${esc(simBridgeUrl(cfg.feedUrl))}" spellcheck="false"></label></form>
   <p class="dim" style="font-size:12.5px">El puente local es un programa que corre en tu equipo (<code>node bridge/puente.mjs</code>, incluido en el repositorio) y le pasa a esta página los datos de la fuente que tú tengas autorizada. Solo acepta direcciones de este equipo. Lo más seguro es abrir la página desde el propio puente, en <code>http://127.0.0.1:8765/#sim</code>: desde la página publicada el navegador puede pedirte permiso de red local o bloquear la conexión. Al cambiar la fuente, vuelve a elegir «En vivo».</p>
    <p class="dim" style="margin:8px 0 0">Una orden límite se ejecuta a su precio cuando una vela posterior lo toca; una stop, cuando lo rompe, con deslizamiento. Si una vela toca stop y objetivo, cuenta el stop. La práctica sigue siendo más benévola que el mercado real: no hay cola de órdenes ni huecos dentro del minuto.</p><h3>Editar condiciones de práctica</h3><div id="sim-condition-editor">${simConditionsEditor(conditions)}</div><p id="sim-condition-status" role="status"></p></details>
   <h2>Alertas de tu bot</h2><div id="sim-alerts">${pAlerts()}</div><p class="dim" style="font-size:12.5px">NQ y ES, tal como las recibió tu bot. Los directos de heatmap y gamma están en <a href="#directo">F5</a>.</p></section></div>
  ${vivoHtml()}
  <div id="sim-rep" class="box sim-rep" hidden></div>
  <div id="sim-flow" style="margin-bottom:14px"></div>
  <section id="sim-clc" aria-label="Escáner CLC de solo lectura"></section>
  <section class="box" id="sim-reglas" style="margin-bottom:14px"><h2 style="margin-top:0">Escáner de tus reglas</h2><div id="reg-out" aria-live="polite"></div><div id="cob-out"></div>${regFormHtml()}<p class="dim" style="font-size:12.5px">Revisa las reglas que tú escribes con los datos que ves aquí (en vivo, los del puente o la transmisión). Solo cuenta cuáles se cumplen: la decisión es tuya. El CVD, el delta y el libro existen solo en vivo. También está como panel lateral de Chrome (carpeta <code>extension/</code>).</p></section>
  ${stratHtml()}
  <section><h2>Tu práctica</h2><div id="sim-stats"></div>
   <div class="row"><button type="button" id="sim-csv" ${st}>Exportar a Excel (CSV)</button><button type="button" id="sim-wipe" ${st}>Borrar la práctica</button><button class="btn ghost" data-go="diario">Diario real (F9)</button></div></section>`;
  const el = id => document.getElementById(id), num = id => { const v = parseFloat(String(el("sim-" + id).value).replace(/,/g, "")); return isFinite(v) ? v : 0; }, on = (id, f) => el(id).addEventListener("click", f);
  { const raizCLC=el('sim-clc'); import('./scripts/panel-clc.mjs').then(({montarPanelCLC})=>{if(raizCLC?.isConnected)montarPanelCLC(raizCLC,{getSymbol:()=>simCfg().c,getReplaySession:()=>SIM&&!SIM.live?{id:String(SIM.run)+':'+SIM.date+':'+simCfg().c,day:SIM.date,simbolo:simCfg().c,modo:'repeticion'}:null,getStore:(k,d)=>store.get(k,d),setStore:(k,v)=>store.set(k,v)});}).catch(()=>{if(raizCLC?.isConnected)raizCLC.textContent='Panel CLC no disponible; vuelve a cargar la página.';}); }
  regWire(el("sim-reglas"), () => regLeerContrato('reglas', []), v => store.set(regContratoClave('reglas', simCfg().c), v), regPintar, () => regLeerContrato('reglasCfg', {}), v => store.set(regContratoClave('reglasCfg', simCfg().c), v));
  cobWire(el("sim-reglas"), () => ({ C: regC, G: regG, res: regRes }), () => regLeerContrato('reglas', []), v => store.set(regContratoClave('reglas', simCfg().c), v), () => regLeerContrato('reglasCfg', {}), v => store.set(regContratoClave('reglasCfg', simCfg().c), v), regPintar);
  const checks = el("sim-condition-checks"), editor = el("sim-condition-editor");
  checks.addEventListener("change", event => {
    const box = event.target.closest("[data-cond]");
    if (box) box.checked ? SIM_COND_ON.add(box.dataset.cond) : SIM_COND_ON.delete(box.dataset.cond);
  });
  const updateCondition = (action, id, label) => {
    const next = simEditCondition(simConditionList(store.get("nq2.conds", null)), action, id, label);
    if (!next) {
      el("sim-condition-status").textContent = "Escribe entre 1 y 60 caracteres. Puedes tener hasta 10 condiciones activas.";
      return;
    }
    store.set("nq2.conds", next);
    if (action === "retire") SIM_COND_ON.delete(id);
    checks.innerHTML = simConditionsHtml(next);
    editor.innerHTML = simConditionsEditor(next);
    el("sim-condition-status").textContent = "Condiciones guardadas.";
    simStats();
  };
  editor.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.target, id = form.dataset.conditionId;
    updateCondition(id ? "rename" : "add", id || crypto.randomUUID(), form.elements.condition.value);
  });
  editor.addEventListener("click", event => {
    const button = event.target.closest("[data-retire-cond]");
    if (button) updateCondition("retire", button.form.dataset.conditionId);
  });
  const saveCfg = () => store.set("nq2.simcfg", { c: el("sim-c").value, qty: Math.max(1, Math.floor(num("qty")) || 1), stop: num("stop"), target: num("target"), speed: +el("sim-speed").value, slip: Math.max(0, Math.floor(num("slip"))), fee: Math.max(0, num("fee")), limit: Math.max(0, num("limit")), balance: Math.max(0, num("balance")) || 50000, feed: el("sim-feed").value === "local" ? "local" : "hl", feedUrl: simBridgeUrl(el("sim-feedUrl").value), tf: +el("sim-tf").value, setup: el("sim-setup").value });
  const order = dir => {
    if (SIM.pos || SIM.pend) return; saveCfg(); let type = el("sim-type").value; const cfg = simCfg(), px = simBars()[SIM.i][4], price = Math.round(num("price") * 4) / 4;
    const lost = -simPaper().filter(t => t.run === SIM.run).reduce((a, t) => a + simNet(t).usd, 0);
    if (!(num("stop") > 0) || !(Math.floor(num("qty")) >= 1)) { simSay("Pon al menos 1 contrato y un stop mayor que cero: sin stop no hay R que medir.", false); return simPaint(); }
    const blk = stratBlock(-lost, simPaper().filter(t => t.run === SIM.run).length, simBars()[SIM.i][0]); if (blk) { simSay(blk, false); return simPaint(); }
    if (cfg.limit > 0 && lost >= cfg.limit) { simSay(`Llegaste a tu pérdida máxima de esta repetición ($${m2(cfg.limit)}). Es el límite que tú fijaste: reinicia o elige otra sesión.`, false); return simPaint(); }
    const lim = Math.min(...[cfg.limit, store.get("nq2.strategyOn", false) ? stratGet().maxLoss : 0].filter(x => x > 0)), val = SIM_VAL[cfg.c] || 2, over = simOverLimit(Number.isFinite(lim) ? lim : 0, lost, cfg.stop * val * cfg.qty, (cfg.fee + cfg.slip * 0.5 * val) * cfg.qty); // deslizamiento al entrar y al salir
    if (over) { simSay(`Con un stop completo perderías $${m2(over.total)} contando comisión y deslizamiento, y solo te quedan $${m2(over.left)} hasta tu pérdida máxima de $${m2(lim)}. Cabe con menos contratos o un stop más corto.`, false); return simPaint(); }
    if (type === "auto") { // precio marcado en el gráfico: límite si el precio tiene que venir, stop si tiene que romper
      if (!(price > 0)) { simSay("Marca primero el precio de entrada en el gráfico o escríbelo.", false); return simPaint(); }
      if (price === px) type = "market"; else type = (dir === "long" ? price < px : price > px) ? "limit" : "stop"; }
    const o = { dir, type, qty: cfg.qty, c: cfg.c, setup: cfg.setup, cond: [...SIM_COND_ON], stopPts: cfg.stop, targetPts: cfg.target, price };
    if (type === "market") simOpen(o, px, cfg.slip);
    else { const long = dir === "long", okSide = type === "limit" ? (long ? price < px : price > px) : (long ? price > px : price < px);
      if (!(price > 0) || !okSide) { simSay(type === "limit" ? `Una orden límite de ${long ? "compra va por debajo" : "venta va por encima"} del precio actual (${m2(px)}).` : `Una orden stop de ${long ? "compra va por encima" : "venta va por debajo"} del precio actual (${m2(px)}).`, false); return simPaint(); }
      SIM.pend = o; simSay(`Orden ${type === "limit" ? "límite" : "stop"} de ${long ? "compra" : "venta"} en ${m2(price)}: se ejecutará si una vela posterior ${type === "limit" ? "toca" : "rompe"} ese precio.`); simSave(); }
    simPaint(); };
  const restart = (i, date) => { simPause(); SIM.live = false; Object.assign(SIM, { date: date || SIM.date, i, pos: null, pend: null, run: Date.now(), msg: "", msgOk: true }); simSave(); simPaint(); };
  const toggle = () => { if (SIM.timer) simPause(); else SIM.timer = setInterval(() => { if (!el("sim-cv")) return simPause(); simAdvance(); }, +el("sim-speed").value); simInfo(); };
  on("sim-buy", () => order("long")); on("sim-sell", () => order("short"));
  on("sim-cancel", () => { SIM.pend = null; simSay("Orden pendiente cancelada."); simSave(); simPaint(); });
  on("sim-close", () => { simClose(simBars()[SIM.i][4], "cierre manual"); simPaint(); }); on("sim-half", () => { simClose(simBars()[SIM.i][4], "cierre parcial", true); simPaint(); });
  on("sim-be", () => { const p = SIM.pos, px = simBars()[SIM.i][4]; if (!p) return; if (p.dir === "short" ? px >= p.entry : px <= p.entry) simSay("El precio aún no está a favor: mover el stop a la entrada te sacaría ya.", false); else { p.stop = p.entry; simSay("Stop movido a la entrada. El R se sigue midiendo contra tu stop inicial."); simSave(); } simPaint(); });
  on("sim-next", () => { if (SIM.live) return; simPause(); simAdvance(); }); on("sim-skip", () => { if (SIM.live) return; simPause(); for (let k = 0; k < 15 && SIM.i < simBars().length - 1; k++) simAdvance(); });
  on("sim-reset", () => restart(30)); on("sim-rand", () => { const s = SIMS[Math.floor(Math.random() * SIMS.length)]; el("sim-date").value = s.date; restart(30 + Math.floor(Math.random() * Math.max(1, s.bars.length - 120)), s.date); });
  on("sim-play", () => { if (!SIM.live) toggle(); });
  el("sim-mode").addEventListener("change", e => {
    if (SIM.pos || SIM.pend) { simSay("Cierra la posición o cancela la orden antes de cambiar de modo.", false); e.target.value = SIM.live ? "live" : "replay"; return simPaint(); }
    if (e.target.value === "live") { simSay("Conectando con los precios en vivo…"); simInfo(); SIM.run = Date.now(); simLiveStart().then(ok => { if (ok) simSay("En vivo: el gráfico avanza con el mercado. Las órdenes se ejecutan al precio que ves."); simPaint(); }); }
    else restart(30, SIMS[SIMS.length - 1].date); });
  if (wantLive) simLiveStart().then(() => simPaint());
  el("sim-date").addEventListener("change", e => restart(30, e.target.value)); el("sim-tf").addEventListener("change", () => { saveCfg(); simDraw(); });
  el("sim-speed").addEventListener("change", () => { saveCfg(); if (SIM.timer) { simPause(); toggle(); } });
  el("sim-c").addEventListener("change", e => { const next = simFam(e.target.value); if (next === SIM.fam) return;
    if (SIM.pos || SIM.pend) { e.target.value = simCfg().c; simSay("Cierra la posición o cancela la orden antes de cambiar de índice.", false); return simPaint(); }
    if (next === "ES" && !simSessions(REPLAY, "ES").length && !SIM.live) { e.target.value = simCfg().c; simSay("Todavía no hay sesiones de ES guardadas para repetir (se descargan tras el cierre). En vivo sí puedes practicar ES.", false); return simPaint(); }
    const wasLive = SIM.live; saveCfg(); simPause(); store.set("nq2.simstate", { fam: next, live: wasLive }); SIM = null; SIMLIVE = { date: "", bars: [] }; sim(); });
  el("sim-form").addEventListener("input", simRisk); el("sim-cfg").addEventListener("change", () => { saveCfg(); simRisk(); });
  on("sim-wipe", () => { if (confirm("¿Borrar todas las operaciones de práctica?")) { store.set("nq2.paper", []); simStats(); } });
  on("sim-csv", () => { const q = v => '"' + String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"', rows = simPaper().map(t => { const n = simNet(t); return [t.day, t.t0 ? simClock(t.t0) : "", t.t1 ? simClock(t.t1) : "", t.c, t.dir, t.setup, t.entry, t.stop, t.exit, t.qty, n.pts, n.r.toFixed(2), n.usd.toFixed(2), t.note || ""]; });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + [["sesion", "entrada_hora", "salida_hora", "contrato", "direccion", "setup", "entrada", "stop_inicial", "salida", "contratos", "puntos", "R", "usd_neto", "motivo"], ...rows].map(r => r.map(q).join(",")).join("\r\n")], { type: "text/csv" })); a.download = "practica-nq.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  // Herramientas de gráfico: un clic fija la entrada, el stop o el objetivo. Con posición abierta, mueve su stop u objetivo.
  const setTool = k => { SIM.tool = SIM.tool === k ? null : k; document.querySelectorAll("[data-simtool]").forEach(b => { const on2 = b.dataset.simtool === SIM.tool; b.setAttribute("aria-pressed", on2); b.style.borderColor = on2 ? "var(--amber)" : ""; b.style.color = on2 ? "var(--amber)" : ""; });
    el("sim-cv").style.cursor = SIM.tool ? "crosshair" : ""; el("sim-toolmsg").textContent = SIM.tool ? "Haz clic en el gráfico a la altura del precio que quieras." : "Elige una herramienta y haz clic en el gráfico. Arrastra el gráfico en cualquier dirección: a los lados para ver sesiones anteriores, arriba y abajo para mover los precios. La rueda o ＋ － acercan; Mayús + rueda estira el eje de precios; doble clic lo centra. Las líneas de stop, objetivo y orden también se arrastran."; };
  document.querySelectorAll("[data-simtool]").forEach(b => b.addEventListener("click", () => setTool(b.dataset.simtool)));
  el("sim-cv").addEventListener("click", e => {
    if (!SIM.tool || !SIM.view) return; const r = el("sim-cv").getBoundingClientRect(), v = SIM.view, price = Math.round((v.hi - (e.clientY - r.top - 6) / v.CH * (v.hi - v.lo)) * 4) / 4, px = simBars()[SIM.i][4], p = SIM.pos, tool = SIM.tool;
    if (!(price > 0)) return;
    if (p && tool !== "entry") { const long = p.dir !== "short", below = price < px;
      if (tool === "stop") { if (long !== below) simSay(`El stop de un ${long ? "largo va por debajo" : "corto va por encima"} del precio actual.`, false); else { p.stop = price; simSay(`Stop movido a ${m2(price)}. El R se sigue midiendo contra tu stop inicial.`); } }
      else { if (long === below) simSay(`El objetivo de un ${long ? "largo va por encima" : "corto va por debajo"} del precio actual.`, false); else { p.target = price; simSay(`Objetivo movido a ${m2(price)}.`); } }
      simSave(); }
    else if (tool === "entry") { if (p) simSay("Ya hay una posición abierta: la entrada no se puede mover.", false); else { el("sim-price").value = price; el("sim-type").value = "auto"; simSay(`Entrada marcada en ${m2(price)}. Pulsa Comprar o Vender para dejar la orden.`); } }
    else { const ref = num("price") > 0 && el("sim-type").value !== "market" ? num("price") : px, d = Math.abs(ref - price); if (d > 0) { el("sim-" + tool).value = d; simSay(`${tool === "stop" ? "Stop" : "Objetivo"} a ${m2(d)} puntos de la entrada (${m2(price)}).`); } }
    setTool(null); simRisk(); simPaint(); });
  // Arrastrar: las líneas de stop y objetivo de la posición, o la de entrada de una orden pendiente (se lleva su stop y objetivo).
  const cvEl = el("sim-cv"), priceAt = e => { const r = cvEl.getBoundingClientRect(), v = SIM.view; return Math.round((v.hi - (e.clientY - r.top - 6) / v.CH * (v.hi - v.lo)) * 4) / 4; };
  const nearLine = e => { if (!SIM.view || SIM.tool) return null; const r = cvEl.getBoundingClientRect(), v = SIM.view, yOf = p => 6 + (v.hi - p) / (v.hi - v.lo) * v.CH, yy = e.clientY - r.top;
    const cands = SIM.pos ? [["stop", SIM.pos.stop], ["target", SIM.pos.target]] : SIM.pend ? [["entry", SIM.pend.price]] : [];
    return (cands.filter(c => c[1] > 0 && Math.abs(yOf(c[1]) - yy) <= 8).sort((a, b) => Math.abs(yOf(a[1]) - yy) - Math.abs(yOf(b[1]) - yy))[0] || [null])[0]; };
  let drag = null, pan = null;
  const zoomBy = f => { SIM.zoom = Math.max(20, Math.min(600, Math.round((SIM.zoom || 120) * f))); SIM.zoomSet = true; simDraw(); };
  cvEl.addEventListener("wheel", e => { e.preventDefault(); if (e.shiftKey) { SIM.yzoom = Math.max(0.2, Math.min(8, (SIM.yzoom || 1) * ((e.deltaY || e.deltaX) > 0 ? 1.15 : 0.87))); simDraw(); return simInfo(); } zoomBy(e.deltaY > 0 ? 1.15 : 0.87); }, { passive: false });
  cvEl.style.touchAction = "none"; // en pantalla táctil el dedo mueve el gráfico, no la página
  cvEl.addEventListener("dblclick", () => { SIM.yoff = 0; SIM.yzoom = 1; simDraw(); simInfo(); });
  on("sim-zin", () => zoomBy(0.75)); on("sim-zout", () => zoomBy(1.33)); on("sim-now", () => { SIM.off = 0; SIM.yoff = 0; SIM.yzoom = 1; simDraw(); simInfo(); });
  cvEl.addEventListener("pointerdown", e => { const k = nearLine(e); if (!k) { if (!SIM.tool) { pan = { x: e.clientX, y: e.clientY, off: SIM.off || 0, yoff: SIM.yoff || 0, unit: (SIM.view.hi - SIM.view.lo) / SIM.view.CH, moved: false }; try { cvEl.setPointerCapture(e.pointerId); } catch (err) { /* puntero sintético */ } } return; } drag = k; if (!SIM.live) simPause(); try { cvEl.setPointerCapture(e.pointerId); } catch (err) { /* puntero sintético o ya liberado */ } e.preventDefault(); });
  cvEl.addEventListener("pointermove", e => { if (pan) { const d = Math.round((e.clientX - pan.x) / (SIM.bw || 6)), dy = e.clientY - pan.y; if (d || Math.abs(dy) > 3) pan.moved = true; if (Math.abs(dy) > 3 || SIM.yoff !== pan.yoff) SIM.yoff = pan.yoff + dy * pan.unit; SIM.off = Math.max(0, Math.min(Math.max(0, (SIM.total || 0) - 10), pan.off + d)); cvEl.style.cursor = "grabbing"; return simDraw(); }
    if (!drag) { cvEl.style.cursor = SIM.tool ? "crosshair" : nearLine(e) ? "ns-resize" : ""; return; }
    const price = priceAt(e), px = simBars()[SIM.i][4], p = SIM.pos, o = SIM.pend;
    if (drag === "entry" && o) { if (simDragOk("entry", price, px, o.dir, o.type)) o.price = price; }
    else if (p && simDragOk(drag, price, px, p.dir)) p[drag] = price;
    simDraw(); });
  const endDrag = () => { if (pan) { pan = null; cvEl.style.cursor = ""; simInfo(); } if (!drag) return; const what = drag === "stop" ? "Stop" : drag === "target" ? "Objetivo" : "Entrada", v = drag === "entry" ? SIM.pend && SIM.pend.price : SIM.pos && SIM.pos[drag];
    drag = null; if (v > 0) simSay(`${what} movido a ${m2(v)} arrastrando la línea.`); simSave(); simPaint(); };
  cvEl.addEventListener("pointerup", endDrag); cvEl.addEventListener("pointercancel", endDrag);
  cvEl.style.touchAction = "none"; // en pantallas táctiles el dedo arrastra la línea en vez de desplazar la página
  SIM.keys = e => { if (!el("sim-cv") || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), map = { " ": () => { if (!SIM.live) toggle(); }, arrowright: () => { if (!SIM.live) { simPause(); simAdvance(); } }, b: () => order("long"), s: () => order("short"), c: () => { simClose(simBars()[SIM.i][4], "cierre manual"); simPaint(); } };
    if (map[k]) { e.preventDefault(); map[k](); } };
  document.removeEventListener("keydown", window.__simKeys); window.__simKeys = e => SIM && SIM.keys && SIM.keys(e); document.addEventListener("keydown", window.__simKeys);
  simRisk(); simPaint(); stratWire();
}
window.addEventListener("resize", () => { if (document.getElementById("sim-cv")) simDraw(); });
window.addEventListener("hashchange", () => { if (SIM) simPause(); });
// Las velas llegan después de pintar: al recibirlas se repinta la vista que las usa, salvo que estés escribiendo en ella.
// Sesiones SIMULADAS para la página pública, que no publica velas de CME: paseo aleatorio con semilla fija, generado en el navegador. No son el mercado.
function simSynth() {
  let x = 20261215; const rnd = () => { x |= 0; x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const q = v => Math.round(v * 4) / 4, day = (n, base, vol) => { let c = base; const bars = []; for (let m = 570; m < 960; m++) { const o = c, k = m < 600 || m >= 930 ? 1.8 : 1, d = (rnd() + rnd() + rnd() - 1.5) * vol * k; c = q(Math.max(1, o + d)); const h = q(Math.max(o, c) + rnd() * vol * k * 0.6), l = q(Math.min(o, c) - rnd() * vol * k * 0.6); bars.push([m, o, h, l, c, Math.round((300 + rnd() * 900) * k)].join(",")); } return { date: "simulada-" + String(n + 1).padStart(2, "0"), bars, close: c }; };
  const run = (base, vol) => { const out = []; for (let n = 0; n < 10; n++) { const s = day(n, base, vol); base = s.close; out.push({ date: s.date, bars: s.bars }); } return out; };
  return { source: "Simulado en el navegador · no es el mercado", synthetic: true, sessions: run(20000, 9), sessionsES: run(5000, 2.2) };
}
let replayState = typeof REPLAY !== "undefined" && simSessions(REPLAY).length ? "ok" : "cargando";
fetch("data/replay.json").then(r => r.ok ? r.json() : null).catch(() => null).then(j => { if (!(j && simSessions(j).length)) { if (replayState === "ok") return; j = simSynth(); } REPLAY = j; replayState = "ok"; const h = location.hash, typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement && document.activeElement.tagName); if (h === "#sim" && !(SIM && (SIM.pos || SIM.pend))) sim(); else if ((h === "#tpsl" || h === "#panel") && !typing && typeof render === "function") render(); }).catch(() => { if (replayState !== "ok") replayState = "error"; });
