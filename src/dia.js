/* ============ RESULTADO DEL DÍA: capturas, lectura automática y cumplimiento del plan ============ */
// El usuario adjunta capturas de su plataforma. Se guardan solo en este navegador (IndexedDB) y se leen aquí mismo con un lector de texto (OCR):
// la imagen no sale del equipo. Lo leído se propone y el usuario lo confirma antes de guardar. Con el resultado, el calendario al payout se rehace.
const DAY_RULES = { maxQty: 3, minGoal: 200, maxGoal: 600, maxPts: 87.5, refPts: 78 };

// Número tal como lo escribe una plataforma: «-$416.5», «$24,513.50», «(416.50)», «−203».
function shotNum(s) {
  if (s == null) return null;
  let t = String(s).replace(/[−–—]/g, "-").replace(/\s/g, ""); const neg = /^\(.*\)$/.test(t) || t.includes("-");
  t = t.replace(/[^\d.,]/g, ""); if (!/\d/.test(t)) return null;
  t = t.replace(/,(?=\d{3}(\D|$))/g, "").replace(/,/g, "."); const v = parseFloat(t);
  return isFinite(v) ? (neg ? -v : v) : null;
}
// Busca en el texto leído el resultado realizado (RP&L), el abierto (UP&L) y el saldo. El lector confunde a veces «&» con «8».
function shotRead(text) {
  const t = String(text || "").replace(/\|/g, " "), num = "([-−–(]?\\s*\\$?\\s*[-−–]?\\s*\\d[\\d.,]*\\)?)";
  const pick = re => { const m = t.match(new RegExp(re + "\\s*[:=]?\\s*" + num, "i")); return m ? shotNum(m[1]) : null; };
  return { rpl: pick("R\\s*P\\s*[&8]?\\s*L"), upl: pick("U\\s*P\\s*[&8]?\\s*L"), balance: pick("Balance") };
}
// Un registro por día: lo anotado como «resultado del día» manda; si no lo hay, se suma lo que haya en el diario de operaciones.
function dayRecords(days, rows) {
  const out = {};
  for (const t of rows || []) { const o = out[t.day] || (out[t.day] = { usd: 0, trades: 0, qty: 0, src: "diario" }); o.usd += t.usd; o.trades++; o.qty = Math.max(o.qty, +t.qty || 0); }
  for (const [d, r] of Object.entries(days && typeof days === "object" ? days : {})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || !r || typeof r !== "object" || !isFinite(+r.usd) || r.usd === "" || r.usd == null) continue;
    const j = out[d] || { trades: 0, qty: 0 }, n = (v, alt) => (v != null && v !== "" && isFinite(+v) ? +v : alt);
    out[d] = { usd: +r.usd, trades: n(r.trades, j.trades), qty: n(r.qty, j.qty), stop: r.stop === "no" ? "no" : r.stop === "si" ? "si" : "", chop: r.chop === "si" ? "si" : r.chop === "no" ? "no" : "", pts: n(r.pts, 0), strong: r.strong === "si" ? "si" : "", ses: ["asia", "londres", "ny"].includes(r.ses) ? r.ses : "", note: String(r.note || "").slice(0, 300), src: "día" };
  }
  return out;
}
// Color por resultado (verde: llegó al mínimo; amarillo: positivo pero corto; rojo: pérdida) y, aparte, si el día respetó las reglas.
function dayVerdict(rec, r) {
  const usd = +rec.usd || 0, issues = [], notes = [], m = v => Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (r.maxLoss > 0 && usd <= -r.maxLoss) issues.push(`Pérdida de $${m(usd)}: llega o pasa tu límite diario de $${m(r.maxLoss)}.`);
  if (r.maxTrades > 0 && rec.trades > r.maxTrades) issues.push(`${rec.trades} operaciones: tu máximo es ${r.maxTrades}.`);
  if (r.maxQty > 0 && rec.qty > r.maxQty) issues.push(`${rec.qty} contratos: tu máximo es ${r.maxQty}.`);
  if (rec.stop === "no") issues.push("Hubo alguna operación sin stop puesto.");
  if (rec.chop === "si") issues.push("Entraste con el precio choppy: tu regla dice no meter operación así.");
  if (r.maxPts > 0 && rec.pts > r.maxPts) { if (rec.strong === "si") notes.push(`Operación de ${m(rec.pts)} puntos: pasa de ${r.maxPts}, permitido porque marcaste que las condiciones de mercado lo permitían.`); else issues.push(`Operación de ${m(rec.pts)} puntos: tu regla es de 1 a ${r.maxPts} por operación, salvo que las condiciones de mercado lo permitan.`); }
  if (rec.ses === "asia" && rec.chop === "si") notes.push("Fue en la sesión de Asia: tu regla es operarla solo si el mercado lo permite.");
  if (r.max > 0 && usd > r.max) notes.push(`Pasaste tu tope de $${m(r.max)}: el plan era cerrar el día al llegar.`);
  return { color: usd < 0 ? "r" : usd >= r.min ? "g" : "y", ok: !issues.length, issues, notes };
}

/* ---- Capturas en IndexedDB (solo en este navegador) ---- */
function shotDb() { return new Promise((res, rej) => { const q = indexedDB.open("nq-academy", 1); q.onupgradeneeded = () => q.result.createObjectStore("shots", { keyPath: "id", autoIncrement: true }).createIndex("day", "day"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function shotTx(mode, fn) { const db = await shotDb(); return new Promise((res, rej) => { const tx = db.transaction("shots", mode), q = fn(tx.objectStore("shots")); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); }
const shotAll = day => shotTx("readonly", s => s.index("day").getAll(day));
const shotPut = (day, blob) => shotTx("readwrite", s => s.add({ day, blob, at: Date.now() }));
async function shotDel(day) { const all = await shotAll(day); return shotTx("readwrite", s => { all.forEach(x => s.delete(x.id)); }); }
// Reduce la captura (máx. 1400 px) para guardarla, y prepara otra versión para leer: ampliada, en grises y con texto oscuro sobre claro.
async function shotPrep(file) {
  const bmp = await createImageBitmap(file), fit = (w, up) => { const k = up ? Math.max(1, Math.min(2.5, w / bmp.width)) : Math.min(1, w / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); return c; };
  const small = fit(1400, false), big = fit(1800, true), g = big.getContext("2d"), im = g.getImageData(0, 0, big.width, big.height), d = im.data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = d[i + 1] = d[i + 2] = y; sum += y; }
  if (sum / (d.length / 4) < 128) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  g.putImageData(im, 0, 0);
  return { blob: await new Promise(r => small.toBlob(r, "image/jpeg", 0.8)), ocr: big };
}
// El lector de texto se descarga solo la primera vez que se adjunta una imagen (versión fija, desde jsDelivr).
let ocrLoad = null;
function ocrLib() { return ocrLoad || (ocrLoad = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload = () => (window.Tesseract ? res(window.Tesseract) : rej(new Error("lector"))); s.onerror = () => { ocrLoad = null; rej(new Error("sin red")); }; document.head.appendChild(s); })); }

function dayRules(phase, c) { const s = typeof stratGet === "function" ? stratGet() : {}; return { maxLoss: +s.maxLoss || 0, maxTrades: +s.maxTrades || 0, maxQty: DAY_RULES.maxQty, maxPts: DAY_RULES.maxPts, min: phase === 2 ? c.payDaily : DAY_RULES.minGoal, max: phase === 2 ? c.payMax : DAY_RULES.maxGoal }; }
const DAY_COL = { g: ["up", "Verde · llegó al mínimo"], y: ["am", "Amarillo · positivo, pero corto"], r: ["down", "Rojo · día en pérdida"] };

function dayHtml(today) {
  const days = store.get("nq2.days", {}), recs = dayRecords(days, journalStats(store.get("nq2.journal", [])).rows), plan = payoutPlan(store.get("nq2.payout", {}), Object.fromEntries(Object.entries(recs).map(([d, r]) => [d, r.usd])), today);
  const phaseOf = Object.fromEntries(plan.days.map(x => [x.date, x.phase])), list = Object.keys(recs).sort().reverse().slice(0, 12), next = plan.days.find(x => x.target != null);
  const inp = (id, l, v, extra) => `<label>${l}<input id="dy-${id}" ${extra || 'inputmode="decimal"'} value="${esc(v == null ? "" : v)}" style="min-width:0"></label>`, t = days[today] || {};
  return `<p class="dim">Adjunta las capturas de tu plataforma al cerrar el día. La página intenta leer en ellas el resultado (RP&L) y el saldo, te lo propone y tú lo confirmas. Con eso colorea el día en el calendario, comprueba tus reglas y rehace las metas que faltan. Las imágenes se quedan en este navegador: no se suben a ningún sitio ni viajan con tu código de avance.</p>
  <form class="calc" id="dy-form" onsubmit="return false">${inp("date", "Día", today, 'type="date"')}${inp("usd", "Resultado del día ($)", t.usd)}${inp("trades", "Operaciones", t.trades, 'inputmode="numeric"')}${inp("qty", "Contratos (máximo usado)", t.qty, 'inputmode="numeric"')}<label>¿Stop puesto en todas?<select id="dy-stop"><option value="">Sin indicar</option><option value="si" ${t.stop === "si" ? "selected" : ""}>Sí</option><option value="no" ${t.stop === "no" ? "selected" : ""}>No</option></select></label><label>¿Entraste con el precio choppy?<select id="dy-chop"><option value="">Sin indicar</option><option value="no" ${t.chop === "no" ? "selected" : ""}>No</option><option value="si" ${t.chop === "si" ? "selected" : ""}>Sí</option></select></label>${inp("pts", `Puntos de la operación más amplia (regla: 1 a ${DAY_RULES.maxPts})`, t.pts)}<label>¿Las condiciones de mercado permitían más de 87.5?<select id="dy-strong"><option value="">No</option><option value="si" ${t.strong === "si" ? "selected" : ""}>Sí</option></select></label><label>Sesión<select id="dy-ses"><option value="">Sin indicar</option>${[["asia", "Asia"], ["londres", "Londres"], ["ny", "Nueva York"]].map(([v, l]) => `<option value="${v}" ${t.ses === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>${inp("note", "Nota", t.note, 'maxlength="300"')}<label>Capturas del día<input id="dy-files" type="file" accept="image/*" multiple style="min-width:0"></label><label>&nbsp;<button type="button" class="btn" id="dy-save">Guardar el día</button></label></form>
  <div id="dy-msg" aria-live="polite"></div>
  ${next ? `<div class="verdict go"><b>Siguiente día de meta:</b> ${next.date} · tramo ${next.phase + 1} · meta $${m2(next.target)}. Falta en total $${m2(plan.left)}.</div>` : plan.days.length ? '<div class="verdict go"><b>Calendario completo.</b></div>' : ""}
  ${list.length ? `<div class="grid fill" style="margin-top:10px">${list.map(d => { const r = recs[d], v = dayVerdict(r, dayRules(phaseOf[d] ?? 0, plan.c)), col = DAY_COL[v.color];
    return `<div class="box" style="flex:1 1 260px;min-width:0;border-color:var(--${v.color === "g" ? "up" : v.color === "y" ? "amber" : "down"})"><h3 style="margin-top:0">${d}${d < plan.c.start ? ' <span class="tag" style="white-space:normal">antes del calendario</span>' : ""}</h3><b class="${col[0]}" style="font-size:20px">${r.usd > 0 ? "+" : r.usd < 0 ? "−" : ""}$${m2(Math.abs(r.usd))}</b><p class="dim" style="margin:4px 0;font-size:12.5px">${col[1]} · ${r.trades === 1 ? "1 operación" : (r.trades || 0) + " operaciones"}${r.qty ? ` · hasta ${r.qty} contrato${r.qty === 1 ? "" : "s"}` : ""} · ${r.src === "día" ? "resultado del día" : "suma del diario"}${r.ses ? " · " + ({ asia: "Asia", londres: "Londres", ny: "Nueva York" })[r.ses] : ""}${r.pts ? ` · ${r.pts} pts` : ""}</p>
     ${v.ok ? '<p class="up" style="margin:4px 0">Dentro del plan.</p>' : `<ul style="margin:4px 0;padding-left:18px">${v.issues.map(i => `<li class="down">${esc(i)}</li>`).join("")}</ul>`}${v.notes.map(n => `<p class="am" style="margin:4px 0">${esc(n)}</p>`).join("")}${r.note ? `<p style="margin:4px 0;overflow-wrap:anywhere">${esc(r.note)}</p>` : ""}
     <div data-shots="${d}" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"></div>${r.src === "día" ? `<button type="button" class="btn ghost" data-daydel="${d}" style="margin-top:8px">Borrar este día</button>` : ""}</div>`; }).join("")}</div>` : '<p class="dim">Todavía no hay días guardados.</p>'}`;
}
// Miniaturas de las capturas guardadas: se cargan después de pintar, y se abren en grande al tocarlas.
async function dayThumbs() {
  const root = $("#d-day"); if (!root) return;
  for (const box of root.querySelectorAll("[data-shots]")) {
    let all = []; try { all = await shotAll(box.dataset.shots); } catch (e) { /* sin IndexedDB (modo privado): no hay miniaturas */ }
    box.innerHTML = ""; for (const x of all) { const u = URL.createObjectURL(x.blob), a = document.createElement("a"), i = document.createElement("img"); a.href = u; a.target = "_blank"; a.rel = "noopener"; i.src = u; i.alt = "Captura del " + x.day; i.style.cssText = "height:64px;max-width:120px;object-fit:cover;border:1px solid var(--line)"; a.appendChild(i); box.appendChild(a); }
  }
}
function dayWire(redraw) {
  const root = $("#d-day"); if (!root) return;
  const say = (html, cls) => { const m = $("#dy-msg"); if (m) m.innerHTML = html ? `<div class="verdict ${cls || ""}">${html}</div>` : ""; };
  root.addEventListener("change", async e => {
    if (e.target.id === "dy-date") { const r = store.get("nq2.days", {})[e.target.value] || {}; for (const k of ["usd", "trades", "qty", "pts", "note"]) $("#dy-" + k).value = r[k] == null ? "" : r[k]; $("#dy-stop").value = r.stop || ""; $("#dy-chop").value = r.chop || ""; $("#dy-strong").value = r.strong || ""; $("#dy-ses").value = r.ses || ""; return; }
    if (e.target.id !== "dy-files" || !e.target.files.length) return;
    const day = $("#dy-date").value, files = [...e.target.files].slice(0, 6); if (!/^\d{4}-\d\d-\d\d$/.test(day)) return say("Pon primero el día.", "no");
    say("Guardando las capturas…"); const canv = [];
    try { for (const f of files) { const p = await shotPrep(f); await shotPut(day, p.blob); canv.push(p.ocr); } } catch (err) { return say("No se pudo guardar la imagen en este navegador. Escribe el resultado a mano.", "no"); }
    say(`${files.length} captura(s) guardada(s). Leyendo el texto… la primera vez tarda porque se descarga el lector.`);
    try { const T = await ocrLib(); let text = ""; for (const c of canv) text += "\n" + (await T.recognize(c, "eng")).data.text;
      const r = shotRead(text), bits = [r.rpl != null ? `RP&L ${r.rpl < 0 ? "−" : ""}$${m2(Math.abs(r.rpl))}` : "", r.upl != null ? `UP&L ${r.upl < 0 ? "−" : ""}$${m2(Math.abs(r.upl))}` : "", r.balance != null ? `saldo $${m2(r.balance)}` : ""].filter(Boolean);
      if (r.rpl != null) { $("#dy-usd").value = r.rpl; say(`Leído de la imagen: <b>${bits.join(" · ")}</b>. Puse el RP&L como resultado del día: <b>compruébalo</b> y pulsa «Guardar el día».${r.upl ? " Ojo: hay una posición abierta (UP&L); el día no está cerrado." : ""}`, "go"); }
      else say(`Las capturas quedaron guardadas, pero no encontré un «RP&L» legible${bits.length ? ` (sí leí: ${bits.join(" · ")})` : ""}. Escribe el resultado a mano. Una captura de pantalla se lee mejor que una foto del monitor.`, "no");
    } catch (err) { say("Las capturas quedaron guardadas, pero el lector de texto no se pudo descargar (sin conexión o bloqueado). Escribe el resultado a mano.", "no"); }
    dayThumbs();
  });
  root.addEventListener("click", async e => {
    const del = e.target.closest("[data-daydel]");
    if (del) { if (!confirm("¿Borrar el resultado y las capturas del " + del.dataset.daydel + "?")) return; const d = { ...store.get("nq2.days", {}) }; delete d[del.dataset.daydel]; store.set("nq2.days", d); try { await shotDel(del.dataset.daydel); } catch (err) { /* sin capturas */ } return redraw(); }
    if (e.target.id !== "dy-save") return;
    const day = $("#dy-date").value, usd = shotNum($("#dy-usd").value), int = id => { const v = parseInt($("#dy-" + id).value, 10); return isFinite(v) && v >= 0 ? Math.min(v, 999) : null; };
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || usd == null) return say("Pon el día y el resultado en dólares (por ejemplo −203 o 350).", "no");
    store.set("nq2.days", { ...store.get("nq2.days", {}), [day]: { usd, trades: int("trades"), qty: int("qty"), stop: $("#dy-stop").value, chop: $("#dy-chop").value, pts: (v => (v != null && v > 0 ? Math.min(v, 5000) : null))(shotNum($("#dy-pts").value)), strong: $("#dy-strong").value, ses: $("#dy-ses").value, note: $("#dy-note").value.slice(0, 300) } }); redraw();
  });
}
