/* ============ OBSERVATORIO (F4): tarjetas con su ficha y catálogo filtrable de 328 indicadores ============ */
// Hoy solo corre con datos de demostración: todo lo que muestra es SIMULADO. REPLAY y LIVE quedan bloqueados hasta verificar feed, derechos y secuencia.
let CATALOGO = /*CATALOGO*/null, obsCatState = "";
const OBS_LABEL = { OBSERVADO: "Observado", DERIVADO_DE_EVENTOS: "Derivado de eventos", AGREGADO: "Agregado", ESTIMADO_DE_BARRAS: "Estimado de barras", CONTEXTO_EXTERNO: "Contexto externo", SIMULADO: "Simulado", NO_DISPONIBLE: "No disponible", BLOQUEADO_POR_DERECHOS: "Bloqueado por derechos", VENCIDO: "Vencido" };
const obsDef = id => (CATALOGO && CATALOGO.indicadores.find(x => x.id === id)) || { id, nombre: id };

// Las tarjetas por defecto: libro, flujo, subasta y riesgo. Cada una calcula desde la demo y enseña su ficha.
function obsCards() {
  const d = obsDemo(), tk = OBS_SPECS[d.symbol].tick, px = t => t == null ? "—" : m2(t * tk), bk = obsBook(d.book, 5), tr = obsTrades(d.trades, { symbol: d.symbol, resetAt: [d.startMs] });
  const prof = obsProfile(tr.footprint.map(([p, [s, b]]) => [p, s + b])), last = d.bars[d.bars.length - 1], deltaLast = obsTrades(d.trades.filter(x => x.t >= last.t)).delta;
  const ctx = { feedMode: "DEMO", instrumento: d.symbol, vencimiento: d.contractMonth, proveedor: "Generador sintético (semilla 7)", derecho: "Sin restricción: datos inventados", sesion: obsSession(d.startMs), tsEvento: last.t, tsDisponible: last.t, cobertura: 1, latencia: 0 };
  const vt = obsVwapTrades(d.trades), vb = obsVwapBars(d.bars), risk = obsRisk(40, 2, d.symbol, 200);
  return [
    ["B05", "Mid y spread", bk.mid == null ? null : `${px(bk.mid)} · ${bk.spread} tick${bk.spread === 1 ? "" : "s"}`, { ventana: "Instantánea del libro", granularidad: "Nivel 1" }],
    ["B13", "Imbalance 5 niveles (pesos iguales)", bk.imbalance == null ? null : (bk.imbalance * 100).toFixed(1) + " %", { ventana: "5 niveles por lado", granularidad: "MBP" }],
    ["B09", "Microprice", bk.microprice == null ? null : px(bk.microprice), { granularidad: "Nivel 1" }],
    ["T26", "Delta de la sesión", `${tr.delta > 0 ? "+" : ""}${tr.delta} contratos · ${(tr.unknownPct * 100).toFixed(1)} % sin lado (fuera del delta)`, { ventana: "Desde la apertura", granularidad: "Operación" }],
    ["T08", "CVD (reinicio en la apertura)", tr.cvd.length ? String(tr.cvd[tr.cvd.length - 1][1]) : null, { ventana: "Reinicio declarado: 9:30 NY", granularidad: "Operación" }],
    ["A02", "VWAP de transacciones frente a VWAP de barras", vt == null ? null : `${px(vt)} frente a ${px(vb)} · diferencia ${m2((vt - vb) * tk)} pts`, { ventana: "Sesión", granularidad: "Operación y vela de 1 minuto" }],
    ["A09", "POC · VAH · VAL (70 %)", prof ? `${px(prof.poc)} · ${px(prof.vah)} · ${px(prof.val)}` : null, { ventana: "Sesión", granularidad: "Tick" }],
    ["QT01", "Delta Flow de la última vela", (() => { const v = obsDeltaFlow({ delta: deltaLast, h: last.h * tk, l: last.l * tk }); return v == null ? null : m2(v) + " contratos·pts"; })(), { granularidad: "Vela de 1 minuto" }],
    ["R03", "Riesgo de un stop de 40 ticks con 2 contratos", risk ? `${risk.points} pts · $${m2(risk.usd)} · ${m2(risk.r)} R (R = $200)` : null, { granularidad: "Cálculo" }],
  ].map(([id, title, v, extra]) => ({ title, ...obsVal(obsDef(id), v, { ...ctx, ...extra }) }));
}

function obsCardHtml(c) {
  const row = (k, v) => v == null || v === "" ? "" : `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`, t = ms => ms == null ? null : new Date(ms).toISOString().replace("T", " ").slice(0, 19) + " UTC";
  return `<div class="box obs-card"><h3 style="margin:0 0 4px">${esc(c.title)}</h3><b style="font-size:18px">${c.valor == null ? "null" : esc(c.valor)}</b>
  <div><span class="tag">${OBS_LABEL[c.estado] || c.estado}</span>${c.motivo ? ` <span class="dim">${esc(c.motivo)}</span>` : ""}</div>
  <details><summary>Ficha: fuente, hora, método y límite</summary><div class="tw"><table><tbody>${row("Identificador", c.id)}${row("Definición", c.definicion)}${row("Fórmula", c.formula)}${row("Unidad", c.unidad)}${row("Instrumento", c.instrumento)}${row("Vencimiento", c.vencimiento)}${row("Proveedor", c.proveedor)}${row("Granularidad", c.granularidad)}${row("Ventana", c.ventana)}${row("Hora del evento", t(c.tsEvento))}${row("Disponible desde", t(c.tsDisponible))}${row("Sesión", c.sesion)}${row("Cobertura", c.cobertura == null ? null : Math.round(c.cobertura * 100) + " %")}${row("Latencia", c.latencia == null ? null : c.latencia + " ms")}${row("Versión", c.version)}${row("Derecho de uso", c.derecho)}${row("Límite", c.limite)}</tbody></table></div></details></div>`;
}

function obsCatHtml() {
  if (!CATALOGO) return '<p class="dim">Cargando el catálogo…</p>';
  const q = obsCatState.toLowerCase(), est = (document.getElementById("obs-est") || {}).value || "", fam = (document.getElementById("obs-fam") || {}).value || "";
  const L = CATALOGO.indicadores.filter(x => (!est || x.estado === est) && (!fam || x.familia === fam) && (!q || (x.id + " " + x.nombre + " " + x.definicion).toLowerCase().includes(q)));
  return `<p class="dim">${L.length} de ${CATALOGO.indicadores.length}. No son ${CATALOGO.indicadores.length} señales: muchas son la misma idea medida con otro insumo, y la mayoría no se puede calcular con los datos que hay hoy.</p>
  <div class="tw"><table><thead><tr><th scope="col">Id</th><th scope="col">Indicador</th><th scope="col">Insumo</th><th scope="col">Estado hoy</th><th scope="col">Qué lo desbloquea</th><th scope="col">Límite</th></tr></thead><tbody>${L.slice(0, 120).map(x => `<tr><td>${esc(x.id)}</td><td><b>${esc(x.nombre)}</b><br><span class="dim">${esc(x.definicion)}</span>${x.formula ? `<br><code>${esc(x.formula)}</code>` : ""}</td><td>${esc(x.insumo)}</td><td>${esc(OBS_LABEL[x.estado] || x.estado)}</td><td>${esc(x.requiere || "—")}</td><td>${esc(x.limite)}</td></tr>`).join("")}</tbody></table></div>${L.length > 120 ? '<p class="dim">Se muestran 120. Filtra para ver el resto.</p>' : ""}`;
}

function obsHtml() {
  if (!CATALOGO && typeof fetch === "function") fetch("data/catalogo.json").then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.indicadores) return; CATALOGO = j; const box = document.getElementById("obs-cards"); if (box) box.innerHTML = obsCards().map(obsCardHtml).join(""); const fam = document.getElementById("obs-fam"); if (fam) fam.innerHTML = '<option value="">Todas</option>' + Object.entries(j.familias).map(([k, v]) => `<option value="${k}">${k} · ${esc(v)}</option>`).join(""); const c = document.getElementById("obs-cat"); if (c) c.innerHTML = obsCatHtml(); }).catch(() => {});
  return `<h2>Observatorio · qué se puede medir y con qué</h2>
  <div class="verdict no" role="status"><b>DEMO.</b> Estos valores salen de datos inventados: sirven para aprender cómo se calcula cada indicador, no para leer el mercado. Repetición con tus archivos y modo en vivo: bloqueados hasta verificar fuente, derechos, secuencia y conexión.</div>
  <div class="grid" id="obs-cards">${obsCards().map(obsCardHtml).join("")}</div>
  <details><summary>Catálogo completo de indicadores</summary>
  <div class="row" style="margin:8px 0;flex-wrap:wrap"><label>Buscar <input id="obs-q" type="search" value="${esc(obsCatState)}" autocomplete="off"></label>
  <label>Familia <select id="obs-fam"><option value="">Todas</option>${CATALOGO ? Object.entries(CATALOGO.familias).map(([k, v]) => `<option value="${k}">${k} · ${esc(v)}</option>`).join("") : ""}</select></label>
  <label>Estado <select id="obs-est"><option value="">Todos</option>${OBS_STATES.map(s => `<option value="${s}">${OBS_LABEL[s]}</option>`).join("")}</select></label></div>
  <div id="obs-cat">${obsCatHtml()}</div></details>`;
}
document.addEventListener("input", e => { if (e.target && e.target.id === "obs-q") { obsCatState = e.target.value; const c = document.getElementById("obs-cat"); if (c) c.innerHTML = obsCatHtml(); } });
document.addEventListener("change", e => { if (e.target && (e.target.id === "obs-est" || e.target.id === "obs-fam")) { const c = document.getElementById("obs-cat"); if (c) c.innerHTML = obsCatHtml(); } });
