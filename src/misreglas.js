/* ============ MIS REGLAS: cada usuario pone aquí sus límites, metas y datos de cuenta ============
   Un solo formulario para lo que ya usan el diario, el calendario al payout, F4 y la práctica. Solo escribe al pulsar «Guardar»
   y solo los campos que cambiaron: abrir la página nunca toca la configuración de nadie. Se guarda en este navegador
   (y en el perfil de quien tenga código), nunca en la página pública. */
const MR_GROUPS = [
  ["Límites del día", [
    ["nq2.strategy", "maxLoss", "Pérdida máxima al día ($)", 0, 1e6], ["nq2.strategy", "maxTrades", "Operaciones como máximo al día (0 = sin tope)", 0, 999, "int"],
    ["nq2.misreglas", "maxQty", "Contratos como máximo (0 = sin tope)", 0, 999, "int"], ["nq2.misreglas", "maxPts", "Puntos como máximo por operación (0 = sin tope)", 0, 5000]]],
  ["Metas del día", [
    ["nq2.strategy", "goal", "Meta del día ($)", 0, 1e6], ["nq2.misreglas", "minGoal", "Mínimo para un día verde ($)", 0, 1e6], ["nq2.misreglas", "maxGoal", "Tope del día: al llegar, cierras ($)", 0, 1e6]]],
  ["Cada operación", [
    ["nq2.strategy", "c", "Contrato", 0, 0, "contrato"], ["nq2.strategy", "risk", "Riesgo por operación ($)", 0, 1e6], ["nq2.strategy", "stopPts", "Stop (puntos)", 0.25, 5000], ["nq2.strategy", "rr", "Objetivo (veces tu riesgo, R)", 0.1, 100],
    ["nq2.strategy", "from", "Operas desde (Nueva York)", 0, 0, "time"], ["nq2.strategy", "to", "Operas hasta (Nueva York)", 0, 0, "time"]]],
  ["Tu cuenta y el payout", [
    ["nq2.payout", "start", "Primer día del calendario", 0, 0, "date"], ["nq2.payout", "size", "Tamaño de la cuenta ($)", 0, 1e8], ["nq2.payout", "floor", "Piso de la cuenta · MLL (0 = no mostrar)", 0, 1e8],
    ["nq2.payout", "recover", "Por recuperar ($)", 0, 1e7], ["nq2.payout", "pass", "Meta de la evaluación (0 si ya estás fondeado)", 0, 1e7], ["nq2.payout", "daily", "Meta diaria en evaluación ($)", 1, 1e6],
    ["nq2.payout", "payout", "Ganancia para el payout ($)", 0, 1e7], ["nq2.payout", "payDaily", "Meta diaria del payout ($)", 1, 1e6], ["nq2.payout", "payMax", "Tope diario del payout ($)", 1, 1e6],
    ["nq2.payout", "minDay", "Ganancia mínima para un día efectivo ($)", 0, 1e6], ["nq2.payout", "needDays", "Días efectivos que te piden", 0, 60, "int"], ["nq2.payout", "share", "Tu parte del payout (%)", 0, 100, "pct"]]],
  ["Precaución y prioridad", [
    ["nq2.payout", "warn", "Días de la semana con precaución ⚠", 0, 0, "dias"], ["nq2.payout", "prioFrom", "Días con prioridad ★ · desde", 0, 0, "date"], ["nq2.payout", "prioTo", "Días con prioridad ★ · hasta", 0, 0, "date"],
    ["nq2.payout", "lowDaily", "Meta diaria antes de la prioridad (0 = la normal)", 0, 1e6]]]
];
const MR_FIELDS = MR_GROUPS.flatMap(g => g[1]);
// Lo guardado por el usuario. Sin configuración todo sale en blanco; con ella, lo que falte se completa como lo hace la página.
function mrNow() {
  const vacio = sinPerfil(), base = { "nq2.strategy": { c: "MNQ", from: "09:30", to: "16:00" }, "nq2.misreglas": vacio ? {} : DAY_DEF, "nq2.payout": vacio ? {} : PAYOUT_DEF }, out = {};
  for (const [k, f] of MR_FIELDS) out[k + "|" + f] = { ...base[k], ...store.get(k, {}) }[f]; return out;
}
// Compara lo escrito con lo vigente. Devuelve solo lo que cambió, por apartado, o el primer error.
// nuevo = primera configuración: se guarda entera, para que ningún valor de la página se cuele como si fuera del usuario.
function mrDiff(now, form, nuevo) {
  const cambios = {};
  for (const [k, f, label, min, max, kind] of MR_FIELDS) {
    const id = k + "|" + f, raw = form[id]; let v = raw;
    if (raw === undefined) continue;
    if (kind === "dias") v = [...raw].map(Number).filter(n => n >= 1 && n <= 5).sort();
    else if (kind === "contrato") { if (!["MNQ", "NQ", "MES", "ES"].includes(v)) return { error: `${label}: elige un contrato.` }; }
    else if (kind === "time") { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return { error: `${label}: pon una hora.` }; }
    else if (kind === "date") { if (v !== "" && (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(Date.parse(v + "T12:00:00Z")))) return { error: `${label}: la fecha no es válida.` }; if (v === "" && f === "start") return { error: `${label}: pon una fecha.` }; }
    else {
      const t = String(raw).trim().replace(/[$\s]/g, "").replace(/,(?=\d{3}(\D|$))/g, "").replace(",", "."); v = t === "" ? NaN : Number(t);
      if (t === "" && now[id] == null) { if (!nuevo || ["risk", "stopPts", "rr"].includes(f)) continue; v = 0; } // en blanco = sin límite; riesgo, stop y objetivo no admiten 0
      else {
        if (!Number.isFinite(v)) return { error: `${label}: escribe un número.` };
        if (kind === "int") v = Math.floor(v); if (kind === "pct") v = v / 100;
        const u = kind === "pct" ? v * 100 : v; if (v !== now[id] && (u < min || u > max)) return { error: `${label}: tiene que estar entre ${min} y ${max}.` };
      }
    }
    if (nuevo || JSON.stringify(v) !== JSON.stringify(now[id] ?? (kind === "dias" ? [] : kind === "date" ? "" : now[id]))) (cambios[k] ||= {})[f] = v;
  }
  if (nuevo) {
    const p = cambios["nq2.payout"]; if (!(p.recover + p.pass + p.payout > 0)) return { error: "Pon al menos una meta de la cuenta: por recuperar, evaluación o payout." };
    if (!(p.payDaily || p.daily)) return { error: "Pon tu meta diaria (la de evaluación o la del payout)." };
    if (p.floor > 0 && !p.size) return { error: "Con un piso de cuenta hace falta también el tamaño de la cuenta." };
    p.payDaily ||= p.daily; p.daily ||= p.payDaily; p.payMax ||= p.payDaily;
  }
  const val = (k, f) => (cambios[k] && f in cambios[k] ? cambios[k][f] : now[k + "|" + f]);
  if (val("nq2.misreglas", "maxGoal") > 0 && val("nq2.misreglas", "minGoal") > val("nq2.misreglas", "maxGoal")) return { error: "El mínimo del día verde no puede pasar del tope del día." };
  if (val("nq2.payout", "payMax") < val("nq2.payout", "payDaily")) return { error: "El tope diario del payout no puede ser menor que su meta diaria." };
  if (val("nq2.payout", "prioFrom") && val("nq2.payout", "prioTo") && val("nq2.payout", "prioTo") < val("nq2.payout", "prioFrom")) return { error: "La prioridad no puede terminar antes de empezar." };
  return { cambios };
}
function mrHtml() {
  const now = mrNow(), nuevo = sinPerfil();
  const field = ([k, f, label, , , kind]) => { const id = k + "|" + f, v = now[id], at = `data-mr="${id}"`;
    if (kind === "dias") return `<fieldset style="border:1px solid var(--line);padding:6px 8px;min-width:0;margin:0"><legend style="font-size:12.5px">${label}</legend><span style="display:flex;flex-wrap:wrap;gap:4px 10px">${["Lun", "Mar", "Mié", "Jue", "Vie"].map((d, i) => `<label style="display:flex;gap:5px;align-items:center;cursor:pointer"><input type="checkbox" data-mrd="${i + 1}" ${Array.isArray(v) && v.includes(i + 1) ? "checked" : ""} style="width:auto">${d}</label>`).join("")}</span></fieldset>`;
    if (kind === "contrato") return `<label>${label}<select ${at}>${["MNQ", "NQ", "MES", "ES"].map(c => `<option ${c === v ? "selected" : ""}>${c}</option>`).join("")}</select></label>`;
    return `<label>${label}<input ${at} ${kind === "time" || kind === "date" ? `type="${kind}"` : 'inputmode="decimal"'} value="${esc(kind === "pct" ? (v == null ? "" : Math.round(v * 1000) / 10) : v ?? "")}" style="min-width:0"></label>`; };
  return `<details class="box" id="mr" ${nuevo ? "open" : ""} style="margin-bottom:14px"><summary style="cursor:pointer;color:var(--amber);font-weight:700;letter-spacing:.06em">CONFIGURAR MIS REGLAS ${nuevo ? '<span class="tag lock">sin configurar</span>' : '<span class="tag">personalizadas</span>'}</summary>
  <p class="dim" style="margin:8px 0">${nuevo ? "Todo empieza en blanco: escribe tus propias cifras. Lo que dejes vacío queda en 0, sin límite. " : ""}Tus límites valen para el diario, el calendario al payout, la calculadora de TP y SL y la práctica. Se guardan solo al pulsar el botón, en este navegador y en tu perfil si tienes código; nadie más los ve ni los cambia.</p>
  <form class="calc" id="mr-form" onsubmit="return false" style="align-items:end">${MR_GROUPS.map(([t, fs]) => `<h3 style="grid-column:1/-1;margin:10px 0 0">${t}</h3>${fs.map(field).join("")}`).join("")}
  <div class="row" style="grid-column:1/-1"><button type="button" class="btn" id="mr-save">Guardar mis reglas</button></div></form><div id="mr-msg" aria-live="polite"></div></details>`;
}
function mrWire(redraw) {
  const root = $("#d-mr"); if (!root) return;
  root.innerHTML = mrHtml();
  root.addEventListener("click", e => {
    if (e.target.id !== "mr-save") return;
    const form = { "nq2.payout|warn": [...root.querySelectorAll("[data-mrd]:checked")].map(x => +x.dataset.mrd) }; root.querySelectorAll("[data-mr]").forEach(x => { form[x.dataset.mr] = x.value; });
    const say = (t, c) => { $("#mr-msg").innerHTML = `<div class="verdict ${c}" style="margin-top:10px">${esc(t)}</div>`; }, r = mrDiff(mrNow(), form, sinPerfil()); if (r.error) return say(r.error, "no");
    const n = Object.values(r.cambios).reduce((s, o) => s + Object.keys(o).length, 0); if (!n) return say("No cambiaste nada: todo sigue igual.", "go");
    const st = r.cambios["nq2.strategy"], practica = st && store.get("nq2.strategyOn", false);
    for (const [k, o] of Object.entries(r.cambios)) store.set(k, { ...store.get(k, {}), ...o });
    if (practica) store.set("nq2.strategyOn", false); // igual que en F10: los cambios se aplican a la práctica cuando el usuario lo pide
    if (st && ("maxLoss" in st || "maxTrades" in st)) { const ck = store.get("nq2.check", {}); store.set("nq2.check", { ...ck, items: ck.items || {}, ...("maxLoss" in st ? { limit: st.maxLoss } : {}), ...("maxTrades" in st ? { maxTrades: st.maxTrades } : {}) }); }
    redraw(); root.innerHTML = mrHtml(); $("#mr").open = true;
    say(`Guardado: ${n} ${n === 1 ? "cambio" : "cambios"}.${practica ? " Para usarlo en la práctica, vuelve a aplicar tu estrategia en F10." : ""}`, "go");
  });
}
