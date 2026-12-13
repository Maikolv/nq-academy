/* ============ MI ESTRATEGIA: las reglas del trader convertidas en parámetros de la práctica ============
   El trader responde cómo opera (meta diaria, pérdida máxima, riesgo, relación objetivo-riesgo, aciertos esperados…)
   y la página hace la cuenta: contratos, stop, objetivo y límites. Son las reglas del usuario y aritmética a la vista;
   no se recomienda ninguna cifra. Si la meta no cuadra con los parámetros, se dice con números. */
const STRAT_DEF = { goal: 350, maxLoss: 200, c: "MNQ", risk: 100, stopMode: "fijo", stopPts: 20, rr: 2, win: 45, maxTrades: 2, stopAtGoal: "si", setup: "Sin etiqueta", from: "09:30", to: "11:30" };
const stratGet = () => ({ ...STRAT_DEF, ...store.get("nq2.strategy", {}) });
// Cuentas de la estrategia. val = valor del punto, autoStop = movimiento típico de 5 minutos del índice elegido, balance = saldo de práctica.
// cost = dólares por contrato y operación (comisión + deslizamiento): la práctica los cobra, así que el plan también.
function strategyPlan(s, val, autoStop, balance, cost = 0) {
  const stop = s.stopMode === "auto" ? autoStop : s.stopPts, p = s.win / 100, warn = [];
  const qty = stop > 0 && val > 0 ? Math.floor(s.risk / (stop * val)) : 0, riskUsd = qty * stop * val, target = Math.round(stop * s.rr * 4) / 4;
  const costUsd = qty * cost, exp = riskUsd * (p * s.rr - (1 - p)) - costUsd, beWin = riskUsd > 0 ? 100 * (riskUsd + costUsd) / (riskUsd * (1 + s.rr)) : 0, tradesToGoal = exp > 0 ? Math.ceil(s.goal / exp) : Infinity;
  const winsToGoal = riskUsd * s.rr - costUsd > 0 ? Math.ceil(s.goal / (riskUsd * s.rr - costUsd)) : Infinity, lossesToLimit = riskUsd > 0 ? Math.floor(s.maxLoss / (riskUsd + costUsd)) : 0; // con costes: es lo que de verdad se pierde en un stop
  if (qty < 1) warn.push(`Con $${s.risk} de riesgo y un stop de ${stop} puntos no cabe ni un contrato de ${s.c} ($${stop * val} por contrato). Cabe con un contrato más pequeño, un stop más corto o más riesgo por operación.`);
  else {
    if (exp <= 0) warn.push(`Con ${s.win}% de aciertos y objetivo de ${s.rr}R la esperanza por operación es $${exp.toFixed(2)}: de media no se llega a la meta. El acierto mínimo para no perder con ${s.rr}R${costUsd ? " y tus costes" : ""} es ${beWin.toFixed(1)}%.`);
    else if (s.maxTrades > 0 && tradesToGoal > s.maxTrades) warn.push(`De media harían falta ${tradesToGoal} operaciones para sumar $${s.goal}, más que tu máximo de ${s.maxTrades} al día. Con tus números, la meta se alcanza los días buenos, no todos.`);
    if (s.maxTrades > 0 && winsToGoal > s.maxTrades) warn.push(`Aunque ganaras todas, necesitarías ${winsToGoal} operaciones para la meta y tu máximo es ${s.maxTrades}.`);
    if (lossesToLimit < 2) warn.push(`Tu pérdida máxima ($${s.maxLoss}) se alcanza con ${lossesToLimit} pérdida${lossesToLimit === 1 ? "" : "s"} completa${lossesToLimit === 1 ? "" : "s"}.`);
  }
  if (balance > 0 && s.goal / balance > 0.02) warn.push(`La meta de $${s.goal} es el ${(100 * s.goal / balance).toFixed(1)}% del saldo de práctica ($${balance}) cada día.`);
  return { stop, qty, riskUsd, target, exp, tradesToGoal, winsToGoal, lossesToLimit, costUsd, beWin, warn };
}
function stratContext(c) {
  const fam = simFam(c), val = SIM_VAL[c] || 2, nq = expectedMove(MARKET.atr14, 5) || 20;
  let auto = nq; if (fam === "ES") { const es = simSessions(REPLAY, "ES").pop(), last = es && es.bars[es.bars.length - 1][4]; auto = last && MARKET.last ? Math.max(0.25, Math.round(nq * last / MARKET.last * 4) / 4) : Math.round(nq * 0.27 * 4) / 4; }
  const cfg = simCfg(); return { val, auto, balance: cfg.balance, cost: (+cfg.fee || 0) + (+cfg.slip || 0) * 0.25 * val };
}
function stratHtml() {
  const s = stratGet(), x = stratContext(s.c), r = strategyPlan(s, x.val, x.auto, x.balance, x.cost), applied = store.get("nq2.strategyOn", false);
  const inp = (k, l, extra) => `<label>${l}<input id="st-${k}" inputmode="decimal" value="${esc(s[k])}" ${extra || ""}></label>`, sel = (k, l, opts) => `<label>${l}<select id="st-${k}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(s[k]) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  const b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:15px">${v}</b></div>`;
  return `<details class="box" id="strat" ${applied ? "" : "open"} style="margin-bottom:14px"><summary style="cursor:pointer;color:var(--amber);font-weight:700;letter-spacing:.06em">MI ESTRATEGIA ${applied ? '<span class="tag">aplicada a la práctica</span>' : '<span class="tag lock">sin aplicar</span>'}</summary>
  <p class="dim" style="margin:8px 0">Responde cómo operas tú. La página convierte tus reglas en los parámetros de la práctica y te dice, con números, si tu meta cuadra con ellas.</p>
  <form class="calc" id="st-form" onsubmit="return false">
   ${inp("goal", "¿Cuánto buscas ganar al día? ($)")}${inp("maxLoss", "¿Cuánto es lo máximo que aceptas perder al día? ($)")}
   ${sel("c", "¿Qué contrato operas?", [["MNQ", "MNQ · micro Nasdaq"], ["NQ", "NQ · mini Nasdaq"], ["MES", "MES · micro S&P 500"], ["ES", "ES · mini S&P 500"]])}${inp("risk", "¿Cuánto arriesgas por operación? ($)")}
   ${sel("stopMode", "¿Cómo defines el stop?", [["auto", `Según la volatilidad (${x.auto} puntos ahora)`], ["fijo", "Siempre los mismos puntos"]])}${inp("stopPts", "Stop fijo (puntos)")}
   ${inp("rr", "¿A cuántas veces tu riesgo pones el objetivo? (R)")}${inp("win", "¿Qué porcentaje de aciertos esperas? (%)")}
   ${inp("maxTrades", "¿Cuántas operaciones como máximo al día?")}${sel("stopAtGoal", "Al llegar a la meta…", [["si", "Dejo de operar"], ["no", "Sigo operando"]])}
   ${sel("setup", "¿Qué setup operas sobre todo?", SIM_SETUPS.map(v => [v, v]))}<label>¿En qué horario operas? (Nueva York)<span style="display:flex;gap:6px;min-width:0"><input id="st-from" type="time" value="${esc(s.from)}" aria-label="Desde" style="min-width:0"><input id="st-to" type="time" value="${esc(s.to)}" aria-label="Hasta" style="min-width:0"></span></label>
  </form>
  <div class="out">${b("Contratos por operación", r.qty)}${b("Stop", r.stop + " pts")}${b("Objetivo", r.target + " pts · " + s.rr + "R")}${b("Riesgo real por operación", "$" + m2(r.riskUsd))}${b("Comisión y deslizamiento", "$" + m2(r.costUsd))}${b("Acierto mínimo para no perder", r.qty ? r.beWin.toFixed(1) + "%" : "—")}${b("Esperanza por operación", "$" + m2(r.exp), r.exp > 0 ? "up" : "down")}${b("Operaciones para la meta, de media", isFinite(r.tradesToGoal) ? r.tradesToGoal : "no se alcanza")}${b("Ganadoras seguidas para la meta", isFinite(r.winsToGoal) ? r.winsToGoal : "—")}${b("Pérdidas hasta el límite", r.lossesToLimit)}</div>
  ${r.warn.map(w => `<div class="verdict no">${w}</div>`).join("")}
  <p class="dim" style="margin:8px 0 0">Esperanza = riesgo × (aciertos × R − fallos) − comisión y deslizamiento (los de «Realismo y límites»). Acierto mínimo = (riesgo + costes) ÷ (riesgo × (1 + R)). Operaciones para la meta = meta ÷ esperanza. Son cuentas con tus propias cifras; el porcentaje de aciertos real lo dirá tu práctica, en «Tu práctica».</p>
  <div class="row"><button type="button" class="btn" id="st-apply" ${r.qty < 1 ? "disabled" : ""}>Aplicar a la práctica</button><button type="button" class="btn ghost" id="st-off">Quitar mi estrategia</button></div></details>`;
}
function stratWire() {
  const form = document.getElementById("st-form"); if (!form) return;
  const num = k => { const v = parseFloat(String(document.getElementById("st-" + k).value).replace(/,/g, "")); return isFinite(v) ? v : 0; }, val = k => document.getElementById("st-" + k).value;
  const read = () => ({ goal: Math.max(0, num("goal")), maxLoss: Math.max(0, num("maxLoss")), c: val("c"), risk: Math.max(0, num("risk")), stopMode: val("stopMode"), stopPts: Math.max(0.25, num("stopPts")), rr: Math.max(0.1, num("rr")), win: Math.max(0, Math.min(100, num("win"))), maxTrades: Math.max(0, Math.floor(num("maxTrades"))), stopAtGoal: val("stopAtGoal"), setup: val("setup"), from: val("from") || "09:30", to: val("to") || "16:00" });
  const redraw = () => { const open = document.getElementById("strat").open; document.getElementById("strat").outerHTML = stratHtml(); document.getElementById("strat").open = open; stratWire(); };
  form.addEventListener("change", () => { store.set("nq2.strategy", read()); store.set("nq2.strategyOn", false); redraw(); });
  document.getElementById("st-apply").addEventListener("click", () => {
    if (SIM && (SIM.pos || SIM.pend)) { simSay("Cierra la posición o cancela la orden antes de aplicar tu estrategia.", false); return simPaint(); }
    const s = read(), x = stratContext(s.c), r = strategyPlan(s, x.val, x.auto, x.balance, x.cost); if (r.qty < 1) return;
    store.set("nq2.strategy", s); store.set("nq2.strategyOn", true);
    store.set("nq2.simcfg", { ...simCfg(), c: s.c, qty: r.qty, stop: r.stop, target: r.target, limit: s.maxLoss, setup: s.setup });
    const ck = store.get("nq2.check", {}); store.set("nq2.check", { ...ck, items: ck.items || {}, limit: s.maxLoss, maxTrades: s.maxTrades }); // la checklist del diario usa los mismos límites
    sim(); simSay(`Estrategia aplicada: ${r.qty} ${s.c}, stop ${r.stop} puntos, objetivo ${r.target} puntos (${s.rr}R), pérdida máxima $${m2(s.maxLoss)}, meta $${m2(s.goal)}${s.maxTrades ? `, máximo ${s.maxTrades} operaciones` : ""}.`); simPaint(); });
  document.getElementById("st-off").addEventListener("click", () => { store.set("nq2.strategyOn", false); redraw(); if (SIM) { simSay("Tu estrategia ya no limita la práctica. Los campos de la orden se quedan como estaban."); simPaint(); } });
}
// Reglas de la estrategia activa antes de dejar una orden: devuelve el motivo para no dejarla, o "".
function stratBlock(realized, trades, minuteNY) {
  if (!store.get("nq2.strategyOn", false)) return "";
  const s = stratGet(), hm = t => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
  if (s.stopAtGoal === "si" && s.goal > 0 && realized >= s.goal) return `Llegaste a tu meta diaria ($${m2(s.goal)}). Tu regla dice dejar de operar: reinicia o elige otra sesión para seguir practicando.`;
  if (s.maxLoss > 0 && realized <= -s.maxLoss) return `Llegaste a tu pérdida máxima del día ($${m2(s.maxLoss)}). Es el límite que tú fijaste.`;
  if (s.maxTrades > 0 && trades >= s.maxTrades) return `Ya hiciste tus ${s.maxTrades} operaciones de hoy. Es el máximo que tú fijaste.`;
  if (Number.isFinite(minuteNY) && (minuteNY < hm(s.from) || minuteNY >= hm(s.to))) return `Son las ${simClock(minuteNY)} de Nueva York y tu horario es de ${s.from} a ${s.to}. Tu regla dice no operar fuera de él.`;
  return "";
}
