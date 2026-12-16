/* ---- Escáner de tus reglas: revisa las condiciones que tú escribes con los datos del puente local.
   Solo lee y cuenta. No decide entradas ni salidas y no contiene código de órdenes ni de cuenta.
   El mismo archivo lo usan la página (#sim) y la extensión de Chrome (extension/), que lo copia al compilar. ---- */
const REG_MED = { precio: "Precio", vwap: "Precio − VWAP (puntos)", cvd: "CVD desde que conectaste", delta: "Delta del minuto", libro: "Desequilibrio del libro (%)", rvol: "Volumen relativo (minuto ÷ media de 20)" };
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
  return { rows, listas };
}
// Medidas desde velas [minutoNY, o, h, l, c, v], flujo {cvd, mDelta} y libro {imb}. El VWAP arranca en la apertura de las 18:00 de Nueva York.
function regMedidas(bars, flow, book) {
  const b = Array.isArray(bars) && bars.length ? bars : null, px = b ? +b[b.length - 1][4] : NaN;
  let start = 0; if (b) for (let i = 1; i < b.length; i++) if (b[i][0] >= 1080 && b[i - 1][0] < 1080) start = i;
  let pv = 0, v = 0; if (b) for (let i = start; i < b.length; i++) { const k = b[i], vol = +k[5] || 0; pv += (k[2] + k[3] + k[4]) / 3 * vol; v += vol; }
  return { precio: px, vwap: v > 0 ? px - pv / v : NaN, cvd: flow ? +flow.cvd : NaN, delta: flow ? +flow.mDelta : NaN, libro: book && Number.isFinite(+book.imb) ? 100 * book.imb : NaN, rvol: regRvol(b) };
}
// Volumen relativo corto: volumen del último minuto entre la media de los 20 anteriores (lección «Volumen relativo»).
function regRvol(b) { if (!b || b.length < 21) return NaN; const prev = b.slice(-21, -1), m = prev.reduce((a, k) => a + (+k[5] || 0), 0) / 20; return m > 0 ? (+b[b.length - 1][5] || 0) / m : NaN; }
const regNum = (x, m) => !Number.isFinite(x) ? "sin dato" : m === "libro" ? Math.round(x) + " %" : (Math.round(x * 100) / 100).toLocaleString("en-US");
// Resultado: una caja por lista con el conteo y una fila por regla. Sin palabras de compra o venta: los nombres los pones tú.
function regResultHtml(res) {
  const names = Object.keys(res.listas);
  if (!names.length) return '<p class="dim">Aún no tienes reglas. Escribe la primera abajo: por ejemplo «CVD &gt; 0» o «Precio &gt; 26,500».</p>';
  return names.map(n => { const l = res.listas[n];
    return `<div class="reg-lista"><h3>${regEsc(n)} <span class="reg-cuenta">${l.si} de ${l.total} se cumplen${l.sinDato ? ` · ${l.sinDato} sin dato` : ""}</span></h3><ul>${res.rows.filter(r => r.lista === n).map(r =>
      `<li class="${r.ok === true ? "reg-si" : r.ok === false ? "reg-no" : "reg-nd"}"><b aria-hidden="true">${r.ok === true ? "✓" : r.ok === false ? "✗" : "—"}</b> <span>${r.nombre ? regEsc(r.nombre) + " · " : ""}${regEsc(REG_MED[r.m])} ${r.op} ${regNum(r.v, r.m)}</span> <small>ahora ${regNum(r.x, r.m)}</small> <button type="button" data-reg-del="${regEsc(r.id)}" aria-label="Borrar regla">×</button></li>`).join("")}</ul></div>`; }).join("");
}
function regFormHtml() {
  return `<form class="reg-form" data-reg-form><label>Lista<input name="lista" maxlength="30" placeholder="Mi lista"></label><label>Nombre (opcional)<input name="nombre" maxlength="60"></label>
   <label>Medida<select name="m">${Object.entries(REG_MED).map(([k, t]) => `<option value="${k}">${regEsc(t)}</option>`).join("")}</select></label>
   <label>Comparación<select name="op"><option value=">">mayor que</option><option value="<">menor que</option></select></label><label>Valor<input name="v" inputmode="decimal" required></label>
   <button type="submit" class="btn">Añadir regla</button><p class="reg-estado" role="status"></p></form>`;
}
// Conecta el formulario y los botones de borrar. get/set leen y guardan la lista; pintar vuelve a dibujar.
function regWire(root, get, set, pintar) {
  root.addEventListener("submit", e => { const f = e.target.closest("[data-reg-form]"); if (!f) return; e.preventDefault();
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), lista: f.elements.lista.value, nombre: f.elements.nombre.value, m: f.elements.m.value, op: f.elements.op.value, v: String(f.elements.v.value).replace(/,/g, "") };
    const next = regNorm([...get(), r]), ok = next.some(x => x.id === r.id);
    f.querySelector(".reg-estado").textContent = ok ? "Regla guardada." : get().length >= 30 ? "Máximo 30 reglas." : "Escribe un valor numérico.";
    if (ok) { set(next); f.elements.v.value = ""; f.elements.nombre.value = ""; pintar(); } });
  root.addEventListener("click", e => { const btn = e.target.closest("[data-reg-del]"); if (!btn) return; set(regNorm(get()).filter(r => r.id !== btn.dataset.regDel)); pintar(); });
}
