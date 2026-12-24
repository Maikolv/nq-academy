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
// Lectura en curso. La voz del navegador no sabe de segundos: at = carácter por el que va, t = cuándo se supo, fin = final de la frase, cps = caracteres por segundo a velocidad normal (se afina con cada frase leída).
const VOZ = { id: 0, text: "", btn: null, at: 0, t: 0, fin: 0, rate: 1, cps: 14 };
function vozStop() { VOZ.id++; VOZ.btn = null; if (vozCan()) speechSynthesis.cancel(); document.querySelectorAll("[data-voz-play]").forEach(b => { b.textContent = "▶ Escuchar"; }); document.querySelectorAll("[data-voz-salto]").forEach(b => { b.disabled = true; }); }
// Frases cortas desde un punto del texto, con su posición: Chrome corta las locuciones largas.
function vozTrozos(text, desde = 0) {
  return [...text.slice(desde).matchAll(/[^.!?]+[.!?]*/g)].map(m => ({ i: desde + m.index + m[0].length - m[0].trimStart().length, p: m[0].trim() })).filter(x => x.p);
}
// Dónde reanudar al saltar s segundos: siempre al principio de una palabra. Al pasarse del final devuelve la longitud del texto.
function vozDestino(text, pos, s, cps) { const x = Math.round(pos + s * cps); return x <= 0 ? 0 : x >= text.length ? text.length : text.lastIndexOf(" ", x) + 1; }
function vozSalto(s) {
  if (!VOZ.btn) return;
  const cps = VOZ.cps * VOZ.rate, pos = VOZ.t ? Math.min(VOZ.fin, VOZ.at + (performance.now() - VOZ.t) / 1000 * cps) : VOZ.at, a = vozDestino(VOZ.text, pos, s, cps);
  if (a >= VOZ.text.length) vozStop(); else vozSay(VOZ.text, VOZ.btn, a);
}
function vozSay(text, btn, desde = 0) {
  if (!vozCan()) return;
  const id = ++VOZ.id; speechSynthesis.cancel();
  const cfg = store.get("nq2.voz", {}), voice = vozVoices().find(v => v.name === cfg.voice) || vozVoices()[0], rate = +cfg.rate || 1, parts = vozTrozos(text, desde);
  if (!parts.length) return vozStop();
  Object.assign(VOZ, { text, btn, rate, at: desde, t: 0, fin: desde });
  VOZ.us = parts.map(({ i, p }, n) => { const u = new SpeechSynthesisUtterance(p); let t0 = 0; if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "es-MX"; // VOZ.us las retiene: Chrome puede soltar una frase a medias y perder su aviso de fin
    u.rate = rate;
    u.onstart = () => { if (id !== VOZ.id) return; t0 = VOZ.t = performance.now(); VOZ.at = i; VOZ.fin = i + p.length; };
    u.onboundary = e => { if (id !== VOZ.id || !(e.charIndex > 0)) return; VOZ.at = i + e.charIndex; VOZ.t = performance.now(); };
    u.onend = () => { if (id !== VOZ.id) return; const seg = (performance.now() - t0) / 1000; if (t0 && p.length > 40 && seg > 1) VOZ.cps = Math.max(8, Math.min(25, p.length / seg / rate)); VOZ.at = i + p.length; VOZ.t = 0; if (n === parts.length - 1) vozStop(); };
    speechSynthesis.speak(u); return u; });
  if (btn) { btn.textContent = "■ Detener"; btn.closest(".vozbar")?.querySelectorAll("[data-voz-salto]").forEach(b => { b.disabled = false; }); }
}
// Botones de retroceder y avanzar. Con la voz solo valen mientras lee; con un audio, siempre.
const vozSaltos = off => `<span role="group" aria-label="Retroceder o avanzar" style="display:inline-flex;gap:6px;flex-wrap:wrap">${[-10, -5, 5, 10].map(n => `<button type="button" class="btn ghost" data-voz-salto="${n}" ${off ? "disabled" : ""} style="padding:6px 9px;white-space:nowrap" aria-label="${n < 0 ? "Retroceder" : "Avanzar"} ${Math.abs(n)} segundos">${n < 0 ? `« ${-n} s` : `${n} s »`}</button>`).join("")}</span>`;
// Barra de escucha. key identifica el texto guardado en VOZ_TEXT.
const VOZ_TEXT = {};
function vozBar(key, text) {
  VOZ_TEXT[key] = text;
  if (!vozCan()) return '<p class="dim">Este navegador no puede leer en voz alta. Prueba con Chrome o Edge.</p>';
  const cfg = store.get("nq2.voz", {}), vs = vozVoices(), st = 'style="background:var(--bg);border:1px solid var(--line);padding:6px 8px;max-width:230px"';
  return `<div class="row vozbar" style="margin-top:8px"><button type="button" class="btn" data-voz-play="${key}">▶ Escuchar</button>${vozSaltos(true)}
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
  const salto = e.target.closest("[data-voz-salto]");
  if (salto) { const a = salto.closest("article")?.querySelector("audio"), n = +salto.dataset.vozSalto; if (salto.closest(".vozbar")) vozSalto(n); else if (a) a.currentTime = Math.max(0, Math.min(Number.isFinite(a.duration) ? a.duration : Infinity, a.currentTime + n)); }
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
