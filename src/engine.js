/* ============ MOTOR DE LA PÁGINA ============ */
const $ = (s, r = document) => r.querySelector(s);
// Las listas guardadas (diario, práctica) solo llevan registros: cualquier otro elemento se descarta al leer.
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)) ?? d; if (d != null && (typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d))) return d; return Array.isArray(d) ? v.filter(x => x && typeof x === "object") : v; } catch (e) { return d; } }, set(k, v) { let antes = null; try { antes = localStorage.getItem(k); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} if (k !== "nq2.sync" && typeof syncSoon === "function") syncSoon(k, antes); } };
let done = store.get("nq.done", {}), scores = store.get("nq2.scores", {}), streak = store.get("nq2.streak", {}), miss = store.get("nq2.miss", {});
let FEED = { videos: [] };
const ALL = LEVELS.flatMap(l => l.lessons.map(x => ({ ...x, lv: l.id })));
// Guardado automático del avance: una lección cuenta solo al aprobar su examen, en Lecciones o en HOY. Las ya marcadas se conservan.
const markDone = id => { if (!id || done[id]) return; done[id] = true; store.set("nq.done", done); };
const VIEWS = [["hoy", "F0", "HOY"], ["inicio", "F1", "RUTA"], ["lecciones", "F2", "LECCIONES"], ["examen", "F3", "EXÁMENES"], ["tpsl", "F4", "TP/SL"], ["directo", "F5", "DIRECTO"], ["biblioteca", "F6", "BIBLIOTECA"], ["glosario", "F7", "GLOSARIO"], ["panel", "F8", "PANEL"], ["diario", "F9", "DIARIO"], ["sim", "F10", "PRÁCTICA"]];
let cur = { lesson: store.get("nq.last", ALL[0].id), quiz: null, check: null };
const lvName = id => (LEVELS.find(l => l.id === id) || { name: String(id) }).name; // un piso desconocido en datos guardados no rompe la vista
const yt = id => "https://www.youtube.com/watch?v=" + id;
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const m2 = v => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function nav() {
  const v = view();
  $("#nav").innerHTML = VIEWS.map(([id, k, n]) => `<button data-go="${id}" aria-current="${v === id}"><i>${k}</i>${n}${id === "hoy" && !dyDone() ? ' <span class="down" title="Pendiente hoy">●</span>' : ""}</button>`).join("");
  $('#nav [aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  for (const id of dyState().completed || []) markDone(id);
  const n = ALL.filter(x => done[x.id]).length;
  $("#prog").innerHTML = `AVANCE <b>${n}/${ALL.length}</b> · RACHA <b>${streakNow(dyState(), dyDay())}</b>`;
  $("#mkt").innerHTML = MARKET.last ? `NQ cierre <b>${m2(MARKET.last)}</b> · ${MARKET.date} · NQ/QQQ <b>${MARKET.ratio}</b>` : "";
}
const view = () => (VIEWS.find(v => "#" + v[0] === location.hash) || VIEWS[0])[0];
const go = id => { if (location.hash === "#" + id) render(); else location.hash = id; };
function prepararContenedorVista() {
  const actual = $("#app"), biblioteca = view() === "biblioteca";
  if ((actual.dataset.biblioteca === "1") === biblioteca) return;
  let siguiente = $(biblioteca ? "#biblioteca-conservada" : "#otras-vistas");
  if (!siguiente) { siguiente = document.createElement("main"); siguiente.className = "wrap"; actual.after(siguiente); }
  // Biblioteca permanece conectada; las demás vistas se limpian como antes.
  if (actual.dataset.biblioteca !== "1") actual.replaceChildren();
  actual.id = actual.dataset.biblioteca === "1" ? "biblioteca-conservada" : "otras-vistas";
  actual.hidden = true;
  siguiente.id = "app"; siguiente.hidden = false;
  siguiente.dataset.biblioteca = biblioteca ? "1" : "0";
}
function render() { prepararContenedorVista(); $("#app").classList.toggle("cols", !cur.quiz && ["inicio", "tpsl", "directo", "diario", "biblioteca"].includes(view())); nav(); ({ hoy, inicio, lecciones, examen, tpsl, directo, biblioteca, glosario, panel, diario, sim })[view()](); window.scrollTo(0, 0); }

function inicio() {
  const pct = l => Math.round(100 * l.lessons.filter(x => done[x.id]).length / l.lessons.length);
  const st = l => (streak[l.id] || 0) >= 2 ? '<b class="up">DOMINADO</b>' : scores[l.id] != null ? `mejor nota ${scores[l.id]}% · ${streak[l.id] || 0}/2 aprobados seguidos` : "examen pendiente";
  $("#app").innerHTML = `${sinBanner()}<h1>De cero a leer el flujo del Nasdaq</h1>
  <p class="dim">Cinco pisos, ${ALL.length} lecciones. Cada lección abre con la idea en una frase simple, señala el error típico y termina con su examen: solo cuenta como completada cuando lo apruebas con 80% o más. Un piso está dominado cuando apruebas su examen dos veces seguidas con 80% o más. Las preguntas se fabrican en cada intento: no hay dos exámenes iguales.</p>
  <p><a class="btn ghost" href="herramientas/riesgo.html">Escenarios y riesgo · solo lectura</a></p>
  <h2>Ruta de estudio</h2>
  ${LEVELS.map((l, i) => `<button class="floor" data-level="${l.id}"><span>PISO ${i}</span><div>${l.name.split("· ")[1]}
    <small>${l.goal}</small><div class="bar" style="margin-top:6px"><i style="width:${pct(l)}%"></i></div>
    <small>${pct(l)}% completado · ${st(l)}</small></div></button>`).join("")}
  <h2>Noticias de alto impacto · esta semana</h2><div id="cal">${calHtml(6)}</div>
  <h2>Las tres preguntas de siempre</h2>
  <div class="grid"><div class="box"><h3>1 · ¿Quién ataca?</h3><span class="sans">¿De qué lado vienen las órdenes a mercado?</span></div>
  <div class="box"><h3>2 · ¿Quién defiende?</h3><span class="sans">¿Hay liquidez real frenando el movimiento?</span></div>
  <div class="box"><h3>3 · ¿Qué pasó después?</h3><span class="sans">¿El precio continuó, se estancó o giró? La reacción decide.</span></div></div>
  <div class="row"><button class="btn" data-go="lecciones">Continuar donde lo dejé</button><button class="btn ghost" data-quiz="mix">Práctica rápida · 5 preguntas</button><button class="btn ghost" data-go="tpsl">Calcular TP y SL</button><button class="btn ghost" data-go="directo">Leer un directo</button></div>
  <p class="dim" style="margin-top:18px">Contenido revisado el ${UPDATED}. Videos nuevos y datos de mercado se actualizan solos cada día hábil${MARKET.date ? " (último dato: " + MARKET.date + ")" : ""}.</p>`;
}

// Examen de la lección: solo preguntas de esa lección, mezcladas en cada intento. Aprobarlo es la única forma de completarla.
function nuevoExamen(L) { cur.check = { lesson: L.id, qs: lessonExam(L), i: 0, ok: 0, picked: null }; }
function examenHtml(c) {
  const n = c.qs.length, meta = examMin(n);
  if (c.i >= n) return c.ok >= meta ? `<div class="verdict go"><b>Aprobado: ${c.ok}/${n}. Lección completada ✓</b></div><div class="row"><button type="button" class="btn ghost" data-newcheck="1">Repetir con otras preguntas</button></div>`
    : `<div class="verdict no"><b>Aún no: ${c.ok}/${n}.</b> Necesitas ${meta}. Repasa la lección y haz otro examen: trae las preguntas mezcladas y números nuevos.</div><div class="row"><button type="button" class="btn" data-newcheck="1">Hacer otro examen</button></div>`;
  return `<p class="dim">Pregunta ${c.i + 1} de ${n} · ${c.ok} acierto${c.ok === 1 ? "" : "s"} · apruebas con ${meta}</p>${qHtml(c.qs[c.i], c.picked, "cpick")}${c.picked != null ? `<div class="row"><button type="button" class="btn" data-cnext="1">${c.i + 1 < n ? "Siguiente →" : "Ver resultado"}</button></div>` : ""}`;
}
const lecBoton = id => done[id] ? "Lección completada ✓ · ver examen" : dyEsHoy(id) ? "Hacer el examen de la lección de hoy ↓" : "Hacer el examen de la lección ↓";
function lecPinta(id) {
  document.querySelectorAll("[data-done]").forEach(b => { b.textContent = lecBoton(b.dataset.done); });
  const m = document.querySelector(`.idx [data-lesson="${id}"] .ok`); if (m) m.textContent = done[id] ? "■" : "□";
  nav();
}
// Solo se llama con el examen aprobado. Si es la lección de hoy, cierra además el día y la racha.
function completar(id) { dyCompletar(id); markDone(id); lecPinta(id); dyGuardar(); }

function lecciones() {
  const L = ALL.find(x => x.id === cur.lesson) || ALL[0], i = ALL.indexOf(L);
  store.set("nq.last", L.id);
  if (!cur.check || cur.check.lesson !== L.id) nuevoExamen(L);
  $("#app").innerHTML = `<div class="study"><div class="idx">${LEVELS.map(l => `<h4>${l.name.toUpperCase()}</h4>` + l.lessons.map(x => `<button data-lesson="${x.id}" aria-current="${x.id === L.id}"><span class="ok">${done[x.id] ? "■" : "□"}</span>${x.t}</button>`).join("")).join("")}</div>
  <article class="read"><span class="tag">${lvName(L.lv)}</span>
   <h1 style="margin-top:8px">${L.t}</h1>
   <div class="simple"><b>EN SIMPLE</b><p>${L.s}</p></div>${L.h}
   <div class="simple warn"><b>ERROR TÍPICO</b><p>${L.err}</p></div>
   ${MNEMO[L.id] ? `<div class="simple mn"><b>PARA RECORDARLO</b><p>${MNEMO[L.id]}</p></div>` : ""}
   <div class="simple do"><b>HAZLO TÚ</b><p>${L.haz}</p></div>
   <div class="row"><button type="button" class="btn" data-done="${L.id}">${lecBoton(L.id)}</button></div>
   <h2 id="examen-leccion">Examen de la lección</h2><p class="dim">Es la única forma de completarla. Se guarda sola al aprobar.</p><div id="check">${examenHtml(cur.check)}</div><span class="dim" data-dy-guardado role="status"></span>
   ${vids(L.lv)}
   <div class="row">
    ${i > 0 ? `<button class="btn ghost" data-lesson="${ALL[i - 1].id}">← Anterior</button>` : ""}
    <button type="button" class="btn" data-done="${L.id}">${lecBoton(L.id)}</button>
    ${i < ALL.length - 1 ? `<button class="btn ghost" data-lesson="${ALL[i + 1].id}">Siguiente →</button>` : `<button class="btn ghost" data-go="examen">Ir a exámenes →</button>`}
   </div></article></div>`;
}
const vids = lv => `<h2>Videos de este piso</h2><ul>${VIDEOS.filter(v => v[2] === lv && v[3] !== 2).map(v => `<li><a href="${yt(v[0])}" target="_blank" rel="noopener">${v[1]}</a> ${v[3] ? '<span class="tag lock">miembros</span>' : ""}</li>`).join("")}</ul>`;

/* Una pregunta: opciones, y al responder explica la trampa de la opción elegida. */
function qHtml(q, sel, attr) {
  return `<div class="q"><p>${q.q}</p>${q.o.map((o, k) => `<label class="${sel == null ? "" : o.good ? "good" : k === sel ? "bad" : ""}" data-${attr}="${k}">${"ABCD"[k]} · ${o.t}</label>`).join("")}
  ${sel != null ? `<div class="ex">${q.o[sel].good ? "<b class='up'>Correcto.</b> " : `<b class='down'>No.</b> ${q.o[sel].why || ""} `}<br>${q.e}</div>` : ""}</div>`;
}
// Repaso espaciado: un tema fallado vuelve al día siguiente; cada acierto en su fecha lo aleja (1, 3 y 7 días) y al tercero sale de la lista.
const SRS_DAYS = [1, 3, 7];
const srsAdd = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
function srsNext(e, ok, today) {
  if (!ok) return { step: 0, due: srsAdd(today, SRS_DAYS[0]) };
  if (!e || !(e.due <= today)) return e || null; // acertar antes de su fecha no adelanta el calendario
  return e.step + 1 < SRS_DAYS.length ? { step: e.step + 1, due: srsAdd(today, SRS_DAYS[e.step + 1]) } : null;
}
const srsDue = (s, today) => Object.keys(s).filter(k => s[k] && s[k].due <= today).sort((a, b) => (s[a].due < s[b].due ? -1 : 1));
// Quien ya tenía fallos apuntados antes de existir el repaso los recibe como pendientes de hoy, una sola vez.
let srs = store.get("nq2.srs", null); if (!srs) { srs = {}; for (const k in miss) if (miss[k] > 0) srs[k] = { step: 0, due: "0" }; store.set("nq2.srs", srs); }
// Preguntas nuevas de los temas que tocan hoy (máximo 10). Un tema que ya no existe se retira.
function srsQuiz() {
  const out = [];
  for (const k of srsDue(srs, dyDay()).slice(0, 10)) { const [lv, name] = k.split("."), g = (GEN[lv] || []).find(x => x.name === name), q = g ? fromGen(g, lv) : FACTS[lv] ? fromFacts(lv) : null; if (q) { q.key = k; out.push(q); } else delete srs[k]; }
  return out;
}
function record(q, ok) { if (ok) { if (miss[q.key] > 0) miss[q.key]--; } else miss[q.key] = (miss[q.key] || 0) + 1; store.set("nq2.miss", miss);
  const n = srsNext(srs[q.key], ok, dyDay()); if (n) srs[q.key] = n; else delete srs[q.key]; store.set("nq2.srs", srs); }

function examen() {
  if (cur.quiz) return quizView();
  const card = (id, name, n, extra) => `<div class="box"><h3>${name}</h3><p>${n} preguntas nuevas cada vez<br>Mejor nota: <b class="${(scores[id] || 0) >= 80 ? "up" : "am"}">${scores[id] != null ? scores[id] + "%" : "—"}</b><br>${extra}</p><div class="row" style="margin-top:8px"><button class="btn" data-quiz="${id}">Examen</button>${id !== "final" ? `<button class="btn ghost" data-quiz="p:${id}">Práctica sin fin</button>` : ""}</div></div>`;
  const weak = Object.entries(miss).filter(e => e[1] > 0 && LEVELS.some(l => l.id === e[0].split(".")[0])).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("#app").innerHTML = `<h1>Exámenes</h1><p class="dim">Cada pregunta se fabrica al momento con números y escenarios al azar, y las opciones incorrectas son errores reales que comete la gente. Si fallas, te explica en qué trampa caíste. Los temas que más fallas salen más seguido. Se aprueba con 80%.</p>
  <div class="grid fill">${LEVELS.map(l => card(l.id, l.name, 10, (streak[l.id] || 0) >= 2 ? '<span class="up">Dominado: 2 aprobados seguidos</span>' : `Aprobados seguidos: ${streak[l.id] || 0} de 2`)).join("")}
  ${card("final", "Examen final", 25, "Mezcla los cinco pisos")}
  <div class="box"><h3>Preguntas variadas</h3><p>De todos los pisos, mezcladas<br>Las de cada lección están en Lecciones<br>No cambian tus notas de examen</p><div class="row" style="margin-top:8px"><button class="btn" data-quiz="mix">5 preguntas</button><button class="btn ghost" data-quiz="p:mix">Práctica sin fin</button></div></div>
  ${(() => { const due = srsDue(srs, dyDay()).length, all = Object.keys(srs).length; return `<div class="box"><h3>Repaso espaciado</h3><p>Lo que fallas vuelve a 1, 3 y 7 días<br>Para hoy: <b class="${due ? "am" : "up"}">${due} tema${due === 1 ? "" : "s"}</b><br>En el calendario: ${all}</p><div class="row" style="margin-top:8px"><button class="btn" data-quiz="repaso" ${due ? "" : "disabled"}>Repasar ahora</button></div></div>`; })()}</div>
  ${weak.length ? `<h2>Tus puntos débiles ahora</h2><ul style="columns:340px">${weak.map(([k, n]) => `<li>${lvName(k.split(".")[0])} · ${TOPIC[k.split(".")[1]] || k.split(".")[1]} <span class="tag">${n} fallo${n > 1 ? "s" : ""} pendiente${n > 1 ? "s" : ""}</span></li>`).join("")}</ul>` : ""}`;
}
const TOPIC = { propNeto: "cuentas de una prop firm", leccion: "ideas de las lecciones", facts: "afirmaciones", pnl: "resultado en dólares", ticks: "ticks y puntos", symbol: "símbolos de contrato", aggressor: "órdenes agresivas y pasivas", levelsData: "niveles de datos", poc: "POC y LVN", vwap: "cálculo del VWAP", accept: "aceptación y rechazo", state: "estados de la subasta", band: "bandas de VWAP", delta: "delta de la vela", imbalance: "imbalance diagonal", effort: "esfuerzo y resultado", wall: "lectura de muros", stoprun: "los cinco setups", sweep: "tipos de sweep", hidden: "alertas de orden oculta", cvd: "divergencias de CVD", gamma: "regímenes de gamma", conv: "conversión QQQ a NQ", netgex: "Net GEX intradía", dex: "DEX y respuesta del precio", vanna: "vanna y charm", node: "nodos de gamma", midrange: "ubicación en el rango gamma", size: "tamaño de posición", sl: "colocación del stop", rmult: "múltiplos de R", expect: "esperanza matemática", playbook: "elección de setup", facts: "conceptos", greekHedge: "cobertura con delta", greekWhich: "qué griega es", tickRead: "lectura del TICK", fvgMitad: "mitad de un FVG", fiboRet: "retroceso de Fibonacci", breakeven: "acierto mínimo según R", recover: "recuperar una caída", dayLimit: "límite diario de pérdidas" };
function startQuiz(id) {
  const all = LEVELS.map(l => l.id), practice = id.startsWith("p:"), lv = practice ? id.slice(2) : id;
  const qs = id === "repaso" ? srsQuiz() : id === "mix" ? buildExam(all, 5, miss) : lv === "final" ? buildExam(all, 25, miss) : buildExam(lv === "mix" ? all : [lv], practice ? 1 : 10, miss);
  if (!qs.length) return;
  cur.quiz = { id, lv, practice, i: 0, ok: 0, n: 0, picked: null, qs }; location.hash === "#examen" ? render() : go("examen");
}
function quizView() {
  const z = cur.quiz;
  if (!z.practice && z.i >= z.qs.length) {
    const p = Math.round(100 * z.ok / z.qs.length), pass = p >= 80;
    if (z.id !== "mix" && z.id !== "repaso") { scores[z.id] = Math.max(scores[z.id] || 0, p); streak[z.id] = pass ? (streak[z.id] || 0) + 1 : 0; store.set("nq2.scores", scores); store.set("nq2.streak", streak); }
    cur.quiz = null;
    if (z.id === "repaso") { const left = Object.keys(srs).length, next = Object.values(srs).map(e => e.due).sort()[0];
      $("#app").innerHTML = `<h1>Repaso: ${z.ok}/${z.qs.length}</h1><div class="verdict ${z.ok === z.qs.length ? "go" : "no"}">Lo que acertaste se aleja: vuelve a los 3 días y luego a los 7. Lo que fallaste vuelve mañana. ${left ? `Quedan ${left} tema${left === 1 ? "" : "s"} en el calendario; el próximo toca el ${esc(next)}.` : "No queda ningún tema pendiente."}</div><div class="row"><button class="btn" data-go="examen">Volver a exámenes</button></div>`; nav(); return; }
    $("#app").innerHTML = `<h1>Resultado: ${z.ok}/${z.qs.length} · ${p}%</h1><div class="verdict ${pass ? "go" : "no"}">${pass ? (z.id !== "mix" && streak[z.id] >= 2 ? "Aprobado dos veces seguidas: piso dominado." : "Aprobado. Repítelo: el piso se da por dominado con dos aprobados seguidos, y el siguiente examen será distinto.") : "Aún no. El siguiente intento trae preguntas nuevas e insiste en lo que fallaste."}</div>
    <div class="row"><button class="btn" data-quiz="${z.id}">Otro examen distinto</button><button class="btn ghost" data-go="examen">Volver a exámenes</button></div>`; nav(); return;
  }
  const q = z.qs[z.i];
  $("#app").innerHTML = `<span class="tag">${z.practice ? `PRÁCTICA · ${z.lv === "mix" ? "Preguntas variadas" : lvName(z.lv)} · ${z.ok}/${z.n} aciertos` : `PREGUNTA ${z.i + 1} DE ${z.qs.length} · ACIERTOS ${z.ok}`}</span>
  ${qHtml(q, z.picked, "pick")}
  <div class="row">${z.picked != null ? `<button class="btn" data-next="1">${z.practice || z.i + 1 < z.qs.length ? "Siguiente →" : "Ver resultado"}</button>` : ""}${z.practice ? `<button class="btn ghost" data-stop="1">Terminar práctica</button>` : ""}</div>`;
}

/* Cálculo puro de la orden. shortcut: precios a mano o del cierre diario; no hay feed intradía. Conectar uno si se quiere en vivo. */
function calc(o) {
  const pv = o.c === "NQ" ? 20 : 2, dir = o.dir === "long" ? 1 : -1, T = 0.25, round = x => Math.round(x / T) * T;
  const sl = round(o.inv - dir * o.buf * T), riskPts = dir * (o.entry - sl);
  if (!(riskPts > 0)) return { err: dir > 0 ? "En un largo, la invalidación debe estar por debajo de la entrada." : "En un corto, la invalidación debe estar por encima de la entrada." };
  const perC = riskPts * pv + (o.cost || 0), budget = o.acct * o.riskPct / 100 * (o.gamma === "neg" ? 0.5 : 1), n = Math.floor(budget / perC);
  const tps = [o.tp1, o.tp2].filter(x => x > 0).map(p => ({ p, pts: dir * (p - o.entry), r: dir * (p - o.entry) / riskPts }));
  if (tps.some(t => t.pts <= 0)) return { err: "El objetivo debe estar a favor de la operación." };
  return { sl, riskPts, perC, budget, n, tps };
}
console.assert((r => r.sl === 27059.5 && r.riskPts === 10.5 && r.n === 11 && r.tps[0].r === 2)(calc({ c: "MNQ", dir: "long", entry: 27070, inv: 27061.5, buf: 8, tp1: 27091, tp2: 0, acct: 50000, riskPct: 0.5, gamma: "pos", cost: 0 })), "calc self-check");

const CHECKS = ["El precio está en un nivel del mapa (VAH, VAL, POC, VWAP ±2, máximo o mínimo previo, nodo de gamma)", "El contexto favorece la dirección (balance o tendencia, régimen de gamma)", "El heatmap muestra liquidez real (se queda y se llena; no se retira)", "El footprint confirma: absorción, imbalance apilado o agotamiento", "Ya vi la reacción: reclaim, ruptura de estructura o retesteo débil"];
// Niveles para la próxima sesión a partir del último cierre diario: los del día, los previos, los de la semana anterior, los pivotes clásicos
// (P = (máximo + mínimo + cierre) / 3) y los números redondos más cercanos. Ordenados de arriba abajo, con su distancia al cierre.
function dayLevels(m, extra = []) {
  if (!m || !(m.high > 0) || !(m.low > 0) || !(m.last > 0)) return [];
  const p = (m.high + m.low + m.last) / 3, rng = m.high - m.low, q = x => Math.round(x * 4) / 4, w = m.previousWeek || {};
  const rows = [["Cierre", m.last, "c"], ["Máximo del día", m.high], ["Mínimo del día", m.low], ["Punto medio del día", q((m.high + m.low) / 2)],
    ["Pivote", q(p), "p"], ["Resistencia 1", q(2 * p - m.low), "p"], ["Soporte 1", q(2 * p - m.high), "p"], ["Resistencia 2", q(p + rng), "p"], ["Soporte 2", q(p - rng), "p"],
    ["Máximo previo", m.prevHigh], ["Mínimo previo", m.prevLow], ["Cierre previo", m.prevClose], ["Máximo de la semana anterior", w.high], ["Mínimo de la semana anterior", w.low],
    ["Número redondo de arriba", (Math.floor(m.last / 500) + 1) * 500, "r"], ["Número redondo de abajo", (Math.ceil(m.last / 500) - 1) * 500, "r"]];
  return rows.filter(r => r[1] > 0).map(([name, price, kind]) => ({ name, price, kind: kind || "" })).concat(extra.filter(x => x && x.price > 0)).map(l => ({ ...l, dist: l.price - m.last })).sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
}
function levelsHtml(m, extra) {
  const L = dayLevels(m, extra); if (!L.length) return "";
  const tag = { p: "fórmula", v: "perfil", g: "tuyo" }, w = m.previousWeek || {}, atr = +m.atr14 || 0, far = l => atr > 0 && l.kind !== "c" && Math.abs(l.dist) > atr;
  return `<h2>Niveles para la próxima sesión · datos del ${m.date}</h2>
  <div class="tw"><table><thead><tr><th>Nivel</th><th>Precio</th><th>Distancia al cierre</th><th>Con 1 MNQ</th>${atr ? "<th>Del rango medio</th>" : ""}</tr></thead><tbody>${L.map(l => `<tr${l.kind === "c" ? ' class="am" style="font-weight:700"' : far(l) ? ' data-far style="opacity:.5"' : ""}><td>${l.name}${tag[l.kind] ? ` <span class="tag">${tag[l.kind]}</span>` : ""}</td><td>${m2(l.price)}</td><td class="${l.dist > 0 ? "up" : l.dist < 0 ? "down" : ""}">${l.kind === "c" ? "—" : (l.dist > 0 ? "+" : "−") + m2(Math.abs(l.dist)) + " pts"}</td><td>${l.kind === "c" ? "—" : "$" + m2(Math.abs(l.dist) * 2)}</td>${atr ? `<td>${l.kind === "c" ? "—" : Math.round(Math.abs(l.dist) / atr * 100) + " %"}</td>` : ""}</tr>`).join("")}</tbody></table></div>
  <div class="out fill"><div><small>Rango del día</small><b>${m2(m.high - m.low)} pts</b></div><div><small>Rango diario medio (14 d)</small><b>${m.atr14} pts</b></div>${w.start ? `<div><small>Semana anterior</small><b style="font-size:14px">${w.start} a ${w.end}</b></div>` : ""}</div>
  <p class="dim">Son datos de cierre diario, no en vivo: sirven para marcar niveles antes de abrir. Los marcados «fórmula» son pivotes clásicos calculados con el máximo, el mínimo y el cierre; «perfil» sale del perfil de volumen de la última sesión guardada. El entorno operativo se limita a COT y macro; gamma queda fuera. «Del rango medio» compara la distancia con el rango diario medio de 14 días: los niveles a más del 100 % salen atenuados porque quedan más lejos de lo que el precio suele recorrer en un día. No son órdenes ni señales. La entrada, el stop y el objetivo los pones tú con el precio de tu plataforma.</p>`;
}
// Rellena la operación con las reglas de «Mi estrategia»: contrato, stop total en puntos, objetivo en R y riesgo en dólares.
// La entrada y la dirección no se tocan. El stop total se reparte entre la invalidación y el colchón que ya había.
function calcFromRules(f, s) {
  const stop = +s.stopPts > 0 ? +s.stopPts : 0, risk = +s.risk > 0 ? +s.risk : 0, rr = +s.rr > 0 ? +s.rr : 0, entry = +f.entry || 0; if (!stop || !entry) return null;
  const sign = f.dir === "short" ? -1 : 1, buf = Math.max(0, Math.min(+f.buf || 0, Math.floor(stop / 0.25) - 1)), q = x => Math.round(x * 4) / 4, acct = +f.acct > 0 ? +f.acct : 2000;
  return { ...f, c: s.c === "NQ" ? "NQ" : "MNQ", buf, inv: q(entry - sign * (stop - buf * 0.25)), tp1: rr ? q(entry + sign * stop * rr) : f.tp1, tp2: 0, acct, riskPct: risk ? Math.round(risk / acct * 1e6) / 1e4 : f.riskPct };
}
function tpsl() {
  const L = MARKET.last || 27000, savedCalc = store.get("nq2.calc", null), ownRules = typeof stratGet === "function" && store.get("nq2.strategy", null);
  const base = { c: "MNQ", dir: "long", entry: L, inv: L - 8.5, buf: 8, tp1: L + 21, tp2: L + 42, acct: 2000, riskPct: 10, gamma: "pos", cost: 0 };
  const f = { ...((!savedCalc && ownRules && calcFromRules(base, stratGet())) || base), ...(savedCalc || {}) }; // lo guardado completa los valores por defecto, no los sustituye
  const inp = (id, l, step) => `<label>${l}<input id="c-${id}" type="number" step="${step}" value="${f[id]}"></label>`;
  const sel = (id, l, opts) => `<label>${l}<select id="c-${id}">${opts.map(([v, t]) => `<option value="${v}" ${f[id] === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
  $("#app").innerHTML = `<h1>Dónde poner el TP y el SL</h1>
  <p class="dim">Escribe los precios que ves en tu gráfico de NQ. La calculadora ancla el stop a la estructura, mide los objetivos en R y calcula cuántos contratos caben en tu riesgo. No decide por ti: comprueba que tu operación cumple las reglas del piso 4.</p>
  ${quickHtml()}
  <div id="lv-box">${levelsHtml(MARKET, flowExtraLevels())}</div>
  ${flowHtml()}
  ${obsHtml()}
  <h2>1 · Confluencia (mínimo 3 de 5)</h2>
  <div class="check box">${CHECKS.map((c, i) => `<label><input type="checkbox" id="k-${i}"> ${c}</label>`).join("")}</div>
  <h2>2 · La operación</h2>
  ${typeof stratGet === "function" ? '<div class="row" style="margin:8px 0"><button type="button" class="btn ghost" id="c-rules">Usar mis reglas</button><span class="dim" style="font-family:var(--sans)">Pone el stop, el objetivo y el riesgo de «Mi estrategia». La entrada y la dirección siguen siendo las tuyas.</span></div><div id="c-rules-out" aria-live="polite"></div>' : ""}
  <form class="calc" id="calc">
   ${sel("c", "Contrato", [["MNQ", "MNQ · $2/pt"], ["NQ", "NQ · $20/pt"]])}
   ${sel("dir", "Dirección", [["long", "Largo (compra)"], ["short", "Corto (venta)"]])}
   ${inp("entry", "Precio de entrada", 0.25)}
   ${inp("inv", "Extremo de la estructura (invalidación)", 0.25)}
   ${inp("buf", "Colchón en ticks", 1)}
   ${sel("gamma", "Régimen de gamma", [["pos", "Positivo (rango)"], ["neg", "Negativo (tendencia)"]])}
   ${inp("tp1", "Objetivo 1: primer imán (VWAP, POC)", 0.25)}
   ${inp("tp2", "Objetivo 2: siguiente nivel (0 = ninguno)", 0.25)}
   ${inp("acct", "Cuenta, o drawdown permitido si es de fondeo ($)", 100)}
   ${inp("riskPct", "Riesgo por operación (%)", 0.05)}
   ${inp("cost", "Comisiones ida y vuelta por contrato ($)", 0.1)}
  </form>
  <div id="res"></div>
  ${avgHtml()}
  <h2>Reglas que aplica</h2>
  <ul><li>Stop = extremo de la estructura más el colchón. En gamma negativa: al menos 16 ticks y la mitad del riesgo.</li>
  <li>Contratos redondeados hacia abajo. Si da cero, no hay operación; no se estrecha el stop.</li>
  <li>Objetivos en niveles del mapa, colocados un poco antes. Si el objetivo 1 da menos de 1.5R, no compensa.</li>
  <li>Si la razón de la entrada desaparece (muro roto, iceberg sin reponer), se sale sin esperar al stop.</li></ul>`;
  const upd = () => {
    const o = {}; for (const k of Object.keys(f)) { const el = $("#c-" + k); if (!el) continue; o[k] = el.type === "number" ? parseFloat(el.value) || 0 : el.value; }
    store.set("nq2.calc", o);
    const r = calc(o), k = CHECKS.filter((_, i) => $("#k-" + i).checked).length;
    if (r.err) { $("#res").innerHTML = `<div class="verdict no">${r.err}</div>`; return; }
    const lines = []; let cls = "go";
    if (k < 3) { lines.push(`Solo ${k} de 5 confluencias marcadas. Con menos de 3 no hay operación.`); cls = "no"; }
    if (r.tps[0] && r.tps[0].r < 1.5) { lines.push(`El objetivo 1 queda a ${r.tps[0].r.toFixed(2)}R. Por debajo de 1.5R no compensa.`); cls = "no"; }
    if (!r.tps.length) { lines.push("Falta al menos un objetivo."); cls = "no"; }
    if (r.n < 1) { lines.push(o.c === "NQ" ? "El stop no cabe en tu riesgo con NQ. Prueba MNQ." : "El stop no cabe en tu riesgo ni con 1 MNQ. No es tu operación."); cls = "no"; }
    if (o.gamma === "neg" && o.buf < 16) lines.push("Gamma negativa: el NQ barre más. Considera un colchón de 16 ticks o más.");
    if (MARKET.atr14 && r.riskPts > MARKET.atr14 / 4) lines.push(`El stop mide ${r.riskPts.toFixed(2)} puntos, más de la cuarta parte del rango diario medio (${MARKET.atr14}). Para una operación intradía es muy amplio: revisa la estructura.`);
    { const cap = typeof DAY_RULES !== "undefined" ? DAY_RULES.maxPts : 0, far = cap ? r.tps.filter(t => t.pts > cap) : [];
      if (cap && r.riskPts > cap) { lines.push(`El stop mide ${r.riskPts.toFixed(2)} puntos: tu regla es de 1 a ${cap} por operación, salvo que las condiciones de mercado lo permitan.`); cls = "no"; }
      if (far.length) lines.push(`Objetivo a ${far.map(t => t.pts.toFixed(2)).join(" y ")} puntos: pasa de los ${cap} de tu regla; solo cabe si las condiciones de mercado lo permiten.`); }
    if (cls === "go") lines.unshift("La operación cumple las reglas. Coloca stop y objetivos antes de entrar.");
    $("#res").innerHTML = `<div class="out fill">
      <div><small>Stop loss</small><b class="down">${m2(r.sl)}</b></div>
      <div><small>Riesgo</small><b>${r.riskPts.toFixed(2)} pts</b></div>
      <div><small>Riesgo por contrato</small><b>$${m2(r.perC)}</b></div>
      <div><small>Contratos ${o.c}</small><b class="am">${r.n}</b></div>
      <div><small>Riesgo total</small><b>$${m2(r.n * r.perC)}</b></div>
      ${r.tps.map((t, i) => `<div><small>TP${i + 1} · ${m2(t.p)}</small><b class="up">${t.r.toFixed(2)}R · $${m2(t.pts * (o.c === "NQ" ? 20 : 2) * r.n)}</b></div>`).join("")}
    </div><div class="verdict ${cls}">${lines.join("<br>")}</div>`;
  };
  const rulesBtn = $("#c-rules");
  if (rulesBtn) rulesBtn.addEventListener("click", () => {
    const now = {}; for (const k of Object.keys(f)) { const el = $("#c-" + k); if (el) now[k] = el.type === "number" ? parseFloat(el.value) || 0 : el.value; }
    const s = stratGet(), o = calcFromRules(now, s), out = $("#c-rules-out");
    if (!o) { out.innerHTML = '<div class="verdict no">Falta el precio de entrada o el stop en puntos de «Mi estrategia» (está en Práctica, F10).</div>'; return; }
    for (const k of Object.keys(o)) { const el = $("#c-" + k); if (el) el.value = o[k]; }
    out.innerHTML = `<div class="verdict go" style="margin-bottom:10px">Rellenado con «Mi estrategia»: stop total de ${s.stopPts} puntos, objetivo a ${s.rr}R y riesgo de $${m2(+s.risk || 0)} por operación en ${o.c}. Son tus reglas; no dice si entrar ni hacia dónde.</div>`; upd();
  });
  $("#calc").addEventListener("input", upd); $(".check").addEventListener("input", upd); upd(); avgWire(); quickWire(); flowWire();
}

let academyLoadState = "idle";
async function loadAcademyNotes(retry = false) {
  if (ACADEMY_NOTES.length || academyLoadState !== (retry ? "error" : "idle")) return false;
  academyLoadState = "loading";
  try {
    const response = await fetch("data/academy.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("respuesta inválida");
    const notes = await response.json();
    if (!Array.isArray(notes) || !notes.length) throw new Error("apuntes vacíos");
    ACADEMY_NOTES = notes;
    academyLoadState = "ready";
  } catch {
    academyLoadState = "error";
  }
  return true;
}

// Chats y notas de NotebookLM que pegas tú: se guardan con tu avance (nq2.nblm) y viajan con el código de perfil.
function nblmAdd(list, titulo, texto, t) {
  const tx = String(texto || "").trim().slice(0, 20000), ti = String(titulo || "").trim().slice(0, 120) || tx.split("\n")[0].slice(0, 60);
  return tx ? [{ t, ti, tx }, ...(Array.isArray(list) ? list : [])].slice(0, 100) : list;
}
const NBLM_SRC = [["unidad-0-fundamentos", "Piso 0 · Fundamentos"], ["unidad-1-subasta-y-valor", "Piso 1 · Subasta y valor"], ["unidad-2-order-flow", "Piso 2 · Order flow"], ["unidad-3-opciones-y-entorno-del-dia", "Piso 3 · Opciones y entorno del día"], ["unidad-4-estrategia-y-ejecucion", "Piso 4 · Estrategia y ejecución"], ["unidad-5-recursos", "Recursos · Glosario, TP/SL, Biblioteca y simulador"]];
const PODCASTS = [
  ['piso-0.m4a','Mecánica y liquidez en futuros NQ','Piso 0 · Fundamentos'],
  ['piso-1.m4a','Cómo leer el mercado como una subasta','Piso 1 · Subasta y valor'],
  ['subasta-perfil.m4a','Teoría de subasta y perfil de volumen','Piso 1 y 4 · Balance, perfil, regla del 80 % y premercado'],
  ['conceptos-precio.m4a','Conceptos de precio con order flow','Piso 1, 2 y 4 · FVG, ciclo del día, SFP, CISD y modelo'],
  ['piso-2.m4a','Order Flow y trampas en Nasdaq','Piso 2 · Order flow'],
  ['piso-3.m4a','Impacto del flujo de opciones en NQ','Piso 3 · Opciones y entorno'],
  ['piso-4.m4a','Estrategia y ejecución en Micro Nasdaq','Piso 4 · Estrategia y ejecución'],
  ['recursos.m4a','Los cuatro pilares de NQ Academy','Recursos · glosario, TP/SL y simulador'],
  ['general.m4a','Mecánica de subasta del futuro MNQ','General · las 5 unidades']
];
function nblmHtml(list) {
  return `<section class="box" id="nblm"><h2>NotebookLM · tus chats y notas</h2>
  <label>Enlace a tu cuaderno <input id="nblm-url" type="url" maxlength="2048" value="${esc(store.get('nq2.cuaderno', '') || '')}" placeholder="https://notebooklm.google.com/…" style="width:100%;min-width:0"></label>
  <button class="btn ghost" type="button" id="nblm-url-guardar">Guardar enlace</button><span id="nblm-url-estado" role="status">${regCuadernoHtml(store.get('nq2.cuaderno', ''))}</span>
  <p class="dim">Fuentes para subir a tu cuaderno: ${NBLM_SRC.map(u => `<a href="https://github.com/Maikolv/nq-academy/blob/main/docs/notebooklm/${u[0]}.md" target="_blank" rel="noopener">${u[1]}</a>`).join(" · ")}. Copia aquí lo que te responda NotebookLM y lo verás en esta página y en cualquier equipo con tu código de perfil.</p>
  <div id="nblm-podcasts"><h3>Podcasts</h3>${PODCASTS.map(([archivo,titulo,unidad])=>`<article style="min-width:0;margin:12px 0;overflow-wrap:anywhere"><h4>${esc(titulo)}</h4><p class="dim">${esc(unidad)}</p><audio controls preload="none" src="audio/${esc(archivo)}" style="display:block;width:100%;max-width:100%;min-width:0" aria-label="${esc(titulo)}">Tu navegador no reproduce este audio.</audio><div style="margin-top:6px">${vozSaltos()}</div></article>`).join('')}</div>
  <input id="nblm-ti" maxlength="120" placeholder="Título (opcional)" aria-label="Título del chat" style="width:100%;max-width:420px;margin:0 0 6px;background:var(--bg);border:1px solid var(--line);padding:7px 8px">
  <textarea id="nblm-tx" rows="4" maxlength="20000" placeholder="Pega aquí el chat o la nota de NotebookLM…" aria-label="Texto del chat" style="width:100%;margin:0 0 6px;background:var(--bg);border:1px solid var(--line);padding:7px 8px;color:inherit;font:inherit"></textarea>
  <button class="btn" type="button" id="nblm-add">Guardar chat</button>
  ${list.length ? list.map((c, i) => `<details class="box" style="margin-top:8px"><summary style="cursor:pointer"><b class="am">${esc(c.ti)}</b> <span class="dim">${esc(new Date(c.t).toLocaleDateString("es"))}</span></summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.tx)}</p><button class="btn ghost" type="button" data-nblm-del="${i}">Borrar</button></details>`).join("") : '<p class="dim">Todavía no has guardado ningún chat.</p>'}</section>`;
}
function bibliotecaPintar(html) {
  const app = $("#app"), podcasts = $("#nblm-podcasts", app);
  if (!podcasts) { app.innerHTML = html; return; }
  const plantilla = document.createElement("template"); plantilla.innerHTML = html;
  // Ni el audio ni sus contenedores se desconectan: moverlos también puede pausar Chrome.
  const nblm = podcasts.parentNode, nuevo = plantilla.content.querySelector("#nblm");
  const alrededor = (actual, nuevos, fijo, id) => {
    for (const nodo of [...actual.childNodes]) if (nodo !== fijo) nodo.remove();
    let antes = true;
    for (const nodo of [...nuevos.childNodes]) {
      if (nodo.id === id) antes = false;
      else actual.insertBefore(nodo, antes ? fijo : null);
    }
  };
  alrededor(nblm, nuevo, podcasts, "nblm-podcasts");
  alrededor(app, plantilla.content, nblm, "nblm");
}
function biblioteca() {
  const filter = $("#nf")?.value || "";
  const update = retry => loadAcademyNotes(retry).then(changed => {
    if (changed && view() === "biblioteca" && !cur.quiz) biblioteca();
  });
  if (!ACADEMY_NOTES.length && academyLoadState === "idle") update(false);
  const lv = id => lvName(id).split(" ·")[0], known = new Set(VIDEOS.map(v => v[0]));
  const news = FEED.videos.filter(v => /^[\w-]{11}$/.test(v.id) && !known.has(v.id)).slice(0, 30);
  bibliotecaPintar(`<h1>Biblioteca</h1>
  <section class="box" id="documentos-locales"><p class="dim">El lector de documentos locales no está disponible. Recarga la página para recuperar este módulo.</p></section>
  ${nblmHtml(store.get("nq2.nblm", []))}
  <section class="box"><h2>Fuentes de las lecciones nuevas</h2><ul>
  <li>VIX, VXN y plazos: <a href="https://cdn.cboe.com/resources/vix/VIX_Methodology.pdf" target="_blank" rel="noopener">metodología del VIX</a>, <a href="https://www.cboe.com/insights/posts/embracing-and-harnessing-volatility-feeling-confident-in-your-strategy" target="_blank" rel="noopener">media histórica publicada en 2022</a> y <a href="https://www.cboe.com/insights/posts/inside-volatility-trading-breaking-down-the-vix-index-and-its-correlation-to-the-s-p-500-index/" target="_blank" rel="noopener">correlación y escala diaria</a> (Cboe).</li>
  <li>IV y straddle: <a href="https://repub.eur.nl/pub/1472/ERS%202004%20054%20FA.pdf" target="_blank" rel="noopener">aproximación de Black–Scholes para el straddle ATM</a>, sección 3.</li>
  <li>Flujo: <a href="https://cdn.opraplan.com/documents/OPRA_Pillar_Output_Specification.pdf#page=26" target="_blank" rel="noopener">condiciones de operación de OPRA</a> y <a href="https://www.optionseducation.org/news/open-interest-why-it-matters" target="_blank" rel="noopener">volumen e interés abierto</a> (OIC).</li>
  <li>Dark pools: <a href="https://syndication.finra.org/content/where-do-stocks-trade" target="_blank" rel="noopener">FINRA sobre mercados ATS y no ATS</a>, <a href="https://www.sec.gov/files/rules/final/2024/34-99679.pdf#page=9" target="_blank" rel="noopener">SEC sobre órdenes de minoristas</a> y <a href="https://www.cmegroup.com/clearing/trading-practices/block-trades.html" target="_blank" rel="noopener">Regla 526 de CME y reporte de bloques</a>.</li>
  <li>Barras de rango: <a href="https://static.ninjatrader.com/support/helpGuides/nt8/bar_types.htm" target="_blank" rel="noopener">tipos de barra de NinjaTrader</a> y <a href="https://ninjatrader.com/support/helpGuides/nt8/break_at_eod.htm" target="_blank" rel="noopener">corte de sesión Break at EOD</a>.</li>
  </ul></section>
  <h2>Novedades · se actualiza sola</h2>
  ${news.length ? `<div class="tw"><table><tr><th>Fecha</th><th>Fuente</th><th>Video</th></tr>${news.map(v => `<tr><td>${esc(v.d)}</td><td>${esc(v.src)}</td><td><a href="${yt(v.id)}" target="_blank" rel="noopener">${esc(v.t)}</a></td></tr>`).join("")}</table></div>` : `<p class="dim">Aquí aparecen los videos nuevos de tus canales y listas. Se revisan cada día hábil en el sitio de GitHub Pages.</p>`}
  <h2>Tus videos del canal Forex Trading, por piso</h2>
  <p class="dim">Los 34 primeros están resumidos dentro de las lecciones, incluidos 14 de miembros. El último exige un nivel de membresía superior al de tu cuenta y no se pudo abrir.</p>
  <div class="tw"><table><tr><th>Piso</th><th>Video</th><th></th></tr>${VIDEOS.map(v => `<tr><td>${lv(v[2])}</td><td><a href="${yt(v[0])}" target="_blank" rel="noopener">${v[1]}</a></td><td>${v[3] === 2 ? '<span class="tag lock">nivel superior · sin acceso</span>' : v[3] ? '<span class="tag lock">miembros</span>' : '<span class="tag">abierto</span>'}</td></tr>`).join("")}</table></div>
  <h2>Las listas de tus capturas</h2>
  ${PLAYLISTS.map(p => `<div class="box" style="margin-bottom:8px"><h3>${p[1] ? `<a href="https://www.youtube.com/playlist?list=${p[1]}" target="_blank" rel="noopener">${p[0]}</a>` : p[0]} <span class="tag">${lv(p[2])}</span></h3><p style="margin:4px 0">${p[3]}</p><span class="sans">Empieza por: ${p[4].map(v => `<a href="${yt(v[0])}" target="_blank" rel="noopener">${v[1]}</a>`).join(" · ")}</span></div>`).join("")}
  <h2>Apuntes de cada video de las listas</h2><p class="dim">Lo esencial de cada video, para decidir cuál ver. Escribe para filtrar.</p><input id="nf" placeholder="Filtrar apuntes…" aria-label="Filtrar apuntes" style="max-width:420px;margin:0 0 10px;background:var(--bg);border:1px solid var(--line);padding:7px 8px;width:100%"><div id="notes"></div>
  <h2>Chart Academy · todas las clases, por piso</h2>
  <div class="tw"><table><tr><th>Piso</th><th>Clase</th><th>Instructor</th><th>Temas</th></tr>${ACADEMY_NOTES.map(c => `<tr><td>${lv(c.lv)}</td><td><a href="https://app.chartacademy.com/masterclasses/${c.id}" target="_blank" rel="noopener">${esc(c.t)}</a></td><td>${esc(c.who)}</td><td>${esc(c.linea) || (ACADEMY.find(a => a[0] === c.id) || [])[4] || ""}</td></tr>`).join("")}</table></div>
  <h2>Chart Academy · lo esencial de cada clase</h2><div aria-live="polite">${ACADEMY_NOTES.length ? "" : academyLoadState === "error" ? '<p class="dim">No se pudieron cargar los apuntes. Comprueba tu conexión.</p><button class="btn ghost" type="button" id="academy-retry">Reintentar</button>' : '<p class="dim">Cargando los apuntes…</p>'}</div><p class="dim">Resumen propio de las ${ACADEMY_NOTES.length || 30} clases con acceso, hecho a partir de la transcripción de cada lección. Abre cada una para ver el método y los puntos por lección. Dos clases de order flow siguen bloqueadas por la plataforma y no están aquí.</p>${academyHtml()}
  <h2>Tu Telegram</h2>
  <ul><li><b>NQBMbot:</b> alertas HIDDEN ORDER y V-DELTA sobre NQ. Cómo leerlas: lecciones «Icebergs y las alertas de tu bot» y «Delta y CVD». Hay un generador de preguntas con alertas al azar en el examen del piso 2.</li></ul>`);
  const localDocs = $("#documentos-locales"); if (localDocs && typeof nqDocWire === "function") nqDocWire(localDocs);
  const drawN = () => { const s = $("#nf").value.toLowerCase(); $("#notes").innerHTML = NOTES.filter(n => (n.t + n.src + n.p.join(" ")).toLowerCase().includes(s)).map(n => `<div class="box" style="margin-bottom:6px"><a href="${yt(n.id)}" target="_blank" rel="noopener">${esc(n.t)}</a> <span class="tag">${esc(n.src)}</span><ul style="margin:6px 0 0">${n.p.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("") || `<p class="dim">Sin resultados.</p>`; };
  $("#nf").value = filter;
  $("#nf").addEventListener("input", drawN); drawN();
  $("#nblm-add").addEventListener("click", () => { const l = store.get("nq2.nblm", []), n = nblmAdd(l, $("#nblm-ti").value, $("#nblm-tx").value, Date.now()); if (n !== l) { store.set("nq2.nblm", n); biblioteca(); } });
  $("#nblm-url-guardar").addEventListener("click", () => { const entrada = $("#nblm-url").value.trim(), url = regCuadernoUrl(entrada); if (entrada && !url) { $("#nblm-url-estado").textContent = "Usa HTTPS y el dominio exacto notebook.google.com o notebooklm.google.com."; return; } store.set("nq2.cuaderno", url); $("#nblm-url-estado").innerHTML = regCuadernoHtml(url); });
  document.querySelectorAll("[data-nblm-del]").forEach(b => b.addEventListener("click", () => { if (!confirm("¿Borrar este chat? No se puede deshacer.")) return; const l = store.get("nq2.nblm", []); l.splice(+b.dataset.nblmDel, 1); store.set("nq2.nblm", l); biblioteca(); }));
  $("#academy-retry")?.addEventListener("click", () => { update(true); biblioteca(); });
}

// Glosario: términos agrupados por tipo de concepto en una sola rejilla que llena el ancho (móvil: una columna), con índice de tipos y buscador.
function glosario() {
  $("#app").innerHTML = `<h1>Glosario</h1><div class="gl-top"><input id="cmd" placeholder="Buscar término, sigla o definición…" aria-label="Buscar término"><span class="dim" id="gl-n" role="status"></span></div><nav class="gl-idx" id="gl-idx" aria-label="Ir al tipo de concepto"></nav><div id="gl"></div>${mnemoHtml()}`;
  const orden = GL_TIPOS.map(x => x[0]).concat("Otros");
  const plano = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // Sin acentos; una sigla corta («SL», «OI») solo busca al principio de palabra, para no traer medio glosario.
  const draw = () => { const s = plano($("#cmd").value.trim()), hits = GLOSS.filter(g => { const t = plano(" " + g[0] + " " + g[1]); return s.length > 3 ? t.includes(s) : t.split(/[^a-z0-9ñ$&]+/).some(w => w.startsWith(s)); }), by = {};
    for (const g of hits) (by[glTipo(g[0])] = by[glTipo(g[0])] || []).push(g);
    const ts = orden.filter(t => by[t]);
    $("#gl-n").textContent = hits.length + (hits.length === 1 ? " término" : " términos");
    $("#gl-idx").innerHTML = ts.map(t => `<button type="button" data-gl-tipo="${orden.indexOf(t)}">${t} <span class="dim">${by[t].length}</span></button>`).join("");
    // Una sola rejilla continua (sin huecos al final de cada tipo): el tipo va marcado en la primera tarjeta de su grupo.
    $("#gl").innerHTML = ts.length ? `<dl class="gl-grid">${ts.map(t => by[t].map((g, i) => `<div${i ? "" : ` class="gl-first" id="gl-t${orden.indexOf(t)}"`}><dt>${i ? "" : `<span class="gl-l gl-cat">${t}</span>`}${g[0]}</dt><dd>${g[1]}</dd></div>`).join("")).join("")}</dl>` : '<p class="dim">Sin resultados.</p>'; };
  $("#cmd").addEventListener("input", draw);
  $("#gl-idx").addEventListener("click", e => { const b = e.target.closest("[data-gl-tipo]"); if (b) document.getElementById("gl-t" + b.dataset.glTipo).scrollIntoView({ behavior: "smooth", block: "start" }); });
  draw();
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-go],[data-lesson],[data-level],[data-done],[data-quiz],[data-pick],[data-cpick],[data-next],[data-stop],[data-newcheck],[data-cnext]"); if (!t) return;
  const d = t.dataset, z = cur.quiz;
  if (d.go) { if (d.go !== "examen") cur.quiz = null; go(d.go); }
  else if (d.lesson) { cur.lesson = d.lesson; go("lecciones"); }
  else if (d.level) { const l = LEVELS.find(x => x.id === d.level); cur.lesson = (l.lessons.find(x => !done[x.id]) || l.lessons[0]).id; go("lecciones"); }
  else if (d.done) document.getElementById("examen-leccion")?.scrollIntoView({ behavior: "smooth", block: "start" });
  else if (d.quiz) startQuiz(d.quiz);
  else if (d.pick != null && z && z.picked == null) { z.picked = +d.pick; const ok = !!z.qs[z.i].o[z.picked].good; if (ok) z.ok++; z.n++; record(z.qs[z.i], ok); quizView(); }
  else if (d.cpick != null && cur.check && cur.check.picked == null && cur.check.i < cur.check.qs.length) { const c = cur.check, q = c.qs[c.i], ok = !!q.o[+d.cpick].good; c.picked = +d.cpick; if (ok) c.ok++; record(q, ok); $("#check").innerHTML = examenHtml(c); if (c.i + 1 === c.qs.length && c.ok >= examMin(c.qs.length)) completar(c.lesson); }
  else if (d.cnext && cur.check && cur.check.picked != null) { cur.check.i++; cur.check.picked = null; $("#check").innerHTML = examenHtml(cur.check); }
  else if (d.newcheck) { nuevoExamen(ALL.find(x => x.id === cur.lesson) || ALL[0]); $("#check").innerHTML = examenHtml(cur.check); }
  else if (d.next && z) { if (z.practice) z.qs = buildExam(z.lv === "mix" ? LEVELS.map(l => l.id) : [z.lv], 1, miss); else z.i++; z.picked = null; quizView(); window.scrollTo(0, 0); }
  else if (d.stop) { cur.quiz = null; render(); }
});
window.addEventListener("hashchange", render);
render();
/* Datos que se actualizan solos (solo en el sitio; en otros sitios se usa la copia incluida). */
Promise.all([fetch("data/market.json").then(r => r.ok ? r.json() : null), fetch("data/feed.json").then(r => r.ok ? r.json() : null)])
  .then(([m, f]) => { if (m && m.last) MARKET = m; if (f && f.videos) FEED = f; if (!cur.quiz) { nav(); if (view() === "biblioteca" || view() === "inicio" || (view() === "tpsl" && !["INPUT", "SELECT"].includes(document.activeElement && document.activeElement.tagName))) render(); } }).catch(() => {});

/* Sin conexión: el servicio (sw.js) guarda la página y los datos la primera vez; después abre sin internet. En el artefacto privado no existe sw.js y el registro simplemente no ocurre. */
const netTag = () => { const el = $("#net"); if (el) el.hidden = navigator.onLine !== false; };
addEventListener("online", netTag); addEventListener("offline", netTag); netTag();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && location.hostname !== "127.0.0.1") addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
