/* ============ VOZ: escuchar las lecciones y explicarlas hablando ============
   Usa la voz y el reconocimiento del propio navegador: gratis, sin claves y sin enviar nada a este sitio.
   La calidad de la voz depende del equipo (Edge y Chrome traen voces naturales en español). */
const VOZ_STOP = new Set("para pero como cuando donde porque entre sobre desde hasta este esta estos estas esos esas ese esa aquel cada cual quien tiene tienen hacer hace solo mismo misma tambien muy mas menos todo toda todos todas otro otra unos unas algo nada antes despues siempre nunca puede pueden debe deben seria sido estar estan estaba haber habia tener ellos ellas nosotros usted ustedes mientras aunque ademas entonces luego pues asi aqui alli segun contra durante mediante tanto tan poco mucho mucha muchos muchas sino sus del las los una uno que con por sin son fue era hay ser".split(" "));
const vozNorm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/<[^>]+>/g, " ").replace(/[^a-z0-9ñ ]+/g, " ");
// Ideas clave de un texto de referencia: palabras de contenido, sin repetir, comparadas por su raíz (5 letras).
function vozKeys(ref, max = 10) {
  const seen = new Set(), out = [];
  for (const w of vozNorm(ref).split(/\s+/)) { if (w.length < 5 || VOZ_STOP.has(w)) continue; const k = w.slice(0, 5); if (!seen.has(k)) { seen.add(k); out.push(w); } }
  return out.slice(0, max);
}
// Compara lo dicho con la referencia: cuántas ideas clave aparecen y cuántas palabras se usaron.
function speechScore(said, ref) {
  const words = vozNorm(said).split(/\s+/).filter(Boolean), roots = new Set(words.map(w => w.slice(0, 5))), keys = vozKeys(ref);
  const hit = keys.filter(k => roots.has(k.slice(0, 5))), miss = keys.filter(k => !roots.has(k.slice(0, 5)));
  const cover = keys.length ? hit.length / keys.length : 0;
  return { words: words.length, hit, miss, cover, ok: words.length >= 12 && cover >= 0.3 };
}
// Texto legible de un trozo de HTML: las tablas se leen fila a fila.
function vozPlain(html) {
  const t = document.createElement("template"); t.innerHTML = html;
  t.content.querySelectorAll("tr").forEach(r => r.append(". ")); t.content.querySelectorAll("td,th").forEach(c => c.append(", "));
  t.content.querySelectorAll("p,li,h2,h3,div").forEach(e => e.append(". "));
  return t.content.textContent.replace(/\s+/g, " ").replace(/( ?[.,] ?){2,}/g, ". ").trim();
}
const vozCan = () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
function vozVoices() {
  if (!vozCan()) return [];
  const score = v => (/natural|neural|online|premium|enhanced/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/es[-_](mx|us|419)/i.test(v.lang) ? 1 : 0);
  return speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)).sort((a, b) => score(b) - score(a));
}
function vozStop() { if (vozCan()) speechSynthesis.cancel(); document.querySelectorAll("[data-voz-play]").forEach(b => { b.textContent = "▶ Escuchar"; }); }
function vozSay(text, btn) {
  if (!vozCan()) return;
  speechSynthesis.cancel();
  const cfg = store.get("nq2.voz", {}), voice = vozVoices().find(v => v.name === cfg.voice) || vozVoices()[0];
  // Frases cortas: Chrome corta las locuciones largas.
  const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p.trim()); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "es-MX";
    u.rate = +cfg.rate || 1; if (i === parts.length - 1) u.onend = () => { if (btn) btn.textContent = "▶ Escuchar"; }; speechSynthesis.speak(u); });
  if (btn) btn.textContent = "■ Detener";
}
// Barra de escucha. key identifica el texto guardado en VOZ_TEXT.
const VOZ_TEXT = {};
function vozBar(key, text) {
  VOZ_TEXT[key] = text;
  if (!vozCan()) return '<p class="dim">Este navegador no puede leer en voz alta. Prueba con Chrome o Edge.</p>';
  const cfg = store.get("nq2.voz", {}), vs = vozVoices(), st = 'style="background:var(--bg);border:1px solid var(--line);padding:6px 8px;max-width:230px"';
  return `<div class="row vozbar" style="margin-top:8px"><button type="button" class="btn" data-voz-play="${key}">▶ Escuchar</button>
   <select data-voz-voice aria-label="Voz" ${st}>${vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name === cfg.voice ? "selected" : ""}>${esc(v.name.replace(/Microsoft |Google /, ""))}</option>`).join("") : "<option>Voz del sistema</option>"}</select>
   <select data-voz-rate aria-label="Velocidad" ${st}>${[[0.85, "Lenta"], [1, "Normal"], [1.2, "Rápida"], [1.4, "Muy rápida"]].map(([v, t]) => `<option value="${v}" ${(+cfg.rate || 1) === v ? "selected" : ""}>${t}</option>`).join("")}</select>
   ${vs.length ? "" : '<span class="dim" data-voz-none>No encuentro voces en español instaladas: se usará la del sistema.</span>'}</div>`;
}
// Caja para explicar un concepto hablando (o escribiendo si no hay micrófono).
const VOZ_REF = {};
function hablaBox(key, prompt, ref) {
  VOZ_REF[key] = ref;
  const can = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  return `<div class="box habla" data-habla="${key}"><h3>Explícalo con tus palabras</h3><p style="margin:0 0 8px">${prompt}</p>
   <div class="row" style="margin-top:0">${can ? '<button type="button" class="btn" data-mic>🎙 Hablar</button>' : ""}<button type="button" class="btn ghost" data-habla-check>Comprobar</button></div>
   ${can ? "" : '<p class="dim">Este navegador no reconoce voz (funciona en Chrome y Edge). Escribe tu explicación.</p>'}
   <textarea data-habla-text rows="4" aria-label="Tu explicación" placeholder="Lo que digas aparecerá aquí. También puedes escribirlo." style="width:100%;margin-top:8px;background:var(--bg);color:var(--fg);border:1px solid var(--line);padding:8px;font:inherit;font-family:var(--sans)"></textarea>
   <div data-habla-out role="status"></div></div>`;
}
let vozRec = null;
document.addEventListener("click", e => {
  const play = e.target.closest("[data-voz-play]"), mic = e.target.closest("[data-mic]"), chk = e.target.closest("[data-habla-check]");
  if (play) { if (vozCan() && speechSynthesis.speaking) vozStop(); else vozSay(VOZ_TEXT[play.dataset.vozPlay] || "", play); }
  if (mic) {
    const box = mic.closest("[data-habla]"), ta = box.querySelector("[data-habla-text]"), out = box.querySelector("[data-habla-out]");
    if (vozRec) { vozRec.stop(); return; }
    vozStop(); const R = window.SpeechRecognition || window.webkitSpeechRecognition, r = vozRec = new R(), base = ta.value ? ta.value.trim() + " " : "";
    r.lang = "es-MX"; r.continuous = true; r.interimResults = true;
    r.onresult = ev => { ta.value = base + [...ev.results].map(x => x[0].transcript).join(" "); };
    r.onerror = ev => { out.innerHTML = `<div class="verdict no">${ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "El navegador bloqueó el micrófono. Permítelo en el candado de la barra de direcciones y vuelve a pulsar." : ev.error === "no-speech" ? "No se oyó nada. Acércate al micrófono y prueba de nuevo." : "El reconocimiento de voz falló. Puedes escribir tu explicación."}</div>`; };
    r.onend = () => { vozRec = null; mic.textContent = "🎙 Hablar"; };
    try { r.start(); mic.textContent = "■ Terminar"; out.innerHTML = '<p class="dim">Escuchando… habla con calma y pulsa Terminar al acabar.</p>'; } catch (err) { vozRec = null; }
  }
  if (chk) {
    const box = chk.closest("[data-habla]"), key = box.dataset.habla, s = speechScore(box.querySelector("[data-habla-text]").value, VOZ_REF[key] || "");
    box.querySelector("[data-habla-out]").innerHTML = `<div class="verdict ${s.ok ? "go" : "no"}">${s.words < 12 ? `Dijiste ${s.words} palabras: desarróllalo un poco más (mínimo 12).` : s.ok ? "Bien explicado." : "Te faltan ideas clave: vuelve a intentarlo sin mirar."}
     ${s.hit.length ? `<br><b class="up">Mencionaste:</b> ${s.hit.map(esc).join(", ")}.` : ""}${s.miss.length ? `<br><b class="am">No mencionaste:</b> ${s.miss.map(esc).join(", ")}.` : ""}</div>
     <div class="simple"><b>RESPUESTA DE REFERENCIA</b><p>${VOZ_REF[key] || ""}</p></div><p class="dim">La comprobación busca palabras clave; no entiende el sentido. Compara tú con la referencia.</p>`;
    box.dispatchEvent(new CustomEvent("habla", { bubbles: true, detail: { key, ...s } }));
  }
});
document.addEventListener("change", e => {
  if (e.target.matches("[data-voz-voice],[data-voz-rate]")) { const bar = e.target.closest(".vozbar"); store.set("nq2.voz", { voice: bar.querySelector("[data-voz-voice]").value, rate: +bar.querySelector("[data-voz-rate]").value }); vozStop(); }
});
window.addEventListener("hashchange", () => { vozStop(); if (vozRec) vozRec.stop(); });
if (vozCan()) speechSynthesis.addEventListener?.("voiceschanged", () => { // las voces llegan tarde en Chrome: se rellena el selector al llegar
  document.querySelectorAll("[data-voz-voice]").forEach(s => { const cfg = store.get("nq2.voz", {}), vs = vozVoices(); if (vs.length) { document.querySelectorAll("[data-voz-none]").forEach(n => n.remove()); s.innerHTML = vs.map(v => `<option value="${esc(v.name)}" ${v.name === cfg.voice ? "selected" : ""}>${esc(v.name.replace(/Microsoft |Google /, ""))}</option>`).join(""); } }); });

// En cada lección (F2): barra para escucharla, caja para explicarla y columna lateral en pantallas anchas.
function lessonExtras() {
  const art = document.querySelector("article.read"); if (!art || art.querySelector(".vozbar,.habla")) return;
  const L = ALL.find(x => x.id === cur.lesson) || ALL[0], h1 = art.querySelector("h1");
  const text = `${L.t}. En simple: ${vozPlain(L.s)} ${vozPlain(L.h)} Error típico: ${vozPlain(L.err)} ${MNEMO[L.id] ? "Para recordarlo: " + vozPlain(MNEMO[L.id]) : ""} Hazlo tú: ${vozPlain(L.haz)}`;
  h1.insertAdjacentHTML("afterend", vozBar("lesson", text));
  const h2 = [...art.querySelectorAll("h2")].find(h => /Compruébalo/.test(h.textContent)); if (!h2) return;
  const aside = document.createElement("aside"); aside.className = "side";
  let n = h2; while (n) { const nx = n.nextSibling; aside.append(n); n = nx; }
  aside.insertAdjacentHTML("beforeend", hablaBox("lesson", `Sin mirar el texto: explica <b>${esc(L.t)}</b> como se lo contarías a alguien que empieza.`, L.s));
  art.append(aside);
}
