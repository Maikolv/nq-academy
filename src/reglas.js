/* ---- Escáner de tus reglas: revisa las condiciones que tú escribes con los datos del puente local.
   Solo lee y cuenta. No decide entradas ni salidas y no contiene código de órdenes ni de cuenta.
   El mismo archivo lo usan la página (#sim) y la extensión de Chrome (extension/), que lo copia al compilar. ---- */
const REG_MED = { precio: "Precio", vwap: "Precio − VWAP (puntos)", cvd: "CVD desde que conectaste", delta: "Delta del minuto", libro: "Desequilibrio del libro (%)", rvol: "Volumen relativo (minuto ÷ media de 20)", retC: "Retiradas en compra, último minuto (contratos)", retV: "Retiradas en venta, último minuto (contratos)", ice: "Posibles icebergs en 5 minutos", dMin: "Precio − mínimo de la sesión (puntos)", dMax: "Máximo de la sesión − precio (puntos)" };
const regEsc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
// Solo pasan reglas completas: medida conocida, comparación > o <, valor numérico. Máximo 30.
function regNorm(list) {
  return (Array.isArray(list) ? list : []).filter(r => r && REG_MED[r.m] && (r.op === ">" || r.op === "<") && r.v !== "" && r.v != null && Number.isFinite(+r.v)).slice(0, 30)
    .map(r => ({ id: String(r.id || ""), lista: String(r.lista || "Mi lista").trim().slice(0, 30) || "Mi lista", nombre: String(r.nombre || "").trim().slice(0, 60), m: r.m, op: r.op, v: +r.v }));
}
// Cada regla: cumple (true), no cumple (false) o sin dato (null). Cada lista: cuántas se cumplen de cuántas.
function regEval(list, med) {
  const rows = regNorm(list).map(r => { const x = med ? med[r.m] : NaN, ok = Number.isFinite(x) ? (r.op === ">" ? x > r.v : x < r.v) : null; return { ...r, x, ok }; });
  const listas = {};
  for (const r of rows) { const l = listas[r.lista] = listas[r.lista] || { si: 0, total: 0, sinDato: 0 }; l.total++; if (r.ok === true) l.si++; if (r.ok === null) l.sinDato++; }
  return { rows, listas, med };
}
// Medidas desde velas [minutoNY, o, h, l, c, v], flujo {cvd, mDelta} y libro {imb}. El VWAP arranca en la apertura de las 18:00 de Nueva York.
function regMedidas(bars, flow, book) {
  const b = Array.isArray(bars) && bars.length ? bars : null, px = b ? +b[b.length - 1][4] : NaN;
  let start = 0; if (b) for (let i = 1; i < b.length; i++) if (b[i][0] >= 1080 && b[i - 1][0] < 1080) start = i;
  let pv = 0, v = 0, lo = Infinity, hi = -Infinity; if (b) for (let i = start; i < b.length; i++) { const k = b[i], vol = +k[5] || 0; lo = Math.min(lo, +k[3]); hi = Math.max(hi, +k[2]); pv += (k[2] + k[3] + k[4]) / 3 * vol; v += vol; }
  return { precio: px, vwap: v > 0 ? px - pv / v : NaN, cvd: flow ? +flow.cvd : NaN, delta: flow ? +flow.mDelta : NaN, libro: book && Number.isFinite(+book.imb) ? 100 * book.imb : NaN, rvol: regRvol(b), retC: book ? +book.retC : NaN, retV: book ? +book.retV : NaN, ice: book ? +book.ice : NaN, dMin: px - lo, dMax: hi - px }; // dMin y dMax: qué tan cerca está el precio del extremo; sirven para escribir la entrada y su invalidación
}
// Volumen relativo corto: volumen del último minuto entre la media de los 20 anteriores (lección «Volumen relativo»).
function regRvol(b) { if (!b || b.length < 21) return NaN; const prev = b.slice(-21, -1), m = prev.reduce((a, k) => a + (+k[5] || 0), 0) / 20; return m > 0 ? (+b[b.length - 1][5] || 0) / m : NaN; }
const regNum = (x, m) => !Number.isFinite(x) ? "sin dato" : m === "libro" ? Math.round(x) + " %" : (Math.round(x * 100) / 100).toLocaleString("en-US");
// Plantillas de estudio: tres escenarios del curso como punto de partida. Los números son un ejemplo; cámbialos por los tuyos.
const REG_INV = 25; // shortcut: invalidación fija a 25 puntos, hacerla ajustable por lista si la usas con otro riesgo
const REG_PLANTILLAS = [
  ["Barrida del mínimo y absorción", "Cerca del mínimo de la sesión", "dMin", "<", 5], ["Barrida del mínimo y absorción", "Entra compra agresiva", "delta", ">", 0], ["Barrida del mínimo y absorción", "Alguien repone (posible iceberg)", "ice", ">", 0],
  ["Rechazo en el máximo de sesión", "Cerca del máximo de la sesión", "dMax", "<", 5], ["Rechazo en el máximo de sesión", "Entra venta agresiva", "delta", "<", 0], ["Rechazo en el máximo de sesión", "Retiran compra en reposo", "retC", ">", 0],
  ["Continuación sobre VWAP", "Precio sobre el VWAP", "vwap", ">", 0], ["Continuación sobre VWAP", "CVD a favor", "cvd", ">", 0], ["Continuación sobre VWAP", "Volumen relativo alto", "rvol", ">", 1.5], ["Continuación sobre VWAP", "Libro cargado en compra", "libro", ">", 10],
].map(([lista, nombre, m, op, v], i) => ({ id: "pl" + i, lista, nombre, m, op, v }));
// Añade las plantillas cuyas listas aún no tienes.
const regConPlantillas = list => { const cur = regNorm(list), hay = new Set(cur.map(r => r.lista)); return regNorm([...cur, ...REG_PLANTILLAS.filter(r => !hay.has(r.lista))]); };
// Resultado: una caja por lista con el conteo y una fila por regla. Sin palabras de compra o venta: los nombres los pones tú.
function regResultHtml(res) {
  const names = Object.keys(res.listas);
  if (!names.length) return '<p class="dim">Aún no tienes reglas. Escribe la primera abajo: por ejemplo «CVD &gt; 0» o «Precio &gt; 26,500».</p>';
  return names.map(n => { const l = res.listas[n];
    return `<div class="reg-lista"><h3>${regEsc(n)} <span class="reg-cuenta">${l.si} de ${l.total} se cumplen${l.sinDato ? ` · ${l.sinDato} sin dato` : ""}</span></h3>${l.si === l.total && res.med && Number.isFinite(res.med.precio) ? `<p class="reg-aviso" role="alert" style="margin:4px 0;padding:6px 8px;border:1px solid #ff9e1b;color:#ff9e1b"><b>Se cumple completa en ${regNum(res.med.precio)}</b> · invalidación a ${REG_INV} puntos: ${regNum(res.med.precio - REG_INV)} por abajo, ${regNum(res.med.precio + REG_INV)} por arriba</p>` : ""}<ul>${res.rows.filter(r => r.lista === n).map(r =>
      `<li class="${r.ok === true ? "reg-si" : r.ok === false ? "reg-no" : "reg-nd"}"><b aria-hidden="true">${r.ok === true ? "✓" : r.ok === false ? "✗" : "—"}</b> <span>${r.nombre ? regEsc(r.nombre) + " · " : ""}${regEsc(REG_MED[r.m])} ${r.op} ${regNum(r.v, r.m)}</span> <small>ahora ${regNum(r.x, r.m)}</small> <button type="button" data-reg-del="${regEsc(r.id)}" aria-label="Borrar regla">×</button></li>`).join("")}</ul></div>`; }).join("");
}
function regFormHtml() {
  return `<form class="reg-form" data-reg-form><label>Lista<input name="lista" maxlength="30" placeholder="Mi lista"></label><label>Nombre (opcional)<input name="nombre" maxlength="60"></label>
   <label>Medida<select name="m">${Object.entries(REG_MED).map(([k, t]) => `<option value="${k}">${regEsc(t)}</option>`).join("")}</select></label>
   <label>Comparación<select name="op"><option value=">">mayor que</option><option value="<">menor que</option></select></label><label>Valor<input name="v" inputmode="decimal" required></label>
   <button type="submit" class="btn">Añadir regla</button> <button type="button" class="btn" data-reg-plantillas>Cargar 3 plantillas de estudio</button><p class="reg-estado" role="status"></p></form>`;
}
// Conecta el formulario y los botones de borrar. get/set leen y guardan la lista; pintar vuelve a dibujar.
function regWire(root, get, set, pintar) {
  root.addEventListener("submit", e => { const f = e.target.closest("[data-reg-form]"); if (!f) return; e.preventDefault();
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), lista: f.elements.lista.value, nombre: f.elements.nombre.value, m: f.elements.m.value, op: f.elements.op.value, v: String(f.elements.v.value).replace(/,/g, "") };
    const next = regNorm([...get(), r]), ok = next.some(x => x.id === r.id);
    f.querySelector(".reg-estado").textContent = ok ? "Regla guardada." : get().length >= 30 ? "Máximo 30 reglas." : "Escribe un valor numérico.";
    if (ok) { set(next); f.elements.v.value = ""; f.elements.nombre.value = ""; pintar(); } });
  root.addEventListener("click", e => { if (e.target.closest("[data-reg-plantillas]")) { set(regConPlantillas(get())); return pintar(); } const btn = e.target.closest("[data-reg-del]"); if (!btn) return; set(regNorm(get()).filter(r => r.id !== btn.dataset.regDel)); pintar(); });
}

/* ---- Profundidad (Level 2): retiradas de liquidez («liquidez falsa»), posibles icebergs y operaciones grandes,
   con el libro de 10 niveles y la cinta. Solo describe lo ocurrido; no decide nada. ---- */
// min = 1 para contratos enteros (futuros); 0 quita los mínimos absolutos cuando el tamaño es fraccionario.
const libNuevo = (min = 1) => ({ min, prev: null, um: 0, com: {}, ice: {}, ev: [], fotos: [], grandes: [], tn: 0, ts: 0 });
// Operación agresiva: "B" consume la venta en reposo (lado "a"); "S" consume la compra (lado "b").
function libTrade(L, px, sz, side, t) {
  px = +px; sz = +sz; if (!(px > 0 && sz > 0)) return;
  const k = (side === "B" ? "a" : "b") + px, i = L.ice[k] = L.ice[k] || { n: 0, max: 0, visto: false }; i.n += sz;
  const media = L.tn ? L.ts / L.tn : 0; L.tn++; L.ts += sz;
  if (L.tn > 20 && sz >= Math.max(10 * L.min, 5 * media)) { L.grandes.push({ t: +t, px, sz, lado: side === "B" ? "compra" : "venta" }); if (L.grandes.length > 100) L.grandes.shift(); }
}
// Foto del libro: bids y asks como [[precio, tamaño], …], el mejor primero. Devuelve los eventos nuevos.
function libBook(L, bids, asks, t) {
  const lv = a => (Array.isArray(a) ? a : []).map(l => [+l[0], +l[1]]).filter(l => l[0] > 0 && l[1] >= 0); bids = lv(bids); asks = lv(asks); t = +t;
  const cur = { b: new Map(bids), a: new Map(asks) }, nuevos = [], nombre = { b: "compra", a: "venta" };
  if (L.prev && bids.length && asks.length) for (const lado of ["b", "a"]) {
    const antes = [...L.prev[lado]], mejorAntes = antes.length ? antes[0][0] : NaN, mejor = (lado === "b" ? bids : asks)[0][0], fondo = (lado === "b" ? bids : asks).at(-1)[0];
    for (const [px, sz] of antes) {
      // Retirada: un nivel grande, detrás del mejor precio, que encoge sin que el mercado haya llegado a él. Como no se negoció ahí, fue una cancelación.
      const detras = lado === "b" ? px < mejorAntes && px < mejor && px >= fondo : px > mejorAntes && px > mejor && px <= fondo;
      if (!detras || sz < L.um) continue;
      const quita = sz - (cur[lado].get(px) || 0); if (quita >= L.um) nuevos.push({ k: "retirada", lado: nombre[lado], px, sz: quita, t });
    }
  }
  // Posible iceberg: en un precio se negocia al menos el doble de lo que llegó a mostrarse, y el nivel sigue ahí.
  for (const k of Object.keys(L.ice)) {
    const lado = k[0], px = +k.slice(1), i = L.ice[k], ve = cur[lado].get(px);
    if (ve === undefined) { delete L.ice[k]; continue; }
    i.max = Math.max(i.max, ve);
    if (!i.visto && ve > 0 && i.max > 0 && i.n >= Math.max(10 * L.min, 2 * i.max)) { i.visto = true; nuevos.push({ k: "iceberg", lado: nombre[lado], px, sz: i.n, t }); }
  }
  const todos = [...bids, ...asks].map(l => l[1]).filter(x => x > 0); L.um = todos.length ? Math.max(5 * L.min, 3 * todos.reduce((x, y) => x + y, 0) / todos.length) : Infinity; // «grande» = 3 veces el nivel medio, mínimo 5
  L.prev = cur; L.ev.push(...nuevos); if (L.ev.length > 200) L.ev.splice(0, L.ev.length - 200);
  const u = L.fotos.at(-1); if (!u || t - u.t >= 1000) { L.fotos.push({ t, b: bids, a: asks }); if (L.fotos.length > 240) L.fotos.shift(); } // una foto por segundo, 4 minutos
  return nuevos;
}
// Medidas para tus reglas: contratos retirados por lado en el último minuto y posibles icebergs en 5 minutos.
function libMedidas(L, ahora) {
  const s = (lado) => L.ev.filter(e => e.k === "retirada" && e.lado === lado && ahora - e.t <= 60000).reduce((x, e) => x + e.sz, 0);
  return { retC: s("compra"), retV: s("venta"), ice: L.ev.filter(e => e.k === "iceberg" && ahora - e.t <= 300000).length };
}
