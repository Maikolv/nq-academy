/* ============ OBSERVATORIO: contrato v2, reloj, calidad y cálculos con procedencia ============ */
// Funciones puras: no tocan la página ni la red. Precios del motor en ticks enteros; tamaños en contratos.
// Un valor que no se puede calcular es null con su motivo; nunca se inventa.

const OBS_VERSION = "obs-1";
const OBS_STATES = ["OBSERVADO", "DERIVADO_DE_EVENTOS", "AGREGADO", "ESTIMADO_DE_BARRAS", "CONTEXTO_EXTERNO", "SIMULADO", "NO_DISPONIBLE", "BLOQUEADO_POR_DERECHOS", "VENCIDO"];
// Especificaciones de referencia (CME). Verificar contra cmegroup.com antes de operar.
const OBS_SPECS = { NQ: { tick: 0.25, tickUsd: 5, pointUsd: 20 }, MNQ: { tick: 0.25, tickUsd: 0.5, pointUsd: 2 }, ES: { tick: 0.25, tickUsd: 12.5, pointUsd: 50 }, MES: { tick: 0.25, tickUsd: 1.25, pointUsd: 5 } };
const OBS_MONTHS = "FGHJKMNQUVXZ";

// Raíz, mes de contrato («2027-03») y si es continuo, a partir del símbolo del proveedor: NQH7, NQH27, MNQZ2026, NQ.c.0, NQ.v.0, NQ.
function obsSymbol(raw, now = Date.now()) {
  const s = String(raw || "").trim().toUpperCase(), m = /^(MNQ|NQ|MES|ES)(?:([FGHJKMNQUVXZ])(\d{1,4}))?(\.[CVN]\.\d+)?$/.exec(s.replace(/\s+/g, ""));
  if (!m) return { root: null, contractMonth: null, continuous: false, reason: "SIMBOLO_NO_RECONOCIDO" };
  if (m[4]) return { root: m[1], contractMonth: null, continuous: true, reason: "SERIE_CONTINUA" };
  if (!m[2]) return { root: m[1], contractMonth: null, continuous: false, reason: "SIN_VENCIMIENTO" };
  const y0 = new Date(now).getUTCFullYear(), d = m[3], n = d.length >= 4 ? +d : d.length === 2 ? 2000 + +d : (y => (y < y0 - 1 ? y + 10 : y))(y0 - (y0 % 10) + +d); // un dígito: la década más cercana que no esté vencida
  return { root: m[1], contractMonth: `${n}-${String(OBS_MONTHS.indexOf(m[2]) + 1).padStart(2, "0")}`, continuous: false, reason: null };
}

// Vencimiento trimestral de los índices de CME: tercer viernes; el volumen suele pasar al siguiente el jueves de 8 días antes (convención de roll).
function obsExpiry(y, mo) { const d = new Date(Date.UTC(y, mo - 1, 1)), first = (5 - d.getUTCDay() + 7) % 7 + 1; return Date.UTC(y, mo - 1, first + 14); }
function obsFrontMonth(now = Date.now()) {
  const t = new Date(now); let y = t.getUTCFullYear();
  for (let k = 0; k < 6; k++) for (const mo of [3, 6, 9, 12]) { const yy = y + k, roll = obsExpiry(yy, mo) - 8 * 864e5; if (roll > now) return `${yy}-${String(mo).padStart(2, "0")}`; }
  return null;
}

// Sesión de CME para índices (hora de Nueva York): RTH 9:30–16:00; pausa diaria 17:00–18:00; cerrado del viernes 17:00 al domingo 18:00.
function obsSession(ms, holidays = {}) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  const min = +p.hour * 60 + +p.minute, wd = p.weekday, day = `${p.year}-${p.month}-${p.day}`;
  if (holidays[day] && holidays[day].closed) return "CERRADO";
  if (wd === "Sat" || (wd === "Fri" && min >= 1020) || (wd === "Sun" && min < 1080)) return "CERRADO";
  if (min >= 1020 && min < 1080) return "PAUSA";
  return wd !== "Sun" && min >= 570 && min < 960 ? "RTH" : "ETH";
}

// Contrato v2. Acepta v1 (trade/book/bar del puente) y v2. Devuelve { ev } o { error }.
// Precios a ticks enteros; un precio fuera de la rejilla del tick se rechaza. Lo desconocido queda null con su motivo en «reasons».
function obsV2(m, ctx = {}) {
  if (!m || typeof m !== "object") return { error: "NO_ES_OBJETO" };
  const v2 = m.schemaVersion === 2, sym = obsSymbol(v2 ? m.originalSymbol : m.symbol, ctx.now), root = v2 ? m.canonicalSymbol || sym.root : sym.root, spec = OBS_SPECS[root];
  if (!spec) return { error: "SIMBOLO_NO_RECONOCIDO" };
  const type = m.type, tick = spec.tick, reasons = {}, toT = p => { const x = +p; if (!(x > 0)) return NaN; const k = x / tick; return Math.abs(k - Math.round(k)) < 1e-6 ? Math.round(k) : NaN; };
  const src = v2 ? m.payload || {} : m, num = x => (x === null || x === undefined || x === "" ? null : Number.isFinite(+x) ? +x : null);
  let payload;
  if (type === "trade") {
    const pt = v2 ? +src.priceTicks : toT(src.price), size = num(src.size), side = ["B", "A", "N"].includes(src.side) ? src.side : null;
    if (!Number.isInteger(pt) || pt <= 0) return { error: "PRECIO_FUERA_DE_TICK" };
    if (!(size > 0)) return { error: "TAMANO_INVALIDO" };
    if (!side) reasons.side = "LADO_NO_INFORMADO";
    payload = { priceTicks: pt, size, side: side || "N" };
  } else if (type === "book") {
    const lv = a => (Array.isArray(a) ? a : []).map(l => [v2 ? +l[0] : toT(l[0]), num(l[1])]).filter(l => Number.isInteger(l[0]) && l[0] > 0 && l[1] >= 0);
    payload = { bids: lv(src.bids).sort((a, b) => b[0] - a[0]), asks: lv(src.asks).sort((a, b) => a[0] - b[0]) };
    if (!payload.bids.length && !payload.asks.length) return { error: "LIBRO_VACIO" };
  } else if (type === "bar") {
    const conv = v2 ? x => +x : toT, b = { o: conv(src.o), h: conv(src.h), l: conv(src.l), c: conv(src.c) };
    if (![b.o, b.h, b.l, b.c].every(Number.isInteger) || b.h < b.l || b.o > b.h || b.o < b.l || b.c > b.h || b.c < b.l) return { error: "VELA_INVALIDA" };
    payload = { ...b, v: num(src.v), t: num(v2 ? src.t : m.t) };
  } else return { error: "TIPO_DESCONOCIDO" };
  const sourceTimestamp = num(v2 ? m.sourceTimestamp : type === "bar" ? m.t : m.time);
  if (sourceTimestamp == null) reasons.sourceTimestamp = "SIN_TIMESTAMP_DE_FUENTE";
  const receivedTimestamp = num(v2 ? m.receivedTimestamp : ctx.receivedAt);
  if (receivedTimestamp == null) reasons.receivedTimestamp = "SIN_TIMESTAMP_DE_RECEPCION";
  const sequence = num(v2 ? m.sequence : null); if (sequence == null) reasons.sequence = "SIN_SECUENCIA";
  const contractMonth = (v2 ? m.contractMonth : null) || sym.contractMonth; if (!contractMonth) reasons.contractMonth = sym.reason || "SIN_VENCIMIENTO";
  const pick = (k, d) => (v2 && m[k] !== undefined ? m[k] : ctx[k] !== undefined ? ctx[k] : d);
  return { ev: {
    schemaVersion: 2, sourceId: pick("sourceId", null), feedMode: pick("feedMode", "DESCONOCIDO"), rights: pick("rights", "DESCONOCIDO"), exchange: pick("exchange", null),
    originalSymbol: v2 ? m.originalSymbol : m.symbol, canonicalSymbol: root, contractMonth, tickSize: tick, pointValue: spec.pointUsd,
    bookMode: pick("bookMode", null), depth: type === "book" ? Math.max(payload.bids.length, payload.asks.length) : null, aggregation: pick("aggregation", null),
    sourceTimestamp, receivedTimestamp, sequence, snapshotId: pick("snapshotId", null), type, payload, reasons } };
}

// Integridad de una secuencia de eventos de una misma fuente: huecos, duplicados, desorden y reinicios declarados con snapshot.
function obsSequence(evs) {
  const out = { gaps: [], dups: 0, outOfOrder: 0, resets: 0, missing: 0, ok: true }; let last = null; const seen = new Set();
  for (const e of evs) {
    const s = e.sequence; if (s == null) { out.missing++; continue; }
    if (seen.has(s) && !(e.snapshotId && e.isSnapshot)) { out.dups++; continue; }
    if (last != null && s < last) { if (e.isSnapshot) { out.resets++; seen.clear(); } else { out.outOfOrder++; continue; } }
    else if (last != null && s > last + 1) out.gaps.push([last + 1, s - 1]);
    seen.add(s); last = s;
  }
  out.ok = !out.gaps.length && !out.dups && !out.outOfOrder && !out.missing; return out;
}

// Reloj virtual del replay: solo lo que ya había llegado en el instante t (por hora de recepción, o de fuente si no hay otra).
// Lo publicado después (COT del viernes, un dato revisado, un pivote confirmado) lleva su propia hora de disponibilidad.
const obsAt = e => (e.availableAt != null ? e.availableAt : e.receivedTimestamp != null ? e.receivedTimestamp : e.sourceTimestamp);
function obsAvailable(evs, t) { return evs.filter(e => obsAt(e) != null && obsAt(e) <= t).sort((a, b) => obsAt(a) - obsAt(b)); }
// Latencia en ms, o null si falta una de las dos horas. Un dato más viejo que maxMs se marca VENCIDO.
function obsLatency(e) { return e.sourceTimestamp != null && e.receivedTimestamp != null ? e.receivedTimestamp - e.sourceTimestamp : null; }
function obsStale(e, now, maxMs) { const t = obsAt(e); return t == null || now - t > maxMs; }

/* ---------- Libro (BBO / MBP) ---------- */
// Mid y spread en ticks; profundidad de N niveles; imbalance con pesos explícitos; microprice de nivel 1.
function obsBook(book, n = 5, weights = null) {
  const b = (book && book.bids) || [], a = (book && book.asks) || [];
  if (!b.length || !a.length) return { mid: null, spread: null, depthBid: null, depthAsk: null, imbalance: null, microprice: null, reason: "FALTA_UN_LADO_DEL_LIBRO" };
  const w = weights || Array.from({ length: n }, () => 1), take = s => s.slice(0, n), sum = s => take(s).reduce((x, l, i) => x + l[1] * (w[i] ?? 0), 0);
  const db = take(b).reduce((x, l) => x + l[1], 0), da = take(a).reduce((x, l) => x + l[1], 0), wb = sum(b), wa = sum(a), [pb, qb] = b[0], [pa, qa] = a[0];
  return { mid: (pb + pa) / 2, spread: pa - pb, depthBid: db, depthAsk: da, levels: Math.min(n, b.length, a.length), imbalance: wb + wa > 0 ? (wb - wa) / (wb + wa) : null,
    microprice: qb + qa > 0 ? (pa * qb + pb * qa) / (qb + qa) : null, crossed: pa <= pb, reason: pa <= pb ? "LIBRO_CRUZADO" : null };
}

/* ---------- Operaciones ---------- */
// Umbral de operación grande por contrato (declarado, ajustable). MNQ es 1/10 de NQ en valor: su umbral es 10 veces mayor en contratos.
const OBS_BIG = { NQ: 20, MNQ: 200, ES: 50, MES: 500 };
// Volumen agresivo, delta, CVD con reinicio declarado, operaciones sin lado y footprint por tick. Los trades «N» no entran en el delta.
function obsTrades(trades, opt = {}) {
  const reset = opt.resetAt || [], big = opt.big ?? OBS_BIG[opt.symbol] ?? 20, fp = new Map(), cvd = [];
  let buy = 0, sell = 0, unk = 0, cum = 0, r = 0; const large = [];
  const sorted = [...trades].sort((x, y) => (x.t ?? 0) - (y.t ?? 0));
  for (const x of sorted) {
    while (r < reset.length && x.t >= reset[r]) { cum = 0; r++; }
    if (x.side === "B") { buy += x.size; cum += x.size; } else if (x.side === "A") { sell += x.size; cum -= x.size; } else { unk += x.size; continue; }
    const c = fp.get(x.priceTicks) || [0, 0]; c[x.side === "B" ? 1 : 0] += x.size; fp.set(x.priceTicks, c);
    if (x.size >= big) large.push(x); cvd.push([x.t, cum]);
  }
  const tot = buy + sell + unk;
  return { buy, sell, unknown: unk, unknownPct: tot ? unk / tot : null, delta: buy - sell, cvd, footprint: [...fp].sort((p, q) => q[0] - p[0]), large, bigThreshold: big };
}
// VWAP de transacciones (precio × tamaño / tamaño) frente al VWAP de barras con precio típico (H+L+C)/3: no son lo mismo.
function obsVwapTrades(trades) { let pv = 0, v = 0; for (const x of trades) { pv += x.priceTicks * x.size; v += x.size; } return v > 0 ? pv / v : null; }
function obsVwapBars(bars) { let pv = 0, v = 0; for (const b of bars) { if (!(b.v > 0)) continue; pv += (b.h + b.l + b.c) / 3 * b.v; v += b.v; } return v > 0 ? pv / v : null; }

// Perfil por precio (ticks): POC = más volumen; empate → el precio más cercano al centro del rango y, si persiste, el más bajo.
// Área de valor: desde el POC se añade cada vez la fila vecina con más volumen (empate → arriba) hasta reunir «pct» del total.
function obsProfile(rows, pct = 0.7) {
  const r = rows.filter(x => x[1] > 0).sort((a, b) => b[0] - a[0]); if (!r.length) return null;
  const tot = r.reduce((s, x) => s + x[1], 0), mid = (r[0][0] + r[r.length - 1][0]) / 2; let pi = 0;
  r.forEach((x, i) => { const p = r[pi]; if (x[1] > p[1] || (x[1] === p[1] && (Math.abs(x[0] - mid) < Math.abs(p[0] - mid) || (Math.abs(x[0] - mid) === Math.abs(p[0] - mid) && x[0] < p[0])))) pi = i; });
  let a = pi, b = pi, acc = r[pi][1];
  while (acc < tot * pct && (a > 0 || b < r.length - 1)) { const up = a > 0 ? r[a - 1][1] : -1, dn = b < r.length - 1 ? r[b + 1][1] : -1; if (up >= dn) acc += r[--a][1]; else acc += r[++b][1]; }
  return { poc: r[pi][0], vah: r[a][0], val: r[b][0], total: tot, coverage: acc / tot };
}

/* ---------- Volatilidad y riesgo ---------- */
// Volatilidad realizada: desviación de los rendimientos logarítmicos. «scale» declara la convención (p. ej. √(390·252) para minutos de RTH anualizados).
function obsRealizedVol(closes, scale = 1) {
  const r = []; for (let i = 1; i < closes.length; i++) if (closes[i] > 0 && closes[i - 1] > 0) r.push(Math.log(closes[i] / closes[i - 1]));
  if (r.length < 2) return null; const m = r.reduce((s, x) => s + x, 0) / r.length, v = r.reduce((s, x) => s + (x - m) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v) * scale;
}
// Riesgo de un stop en ticks, puntos, dólares y R. NQ y MNQ tienen multiplicadores distintos: nunca se mezclan.
function obsRisk(stopTicks, contracts, symbol, rUsd = null) {
  const s = OBS_SPECS[symbol]; if (!s || !(stopTicks > 0) || !(contracts > 0)) return null;
  const usd = stopTicks * s.tickUsd * contracts; return { ticks: stopTicks, points: stopTicks * s.tick, usd, r: rUsd > 0 ? usd / rUsd : null };
}

/* ---------- QT01–QT03 (definiciones propias y auditables; la fórmula exacta de Quantower se desconoce) ---------- */
// QT01: delta de la barra × rango de la barra (contratos·puntos). bars: { delta, h, l } en puntos.
function obsDeltaFlow(bar) { return bar && Number.isFinite(bar.delta) && bar.h >= bar.l ? bar.delta * (bar.h - bar.l) : null; }
// Pivotes con n barras a cada lado, confirmados n barras después. Devuelve [{ i, kind, confirmedAt }].
function obsPivots(bars, n = 3) {
  const out = [];
  for (let i = n; i < bars.length - n; i++) {
    const w = bars.slice(i - n, i + n + 1), hi = w.every((b, k) => k === n || b.h < bars[i].h), lo = w.every((b, k) => k === n || b.l > bars[i].l);
    if (hi) out.push({ i, kind: "H", confirmedAt: i + n }); if (lo) out.push({ i, kind: "L", confirmedAt: i + n });
  }
  return out;
}
// QT02: en la barra k, delta acumulado desde el último pivote CONFIRMADO en k o antes (desde la barra del pivote). Sin pivote confirmado: null.
function obsDeltaRotation(bars, n = 3) {
  const piv = obsPivots(bars, n); let p = -1;
  return bars.map((_, k) => { while (p + 1 < piv.length && piv[p + 1].confirmedAt <= k) p++; if (p < 0) return null; let s = 0; for (let j = piv[p].i; j <= k; j++) s += bars[j].delta; return s; });
}
// QT03: delta acumulado desde que se marcó el máximo (y el mínimo) de la sesión hasta la barra actual. No es el COT de la CFTC.
function obsCotHL(bars) {
  let hi = -Infinity, lo = Infinity, sh = 0, sl = 0;
  return bars.map(b => { if (b.h > hi) { hi = b.h; sh = 0; } else sh += b.delta; if (b.l < lo) { lo = b.l; sl = 0; } else sl += b.delta; return { fromHigh: sh, fromLow: sl }; });
}

/* ---------- Procedencia por celda ---------- */
// Footprint por minuto: celdas con operaciones reales donde las hay y estimadas desde la vela donde no. Cada columna dice cuál es.
function obsFootprintMixed(bars, tradesByMin = {}) {
  return bars.map(b => {
    const tr = tradesByMin[b.t];
    if (tr && tr.length) { const r = obsTrades(tr); return { t: b.t, estado: "DERIVADO_DE_EVENTOS", cells: r.footprint, unknown: r.unknown }; }
    const f = b.h > b.l ? (b.c - b.l) / (b.h - b.l) : 0.5, n = b.h - b.l + 1, v = (b.v || 0) / n, cells = [];
    for (let p = b.h; p >= b.l; p--) cells.push([p, [v * (1 - f), v * f]]);
    return { t: b.t, estado: "ESTIMADO_DE_BARRAS", cells, unknown: null };
  });
}

// Valor con su ficha completa. En DEMO todo es SIMULADO aunque la fórmula sea exacta: los datos no son el mercado.
function obsVal(def, valor, ctx = {}) {
  const ok = valor !== null && valor !== undefined && !(typeof valor === "number" && !Number.isFinite(valor));
  const estado = !ok ? (ctx.bloqueado ? "BLOQUEADO_POR_DERECHOS" : "NO_DISPONIBLE") : ctx.feedMode === "DEMO" ? "SIMULADO" : ctx.vencido ? "VENCIDO" : ctx.estado || (def && def.estado) || "NO_DISPONIBLE";
  return { id: def ? def.id : null, nombre: def ? def.nombre : null, valor: ok ? valor : null, estado, motivo: ok ? null : ctx.motivo || "SIN_INSUMO",
    unidad: ctx.unidad || (def && def.unidad) || null, instrumento: ctx.instrumento || null, vencimiento: ctx.vencimiento || null, proveedor: ctx.proveedor || null,
    granularidad: ctx.granularidad || (def && def.granularidad) || null, ventana: ctx.ventana || (def && def.ventana) || null, tsEvento: ctx.tsEvento ?? null, tsDisponible: ctx.tsDisponible ?? null,
    sesion: ctx.sesion || null, cobertura: ctx.cobertura ?? null, latencia: ctx.latencia ?? null, version: OBS_VERSION, derecho: ctx.derecho || "DESCONOCIDO", limite: (def && def.limite) || null,
    formula: (def && def.formula) || null, definicion: (def && def.definicion) || null };
}

/* ---------- Datos de demostración (sintéticos, deterministas) ---------- */
// Generador congruencial: misma semilla, mismos datos. No representan el mercado.
function obsDemo(seed = 7, minutes = 60, startMs = Date.UTC(2026, 11, 15, 14, 30)) {
  let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let px = 102000; const trades = [], bars = [];
  for (let m = 0; m < minutes; m++) {
    const t0 = startMs + m * 60000, bt = []; const drift = Math.round((rnd() - 0.5) * 6);
    for (let k = 0; k < 12; k++) { px += Math.round((rnd() - 0.5) * 4) + (k === 0 ? drift : 0); const r = rnd(), side = r < 0.47 ? "B" : r < 0.94 ? "A" : "N", x = { t: t0 + k * 5000, priceTicks: px, size: 1 + Math.floor(rnd() * (rnd() < 0.05 ? 40 : 6)), side }; trades.push(x); bt.push(x); }
    const ps = bt.map(x => x.priceTicks); bars.push({ t: t0, o: ps[0], h: Math.max(...ps), l: Math.min(...ps), c: ps[ps.length - 1], v: bt.reduce((a, x) => a + x.size, 0) });
  }
  const last = trades[trades.length - 1].priceTicks, book = { bids: [0, 1, 2, 3, 4].map(k => [last - 1 - k, 5 + Math.floor(rnd() * 30)]), asks: [0, 1, 2, 3, 4].map(k => [last + 1 + k, 5 + Math.floor(rnd() * 30)]) };
  return { symbol: "NQ", contractMonth: obsFrontMonth(startMs), trades, bars, book, startMs };
}
