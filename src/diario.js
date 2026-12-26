/* ============ DIARIO (F9): checklist previa y registro de operaciones ============
   Todo se guarda en este navegador (localStorage): nada sale del equipo. Son cuentas sobre lo que el usuario anota. */
const D_SETUPS = ["Absorción en un nivel", "Stop run y reclaim", "Iceberg / Hidden Order", "Ruptura y retesteo", "Rebote en nodo de gamma", "Vuelta al VWAP o al valor", "Otro"];
const D_CHECK = [
  ["news", "Revisé las noticias de alto impacto de hoy y sus horas"],
  ["levels", "Marqué los niveles: cierre, máximo y mínimo previos, pivote y VWAP"],
  ["gamma", "Anoté zero gamma y los nodos mayores del directo"],
  ["risk", "Fijé mi pérdida máxima del día y el riesgo por operación"],
  ["setups", "Sé qué setups voy a operar hoy y cuáles no"],
  ["stop", "Sé a qué hora dejo de operar, gane o pierda"],
  ["mind", "Dormí bien y estoy tranquilo; si no, reduzco tamaño o no opero"],
  ["sim", "Plataforma lista: contrato correcto, tamaño por defecto y stop automático"],
  ["chop", "Si el precio está choppy (velas solapadas, sin dirección, cruzando el VWAP una y otra vez), no entro"],
  ["sins", "Leí los 7 pecados capitales y hoy no los repito"],
  ["permite", "Si el mercado no lo permite, no opero: quedarme fuera también es cumplir el plan"],
  ["asia", "Sesión de Asia: solo la opero si el mercado lo permite (hay rango y dirección; si está parado o choppy, no)"],
  ["senal", "No entro por una señal sola: hay un nivel marcado antes, el flujo lo confirma y el objetivo paga los costos"],
  ["pts", "Objetivo de 87.5 puntos por operación, sin importar el precio; más de 87.5 solo si las condiciones de mercado lo permiten"],
];
const dToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

// Copia completa: todo lo que la página guarda en este navegador (avance, racha, repaso, estrategia, diario y práctica).
const BK_APP = "nq-academy", BK_OLD = "nq-" + "flow-academy", bkIs = a => a === BK_APP || a === BK_OLD, BK_KEY = /^nq2?\.[\w.-]{1,40}$/;
function backupMake(ls, at) {
  const data = {};
  for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (BK_KEY.test(k) && k !== "nq2.sync" && !/^nq2\.(avisos|alertas|eventos)(?:\.|$)/.test(k)) { try { data[k] = JSON.parse(ls.getItem(k)); } catch (e) { /* valor ilegible: no se copia */ } } }
  return { app: BK_APP, v: 1, at, data };
}
// Devuelve solo las claves propias de la página; cualquier otra cosa que traiga el archivo se ignora.
function backupRead(o) {
  if (!o || !bkIs(o.app) || !o.data || typeof o.data !== "object" || Array.isArray(o.data)) throw new Error("formato");
  const out = {}; for (const k of Object.keys(o.data)) if (BK_KEY.test(k) && k !== "nq2.sync" && o.data[k] != null) out[k] = o.data[k];
  if (!Object.keys(out).length) throw new Error("vacío");
  return out;
}

// Convierte exclusivamente la hora NY que el usuario escribió, sin inferir una ejecución.
function journalInstant(dia,hora){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(dia)||!/^\d{2}:\d{2}$/.test(hora))return null;const t=Date.parse(dia+'T'+hora+':00Z');if(!Number.isFinite(t))return null;
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return t+(t-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute));
}
// Resultado de una operación: puntos, dólares y múltiplo de R (riesgo inicial = distancia entrada-stop).
function tradeCalc(t) {
  const dir = t.dir === "short" ? -1 : 1, val = ({NQ:20,MNQ:2,ES:50,MES:5})[t.c] ?? 2, risk = (t.entry - t.stop) * dir;
  if (![t.entry, t.stop, t.exit].every(x => x > 0 && isFinite(x))) return { err: "Entrada, stop y salida deben ser precios mayores que cero." };
  if (!(Number.isInteger(t.qty) && t.qty >= 1 && t.qty <= 1000)) return { err: "Los contratos deben ser un número entero entre 1 y 1000." };
  if (!(risk > 0)) return { err: t.dir === "short" ? "En un corto el stop va por encima de la entrada." : "En un largo el stop va por debajo de la entrada." };
  const pts = (t.exit - t.entry) * dir;
  return { pts, usd: pts * val * t.qty, r: pts / risk, riskUsd: risk * val * t.qty };
}
// Estadísticas del diario. Esperanza = R medio por operación.
function journalStats(list) {
  const rows = list.map(t => ({ ...t, ...tradeCalc(t) })).filter(t => !t.err), n = rows.length;
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), agg = a => ({ n: a.length, wins: a.filter(x => x.r > 0).length, r: sum(a, x => x.r), usd: sum(a, x => x.usd) });
  const by = new Map();
  for (const t of rows) {
    if (!by.has(t.setup)) by.set(t.setup, []);
    by.get(t.setup).push(t);
  }
  const wins = rows.filter(t => t.r > 0), losses = rows.filter(t => t.r < 0);
  return { ...agg(rows), rows, exp: n ? sum(rows, x => x.r) / n : 0, avgWin: wins.length ? sum(wins, x => x.r) / wins.length : 0, avgLoss: losses.length ? sum(losses, x => x.r) / losses.length : 0,
    plan: rows.filter(t => t.plan).length, bySetup: [...by].map(([k, a]) => ({ setup: k, ...agg(a) })).sort((a, b) => b.n - a.n) };
}

// Esperanza después de costos, solo con las operaciones que los tienen anotados: los desconocidos no se inventan.
function journalNet(rows) {
  const con = rows.filter(t => Number.isFinite(t.costos_totales_usd) && t.costos_totales_usd >= 0), n = con.length; if (!n) return null;
  const rs = con.map(t => (t.usd - t.costos_totales_usd) / t.riskUsd), exp = rs.reduce((a, b) => a + b, 0) / n;
  return { n, rs, exp, cost: con.reduce((a, t) => a + t.costos_totales_usd / t.riskUsd, 0) / n };
}

// Hora local de entrada en Nueva York. Las copias anteriores pueden omitirla.
function journalTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "";
}

function dChecklist() {
  const day = dToday(), saved = store.get("nq2.check", {}), c = saved.day === day ? saved : { day, items: {}, limit: saved.limit || 0, maxTrades: saved.maxTrades || 0 };
  const g = store.get("nq2.gex", {}), auto = { gamma: g.day === day && g.zero > 0 };
  const ev = (CAL.events || []).filter(e => new Date(e.d).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) === day);
  const on = k => !!c.items[k] || !!auto[k], done = D_CHECK.filter(([k]) => on(k)).length;
  const js = journalStats(store.get("nq2.journal", []).filter(t => t.day === day)), rec = typeof dayRecords === "function" ? dayRecords(store.get("nq2.days", {}), js.rows)[day] : null;
  const st = rec && rec.src === "día" ? { usd: rec.usd, n: Math.max(rec.trades || 0, js.n), day: true } : js; // el resultado del día guardado manda sobre la suma de operaciones
  const lim = c.limit > 0 && st.usd <= -c.limit, max = c.maxTrades > 0 && st.n >= c.maxTrades;
  return `<div class="out" style="margin-top:0"><div><small>Fecha (Nueva York)</small><b style="font-size:14px">${day}</b></div><div><small>Checklist</small><b class="${done === D_CHECK.length ? "up" : "am"}">${done}/${D_CHECK.length}</b></div>
   <div><small>Operaciones de hoy</small><b>${st.n}${c.maxTrades > 0 ? " / " + c.maxTrades : ""}</b></div><div><small>Resultado de hoy${st.day ? " · guardado" : ""}</small><b class="${st.usd < 0 ? "down" : st.usd > 0 ? "up" : ""}">${st.usd < 0 ? "−" : ""}$${m2(Math.abs(st.usd))}</b></div></div>
  ${lim ? '<div class="verdict no"><b>Llegaste a tu pérdida máxima del día.</b> Es el límite que tú fijaste antes de abrir.</div>' : ""}${max ? '<div class="verdict no"><b>Llegaste a tu máximo de operaciones del día.</b> Es el límite que tú fijaste antes de abrir.</div>' : ""}
  <p class="dim" style="margin:10px 0 4px">${ev.length ? "Noticias de alto impacto de hoy: " + ev.map(e => `${esc(e.t)} (${new Date(e.d).toLocaleTimeString("es-MX", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hour12: false })} NY)`).join(" · ") : "El calendario no tiene noticias de alto impacto en dólares para hoy."}</p>
  <div style="display:grid;gap:4px">${D_CHECK.map(([k, t]) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border:1px solid var(--line);background:var(--panel);cursor:pointer"><input type="checkbox" data-ck="${k}" ${on(k) ? "checked" : ""} ${auto[k] ? "disabled" : ""}><span>${t}${auto[k] ? ' <span class="dim">· detectado en el panel</span>' : ""}</span></label>`).join("")}</div>
  <form class="calc" onsubmit="return false" style="margin-top:10px"><label>Pérdida máxima del día ($, 0 = sin límite)<input id="ck-limit" inputmode="decimal" value="${c.limit || ""}"></label><label>Máximo de operaciones (0 = sin límite)<input id="ck-max" inputmode="numeric" value="${c.maxTrades || ""}"></label></form>`;
}
function dForm() {
  const f = store.get("nq2.jform", { c: "MNQ", dir: "long", setup: D_SETUPS[0], qty: 1 }), sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  return `<form class="calc" id="jf" onsubmit="return false">
   <label>Fecha<input id="j-day" type="date" value="${dToday()}"></label><label>Contrato${sel("j-c", [["MNQ", "MNQ · $2 por punto"], ["NQ", "NQ · $20 por punto"], ["ES", "ES · $50 por punto"], ["MES", "MES · $5 por punto"]], f.c)}</label>
   <label>Dirección${sel("j-dir", [["long", "Largo"], ["short", "Corto"]], f.dir)}</label><label>Setup${sel("j-setup", D_SETUPS.map(s => [s, s]), f.setup)}</label>
   <label>Entrada<input id="j-entry" inputmode="decimal"></label><label>Stop inicial<input id="j-stop" inputmode="decimal"></label><label>Salida<input id="j-exit" inputmode="decimal"></label><label>Contratos<input id="j-qty" inputmode="numeric" value="${f.qty || 1}"></label>
   <label>¿Seguiste tu plan?${sel("j-plan", [["si", "Sí"], ["no", "No"]], "si")}</label><label>Hora de entrada en Nueva York (opcional)<input id="j-time" type="time"></label><label>Hora salida NY (opcional)<input id="j-exit-time" type="time"></label><label>Costos totales de esta operación ($, vacío = desconocidos)<input id="j-costos" inputmode="decimal"></label><label>Vencimiento de esta operación (opcional)<input id="j-contrato" maxlength="16"></label><label>ID de alerta (opcional)<input id="j-alerta" maxlength="512"></label><label>BE aplicado (opcional)<select id="j-be"><option value="">Sin registrar</option><option>SIN_BE</option><option>1R_NETO</option><option>TP1_TOCA</option><option>QUIEBRE_ESTRUCTURAL_VELA_CERRADA</option></select></label><label style="grid-column:1/-1">Nota (qué viste, qué harías distinto)<input id="j-note" maxlength="300"></label>
   <label>&nbsp;<button type="submit" style="padding:7px 8px;border:1px solid var(--amber);background:var(--panel2);cursor:pointer">Guardar operación</button></label></form><div id="j-msg" role="status"></div>`;
}
function dStats() {
  const s = journalStats(store.get("nq2.journal", [])); if (!s.n) return '<p class="dim">Todavía no hay operaciones. Las estadísticas aparecen con la primera.</p>';
  const b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}">${v}</b></div>`, sg = x => x > 0 ? "up" : x < 0 ? "down" : "", r2 = x => (x > 0 ? "+" : "") + x.toFixed(2) + "R";
  const byHour = simGroups(s.rows, t => {
    const time = journalTime(t.time);
    return time ? time.slice(0, 2) + ":00" : null;
  }).sort((a, b) => a.k.localeCompare(b.k));
  const byDirection = simGroups(s.rows, t => t.dir === "short" ? "Cortos" : "Largos");
  const pc = x => Math.round(100 * x) + "%";
  const groupTable = (title, column, groups) => `<div class="tw"><table><caption>${title}</caption><tr><th>${column}</th><th>Operaciones</th><th>Aciertos</th><th>Esperanza</th><th>Total R</th></tr>${groups.map(x => `<tr><td>${esc(x.k)}</td><td>${x.n}</td><td>${pc(x.win)}</td><td class="${sg(x.exp)}">${r2(x.exp)}</td><td class="${sg(x.total)}">${r2(x.total)}</td></tr>`).join("")}</table></div>`;
  const ci = simWinCI(s.wins, s.n);
  const edge = simEdge(s.rows.map(t => t.r));
  let verdict = "Para comparar con el mínimo de equilibrio hacen falta ganancias y pérdidas registradas.";
  if (edge) {
    const comparison = edge.state === "sobre"
      ? "El intervalo queda por encima del mínimo para quedar en tablas."
      : edge.state === "bajo"
        ? "El intervalo queda por debajo del mínimo para quedar en tablas."
        : "El intervalo incluye ese mínimo: el resultado aún no se distingue de la suerte.";
    verdict = `Acierto de equilibrio estimado: ${pc(edge.be)}. ${comparison}`;
  }
  const net = journalNet(s.rows), ne = net && simEdge(net.rs);
  const neto = !net ? "<b>Después de costos: sin datos.</b> Anota los costos totales de cada operación: una ventaja pequeña puede desaparecer al pagar comisiones."
    : `<b>Después de costos: <span class="${sg(net.exp)}">${r2(net.exp)}</span> por operación</b>, con ${net.n} de ${s.n} operaciones con costos anotados. Esas mismas daban ${r2(net.exp + net.cost)} antes de pagar ${net.cost.toFixed(2)}R de costos. ${net.n < 30 ? "Con menos de 30 es pronto para sacar conclusiones." : !ne ? "Faltan ganancias o pérdidas para comparar con el equilibrio." : ne.state === "sobre" ? "El acierto queda por encima del equilibrio neto." : ne.state === "bajo" ? "El acierto queda por debajo del equilibrio neto." : "Todavía no se distingue de la suerte."}`;
  return `<div class="out" style="margin-top:0">${b("Operaciones", s.n)}${b("Aciertos", Math.round(100 * s.wins / s.n) + "%")}${b("Esperanza por operación", r2(s.exp), sg(s.exp))}${b("Total en R", r2(s.r), sg(s.r))}${b("Resultado", "$" + m2(s.usd), sg(s.usd))}${b("Ganadora media", r2(s.avgWin))}${b("Perdedora media", r2(s.avgLoss))}${b("Siguiendo el plan", Math.round(100 * s.plan / s.n) + "%")}</div>
  ${s.n < 30 ? `<p class="dim">Con ${s.n} operaciones la muestra es pequeña: la esperanza empieza a decir algo a partir de unas 30.</p>` : ""}
  <p class="dim">Aciertos registrados: ${pc(ci.p)}. Intervalo de Wilson al 95 %: ${pc(ci.lo)} a ${pc(ci.hi)}. ${verdict} Cálculo sobre los precios anotados, sin comisiones.</p>
  <p id="d-neto">${neto}</p>
  <div class="tw" style="margin-top:8px"><table><tr><th>Setup</th><th>Operaciones</th><th>Aciertos</th><th>Total R</th><th>Resultado</th></tr>${s.bySetup.map(x => `<tr><td>${esc(x.setup)}</td><td>${x.n}</td><td>${Math.round(100 * x.wins / x.n)}%</td><td class="${sg(x.r)}">${r2(x.r)}</td><td class="${sg(x.usd)}">$${m2(x.usd)}</td></tr>`).join("")}</table></div>
  <div class="grid fill" style="margin-top:12px;align-items:start">${byHour.length ? groupTable("Por hora de entrada · Nueva York", "Hora", byHour) : ""}${groupTable("Por dirección", "Dirección", byDirection)}</div>`;
}
function dTable() {
  const rows = journalStats(store.get("nq2.journal", [])).rows.sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id);
  if (!rows.length) return "";
  return `<div class="tw"><table><tr><th>Fecha</th><th>Hora NY</th><th>Operación</th><th>Setup</th><th>Entrada</th><th>Stop</th><th>Salida</th><th>Puntos</th><th>R</th><th>$</th><th>Plan</th><th>Nota</th><th></th></tr>${rows.map(t => `<tr><td style="white-space:nowrap">${esc(t.day)}</td><td>${journalTime(t.time) || "—"}</td><td style="white-space:nowrap">${t.dir === "short" ? "Corto" : "Largo"} ${t.qty} ${esc(t.c)}</td><td>${esc(t.setup)}</td><td>${m2(t.entry)}</td><td>${m2(t.stop)}</td><td>${m2(t.exit)}</td><td class="${t.pts > 0 ? "up" : t.pts < 0 ? "down" : ""}">${m2(t.pts)}</td><td>${t.r.toFixed(2)}</td><td>${m2(t.usd)}</td><td>${t.plan ? "sí" : '<span class="down">no</span>'}</td><td>${esc(t.note || "")}</td><td><button type="button" data-del="${t.id}" aria-label="Borrar la operación del ${esc(t.day)}" style="border:1px solid var(--line);background:var(--panel2);cursor:pointer;padding:2px 8px">×</button></td></tr>`).join("")}</table></div>`;
}

/* Agenda personal: taller «20 sesiones para publicar tu app con IA» (DataFox Academy). Lunes a viernes, del 4 al 29 de enero de 2027; cada sesión dura 2 horas. */
const AGENDA = { start: "2027-01-04", weeks: [
  ["Fundamentos y agentes", ["Cómo funcionan los LLM y qué modelo usar: iPhone, Private Cloud Compute o Claude", "Claude Code y Claude en Xcode: CLAUDE.md, plan mode, skills, subagentes y hooks", "Primer build en TestFlight"]],
  ["Specs, pruebas y app heredada", ["Specs con criterios de aceptación y TDD con Swift Testing", "Arquitectura con @Observable, SwiftData y concurrencia de Swift 6", "Llevar una app de iOS 18 a Liquid Glass y al iPhone Duo sin romperla"]],
  ["IA dentro de tu app", ["Verificar la app heredada en iOS 18, iOS 27 y el iPhone Duo", "Foundation Models: sesiones, @Generable, tools e imágenes", "Búsqueda semántica, RAG con citas y evals"]],
  ["Siri, Spotlight y App Store", ["App Intents, Siri y Spotlight", "Seguridad, privacidad y consentimiento al usar Claude", "Capturas ES/EN, App Store Connect y envío a revisión"]]
], due: { 7: "Entrega 1 · tu app guiada por specs", 11: "Entrega 2 · la app heredada, modernizada", 15: "Entrega 3 · tu app con IA", 20: "Entrega 4 · tu app en revisión" } };
// Fecha de la sesión n (1 a 20): cinco por semana, de lunes a viernes.
function agendaDate(n, start = AGENDA.start) { return new Date(Date.parse(start + "T12:00:00Z") + (Math.floor((n - 1) / 5) * 7 + (n - 1) % 5) * 86400000).toISOString().slice(0, 10); }
function agendaHtml(today) {
  const done = store.get("nq2.agenda", {}), n = Object.keys(done).filter(k => done[k]).length, next = [...Array(20)].map((_, i) => i + 1).find(i => !done[i]);
  return `<p class="dim">Taller de DataFox Academy · 20 sesiones de 2 horas (20 min de concepto, 25 de demo, 55 de laboratorio y 20 de revisión). Hechas: <b>${n}/20</b>${next ? ` · siguiente: sesión ${next}, el ${agendaDate(next)}` : " · taller completo"}. Se guarda solo en este navegador.</p>
  <div class="grid fill">${AGENDA.weeks.map(([t, pts], w) => `<div class="box"><h3>Semana ${w + 1} · ${esc(t)}</h3><ul style="margin:6px 0 8px;padding-left:18px">${pts.map(p => `<li>${esc(p)}</li>`).join("")}</ul>${[1, 2, 3, 4, 5].map(k => { const i = w * 5 + k, d = agendaDate(i); return `<label style="display:flex;gap:8px;align-items:baseline;padding:3px 0;cursor:pointer;min-width:0;overflow-wrap:anywhere"><input type="checkbox" data-ag="${i}" ${done[i] ? "checked" : ""}><span class="${done[i] ? "dim" : d === today ? "am" : ""}">Sesión ${i} · ${d}${AGENDA.due[i] ? ` <span class="tag" style="white-space:normal">${esc(AGENDA.due[i])}</span>` : ""}</span></label>`; }).join("")}</div>`).join("")}</div>`;
}
/* ---- Calendario al payout: tres tramos con meta diaria ---- */
// Reparte tres tramos (recuperar, pasar la evaluación, ganar el payout) en días hábiles. Los días con operaciones anotadas cuentan con su
// resultado real; los demás se proyectan con la meta diaria. Recuperar y evaluación van seguidos (misma cuenta); el payout empieza en día nuevo.
const PAYOUT_DEF = { start: "2026-12-07", daily: 350, recover: 500, pass: 1250, payout: 2000, payDaily: 350, payMax: 350, share: 0.5, minDay: 100, needDays: 5, size: 25000, floor: 0, warn: [], prioFrom: "", prioTo: "", lowDaily: 0 };
// Sin configuración guardada no hay plan de nadie: el calendario sale en ceros hasta que el usuario ponga la suya en «Configurar mis reglas».
// Los valores de arriba solo completan lo que falte en una configuración ya guardada.
const PAYOUT_CERO = { start: "2000-01-01", recover: 0, pass: 0, payout: 0, minDay: 0, needDays: 0, size: 0, share: 0 };
const sinPerfil = () => !Object.keys(store.get("nq2.payout", {}) || {}).length;
const payoutCfg = () => (sinPerfil() ? PAYOUT_CERO : store.get("nq2.payout", {}));
const PAYOUT_NAMES = ["Recuperar la cuenta", "Pasar la evaluación", "Ganar el payout máximo"];
const PAYOUT_OFF = ["12-25", "01-01"];
// Día hábil: lunes a viernes y sin cierre de CME a media mañana de Nueva York. Usa el calendario de festivos del sitio (cubre Viernes Santo y los festivos
// que se trasladan); fuera de su cobertura quedan Navidad y Año Nuevo fijos. Los días de cierre anticipado cuentan: hay sesión por la mañana.
function payoutWork(s, cal = typeof HOLIDAYS !== "undefined" ? HOLIDAYS : null) {
  if (new Date(s + "T12:00:00Z").getUTCDay() % 6 === 0) return false;
  if (cal && Array.isArray(cal.events) && s >= cal.coverageStart && s <= cal.coverageEnd) { const t = Date.parse(s + "T15:00:00Z"); return !cal.events.some(e => t >= Date.parse(e.closeAt) && t < Date.parse(e.reopenAt)); }
  return !PAYOUT_OFF.includes(s.slice(5));
}
function payoutNextDay(d) { let t = Date.parse(d + "T12:00:00Z"); for (;;) { t += 86400000; const s = new Date(t).toISOString().slice(0, 10); if (payoutWork(s)) return s; } }
// Meta del día en el tramo del payout: la normal, o la reducida (poco volumen) antes de las fechas con prioridad.
const payoutGoal = (date, c) => (+c.lowDaily > 0 && c.prioFrom && date < c.prioFrom ? Math.min(+c.lowDaily, c.payDaily) : c.payDaily);
function payoutPlan(cfg, byDay, today) {
  const c = { ...PAYOUT_DEF, ...cfg }; c.daily = Math.max(1, +c.daily || PAYOUT_DEF.daily); c.payDaily = Math.max(1, +c.payDaily || PAYOUT_DEF.payDaily); c.payMax = Math.max(c.payDaily, +c.payMax || PAYOUT_DEF.payMax);
  if (!/^\d{4}-\d\d-\d\d$/.test(c.start) || isNaN(Date.parse(c.start + "T12:00:00Z"))) c.start = PAYOUT_DEF.start;
  const goals = [c.recover, c.pass, c.payout].map(x => Math.max(0, +x || 0)), b = [goals[0], goals[0] + goals[1], goals[0] + goals[1] + goals[2]];
  const funded = b[1] === 0; // cuenta ya fondeada: solo queda el payout, aunque el saldo esté bajo el inicial
  const phaseOf = cum => (funded ? 2 : cum < b[0] ? 0 : cum < b[1] ? 1 : 2), days = [];
  let cum = 0, eff = 0;
  for (const d of Object.keys(byDay).filter(d => d >= c.start).sort()) {
    const p = phaseOf(cum), usd = +byDay[d] || 0, ok = p === 2 && usd >= c.minDay;
    if (ok) eff++;
    cum += usd; days.push({ date: d, phase: p, actual: usd, eff: ok });
  }
  const phases = goals.map((g, i) => { const from = i ? b[i - 1] : 0, done = Math.max(0, Math.min(g, cum - from)); return { name: PAYOUT_NAMES[i], goal: g, done, left: i ? g - done : Math.max(0, b[0] - cum) }; });
  let d = today > c.start ? today : c.start, sim = cum, e = eff, guard = 0;
  const free = x => { while (byDay[x] != null) x = payoutNextDay(x); return x; }; // un día con resultado guardado nunca se repite como meta
  if (!payoutWork(d)) d = payoutNextDay(d);
  d = free(d);
  while ((sim < b[2] || (goals[2] > 0 && e < c.needDays)) && guard++ < 500) {
    const p = phaseOf(sim); let target;
    if (p < 2) target = Math.min(c.daily, b[1] - sim);
    else { // meta exacta del día y el resto al final; solo se reparte en partes iguales si así no saldrían los días efectivos que faltan
      const g = payoutGoal(d, c), R = Math.max(0, b[2] - sim), need = c.needDays - e, fixed = Math.min(g, R), n = Math.max(need, Math.ceil(R / g), 1);
      target = R - fixed < (need - 1) * c.minDay || (need > 0 && fixed < c.minDay) ? Math.max(c.minDay, Math.ceil(R / n)) : fixed; e++; }
    days.push({ date: d, phase: p, target, cross: p === 0 && sim + target > b[0] }); sim += target; d = free(payoutNextDay(d));
  }
  const proj = days.filter(x => x.target != null);
  return { c, funded, phases, days, eff, cum, left: Math.max(0, b[2] - cum), projected: proj.length, end: proj.length ? proj[proj.length - 1].date : "" };
}
// Semanas del calendario: de lunes a viernes, desde la semana del primer día hasta la del último. Cada celda lleva su día del plan o null.
function payoutWeeks(days) {
  if (!days.length) return [];
  const map = new Map(days.map(x => [x.date, x])), first = new Date(days[0].date + "T12:00:00Z"), end = Date.parse(days[days.length - 1].date + "T12:00:00Z"), weeks = [];
  for (let t = +first - ((first.getUTCDay() + 6) % 7) * 86400000; t <= end; t += 7 * 86400000) weeks.push([0, 1, 2, 3, 4].map(k => { const date = new Date(t + k * 86400000).toISOString().slice(0, 10); return { date, day: map.get(date) || null }; }));
  return weeks;
}
// Colchón: saldo estimado (tamaño de la cuenta menos lo que había por recuperar, más lo hecho desde el primer día) menos el piso que el usuario copia de su panel.
// Sin piso no hay tarjeta. El color avisa cuando una pérdida diaria completa (o dos) ya no cabe.
function payoutCushion(c, cum, maxLoss) {
  const floor = +c.floor || 0; if (!(floor > 0)) return null;
  const bal = (+c.size || PAYOUT_DEF.size) - (+c.recover || 0) + (+cum || 0), room = bal - floor;
  return { bal, floor, room, cls: room <= Math.max(0, +maxLoss || 0) ? "down" : room <= 2 * (+maxLoss || 0) ? "am" : "up" };
}
// Límite de pérdida del día, proporcional a su meta: con la meta normal es tu pérdida máxima; con una meta menor baja igual. Nunca pasa del colchón.
function payoutLoss(day, c, maxLoss, room) {
  const goal = day.phase === 2 ? c.payDaily : c.daily, v = Math.max(0, +maxLoss || 0) * Math.min(1, day.target / goal);
  return Math.floor(room == null ? v : Math.max(0, Math.min(v, room)));
}
// Marcas del usuario: días de la semana con precaución (1 = lunes … 5 = viernes) y fechas con prioridad.
const payoutMarks = (date, c) => ({ warn: payoutWork(date) && Array.isArray(c.warn) && c.warn.includes(new Date(date + "T12:00:00Z").getUTCDay()), prio: payoutWork(date) && !!c.prioFrom && date >= c.prioFrom && date <= (c.prioTo || c.prioFrom) });
// Metas diarias para elegir: con cada una, los días que faltan y en cuál terminaría la evaluación (tramos 1 y 2).
const PAYOUT_DAILY = [200, 350, 500];
function payoutChoices(cfg, byDay, today) {
  return PAYOUT_DAILY.map(daily => { const left = payoutPlan({ ...cfg, daily }, byDay, today).days.filter(x => x.target != null && x.phase < 2); return { daily, days: left.length, end: left.length ? left[left.length - 1].date : "" }; });
}
function payoutVacioHtml(today) {
  const recs = dayRecords(store.get("nq2.days", {}), journalStats(store.get("nq2.journal", [])).rows), lunes = Date.parse(today + "T12:00:00Z") - ((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7) * 86400000;
  const box = (t, v) => `<div><small>${t}</small><b>${v}</b></div>`, cells = [0, 1, 2, 3].flatMap(w => [0, 1, 2, 3, 4].map(k => new Date(lunes + (w * 7 + k) * 86400000).toISOString().slice(0, 10))).map(d => { const x = recs[d], usd = x ? x.usd : 0;
    return `<div style="border:1px solid var(--line);padding:5px 6px;min-width:0;min-height:62px;overflow:hidden;${d === today ? "outline:2px solid var(--gold);outline-offset:-2px;" : ""}"><small style="display:block">${new Date(d + "T12:00:00Z").toLocaleDateString("es", { timeZone: "UTC", day: "numeric", month: "short" })}</small><b class="${usd > 0 ? "up" : usd < 0 ? "down" : "dim"}" style="display:block;font-size:13px">${usd < 0 ? "−" : ""}$${m2(Math.abs(usd))}</b><small class="dim">${x ? "real" : payoutWork(d) ? "sin meta" : "festivo"}</small></div>`; });
  return `<p class="dim">Este calendario está vacío porque aún no hay ninguna configuración en este navegador. Pon tus metas, tus límites y tu cuenta, o carga tu progreso si ya tienes código.</p>
  <p><button type="button" class="btn" data-mr-abrir>Configurar mis reglas</button></p>
  <div class="out fill">${box("Ganancia para el payout", "$0")}${box("Meta diaria", "$0")}${box("Límite de pérdida diario", "$0")}${box("Días efectivos", "0 de 0")}</div>
  <div id="py-cal" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:10px">${["Lun", "Mar", "Mié", "Jue", "Vie"].map(d => `<small class="dim" style="text-align:center;letter-spacing:.08em">${d}</small>`).join("")}${cells.join("")}</div>`;
}
function payoutHtml(today) {
  if (sinPerfil()) return payoutVacioHtml(today);
  const recs = dayRecords(store.get("nq2.days", {}), journalStats(store.get("nq2.journal", [])).rows), by = Object.fromEntries(Object.entries(recs).map(([d, r]) => [d, r.usd]));
  const tint = { g: "53,224,111", y: "255,158,27", r: "255,75,69" }, cls = { g: "up", y: "am", r: "down" };
  const p = payoutPlan(store.get("nq2.payout", {}), by, today), c = p.c, max = typeof stratGet === "function" ? +stratGet().maxLoss || 0 : 0;
  const fmt = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("es", { timeZone: "UTC", ...o }), wd = d => fmt(d, { weekday: "short", day: "numeric", month: "short" });
  const usd0 = v => (v < 0 ? "−$" : "$") + Math.abs(Math.round(v)).toLocaleString("en-US"), box = (t, v, cl) => `<div><small>${t}</small><b class="${cl || ""}">${v}</b></div>`;
  const inp = (id, l, v, type) => `<label>${l}<input id="py-${id}" ${type ? `type="${type}"` : 'inputmode="decimal"'} value="${esc(v)}" style="min-width:0"></label>`;
  const cell = ({ date, day }) => { const x = day && (day.actual != null || day.target != null) ? day : null, mk = payoutMarks(date, c), v = x && x.actual != null && recs[date] ? dayVerdict(recs[date], dayRules(x.phase, c)) : null; return `<div ${v ? `data-col="${v.color}"` : ""} style="border:1px solid var(--line);padding:5px 6px;min-width:0;min-height:62px;overflow:hidden;${v ? `background:rgba(${tint[v.color]},.16);border-color:rgb(${tint[v.color]});` : x ? "background:var(--panel2);" : "opacity:.45;"}${date === today ? "outline:2px solid var(--gold);outline-offset:-2px;" : ""}"><small style="display:block">${fmt(date, { day: "numeric", month: "short" })}${mk.warn ? ' <span class="am" role="img" aria-label="Precaución" title="Precaución: aquí has tenido tus mayores pérdidas">⚠</span>' : ""}${mk.prio ? ' <span class="up" role="img" aria-label="Prioridad" title="Día con prioridad">★</span>' : ""}</small>${x ? `<b class="${v ? cls[v.color] : ""}" style="display:block;font-size:13px;white-space:nowrap">${x.actual != null ? (x.actual > 0 ? "+" : "") + usd0(x.actual) : usd0(x.target)}</b>${x.actual == null && x.phase === 2 && c.payMax > x.target ? `<small class="dim" style="display:block">${usd0(Math.min(c.minDay, x.target))} a ${usd0(c.payMax)}</small>` : ""}${x.target != null && max > 0 ? `<small class="down" style="display:block">límite ${usd0(-payoutLoss(x, c, max, cu && cu.room))}</small>` : ""}<small class="dim">${p.funded ? "Payout" : "T" + (x.phase + 1)}${x.actual != null ? " · real" : ""}${x.eff ? " ✓" : ""}${v && !v.ok ? " ✗" : ""}</small>` : `<small class="dim">${payoutWork(date) ? "—" : "festivo"}</small>`}</div>`; };
  const last = p.days.length ? p.days[p.days.length - 1].date : "", weeks = payoutWeeks(last && c.prioTo > last ? [...p.days, { date: c.prioTo }] : p.days), share = Math.max(0, Math.min(1, +c.share || 0)), cu = payoutCushion(c, p.cum, max);
  const picks = payoutChoices(store.get("nq2.payout", {}), by, today).map(o => { const on = +c.daily === o.daily, pts = o.daily / 4; return `<button type="button" data-daily="${o.daily}" aria-pressed="${on}" style="flex:1 1 150px;min-width:0;text-align:left;padding:8px 10px;border:1px solid var(${on ? "--gold" : "--line"});background:var(--panel2);color:inherit;cursor:pointer"><b class="${on ? "am" : ""}" style="display:block;font-size:16px">$${o.daily} al día${on ? " · elegida" : ""}</b><small style="display:block">${o.days ? `Evaluación: ${o.days} ${o.days === 1 ? "día" : "días"} · ${wd(o.end)}` : "Evaluación completa"}</small><small class="${pts > DAY_RULES.maxPts ? "down" : "dim"}" style="display:block">${pts} pts con 2 MNQ${pts > DAY_RULES.maxPts ? ` · pasa tu tope de ${DAY_RULES.maxPts}` : ""}</small></button>`; }).join("");
  return `<p class="dim">${p.funded ? "Cuenta fondeada: solo queda ganar el payout." : "Tres tramos seguidos con tus números: recuperar, pasar la evaluación y ganar el payout."} Los días con resultado guardado (o con operaciones anotadas en este diario) aparecen con su resultado real y su color; los demás son la meta de ese día. En el tramo del payout hacen falta ${c.needDays} días de al menos $${m2(c.minDay)} para que cuenten como efectivos; tu meta normal ahí es de $${m2(c.payDaily)}${+c.lowDaily > 0 && c.prioFrom ? ` (y de $${m2(c.lowDaily)} antes del ${wd(c.prioFrom)}, con poco volumen)` : ""}, con un tope de $${m2(c.payMax)} (al llegar al tope, el día se cierra), y las ganancias se reparten: te queda el ${Math.round(share * 100)} %.</p>
  ${p.funded ? "" : `<div role="group" aria-label="Meta diaria" style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">${picks}</div>`}
  <form class="calc" onsubmit="return false">${inp("start", "Primer día del calendario", c.start, "date")}${inp("recover", "Por recuperar ($)", c.recover)}${inp("daily", "Meta diaria · tramos 1 y 2 ($)", c.daily)}${inp("payout", "Ganancia para el payout ($)", c.payout)}${inp("payday", "Meta diaria · payout ($)", c.payDaily)}${inp("paymax", "Tope diario · payout ($)", c.payMax)}${inp("size", "Tamaño de la cuenta ($)", c.size)}${inp("floor", "Piso de la cuenta · MLL de tu panel ($)", c.floor || "")}</form>
  <div class="out fill">${cu ? box("Saldo estimado", "$" + m2(cu.bal)) + box(`Colchón hasta el piso de $${m2(cu.floor)}`, (cu.room < 0 ? "−$" : "$") + m2(Math.abs(cu.room)), cu.cls) : ""}${p.phases.map((f, i) => p.funded && i < 2 ? "" : box(`Tramo ${i + 1} · ${f.name}`, `$${m2(f.done)} de $${m2(f.goal)}`, f.goal > 0 && f.done >= f.goal ? "up" : "")).join("")}${box(`Tu parte del payout (${Math.round(share * 100)} %)`, "$" + m2(c.payout * share))}${box("Días efectivos del payout", `${p.eff} de ${c.needDays}`, p.eff >= c.needDays ? "up" : "")}${box("Falta en total", "$" + m2(p.left))}${box("Días de meta que faltan", p.projected ? `${p.projected} · hasta el ${wd(p.end)}` : "Calendario completo", p.projected ? "am" : "up")}</div>
  ${weeks.length ? `<div id="py-cal" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:10px">${["Lun", "Mar", "Mié", "Jue", "Vie"].map(d => `<small class="dim" style="text-align:center;letter-spacing:.08em">${d}</small>`).join("")}${weeks.map(w => w.map(cell).join("")).join("")}</div>
  <p class="dim" style="font-size:12.5px;margin:6px 0 0"><span class="up">Verde</span>: llegaste al mínimo del día · <span class="am">amarillo</span>: positivo, pero corto · <span class="down">rojo</span>: día en pérdida · ✗ se rompió una regla${c.warn && c.warn.length ? " · ⚠ precaución: los días en que has perdido más" : ""}${c.prioFrom ? " · ★ días con prioridad" : ""} · ${p.funded ? "" : "T1 recuperar · T2 evaluación · T3 payout · "} ✓ día efectivo · el borde dorado es hoy.</p>` : ""}
  <p class="dim" style="font-size:12.5px;margin:8px 0 0">${max > 0 ? `Tu pérdida máxima diaria es de $${m2(max)}: un día así suma esa cantidad a lo que falta y corre el calendario. El límite de cada día es proporcional a su meta y nunca pasa de esa cantidad ni de tu colchón. ` : ""}${cu ? "El saldo es una cuenta con tus resultados guardados, no un dato de tu plataforma, y el piso es el que tú escribes: si tu empresa lo mueve con el saldo, actualízalo con el de tu panel. " : ""}El calendario se rehace solo con cada resultado u operación que guardas: lo que falta se reparte otra vez entre los días que quedan. Es una cuenta de metas, no una previsión: no dice si operar ni garantiza ningún resultado. Comprueba las condiciones del payout con tu empresa de fondeo.</p>`;
}
function diario() {
  const btn = 'style="padding:6px 10px;border:1px solid var(--line);background:var(--panel2);cursor:pointer"';
  $("#app").innerHTML = `<h1>Diario · checklist previa y registro</h1>
  <p class="dim">Primero la lista antes de abrir; después anotas cada operación y la página hace las cuentas en R. Todo se guarda solo en este navegador: haz una copia de vez en cuando. No hay recomendaciones: son tus datos y tus límites.</p>
  <div id="d-mr"></div>
  <h2>Checklist antes de la sesión</h2><div id="d-check"></div>
  <h2>Anotar una operación</h2>${dForm()}
  <h2>Estadísticas</h2><div id="d-stats"></div>
  <h2>Resultado del día · capturas y plan</h2><div id="d-day"></div>
  <h2>Trades malos · los 7 pecados capitales</h2><div id="d-sins"></div>
  <h2>Calendario al payout</h2><div id="d-pay"></div>
  <h2>Operaciones</h2><div id="d-table"></div>
  <h2>Tu avance en cualquier equipo</h2><div id="d-sync"></div>
  <h2>Agenda · taller de apps con IA</h2><div id="d-agenda"></div>
  <p style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="j-json" ${btn}>Guardar copia del diario (JSON)</button><button type="button" id="j-all" ${btn}>Copia completa · todo tu avance</button><button type="button" id="j-csv" ${btn}>Exportar a Excel (CSV)</button><label ${btn}>Restaurar copia<input type="file" id="j-imp" accept="application/json,.json" style="display:none"></label></p>`;
  const num = id => { const v = parseFloat(String($("#" + id).value).replace(/,/g, "")); return isFinite(v) ? v : 0; };
  const agenda = () => { $("#d-agenda").innerHTML = agendaHtml(dToday()); }; agenda(); if (typeof syncWire === "function") syncWire();
  $("#d-agenda").addEventListener("change", e => { const b = e.target.closest("[data-ag]"); if (!b) return; store.set("nq2.agenda", { ...store.get("nq2.agenda", {}), [b.dataset.ag]: b.checked }); agenda(); });
  const list = () => store.get("nq2.journal", []), draw = () => { $("#d-stats").innerHTML = dStats(); $("#d-pay").innerHTML = payoutHtml(dToday()); $("#d-day").innerHTML = dayHtml(dToday()); $("#d-sins").innerHTML = sinHtml(); dayThumbs(); $("#d-table").innerHTML = dTable(); check(); };
  if (typeof mrWire === "function") mrWire(() => draw());
  dayWire(() => draw()); sinWire(() => { $("#d-sins").innerHTML = sinHtml(); });
  $("#d-pay").addEventListener("change", e => { if (!String(e.target.id).startsWith("py-")) return; store.set("nq2.payout", { ...store.get("nq2.payout", {}), start: $("#py-start").value, recover: Math.max(0, num("py-recover")), daily: Math.max(1, num("py-daily")), payout: Math.max(0, num("py-payout")), payDaily: Math.max(1, num("py-payday")), payMax: Math.max(1, num("py-paymax")), size: Math.max(0, num("py-size")), floor: Math.max(0, num("py-floor")) }); draw(); });
  $("#d-pay").addEventListener("click", e => { if (e.target.closest("[data-mr-abrir]")) { const d = $("#mr"); d.open = true; d.scrollIntoView({ block: "center" }); d.querySelector("[data-mr]").focus(); return; } const b = e.target.closest("[data-daily]"); if (!b) return; store.set("nq2.payout", { ...store.get("nq2.payout", {}), daily: +b.dataset.daily }); draw(); $(`#d-pay [data-daily="${b.dataset.daily}"]`).focus(); });
  const check = () => { $("#d-check").innerHTML = dChecklist();
    const save = () => { const items = {}; document.querySelectorAll("[data-ck]").forEach(e => { if (!e.disabled) items[e.dataset.ck] = e.checked; }); store.set("nq2.check", { day: dToday(), items, limit: Math.max(0, num("ck-limit")), maxTrades: Math.max(0, Math.floor(num("ck-max"))) }); check(); };
    $("#d-check").querySelectorAll("input").forEach(e => e.addEventListener("change", save)); };
  $("#jf").addEventListener("submit", () => {
    const t = { id: Date.now(), day: $("#j-day").value || dToday(), time: journalTime($("#j-time").value), c: $("#j-c").value, dir: $("#j-dir").value, setup: $("#j-setup").value, entry: num("j-entry"), stop: num("j-stop"), exit: num("j-exit"), qty: num("j-qty"), plan: $("#j-plan").value === "si", note: $("#j-note").value.trim().slice(0, 300) };
    const r = tradeCalc(t); if (r.err) { $("#j-msg").innerHTML = `<div class="verdict no">${r.err}</div>`; return; }
    const costos=$("#j-costos").value.trim(),importe=num("j-costos"),contrato=$("#j-contrato").value.trim().toUpperCase();if(costos&&(!Number.isFinite(importe)||importe<0)){ $("#j-msg").textContent="Costos totales inválidos.";return;}if(contrato&&(!/^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.test(contrato)||!/^(NQ|MNQ|ES|MES)/.exec(contrato)||/^(NQ|MNQ|ES|MES)/.exec(contrato)[0]!==t.c)){ $("#j-msg").textContent="El vencimiento debe corresponder al contrato de esta operación.";return;}
    if(costos){t.costos_totales_usd=importe;t.pnl_neto_usd=r.usd-importe;}if(contrato)t.contrato_vencimiento=contrato;const idAlerta=$("#j-alerta").value.trim();if(idAlerta)t.id_alerta=idAlerta;const be=$("#j-be").value;if(be)t.be_modo=be;const inicio=journalInstant(t.day,t.time),fin=journalInstant(t.day,journalTime($("#j-exit-time").value));if(inicio)t.entry_time_ms=inicio;if(fin&&(!inicio||fin>=inicio))t.exit_time_ms=fin;
    t.lado=t.dir==="long"?"LONG":"SHORT";t.sl_efectivo=t.stop;
    store.set("nq2.journal", [...list(), t]); store.set("nq2.jform", { c: t.c, dir: t.dir, setup: t.setup, qty: t.qty });
    for (const k of ["entry", "stop", "exit", "note", "time", "exit-time", "costos", "contrato", "alerta"]) $("#j-" + k).value = "";
    $("#j-msg").innerHTML = `<div class="verdict go">Guardada: ${m2(r.pts)} puntos, ${r.r.toFixed(2)}R, $${m2(r.usd)}.</div>`; draw(); });
  $("#d-table").addEventListener("click", e => { const id = e.target.dataset && e.target.dataset.del; if (id && confirm("¿Borrar esta operación del diario?")) { store.set("nq2.journal", list().filter(t => String(t.id) !== id)); draw(); } });
  const down = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $("#j-json").addEventListener("click", () => down(`diario-nq-${dToday()}.json`, JSON.stringify(list(), null, 1), "application/json"));
  $("#j-all").addEventListener("click", () => down(`nq-academy-copia-${dToday()}.json`, JSON.stringify(backupMake(localStorage, new Date().toISOString())), "application/json"));
  $("#j-csv").addEventListener("click", () => { const q = v => '"' + String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"'; // la comilla evita que Excel ejecute una nota como fórmula
    down(`diario-nq-${dToday()}.csv`, "﻿" + [["fecha", "contrato", "direccion", "setup", "entrada", "stop", "salida", "contratos", "puntos", "R", "usd", "plan", "nota", "hora_ny"], ...journalStats(list()).rows.map(t => [t.day, t.c, t.dir, t.setup, t.entry, t.stop, t.exit, t.qty, t.pts, t.r.toFixed(2), t.usd, t.plan ? "si" : "no", t.note || "", journalTime(t.time)])].map(r => r.map(q).join(",")).join("\r\n"), "text/csv"); });
  $("#j-imp").addEventListener("change", e => { const file = e.target.files[0]; if (!file) return; file.text().then(txt => {
    const inc = JSON.parse(txt);
    if (inc && bkIs(inc.app)) { // copia completa: sustituye todo lo guardado, previa confirmación
      const data = backupRead(inc), n = Object.keys(data).length;
      if (!confirm(`Vas a sustituir TODO lo guardado en este navegador (avance, racha, repaso, estrategia, diario y práctica) por la copia ${/^\d{4}-\d\d-\d\d/.test(inc.at) ? "del " + inc.at.slice(0, 10) : "de ese archivo"} (${n} apartado${n === 1 ? "" : "s"}). No se puede deshacer. ¿Continuar?`)) return;
      for (const k of Object.keys(localStorage)) if (BK_KEY.test(k) && k !== "nq2.sync") localStorage.removeItem(k);
      for (const k of Object.keys(data)) localStorage.setItem(k, JSON.stringify(data[k]));
      if (typeof syncSoon === "function") syncSoon(); // sin apartado: la copia sustituye también lo del servidor. Lo restaurado queda pendiente de subir
      return location.reload();
    }
    if (!Array.isArray(inc)) throw new Error("formato");
    const ok = inc.filter(t => t && !tradeCalc(t).err && /^\d{4}-\d\d-\d\d$/.test(t.day) && !isNaN(Date.parse(t.day))).map(t => ({ id: +t.id || Date.now() + Math.random(), day: t.day, time: journalTime(t.time), c: ["NQ","MNQ","ES","MES"].includes(t.c) ? t.c : "MNQ", lado:["LONG","LARGO"].includes(t.lado)?"LONG":["SHORT","CORTO"].includes(t.lado)?"SHORT":null, dir: t.dir === "short" ? "short" : "long", setup: String(t.setup || "Otro").slice(0, 60), entry: +t.entry, stop: +t.stop, exit: +t.exit, qty: +t.qty, plan: !!t.plan, note: String(t.note || "").slice(0, 300), ...(Number.isFinite(t.costos_totales_usd) && t.costos_totales_usd >= 0 ? { costos_totales_usd: t.costos_totales_usd, pnl_neto_usd: tradeCalc(t).usd - t.costos_totales_usd } : {}) }));
    const have = new Set(list().map(t => String(t.id))), add = ok.filter(t => !have.has(String(t.id)) && have.add(String(t.id))); // también descarta identificadores repetidos dentro del archivo
    store.set("nq2.journal", [...list(), ...add]); $("#j-msg").innerHTML = `<div class="verdict go">Copia restaurada: ${add.length} operaci${add.length === 1 ? "ón nueva" : "ones nuevas"}${inc.length - ok.length ? `, ${inc.length - ok.length} descartada${inc.length - ok.length === 1 ? "" : "s"} por datos inválidos` : ""}.</div>`; draw();
  }).catch(() => { $("#j-msg").innerHTML = '<div class="verdict no">Ese archivo no es una copia válida del diario ni una copia completa.</div>'; }); e.target.value = ""; });
  draw();
}
