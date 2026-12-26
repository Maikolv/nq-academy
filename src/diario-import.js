/* Importación CSV local: sin red, dependencias, órdenes ni cambios hasta confirmar. */
const JCSV_MAX_BYTES = 2 * 1024 * 1024, JCSV_MAX_ROWS = 5000;

function journalCsvRead(text) {
  if (typeof text !== "string" || new TextEncoder().encode(text).length > JCSV_MAX_BYTES) throw Error("El CSV debe ocupar como máximo 2 MiB.");
  text = text.replace(/^\uFEFF/, "");
  let quoted = false, commas = 0, semis = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') i++; else quoted = !quoted; }
    else if (!quoted) { if (c === "\n" || c === "\r") break; if (c === ",") commas++; if (c === ";") semis++; }
  }
  const sep = semis > commas ? ";" : ",", rows = [];
  let row = [], cell = "", state = "start";
  const pushCell = () => { row.push(cell); cell = ""; state = "start"; if (row.length > 64) throw Error("Demasiadas columnas en el CSV."); };
  const pushRow = () => { pushCell(); if (row.some(x => x.trim())) rows.push(row); row = []; if (rows.length > JCSV_MAX_ROWS + 1) throw Error("El CSV admite como máximo 5000 operaciones."); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (state === "quoted") {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else state = "closed"; }
      else cell += c;
    } else if (c === sep) pushCell();
    else if (c === "\r" || c === "\n") { pushRow(); if (c === "\r" && text[i + 1] === "\n") i++; }
    else if (c === '"' && state === "start") state = "quoted";
    else if (c === '"' || state === "closed") throw Error("Comillas o separadores inválidos en el CSV.");
    else { cell += c; state = "plain"; }
  }
  if (state === "quoted") throw Error("Hay comillas sin cerrar en el CSV.");
  if (cell || row.length || state !== "start") pushRow();
  if (rows.length < 2) throw Error("El CSV necesita encabezados y al menos una operación.");
  const headers = rows.shift().map(x => x.trim().toLowerCase());
  if (new Set(headers).size !== headers.length || headers.some(x => !x)) throw Error("Hay encabezados vacíos o repetidos.");
  for (const k of ["fecha", "contrato", "direccion", "entrada", "stop", "salida", "contratos", "plan"]) if (!headers.includes(k)) throw Error("Falta la columna " + k + ". Usa el CSV de NQ Academy.");
  return { headers, rows };
}

function journalCsvTrade(record) {
  const get = k => String(record[k] ?? "").trim();
  const number = k => { const s = get(k); if (!/^[+-]?\d+(?:\.\d+)?$/.test(s)) throw Error(k + ": usa números con punto decimal, sin separador de miles."); const v = Number(s); if (!Number.isFinite(v)) throw Error(k + ": número inválido."); return v; };
  const day = get("fecha"), c = get("contrato").toUpperCase(), dir = get("direccion").toLowerCase(), plan = get("plan").toLowerCase();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(day + "T12:00:00Z") : null;
  if (!date || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== day) throw Error("Fecha inválida; usa AAAA-MM-DD.");
  if (!["NQ", "MNQ", "ES", "MES"].includes(c)) throw Error("Contrato desconocido; usa NQ, MNQ, ES o MES.");
  if (!["long", "short"].includes(dir)) throw Error("Dirección inválida; usa long o short.");
  if (!["si", "sí", "no"].includes(plan)) throw Error("Plan inválido; usa si o no.");
  const time = get("hora_ny"); if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error("Hora NY inválida; usa HH:MM.");
  const setup = get("setup") || "Otro", note = String(record.nota ?? "");
  if (setup.length > 60 || note.length > 300) throw Error("Setup demasiado largo (60) o nota demasiado larga (300).");
  const trade = { day, time, c, dir, setup, entry: number("entrada"), stop: number("stop"), exit: number("salida"), qty: number("contratos"), plan: plan !== "no", note, lado: dir === "long" ? "LONG" : "SHORT" };
  const calc = tradeCalc(trade); if (calc.err) throw Error(calc.err);
  trade.sl_efectivo = trade.stop;
  const costs = get("costos_totales_usd"); if (costs) { const n = number("costos_totales_usd"); if (n < 0) throw Error("Los costos no pueden ser negativos."); trade.costos_totales_usd = n; trade.pnl_neto_usd = calc.usd - n; }
  const contract = get("contrato_vencimiento").toUpperCase();
  if (contract) { const m = /^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(contract); if (!m || m[1] !== c) throw Error("El vencimiento no corresponde al instrumento."); trade.contrato_vencimiento = contract; }
  const sourceId = get("id"); if (sourceId.length > 100 || /[\x00-\x1f]/.test(sourceId)) throw Error("ID inválido o demasiado largo.");
  if (sourceId) trade.csv_source_id = sourceId;
  return trade;
}

function journalCsvKey(t) {
  return JSON.stringify([t.day, t.time || "", t.c, t.dir, t.setup || "Otro", t.entry, t.stop, t.exit, t.qty, !!t.plan, t.note || "", t.costos_totales_usd ?? null, t.contrato_vencimiento || ""]);
}

function journalCsvRestoreFields(source, trade) {
  const out = {};
  if (source.csv_source_id != null) {
    if (typeof source.csv_source_id !== "string" || !source.csv_source_id || source.csv_source_id.length > 100 || /[\x00-\x1f]/.test(source.csv_source_id)) throw Error("ID CSV inválido en la copia.");
    out.csv_source_id = source.csv_source_id;
  }
  if (source.costos_totales_usd != null) {
    if (typeof source.costos_totales_usd !== "number" || !Number.isFinite(source.costos_totales_usd) || source.costos_totales_usd < 0) throw Error("Costos inválidos en la copia.");
    out.costos_totales_usd = source.costos_totales_usd; out.pnl_neto_usd = tradeCalc(trade).usd - out.costos_totales_usd;
  }
  if (source.contrato_vencimiento) {
    const m = typeof source.contrato_vencimiento === "string" && /^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(source.contrato_vencimiento);
    if (!m || m[1] !== trade.c) throw Error("Vencimiento inválido en la copia.");
    out.contrato_vencimiento = source.contrato_vencimiento;
  }
  return out;
}

function journalCsvPreview(text) {
  const { headers, rows } = journalCsvRead(text), entries = [], errors = [];
  rows.forEach((row, i) => {
    try {
      if (row.length !== headers.length) throw Error("La cantidad de columnas no coincide con el encabezado.");
      const record = Object.fromEntries(headers.map((k, j) => [k, row[j]]));
      if (record.nq_csv_version && record.nq_csv_version !== "1") throw Error("Versión CSV de NQ Academy no compatible.");
      if (record.nq_csv_version === "1") for (const k of Object.keys(record)) record[k] = record[k].replace(/^'(?=[=+\-@'])/, "");
      entries.push({ row: i + 2, trade: journalCsvTrade(record) });
    }
    catch (e) { errors.push({ row: i + 2, message: e.message }); }
  });
  return { entries, errors, total: rows.length, withoutId: entries.filter(x => !x.trade.csv_source_id).length };
}

function journalCsvPlan(preview, existing) {
  const ids = new Map(), keys = new Set(), add = [], errors = [...preview.errors]; let duplicates = 0;
  for (const t of existing) { const key = journalCsvKey(t); keys.add(key); const id = String(t.csv_source_id ?? t.id ?? ""); if (id) { if (ids.has(id) && ids.get(id) !== key) ids.set(id, null); else if (!ids.has(id)) ids.set(id, key); } }
  for (const item of preview.entries) {
    const t = item.trade, key = journalCsvKey(t), id = t.csv_source_id;
    if (id && ids.has(id)) { if (ids.get(id) !== key) errors.push({ row: item.row, message: "El ID " + id + " ya existe con datos diferentes. Corrige el archivo; no se sobrescribirá." }); else duplicates++; continue; }
    if (!id && keys.has(key)) { duplicates++; continue; }
    add.push(t); keys.add(key); if (id) ids.set(id, key);
  }
  return { add, errors, duplicates, total: preview.total, withoutId: preview.withoutId };
}

function journalCsvMerge(preview, existing, now = Date.now()) {
  const plan = journalCsvPlan(preview, existing);
  if (plan.errors.length) throw Error("Corrige todos los errores del CSV antes de importar.");
  const ids = new Set(existing.map(t => String(t.id))); let next = Math.floor(now);
  if (!Number.isSafeInteger(next) || next < 1) throw Error("Identificador local inválido.");
  const add = plan.add.map(t => { while (ids.has(String(next))) next++; if (!Number.isSafeInteger(next)) throw Error("No se pudo asignar un ID local."); const row = { ...t, id: next++ }; ids.add(String(row.id)); return row; });
  return { ...plan, added: add.length, list: [...existing, ...add] };
}

function journalCsvExport(list) {
  // La versión permite recuperar el escape de Excel sin adivinar en archivos antiguos.
  const quote = value => '"' + String(value ?? "").replace(/"/g, '""').replace(/^([=+\-@'])/, "'$1") + '"';
  const rows = [["fecha", "contrato", "direccion", "setup", "entrada", "stop", "salida", "contratos", "puntos", "R", "usd", "plan", "nota", "hora_ny", "id", "costos_totales_usd", "contrato_vencimiento", "nq_csv_version"]];
  for (const t of journalStats(list).rows) rows.push([t.day, t.c, t.dir, t.setup, t.entry, t.stop, t.exit, t.qty, t.pts, t.r.toFixed(2), t.usd, t.plan ? "si" : "no", t.note || "", t.time || "", t.csv_source_id ?? t.id, t.costos_totales_usd ?? "", t.contrato_vencimiento || "", "1"]);
  return "\uFEFF" + rows.map(row => row.map(quote).join(",")).join("\r\n");
}

function journalCsvHtml() {
  return `<details style="margin-top:12px"><summary>Importar operaciones desde CSV</summary><p class="dim">Lee el CSV de NQ Academy desde tu equipo. Revisa la vista previa antes de guardar. Máximo 2 MiB y 5000 operaciones. No se compra ni se solicita ningún dato.</p><label>Archivo CSV<input id="j-csv-file" type="file" accept=".csv,text/csv"></label><div id="j-csv-preview" role="status" aria-live="polite"></div><button type="button" id="j-csv-save" disabled>Confirmar importación</button><button type="button" id="j-csv-cancel">Cancelar vista previa</button></details>`;
}

function journalCsvWire({ list, draw, down }) {
  const input = $("#j-csv-file"), output = $("#j-csv-preview"), button = $("#j-csv-save"); let preview = null, loading = 0;
  const connected = () => typeof syncState === "function" && !!syncState().code;
  const show = plan => {
    output.innerHTML = `<p>${plan.total} registros · ${plan.add.length} nuevos · ${plan.duplicates} duplicados · ${plan.errors.length} errores.</p>${plan.withoutId ? '<p class="dim">Hay filas sin ID: las coincidencias exactas se omiten. Si dos operaciones idénticas son distintas, asigna un ID diferente a cada una.</p>' : ""}${plan.add.some(t => t.costos_totales_usd == null) ? '<p class="dim">Los costos vacíos quedan desconocidos; no se consideran cero.</p>' : ""}${plan.errors.length ? '<ul>' + plan.errors.slice(0, 8).map(e => `<li>Registro ${e.row}: ${esc(e.message)}</li>`).join("") + '</ul>' : ""}<div class="tw"><table><caption>Primeras 10 operaciones nuevas</caption><tr><th>Fecha</th><th>Instrumento</th><th>Dirección</th><th>Contratos</th><th>Entrada</th><th>Stop</th><th>Salida</th></tr>${plan.add.slice(0, 10).map(t => `<tr><td>${esc(t.day)}</td><td>${esc(t.c)}</td><td>${esc(t.dir)}</td><td>${t.qty}</td><td>${t.entry}</td><td>${t.stop}</td><td>${t.exit}</td></tr>`).join("")}</table></div>${connected() ? '<p>Para esta importación local, desconecta primero la sincronización en «Tu avance en cualquier equipo».</p>' : ""}`;
    button.disabled = !plan.add.length || !!plan.errors.length || connected();
  };
  input.addEventListener("change", async () => {
    const ticket = ++loading; preview = null; button.disabled = true; output.textContent = "";
    const file = input.files[0]; if (!file) return;
    try { if (file.size > JCSV_MAX_BYTES) throw Error("El archivo supera 2 MiB."); const text = await file.text(); if (ticket !== loading) return; preview = journalCsvPreview(text); show(journalCsvPlan(preview, list())); }
    catch (e) { if (ticket === loading) output.textContent = e.message; }
  });
  $("#j-csv-cancel").addEventListener("click", () => { ++loading; preview = null; input.value = ""; button.disabled = true; output.textContent = "Vista previa cancelada. No se guardaron operaciones."; });
  button.addEventListener("click", () => {
    if (!preview || connected()) { button.disabled = true; output.textContent = "Importación local bloqueada: vuelve a revisar el archivo sin sincronización conectada."; return; }
    try {
      const before = list(), expected = JSON.stringify(before), result = journalCsvMerge(preview, before); if (!result.added) { show(result); return; }
      if (!confirm(`Se añadirán ${result.added} operaciones sin sustituir las actuales. Se descargará antes una copia JSON del diario. ¿Continuar?`)) return;
      down(`diario-antes-importar-${dToday()}.json`, JSON.stringify(before, null, 1), "application/json");
      if (JSON.stringify(list()) !== expected || connected()) throw Error("El diario o la sincronización cambió durante la revisión. Carga el CSV otra vez.");
      // Escritura directa: el módulo no programa sincronización ni oculta un fallo de cuota.
      localStorage.setItem("nq2.journal", JSON.stringify(result.list));
      ++loading; preview = null; input.value = ""; button.disabled = true; draw(); output.textContent = `Importadas ${result.added} operaciones; ${result.duplicates} duplicados omitidos. Conserva la copia descargada.`;
    } catch (e) { output.textContent = "No se completó la importación: " + e.message; button.disabled = true; }
  });
}
