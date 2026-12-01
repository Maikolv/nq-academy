/* PANEL F8: datos, cálculos y enlaces. Las fechas del dato y de consulta son distintas. */
const P_NY = { timeZone: "America/New_York", year: "numeric", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false };
const P_REVIEWED = "2026-11-30";
const pParts = (date, timeZone = "America/New_York") => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date).map(x => [x.type, x.value]));
const pDate = p => `${p.year}-${p.month}-${p.day}`;
const pShiftDate = (date, n) => new Date(Date.parse(date + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
function pNYInstant(date, hour, minute = 0) {
  const [y, m, d] = date.split("-").map(Number), wall = Date.UTC(y, m - 1, d, hour, minute);
  let t = wall;
  for (let i = 0; i < 2; i++) { const p = pParts(new Date(t)); t += wall - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second); }
  return t;
}

// Excepciones manuales de CME: los timestamps llevan el offset CT publicado.
// Se calculan los siguientes eventos en tiempo absoluto, también al cambiar DST.
function sessionInfo(now, calendar = HOLIDAYS) {
  const t = +now, p = pParts(now), day = pDate(p), d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  const minute = +p.hour * 60 + +p.minute, hms = `${p.hour}:${p.minute}:${p.second}`;
  const calendarKnown = !!calendar.coverageStart && day >= calendar.coverageStart && day <= calendar.coverageEnd;
  // Fuera de la cobertura de festivos se muestra el horario habitual, marcado como sin verificar.
  const note = calendarKnown ? "" : " · festivos sin verificar";
  const exceptions = (calendar.events || []).map(e => ({ ...e, close: Date.parse(e.closeAt), reopen: Date.parse(e.reopenAt) })).filter(e => Number.isFinite(e.close) && e.reopen > e.close);
  const finish = (state, rth, next, at) => ({ state: state + note, rth, hms, date: day, calendarKnown, next,
    mins: Math.max(0, Math.floor((at - t) / 60000)), secs: Math.max(0, Math.floor((at - t) / 1000) % 60) });
  const active = exceptions.find(e => t >= e.close && t < e.reopen);
  if (active) return finish(`${active.type === "early_close" && day === active.date ? "Cierre anticipado" : "Cerrado por festivo"} · ${active.name}`, false, "reapertura de Globex", active.reopen);
  const early = exceptions.find(e => e.date === day && e.type === "early_close" && t < e.close);
  if (early) { const close = pParts(new Date(early.close));
    // cashOpen: la bolsa de acciones abre media sesión (hasta las 13:00 NY); en los festivos completos no hay franja regular.
    const cash = !!early.cashOpen && d >= 1 && d <= 5 && minute >= 570 && minute < 780;
    return finish(`${cash ? "Sesión regular" : "Globex"} · cierre anticipado ${close.hour}:${close.minute} NY · ${early.name}`, cash, "cierre anticipado", early.close); }
  const blocked = at => exceptions.some(e => at >= e.close && at < e.reopen);
  const events = [];
  for (let n = 0; n <= 9; n++) {
    const date = pShiftDate(day, n), weekday = new Date(date + "T12:00:00Z").getUTCDay();
    const add = (hour, minute, label) => { const at = pNYInstant(date, hour, minute); if (at > t && !blocked(at)) events.push({ at, label }); };
    if (weekday >= 1 && weekday <= 5) {
      if (!exceptions.some(e => e.date === date)) { add(9, 30, "inicio de la franja regular (9:30 NY)"); add(16, 0, "fin de la franja regular (16:00 NY)"); }
      add(17, 0, weekday === 5 ? "cierre semanal (17:00 NY)" : "pausa diaria (17:00 NY)");
    }
    if (weekday <= 4) add(18, 0, "reapertura de Globex (18:00 NY)");
  }
  for (const e of exceptions) {
    if (e.close > t) events.push({ at: e.close, label: e.type === "early_close" ? "cierre anticipado" : "cierre por festivo" });
    if (e.reopen > t) events.push({ at: e.reopen, label: "reapertura de Globex" });
  }
  const next = events.sort((a, b) => a.at - b.at)[0];
  const open = (d === 0 && minute >= 1080) || (d >= 1 && d <= 4) || (d === 5 && minute < 1020);
  const pause = d >= 1 && d <= 4 && minute >= 1020 && minute < 1080;
  const rth = open && !pause && d >= 1 && d <= 5 && minute >= 570 && minute < 960;
  return finish(!open ? "Mercado cerrado (fin de semana)" : pause ? "Pausa diaria (17:00–18:00 NY)" : rth ? "Sesión regular" : "Globex (fuera de la franja regular)", rth, next?.label || "consultar CME", next?.at || t);
}

function pivots(h, l, c) { const t = x => Math.round(x * 4) / 4, P = (h + l + c) / 3; return { R2: t(P + h - l), R1: t(2 * P - l), P: t(P), S1: t(2 * P - h), S2: t(P - h + l) }; }
const pWhen = t => { if (typeof t === "string" && /^\d{4}-\d\d-\d\d$/.test(t)) return t; const d = t ? new Date(t) : new Date(NaN); return isNaN(d) ? "sin fecha" : d.toLocaleString("es-MX", P_NY) + " NY"; };
const pDur = m => !Number.isFinite(m) ? "—" : m >= 1440 ? `${Math.floor(m / 1440)} d ${Math.floor(m % 1440 / 60)} h` : m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const pNum = id => { const v = parseFloat(String($("#" + id).value).replace(/,/g, "")); return isFinite(v) ? v : 0; };
const pBox = (title, body, src) => `<section class="box"><h3>${title}</h3>${body}<p class="dim" style="font-size:11.5px;margin:8px 0 0;overflow-wrap:anywhere">${src}</p></section>`;

const P_FRESHNESS_HOURS = { market: 120, calendar: 192, news: 24, streams: 2, alerts: 24, replay: 120 };
function sourceFreshness(kind, data, now = Date.now()) {
  // Mercado se fecha por la vela, no por cuándo se descargó. Los demás, por consulta.
  const stamp = kind === "market" || kind === "replay" ? data.date : data.updatedAt || (kind === "calendar" ? data.date : null);
  const time = typeof stamp === "string" && stamp ? Date.parse(stamp) : NaN;
  if (!Number.isFinite(time)) return { state: "falta", stamp: null, hours: null };
  const hours = (Number(now) - time) / 3600000;
  if (hours < 0) return { state: "fecha inválida", stamp, hours };
  return { state: hours > P_FRESHNESS_HOURS[kind] ? "viejo" : "al día", stamp, hours };
}

// Noticia de alto impacto a menos de 30 minutos, o publicada hace menos de 5
function newsNear(cal, now = Date.now()) {
  return (cal.events || []).map(e => ({ mins: (Date.parse(e.d) - now) / 60000, t: e.t })).filter(x => x.mins > -5 && x.mins <= 30).sort((a, b) => a.mins - b.mins)[0] || null;
}
function pClock() {
  const near = newsNear(CAL);
  const s = sessionInfo(new Date()), ev = (CAL.events || []).map(e => [new Date(e.d).getTime() - Date.now(), e]).filter(x => x[0] > 0).sort((a, b) => a[0] - b[0])[0];
  return `<div class="out" style="margin-top:0"><div><small>Fecha y hora de Nueva York</small><b style="font-size:14px">${s.date} · ${s.hms}</b></div><div><small>Estado de Globex</small><b style="font-size:13px" class="${s.rth ? "up" : "am"}">${esc(s.state)}</b></div>
  <div><small>Falta para: ${esc(s.next)}</small><b>${pDur(s.mins)}</b></div><div><small>Próximo evento del calendario USD</small><b style="font-size:13px">${ev ? `${esc(ev[1].t)} · en ${pDur(Math.ceil(ev[0] / 60000))}` : "ninguno pendiente en el archivo"}</b></div></div>${near ? `<div class="verdict no" role="status"><b>Noticia de alto impacto ${near.mins > 0 ? "en " + Math.ceil(near.mins) + " min" : "recién publicada"}:</b> ${esc(near.t)}. Alrededor de estas publicaciones el libro suele vaciarse y el spread ampliarse.</div>` : ""}`;
}
function pMarket() {
  const M = MARKET; if (!M.last) return '<p class="dim">Sin datos de mercado.</p>';
  const b = (t, v) => `<div><small>${t}</small><b>${v}</b></div>`;
  return `<div class="out" style="margin-top:0">${b("Cierre diario", m2(M.last))}${b("Máximo", m2(M.high))}${b("Mínimo", m2(M.low))}${b("Rango del día", m2(M.high - M.low))}${b("ATR de 14 sesiones", M.atr14)}${b("Razón NQ/QQQ", M.ratio)}</div>`;
}
function pLevels() {
  const M = MARKET; if (!M.last) return '<p class="dim">Sin datos de mercado.</p>';
  const px = store.get("nq2.panel", {}).px || 0, v = pivots(M.high, M.low, M.last), week = M.previousWeek;
  const rows = [["R2", v.R2], ["R1", v.R1], ["Máximo diario", M.high], ["Pivote", v.P], ["Cierre", M.last], ["S1", v.S1], ["Mínimo diario", M.low], ["S2", v.S2]];
  if (week?.datesUsed?.length && Number.isFinite(week.high) && Number.isFinite(week.low)) rows.push(["Máximo de semana anterior", week.high], ["Mínimo de semana anterior", week.low]);
  rows.sort((a, b) => b[1] - a[1]);
  if (px > 0) rows.push(["Precio introducido", px, true]);
  return `<form class="calc" onsubmit="return false"><label>Precio manual de referencia (opcional)<input id="p-px" inputmode="decimal" value="${px || ""}" placeholder="${M.last}"></label></form>
  <div class="tw"><table><tr><th>Nivel</th><th>Precio</th>${px > 0 ? "<th>Diferencia</th>" : ""}</tr>${rows.map(r => `<tr${r[2] ? ' style="color:var(--amber)"' : ""}><td>${r[0]}</td><td>${m2(r[1])}</td>${px > 0 ? `<td>${r[2] ? "—" : (r[1] - px > 0 ? "+" : "") + m2(r[1] - px) + " pts"}</td>` : ""}</tr>`).join("")}</table></div>
  <p class="dim">${week?.datesUsed?.length ? `Semana civil: ${esc(week.start)} a ${esc(week.end)}. Fechas usadas: ${week.datesUsed.map(esc).join(", ")}. Referencia de la consulta: ${esc(week.referenceDate)}.` : "Faltan las velas de la semana anterior; no se estiman sus extremos."}</p>`;
}
// Sin fuente automática de gamma: los tres niveles los copia el usuario del directo y se guardan solo en su navegador.
function pGamma() {
  const g = store.get("nq2.gex", {}), px = store.get("nq2.panel", {}).px || 0, today = pDate(pParts(new Date())), old = g.day && g.day !== today;
  const inp = (k, l) => `<label>${l}<input id="g-${k}" inputmode="decimal" value="${g[k] > 0 ? g[k] : ""}"></label>`, b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:14px">${v}</b></div>`;
  const out = !(g.zero > 0) ? "" : !px ? '<p class="dim">Escribe el precio de referencia en «Niveles de referencia» para medir distancias.</p>'
    : `<div class="out">${b("Precio frente a zero gamma", px >= g.zero ? "Por encima" : "Por debajo", px >= g.zero ? "up" : "down")}${b("Distancia a zero gamma", m2(px - g.zero) + " pts")}${g.pos > 0 ? b("Al nodo positivo", m2(g.pos - px) + " pts") : ""}${g.neg > 0 ? b("Al nodo negativo", m2(g.neg - px) + " pts") : ""}</div>`;
  return `<form class="calc" onsubmit="return false">${inp("zero", "Zero gamma")}${inp("pos", "Mayor nodo positivo")}${inp("neg", "Mayor nodo negativo")}</form>${old ? `<div class="verdict no">Estos niveles se anotaron el ${esc(g.day)}. La gamma cambia cada día: cópialos de nuevo.</div>` : ""}${out}`;
}
function pRisk() {
  const r = ({ c: "MNQ", usd: 100, pts: 20, ...store.get("nq2.risk", {}) }), val = r.c === "NQ" ? 20 : 2, per = r.pts * val, n = per > 0 ? Math.floor(r.usd / per) : 0;
  return `<form class="calc" onsubmit="return false"><label>Contrato<select id="r-c"><option ${r.c === "MNQ" ? "selected" : ""}>MNQ</option><option ${r.c === "NQ" ? "selected" : ""}>NQ</option></select></label>
  <label>Riesgo máximo ($)<input id="r-usd" inputmode="decimal" value="${r.usd}"></label><label>Stop (puntos)<input id="r-pts" inputmode="decimal" value="${r.pts}"></label></form>
  <div class="out"><div><small>Riesgo por contrato</small><b>$${m2(per)}</b></div><div><small>Contratos que caben</small><b>${n}</b></div><div><small>Riesgo total</small><b>$${m2(n * per)}</b></div></div>`;
}
function pCalendar() {
  const events = (CAL.events || []).filter(e => Date.parse(e.d) > Date.now() - 3600000).sort((a, b) => Date.parse(a.d) - Date.parse(b.d)).slice(0, 5);
  return events.length ? `<div class="tw"><table><tr><th>Fecha / hora NY</th><th>Evento USD</th><th>Previsto</th><th>Anterior</th></tr>${events.map(e => `<tr><td>${pWhen(e.d)}</td><td>${esc(e.t)}</td><td>${esc(e.f || "—")}</td><td>${esc(e.p || "—")}</td></tr>`).join("")}</table></div>` : '<p class="dim">No hay eventos pendientes en el archivo del calendario.</p>';
}
function pNews() {
  const a = (NEWS.articles || []).filter(x => /^https:\/\//.test(x.url)).slice(0, 6);
  return a.length ? `<ul style="margin:0;padding-left:18px">${a.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="dim">· ${pWhen(x.publishedAt)}</span></li>`).join("")}</ul>` : '<p class="dim">Sin titulares.</p>';
}
function pAlerts() {
  const a = [...(ALERTS.alerts || [])].filter(x => Number.isFinite(+x.price) && Number.isFinite(Date.parse(x.time))).sort((x, y) => Date.parse(y.time) - Date.parse(x.time)).slice(0, 8);
  return a.length ? `<div class="tw"><table><tr><th>Hora NY</th><th>Instrumento</th><th>Tipo</th><th>Lado declarado</th><th>Precio</th><th>Volumen o delta</th></tr>${a.map(x => `<tr><td>${pWhen(x.time)}</td><td>${esc(x.symbol || "NQ")}</td><td>${esc(x.kind || "—")}</td><td>${esc(x.side)}</td><td>${m2(+x.price)}</td><td>${esc(x.volume)}</td></tr>`).join("")}</table></div>` : '<p class="dim">No hay alertas válidas guardadas. El formato y la autorización del chat se comprueban antes de publicar.</p>';
}
function pVideos() {
  const v = (FEED.videos || []).filter(x => /^[\w-]{11}$/.test(x.id)).slice(0, 6);
  return v.length ? `<ul style="margin:0;padding-left:18px">${v.map(x => `<li><a href="${yt(x.id)}" target="_blank" rel="noopener">${esc(x.t)}</a> <span class="dim">· ${esc(x.src)} · ${esc(x.d)}</span></li>`).join("")}</ul>` : '<p class="dim">Sin videos nuevos.</p>';
}
// Aviso cuando el calendario manual de festivos está por acabarse o ya se acabó
function holidayRow(today = pDate(pParts(new Date()))) {
  const end = HOLIDAYS.coverageEnd, left = end ? Math.round((Date.parse(end) - Date.parse(today)) / 86400000) : NaN;
  const state = !Number.isFinite(left) ? "falta" : left < 0 ? "vencido" : left <= 30 ? "por vencer" : "al día";
  return `<tr><td>CME · festivos</td><td><b class="${state === "al día" ? "up" : "am"}">${state}</b></td><td>${esc(HOLIDAYS.reviewedAt || "sin fecha")}</td><td>Cobertura hasta ${esc(end || "—")}${Number.isFinite(left) && left >= 0 ? ` (quedan ${left} días)` : ""}. Después el reloj usa el horario habitual sin festivos.</td></tr>`;
}
function pStatus() {
  const row = (kind, name, data, detail) => { const s = sourceFreshness(kind, data); return `<tr><td>${name}</td><td><b class="${s.state === "al día" ? "up" : "am"}">${s.state}</b></td><td>${pWhen(s.stamp)}</td><td>${detail} Umbral: ${P_FRESHNESS_HOURS[kind]} h.</td></tr>`; };
  const missing = (name, detail) => `<tr><td>${name}</td><td><b class="am">falta</b></td><td>sin dato</td><td>${detail} Evaluación: ${P_REVIEWED}.</td></tr>`;
  return `<div class="tw"><table><tr><th>Fuente</th><th>Estado</th><th>Fecha del JSON</th><th>Detalle</th></tr>
  ${row("market", "Yahoo · NQ diario", MARKET, "Fecha de la vela de cierre. No es tiempo real.")}
  ${row("calendar", "Forex Factory · calendario", CAL, "Fecha de consulta del calendario USD.")}
  ${row("news", "Reserva Federal · titulares", NEWS, "Fecha de descarga del RSS; cada titular tiene su fecha de publicación.")}
  ${row("streams", "YouTube · directos", LIVE, "Estado verificado por la API en esa consulta.")}
  ${row("alerts", "Telegram · bot propio", ALERTS, `Última consulta correcta; ${(ALERTS.alerts || []).length} alertas guardadas.`)}
  ${row("replay", "Yahoo · sesiones de práctica", REPLAY, `Fecha de la última sesión guardada; ${(REPLAY.sessions || []).length || (REPLAY.bars ? 1 : 0)} disponibles en F10.`)}
  ${holidayRow()}
  ${missing("NQ en vivo", "Sin licencia gratuita de publicación verificada.")}
  ${missing("Gamma (GEX)", "Sin cadenas autorizadas ni niveles calculados.")}
  ${missing("Libro, heatmap, delta y CVD", "Sin fuente autorizada de datos de CME para esta publicación.")}</table></div>`;
}
const P_CHART = { "OANDA:NAS100USD": "Nasdaq 100 · CFD de OANDA (casi 24 h)", "NASDAQ:QQQ": "QQQ · ETF (solo horario de bolsa)" };
function pChart() { return '<p class="dim">Falta una fuente gratuita verificada que permita publicar precio NQ en vivo. El cierre diario se muestra arriba.</p><form class="calc" onsubmit="return false"><label>Gráfico de referencia (no es el futuro NQ)<select id="c-sym">' + Object.entries(P_CHART).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join("") + '</select></label><label>&nbsp;<button type="button" id="c-load" style="padding:7px 8px;border:1px solid var(--amber);background:var(--panel2);cursor:pointer">Cargar gráfico</button></label></form><div id="c-frame"></div><p><a href="https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.html" target="_blank" rel="noopener">Consulta oficial de CME</a> · <a href="https://www.tradingview.com/symbols/CME_MINI-NQ1!/" target="_blank" rel="noopener">Abrir gráfico externo de NQ</a></p>'; }

function panel() {
  $("#app").innerHTML = `<h1>Panel · datos y herramientas</h1><p class="dim">Datos fechados, cálculos y enlaces. Las fuentes que faltan se indican expresamente.</p>
  ${pBox("Reloj de la sesión", '<div id="p-clock"></div>', '<span id="p-clock-date"></span>')}
  <div class="p-grid" style="display:grid;gap:8px;margin-top:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start">
  ${pBox("Último cierre de NQ", '<div id="p-mkt"></div>', '<span id="p-mkt-date"></span>')}
  ${pBox("Niveles de referencia", '<div id="p-lv"></div>', '<span id="p-lv-date"></span>')}
  ${pBox("Gamma (GEX) · la copias del directo", '<div id="p-gex"></div>', `Fuente: los tres números los escribes tú desde el panel de gamma del directo (F5); se guardan solo en este navegador. No hay fuente automática (revisión ${P_REVIEWED}); detalles en <a href="https://github.com/Maikolv/nq-flow-academy/blob/main/docs/DATA_SOURCES.md" target="_blank" rel="noopener">fuentes</a>.`)}
  ${pBox("Contratos por riesgo", '<div id="p-risk"></div>', '<span id="p-risk-date"></span>')}
  ${pBox("Calendario USD · alto impacto", '<div id="cal"></div>', '<span id="p-cal-date"></span>')}
  ${pBox("Reserva Federal", '<div id="p-news"></div>', '<span id="p-news-date"></span>')}
  ${pBox("Directos del canal", '<div id="streams"></div>', '<span id="p-streams-date"></span>')}
  ${pBox("Alertas de tu bot", '<div id="p-al"></div>', '<span id="p-al-date"></span>')}
  ${pBox("Videos nuevos", '<div id="p-vid"></div>', '<span id="p-vid-date"></span>')}
  ${pBox("Estado de las fuentes", '<div id="p-st"></div>', '<span id="p-st-date"></span>')}
  ${pBox("Libro y flujo · falta fuente", '<p class="dim">No hay libro, heatmap, delta ni CVD autorizados disponibles para este panel. No se reconstruyen con precios diarios o alertas.</p>', `Sin dato. Fuentes: licencias CME y proveedores; revisión ${P_REVIEWED}. <a href="https://github.com/Maikolv/nq-flow-academy/blob/main/docs/DATA_SOURCES.md" target="_blank" rel="noopener">Detalles</a>.`)}
  ${pBox("Precio NQ en vivo · falta fuente", pChart(), `Sin dato en vivo de NQ. El gráfico es un widget incrustado de TradingView que solo se carga al pulsar el botón; muestra un CFD o el ETF, cuyos precios no coinciden con el futuro. Evaluación de licencias: ${P_REVIEWED}.`)}
  </div>`;
  const set = (id, html) => { const el = $("#" + id); if (el) el.innerHTML = html; };
  const lv = () => { set("p-lv", pLevels()); set("p-lv-date", `Fuente: serie diaria Yahoo NQ=F. Vela: ${esc(MARKET.date || "sin fecha")}. P = (máx + mín + cierre) / 3; redondeo al tick 0.25. Extremos semanales: fechas exactas en la tabla.`);
    $("#p-px")?.addEventListener("change", () => { store.set("nq2.panel", { px: Math.max(0, pNum("p-px")), updatedAt: new Date().toISOString() }); lv(); gex(); }); };
  const gex = () => { set("p-gex", pGamma()); for (const k of ["zero", "pos", "neg"]) $("#g-" + k).addEventListener("change", () => {
    store.set("nq2.gex", { zero: Math.max(0, pNum("g-zero")), pos: Math.max(0, pNum("g-pos")), neg: Math.max(0, pNum("g-neg")), day: pDate(pParts(new Date())) }); gex(); }); };
  const risk = () => { set("p-risk", pRisk()); const r = store.get("nq2.risk", {});
    set("p-risk-date", `Fuente: entradas manuales (${pWhen(r.updatedAt)}). Cálculo: ${pWhen(new Date().toISOString())}. Importe ÷ (puntos × valor del punto); MNQ $2, NQ $20. No incluye comisiones.`);
    for (const k of ["c", "usd", "pts"]) $("#r-" + k).addEventListener("change", () => { store.set("nq2.risk", { c: $("#r-c").value, usd: Math.max(0, pNum("r-usd")), pts: Math.max(0, pNum("r-pts")), updatedAt: new Date().toISOString() }); risk(); }); };
  const draw = () => {
    set("p-mkt", pMarket()); set("p-news", pNews()); set("p-al", pAlerts()); set("p-vid", pVideos()); set("p-st", pStatus()); set("cal", pCalendar()); set("streams", streamsHtml());
    set("p-mkt-date", `Fuente: Yahoo NQ=F/QQQ. Cierre: ${esc(MARKET.date || "sin fecha")}; descarga: ${pWhen(MARKET.updatedAt)}. No es settlement oficial ni tiempo real.`);
    set("p-cal-date", `Fuente: Forex Factory / Fair Economy. Consulta: ${pWhen(CAL.updatedAt || CAL.date)}.`);
    set("p-news-date", `Fuente: RSS oficiales de la Reserva Federal. Descarga: ${pWhen(NEWS.updatedAt)}.`);
    set("p-streams-date", `Fuente: YouTube Data API v3. Verificación: ${pWhen(LIVE.updatedAt)}.`);
    set("p-al-date", `Fuente: Telegram Bot API, chats autorizados. Consulta: ${pWhen(ALERTS.updatedAt)}. Los lados son datos del emisor, sin interpretación.`);
    set("p-vid-date", `Fuente: YouTube API y RSS educativos. Consulta: ${pWhen(FEED.updatedAt)}; cada video muestra su publicación.`);
    set("p-st-date", `Fuente: fechas de data/*.json. Lectura del panel: ${pWhen(new Date().toISOString())}.`);
    set("p-clock-date", `Fuente: <a href="https://www.cmegroup.com/trading-hours.html#trading-holiday-hours" target="_blank" rel="noopener">CME Globex · Equities</a>. Revisión manual: ${esc(HOLIDAYS.reviewedAt || "sin fecha")}. Cobertura: ${esc(HOLIDAYS.coverageStart || "—")} a ${esc(HOLIDAYS.coverageEnd || "—")}. Horas CT convertidas a NY; no incluye horarios de bróker. Próximo evento USD: Forex Factory / Fair Economy, consulta ${pWhen(CAL.updatedAt || CAL.date)}.`);
  };
  draw(); lv(); gex(); risk();
  $("#c-load").addEventListener("click", () => { const s = $("#c-sym").value; if (!P_CHART[s]) return;
    $("#c-frame").innerHTML = `<iframe title="Gráfico de ${esc(P_CHART[s])}" src="https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(s)}&interval=5&theme=dark&style=1&locale=es&timezone=America%2FNew_York&hide_side_toolbar=1" style="width:100%;height:460px;border:1px solid var(--line);margin-top:10px" loading="lazy" referrerpolicy="no-referrer"></iframe>`; });
  const tick = () => { if (!$("#p-clock")) return clearInterval(window.__pT); set("p-clock", pClock()); };
  clearInterval(window.__pT); window.__pT = setInterval(tick, 1000); tick();
  const pull = () => {
    if (!$("#p-clock")) return clearInterval(window.__pR);
    const get = f => fetch("data/" + f + ".json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
    Promise.all(["market", "calendar", "news", "alerts", "streams", "feed", "holidays"].map(get)).then(([m, c, n, a, s, f, h]) => {
      if (!$("#p-clock")) return;
      if (m?.last) MARKET = m; if (Array.isArray(c?.events)) CAL = c; if (Array.isArray(n?.articles)) NEWS = n; if (Array.isArray(a?.alerts)) ALERTS = a; if (Array.isArray(s?.videos)) LIVE = s; if (Array.isArray(f?.videos)) FEED = f; if (Array.isArray(h?.events) && h.coverageStart && h.coverageEnd) HOLIDAYS = h;
      draw(); if (!["INPUT", "SELECT"].includes(document.activeElement?.tagName)) lv();
    });
  };
  clearInterval(window.__pR); window.__pR = setInterval(pull, 300000); pull();
}
