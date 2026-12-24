/* ============ RESULTADO DEL DÍA: capturas, lectura automática y cumplimiento del plan ============ */
// El usuario adjunta capturas de su plataforma. Se guardan solo en este navegador (IndexedDB) y se leen aquí mismo con un lector de texto (OCR):
// la imagen no sale del equipo. Lo leído se propone y el usuario lo confirma antes de guardar. Con el resultado, el calendario al payout se rehace.
const DAY_DEF = { maxQty: 3, minGoal: 200, maxGoal: 600, maxPts: 87.5, refPts: 78 };
// Los valores de arriba valen si hay una configuración guardada que no los trae; sin configuración, todo es 0 hasta que el usuario ponga los suyos en «Configurar mis reglas» (F9).
const DAY_RULES = Object.defineProperties({}, Object.fromEntries(Object.keys(DAY_DEF).map(k => [k, { enumerable: true, get() { const v = typeof store === "object" && store ? (store.get("nq2.misreglas", {}) || {})[k] : null; return v != null && Number.isFinite(+v) && +v >= 0 ? +v : typeof sinPerfil === "function" && sinPerfil() ? 0 : DAY_DEF[k]; } }])));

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

// Los 7 pecados capitales del trading: clave, nombre, color, cómo se ve y qué hacer en su lugar.
const SINS = [
  ["confianza", "Exceso de confianza", "#b06cff", "Vienes de ganar y sientes que no puedes fallar.", "Una buena racha no cambia el plan: mismo tamaño y stop puesto siempre."],
  ["codicia", "Codicia", "#ffd34d", "Ya llegaste a tu meta y quieres un poco más.", "Al llegar a la meta del día, se cierra. El objetivo no se alarga si el mercado no lo permite."],
  ["sobreoperar", "Sobreoperar", "#ff6fa5", "Abres una operación tras otra sin que se cumpla tu plan.", "Tu máximo de operaciones es un tope, vayas ganando o perdiendo."],
  ["fomo", "FOMO · miedo a quedarte fuera", "#4fe3b0", "El precio ya se movió y lo persigues.", "Si el movimiento se fue, se fue. Espera tu nivel: siempre hay otra sesión."],
  ["apalancar", "Sobreapalancarte", "#ffb35c", "Subes contratos para ganar más rápido o recuperar.", ""],
  ["venganza", "Venganza", "#ff4b45", "Acabas de perder y quieres quitárselo al mercado.", "Después de una pérdida, aléjate de la pantalla. Cerrar el día también es cumplir."],
  ["duda", "Duda", "#6cc7ff", "Tu plan se cumple y no actúas, o mueves el stop por miedo.", "Lo que decidiste con calma se respeta. Si no tienes claro el plan, no hay operación."]
];
// Día malo: terminó en pérdida o rompió alguna regla. Del más reciente al más antiguo.
function sinDays(recs, verdictOf) { return Object.keys(recs).sort().reverse().filter(d => { const v = verdictOf(d); return v.color === "r" || !v.ok; }); }
// Cuántas veces se marcó cada pecado, contando solo los días que siguen siendo malos.
// Se arma al mostrarlo: este archivo se carga antes que el almacén y el tope puede cambiar.
Object.defineProperty(SINS.find(s => s[0] === "apalancar"), 4, { enumerable: true, get: () => `${DAY_RULES.maxQty > 0 ? `De 1 a ${DAY_RULES.maxQty} contratos. ` : ""}El tamaño se decide antes de abrir, nunca en medio de una pérdida.` });
function sinCount(marks, days) { const out = {}; for (const [k] of SINS) out[k] = days.filter(d => Array.isArray((marks || {})[d]) && marks[d].includes(k)).length; return out; }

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

function dayRules(phase, c) { const vacio = sinPerfil(), s = vacio ? store.get("nq2.strategy", {}) : typeof stratGet === "function" ? stratGet() : {}; return { maxLoss: +s.maxLoss || 0, maxTrades: +s.maxTrades || 0, maxQty: DAY_RULES.maxQty, maxPts: DAY_RULES.maxPts, min: phase === 2 ? c.minDay : DAY_RULES.minGoal, max: vacio ? 0 : phase === 2 ? c.payMax : DAY_RULES.maxGoal }; }
const DAY_COL = { g: ["up", "Verde · llegó al mínimo"], y: ["am", "Amarillo · positivo, pero corto"], r: ["down", "Rojo · día en pérdida"] };

function dayHtml(today) {
  const days = store.get("nq2.days", {}), recs = dayRecords(days, journalStats(store.get("nq2.journal", [])).rows), plan = payoutPlan(payoutCfg(), Object.fromEntries(Object.entries(recs).map(([d, r]) => [d, r.usd])), today);
  const phaseOf = Object.fromEntries(plan.days.map(x => [x.date, x.phase])), list = Object.keys(recs).sort().reverse().slice(0, 12), next = plan.days.find(x => x.target != null);
  const inp = (id, l, v, extra) => `<label>${l}<input id="dy-${id}" ${extra || 'inputmode="decimal"'} value="${esc(v == null ? "" : v)}" style="min-width:0"></label>`, t = days[today] || {};
  return `<p class="dim">Adjunta las capturas de tu plataforma al cerrar el día. La página intenta leer en ellas el resultado (RP&L) y el saldo, te lo propone y tú lo confirmas. Con eso colorea el día en el calendario, comprueba tus reglas y rehace las metas que faltan. Las imágenes se quedan en este navegador: no se suben a ningún sitio ni viajan con tu código de avance.</p>
  <form class="calc" id="dy-form" onsubmit="return false">${inp("date", "Día", today, 'type="date"')}${inp("usd", "Resultado del día ($)", t.usd)}${inp("trades", "Operaciones", t.trades, 'inputmode="numeric"')}${inp("qty", "Contratos (máximo usado)", t.qty, 'inputmode="numeric"')}<label>¿Stop puesto en todas?<select id="dy-stop"><option value="">Sin indicar</option><option value="si" ${t.stop === "si" ? "selected" : ""}>Sí</option><option value="no" ${t.stop === "no" ? "selected" : ""}>No</option></select></label><label>¿Entraste con el precio choppy?<select id="dy-chop"><option value="">Sin indicar</option><option value="no" ${t.chop === "no" ? "selected" : ""}>No</option><option value="si" ${t.chop === "si" ? "selected" : ""}>Sí</option></select></label>${inp("pts", `Puntos de la operación más amplia ${DAY_RULES.maxPts > 0 ? `(regla: 1 a ${DAY_RULES.maxPts})` : ""}`, t.pts)}<label>¿Las condiciones de mercado permitían más${DAY_RULES.maxPts > 0 ? ` de ${DAY_RULES.maxPts}` : ""}?<select id="dy-strong"><option value="">No</option><option value="si" ${t.strong === "si" ? "selected" : ""}>Sí</option></select></label><label>Sesión<select id="dy-ses"><option value="">Sin indicar</option>${[["asia", "Asia"], ["londres", "Londres"], ["ny", "Nueva York"]].map(([v, l]) => `<option value="${v}" ${t.ses === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>${inp("note", "Nota", t.note, 'maxlength="300"')}<label>Capturas del día<input id="dy-files" type="file" accept="image/*" multiple style="min-width:0"></label><label>&nbsp;<button type="button" class="btn" id="dy-save">Guardar el día</button></label></form>
  <div id="dy-msg" aria-live="polite"></div>
  ${next ? `<div class="verdict go"><b>Siguiente día de meta:</b> ${next.date} · ${plan.funded ? "payout" : "tramo " + (next.phase + 1)} · meta $${m2(next.target)}. Falta en total $${m2(plan.left)}.</div>` : plan.days.length && !sinPerfil() ? '<div class="verdict go"><b>Calendario completo.</b></div>' : ""}
  ${list.length ? `<div class="grid fill" style="margin-top:10px">${list.map(d => { const r = recs[d], v = dayVerdict(r, dayRules(phaseOf[d] ?? 0, plan.c)), col = DAY_COL[v.color];
    return `<div class="box" style="flex:1 1 260px;min-width:0;border-color:var(--${v.color === "g" ? "up" : v.color === "y" ? "amber" : "down"})"><h3 style="margin-top:0">${d}${d < plan.c.start ? ' <span class="tag" style="white-space:normal">antes del calendario</span>' : ""}</h3><b class="${col[0]}" style="font-size:20px">${r.usd > 0 ? "+" : r.usd < 0 ? "−" : ""}$${m2(Math.abs(r.usd))}</b><p class="dim" style="margin:4px 0;font-size:12.5px">${col[1]} · ${r.trades === 1 ? "1 operación" : (r.trades || 0) + " operaciones"}${r.qty ? ` · hasta ${r.qty} contrato${r.qty === 1 ? "" : "s"}` : ""} · ${r.src === "día" ? "resultado del día" : "suma del diario"}${r.ses ? " · " + ({ asia: "Asia", londres: "Londres", ny: "Nueva York" })[r.ses] : ""}${r.pts ? ` · ${r.pts} pts` : ""}</p>
     ${v.ok ? '<p class="up" style="margin:4px 0">Dentro del plan.</p>' : `<ul style="margin:4px 0;padding-left:18px">${v.issues.map(i => `<li class="down">${esc(i)}</li>`).join("")}</ul>`}${v.notes.map(n => `<p class="am" style="margin:4px 0">${esc(n)}</p>`).join("")}${r.note ? `<p style="margin:4px 0;overflow-wrap:anywhere">${esc(r.note)}</p>` : ""}
     <div data-shots="${d}" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"></div>${r.src === "día" ? `<button type="button" class="btn ghost" data-daydel="${d}" style="margin-top:8px">Borrar este día</button>` : ""}</div>`; }).join("")}</div>` : '<p class="dim">Todavía no hay días guardados.</p>'}`;
}
const sinSkull = (col, size) => `<svg viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M16 3C9 3 5 8 5 14c0 4 1.500 6 4 7.500V26h14v-4.500c2.500-1.500 4-3.500 4-7.500 0-6-4-11-11-11Z"/><circle cx="11.500" cy="14.500" r="2.800" fill="${col}"/><circle cx="20.500" cy="14.500" r="2.800" fill="${col}"/><path d="m16 18-1.500 3h3ZM12.500 26v3M16 26v3M19.500 26v3"/></svg>`;
function sinState() {
  const recs = dayRecords(store.get("nq2.days", {}), journalStats(store.get("nq2.journal", [])).rows), plan = payoutPlan(payoutCfg(), Object.fromEntries(Object.entries(recs).map(([d, r]) => [d, r.usd])), dToday()), phase = Object.fromEntries(plan.days.map(x => [x.date, x.phase]));
  const verdict = d => dayVerdict(recs[d], dayRules(phase[d] ?? 0, plan.c)), days = sinDays(recs, verdict), marks = store.get("nq2.sins", {}) || {};
  return { recs, verdict, days, marks, count: sinCount(marks, days) };
}
// Recordatorio que abre la página (F0 y F1).
function sinBanner() {
  const { count } = sinState(), top = SINS.filter(s => count[s[0]] > 0).sort((a, b) => count[b[0]] - count[a[0]])[0];
  return `<aside id="sin-top" aria-label="Recordatorio antes de operar" style="column-span:all;border:1px solid var(--down);border-left-width:3px;background:var(--panel);padding:10px 12px;margin-bottom:14px"><b class="down" style="letter-spacing:.06em">HOY NO LOS REPITAS · LOS 7 PECADOS CAPITALES DEL TRADING</b>
  <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${SINS.map(([k, n, col]) => `<span style="flex:1 1 130px;min-width:0;display:flex;align-items:center;gap:6px;border:1px solid var(--line);padding:4px 6px;font-size:12.5px">${sinSkull(col, 20)}<span>${n.split(" ·")[0]}${count[k] ? ` <b class="down">×${count[k]}</b>` : ""}</span></span>`).join("")}</div>
  ${top ? `<p style="margin:0 0 6px"><b class="am">El que más has repetido: ${top[1]}.</b> ${top[4]}</p>` : ""}
  <p style="margin:0"><b class="am">Si el mercado no lo permite, no operes.</b> Choppy, sin dirección, o con una noticia fuerte encima: quedarte fuera también es cumplir el plan. <button type="button" class="btn ghost" data-go="diario" style="padding:3px 8px">Ver mis trades malos</button></p>${sinPerfil() ? '<p style="margin:6px 0 0"><b class="am">¿Primera vez aquí?</b> La página empieza en ceros: pon tus propios límites y metas. <button type="button" class="btn ghost" data-go="diario" style="padding:3px 8px">Configurar mis reglas</button></p>' : ""}</aside>`;
}
function sinHtml() {
  const { recs, verdict, days, marks, count } = sinState();
  return `<p class="dim">Aquí caen solos los días en pérdida y los que rompieron una regla. Marca qué pecado hubo en cada uno: el recuento sale en el recordatorio del inicio. Perder respetando el plan no es pecado; en ese caso no marques nada.</p>
  <div class="grid fill">${SINS.map(([k, n, col, see, fix], i) => `<div class="box" style="border-color:${col}"><div style="display:flex;gap:10px;align-items:center">${sinSkull(col, 38)}<b style="color:${col}">${i + 1} · ${n}</b>${count[k] ? `<b class="down" style="margin-left:auto">×${count[k]}</b>` : ""}</div><p style="margin:8px 0 4px">${see}</p><p class="up" style="margin:0">${fix}</p></div>`).join("")}</div>
  <h3>Mis trades malos</h3>${days.length ? `<div class="grid fill">${days.slice(0, 12).map(d => { const r = recs[d], v = verdict(d), on = Array.isArray(marks[d]) ? marks[d] : []; return `<div class="box" style="flex:1 1 300px"><b>${esc(d)}</b> <b class="${r.usd < 0 ? "down" : "up"}">${r.usd < 0 ? "−" : "+"}$${m2(Math.abs(r.usd))}</b>${v.issues.map(i => `<p class="down" style="margin:4px 0">${esc(i)}</p>`).join("")}${r.note ? `<p class="dim" style="margin:4px 0;overflow-wrap:anywhere">${esc(r.note)}</p>` : ""}<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">${SINS.map(([k, n, col]) => `<button type="button" data-sin="${k}" data-sinday="${esc(d)}" aria-pressed="${on.includes(k)}" style="flex:1 1 auto;padding:6px 8px;cursor:pointer;border:1px solid ${on.includes(k) ? col : "var(--line)"};background:${on.includes(k) ? col : "var(--panel2)"};color:${on.includes(k) ? "#000" : "var(--fg)"}">${n.split(" ·")[0]}</button>`).join("")}</div></div>`; }).join("")}</div>` : '<p class="dim">No hay días malos guardados.</p>'}
  <div class="verdict no"><b>Antes de la próxima:</b> si el mercado no lo permite, no operes. Un día sin operaciones deja tu cuenta igual; un día forzado no.</div>`;
}
function sinWire(redraw) {
  $("#d-sins").addEventListener("click", e => {
    const b = e.target.closest("[data-sin]"); if (!b) return;
    const all = { ...store.get("nq2.sins", {}) }, d = b.dataset.sinday, k = b.dataset.sin, now = Array.isArray(all[d]) ? all[d] : [];
    all[d] = now.includes(k) ? now.filter(x => x !== k) : [...now, k]; if (!all[d].length) delete all[d];
    store.set("nq2.sins", all); redraw(); $(`[data-sin="${k}"][data-sinday="${d}"]`)?.focus({ preventScroll: true });
  });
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
    if (del) { if (!confirm("¿Borrar el resultado y las capturas del " + del.dataset.daydel + "?")) return; const d = { ...store.get("nq2.days", {}) }; delete d[del.dataset.daydel]; store.set("nq2.days", d); const sn = { ...store.get("nq2.sins", {}) }; delete sn[del.dataset.daydel]; store.set("nq2.sins", sn); try { await shotDel(del.dataset.daydel); } catch (err) { /* sin capturas */ } return redraw(); }
    if (e.target.id !== "dy-save") return;
    const day = $("#dy-date").value, usd = shotNum($("#dy-usd").value), int = id => { const v = parseInt($("#dy-" + id).value, 10); return isFinite(v) && v >= 0 ? Math.min(v, 999) : null; };
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || usd == null) return say("Pon el día y el resultado en dólares (por ejemplo −203 o 350).", "no");
    store.set("nq2.days", { ...store.get("nq2.days", {}), [day]: { usd, trades: int("trades"), qty: int("qty"), stop: $("#dy-stop").value, chop: $("#dy-chop").value, pts: (v => (v != null && v > 0 ? Math.min(v, 5000) : null))(shotNum($("#dy-pts").value)), strong: $("#dy-strong").value, ses: $("#dy-ses").value, note: $("#dy-note").value.slice(0, 300) } }); redraw();
  });
}
