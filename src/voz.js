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
// Nombres de las voces en español de Windows, Edge, Chrome, macOS e iOS: el navegador no dice si son de hombre o de mujer.
const VOZ_H = "raul pablo jorge alvaro juan diego carlos enrique gerardo tomas gonzalo alonso eddy reed rocko grandpa".split(" ");
const VOZ_M = "sabina helena laura dalia elvira paulina monica angelica francisca isabela soledad marisol elena salome ximena google flo sandy shelley grandma".split(" ");
const VOZ_ROBOT = /eddy|reed|rocko|grandpa|flo|sandy|shelley|grandma/i; // las sintéticas de Apple, solo si no hay otras
function vozVoices() {
  if (!vozCan()) return [];
  const score = v => (/natural|neural|online|premium|enhanced|mejorada/i.test(v.name) ? 4 : 0) + (/es[-_](mx|us|419)/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0) - (VOZ_ROBOT.test(v.name) ? 9 : 0);
  return speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)).sort((a, b) => score(b) - score(a));
}
// Siempre cuatro: dos hombres y dos mujeres. Si el equipo no trae suficientes, se completan cambiando el tono de una que sí tenga, y el nombre lo dice.
function vozCuatro(vs = vozVoices()) {
  if (!vs.length) return [];
  const quien = (v, L) => vozNorm(v.name).split(/\s+/).find(w => L.includes(w)), out = [];
  for (const [id, L, tonos, tono] of [["h", VOZ_H, [0.75, 0.6], "más grave"], ["m", VOZ_M, [1.25, 1.45], "más aguda"]]) {
    const vistas = new Set(), mias = vs.filter(v => { const q = quien(v, L), k = q === "google" ? v.name : q; return q && !vistas.has(k) && vistas.add(k); }).slice(0, 2);
    for (let n = 0; n < 2; n++) {
      const v = mias[n] || mias[0] || vs[0], corto = quien(v, L), nombre = corto ? corto[0].toUpperCase() + corto.slice(1) : "";
      out.push({ id: id + (n + 1), v, pitch: mias[n] ? 1 : tonos[mias.length ? 0 : n], n: `${id === "h" ? "Hombre" : "Mujer"} ${n + 1}${nombre ? " · " + nombre : ""}${mias[n] ? "" : " (" + tono + ")"}` });
    }
  }
  return out;
}
// La elegida. Quien tenía guardado el nombre de una voz conserva esa, o una del mismo grupo si no está entre las cuatro.
function vozElegida(cuatro = vozCuatro()) {
  const c = String(store.get("nq2.voz", {}).voice || ""), hombre = vozNorm(c).split(/\s+/).some(w => VOZ_H.includes(w));
  return cuatro.find(o => o.id === c) || cuatro.find(o => o.v.name === c && o.pitch === 1) || cuatro.find(o => o.id === (hombre ? "h1" : "m1"));
}
const vozOpciones = () => { const q = vozCuatro(), e = vozElegida(q); return q.length ? q.map(o => `<option value="${o.id}" ${o === e ? "selected" : ""}>${esc(o.n)}</option>`).join("") : "<option value=\"\">Voz del sistema</option>"; };
// Reproductor de la lectura. La voz del navegador no sabe de segundos: at = carácter por el que va, t = cuándo se supo, fin = final de la frase, cps = caracteres por segundo a velocidad normal (se afina con cada frase leída).
const VOZ = { id: 0, key: "", text: "", on: false, at: 0, t: 0, fin: 0, cps: 14, mueve: false, reloj: 0 };
const vozCps = () => VOZ.cps * (+store.get("nq2.voz", {}).rate || 1);
const vozPos = () => VOZ.on && VOZ.t ? Math.min(VOZ.fin, VOZ.at + (performance.now() - VOZ.t) / 1000 * vozCps()) : VOZ.at;
const vozHora = c => { const s = Math.round(c / vozCps()); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
// Pinta botón, barra y tiempo. Mientras se arrastra (pos) la barra manda y solo cambia el tiempo.
function vozPinta(pos) {
  const b = document.querySelector(`[data-voz-bar="${VOZ.key}"]`); if (!b) return;
  b.querySelector("[data-voz-play]").textContent = VOZ.on ? "❚❚ Pausar" : "▶ Escuchar";
  if (VOZ.mueve && pos == null) return;
  const p = pos ?? vozPos(), i = b.querySelector("[data-voz-pos]"), h = vozHora(p) + " / " + vozHora(VOZ.text.length);
  if (pos == null) i.value = p;
  i.setAttribute("aria-valuetext", h); b.querySelector("[data-voz-hora]").textContent = h;
}
// Pausa: conserva el punto. vozFin: terminó, vuelve al principio.
function vozStop() { VOZ.at = vozPos(); VOZ.t = 0; VOZ.on = false; VOZ.id++; clearInterval(VOZ.reloj); if (vozCan()) speechSynthesis.cancel(); vozPinta(); }
function vozFin() { vozStop(); VOZ.at = 0; vozPinta(); }
// Frases cortas desde un punto del texto, con su posición: Chrome corta las locuciones largas.
function vozTrozos(text, desde = 0) {
  return [...text.slice(desde).matchAll(/[^.!?]+[.!?]*/g)].map(m => ({ i: desde + m.index + m[0].length - m[0].trimStart().length, p: m[0].trim() })).filter(x => x.p);
}
// Dónde reanudar: siempre al principio de una palabra. Al pasarse del final devuelve la longitud del texto.
function vozDestino(text, pos) { const x = Math.round(pos); return x <= 0 ? 0 : x >= text.length ? text.length : text.lastIndexOf(" ", x) + 1; }
function vozIr(pos) {
  const a = vozDestino(VOZ.text, pos);
  if (a >= VOZ.text.length) vozFin(); else if (VOZ.on) vozSay(a); else { VOZ.at = a; vozPinta(); }
}
const vozSalto = s => vozIr(vozPos() + s * vozCps());
function vozSay(desde = vozDestino(VOZ.text, VOZ.at)) {
  if (!vozCan()) return;
  const id = ++VOZ.id; speechSynthesis.cancel(); clearInterval(VOZ.reloj);
  const cfg = store.get("nq2.voz", {}), elegida = vozElegida(), voice = elegida?.v, rate = +cfg.rate || 1, parts = vozTrozos(VOZ.text, desde);
  if (!parts.length) return vozFin();
  Object.assign(VOZ, { on: true, at: desde, t: 0, fin: desde, reloj: setInterval(() => vozPinta(), 250) });
  VOZ.us = parts.map(({ i, p }, n) => { const u = new SpeechSynthesisUtterance(p); let t0 = 0; if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "es-MX"; // VOZ.us las retiene: Chrome puede soltar una frase a medias y perder su aviso de fin
    u.rate = rate; u.pitch = elegida?.pitch || 1;
    u.onstart = () => { if (id !== VOZ.id) return; t0 = VOZ.t = performance.now(); VOZ.at = i; VOZ.fin = i + p.length; };
    u.onboundary = e => { if (id !== VOZ.id || !(e.charIndex > 0)) return; VOZ.at = i + e.charIndex; VOZ.t = performance.now(); };
    u.onend = () => { if (id !== VOZ.id) return; const seg = (performance.now() - t0) / 1000; if (t0 && p.length > 40 && seg > 1) VOZ.cps = Math.max(8, Math.min(25, p.length / seg / rate)); VOZ.at = i + p.length; VOZ.t = 0; if (n === parts.length - 1) vozFin(); };
    u.onerror = () => { if (id === VOZ.id) vozStop(); };
    speechSynthesis.speak(u); return u; });
  vozPinta();
}
// Botones de retroceder y avanzar, para la lectura y para los podcasts.
const vozSaltos = () => `<span role="group" aria-label="Retroceder o avanzar" style="display:inline-flex;gap:6px;flex-wrap:wrap">${[-10, -5, 5, 10].map(n => `<button type="button" class="btn ghost" data-voz-salto="${n}" style="padding:6px 9px;white-space:nowrap" aria-label="${n < 0 ? "Retroceder" : "Avanzar"} ${Math.abs(n)} segundos">${n < 0 ? `« ${-n} s` : `${n} s »`}</button>`).join("")}</span>`;
// Reproductor de un texto. Si se vuelve a pintar el mismo, sigue donde iba.
function vozBar(key, text) {
  if (!vozCan()) return '<p class="dim">Este navegador no puede leer en voz alta. Prueba con Chrome o Edge.</p>';
  if (VOZ.key !== key || VOZ.text !== text) { vozStop(); Object.assign(VOZ, { key, text, at: 0 }); }
  const hora = vozHora(vozPos()) + " / " + vozHora(text.length);
  const cfg = store.get("nq2.voz", {}), vs = vozVoices(), st = 'style="background:var(--bg);border:1px solid var(--line);padding:6px 8px;max-width:230px"';
  return `<div class="row vozbar" data-voz-bar="${key}" style="margin-top:8px"><button type="button" class="btn" data-voz-play style="min-width:128px">${VOZ.on ? "❚❚ Pausar" : "▶ Escuchar"}</button>${vozSaltos()}
   <span style="display:flex;flex:1 0 100%;gap:10px;align-items:center;min-width:0"><input type="range" data-voz-pos min="0" max="${text.length}" step="any" value="${vozPos()}" aria-label="Punto de la lectura" aria-valuetext="${hora}" style="flex:1;min-width:0;height:32px;margin:0;padding:0;accent-color:var(--amber);cursor:pointer"><span class="dim" data-voz-hora style="white-space:nowrap">${hora}</span></span>
   <select data-voz-voice aria-label="Voz" ${st}>${vozOpciones()}</select>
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
  if (play) { if (VOZ.on) vozStop(); else vozSay(); }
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
  if (e.target.matches("[data-voz-pos]")) { VOZ.mueve = false; vozIr(+e.target.value); }
  if (e.target.matches("[data-voz-voice],[data-voz-rate]")) { const bar = e.target.closest(".vozbar"), leia = VOZ.on; vozStop(); store.set("nq2.voz", { voice: bar.querySelector("[data-voz-voice]").value, rate: +bar.querySelector("[data-voz-rate]").value }); if (leia) vozSay(); else vozPinta(); }
});
document.addEventListener("input", e => { if (e.target.matches("[data-voz-pos]")) { VOZ.mueve = true; vozPinta(+e.target.value); } });
// Soltar en el mismo punto no lanza «change»: la barra vuelve a seguir la lectura.
for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { if (VOZ.mueve) setTimeout(() => { VOZ.mueve = false; }, 300); });
window.addEventListener("hashchange", () => { vozStop(); if (vozRec) vozRec.stop(); });
if (vozCan()) speechSynthesis.addEventListener?.("voiceschanged", () => { // las voces llegan tarde en Chrome: se rellena el selector al llegar
  document.querySelectorAll("[data-voz-voice]").forEach(s => { if (vozVoices().length) { document.querySelectorAll("[data-voz-none]").forEach(n => n.remove()); s.innerHTML = vozOpciones(); } }); });

// En cada lección (F2): barra para escucharla, caja para explicarla y columna lateral en pantallas anchas.
function lessonExtras() {
  const art = document.querySelector("article.read"); if (!art || art.querySelector(".vozbar,.habla")) return;
  const L = ALL.find(x => x.id === cur.lesson) || ALL[0], h1 = art.querySelector("h1");
  const text = `${L.t}. En simple: ${vozPlain(L.s)} ${vozPlain(L.h)} Error típico: ${vozPlain(L.err)} ${MNEMO[L.id] ? "Para recordarlo: " + vozPlain(MNEMO[L.id]) : ""} Hazlo tú: ${vozPlain(L.haz)}`;
  h1.insertAdjacentHTML("afterend", vozBar("lesson", text));
  const h2 = [...art.querySelectorAll("h2")].find(h => /Examen de la lección/.test(h.textContent)); if (!h2) return;
  const aside = document.createElement("aside"); aside.className = "side";
  let n = h2; while (n) { const nx = n.nextSibling; aside.append(n); n = nx; }
  aside.insertAdjacentHTML("beforeend", hablaBox("lesson", `Sin mirar el texto: explica <b>${esc(L.t)}</b> como se lo contarías a alguien que empieza.`, L.s));
  art.append(aside);
}
