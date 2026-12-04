/* ============ SESIÓN: versículo al entrar, runas y monitor de directos ============ */

// Versículos de la Reina-Valera 1909, edición de dominio público de eBible.org (spaRV1909).
const VERSOS = [
  ["Por nada estéis afanosos; sino sean notorias vuestras peticiones delante de Dios en toda oración y ruego, con hacimiento de gracias.", "Filipenses 4:6", "La ansiedad no mejora ninguna entrada. El plan ya está escrito: síguelo."],
  ["Porque no nos ha dado Dios el espíritu de temor, sino el de fortaleza, y de amor, y de templanza.", "2 Timoteo 1:7", "Templanza: el tamaño y el stop se deciden antes, no con miedo."],
  ["Los pensamientos del solícito ciertamente [van] á abundancia; mas todo presuroso, indefectiblemente á pobreza.", "Proverbios 21:5", "Preparar la sesión rinde; la prisa cuesta."],
  ["Mejor es el que tarde se aira que el fuerte; y el que se enseñorea de su espíritu, que el que toma una ciudad.", "Proverbios 16:32", "Dominarse tras una pérdida vale más que acertar una operación."],
  ["Así que, no os congojéis por el día de mañana; que el día de mañana traerá su fatiga: basta al día su afán.", "Mateo 6:34", "Una sesión a la vez. La de hoy no tiene que recuperar la de ayer."],
  ["No temas, que yo soy contigo; no desmayes, que yo soy tu Dios que te esfuerzo: siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.", "Isaías 41:10", "Una pérdida dentro del plan es parte del trabajo, no una amenaza."],
  ["Fíate de Jehová de todo tu corazón, y no estribes en tu prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.", "Proverbios 3:5-6", "Humildad ante el mercado: el stop existe porque puedes estar equivocado."],
  ["Mira que te mando que te esfuerces y seas valiente: no temas ni desmayes, porque Jehová tu Dios será contigo en donde quiera que fueres.", "Josué 1:9", "Valentía es ejecutar tu setup cuando aparece y quedarte quieto cuando no."],
  ["Mejor es el fin del negocio que su principio: mejor es el sufrido de espíritu que el altivo de espíritu.", "Eclesiastés 7:8", "La paciencia para esperar el nivel pesa más que la urgencia por entrar."],
  ["El hombre de verdad tendrá muchas bendiciones: mas el que se apresura á enriquecer, no será sin culpa.", "Proverbios 28:20", "Crecer despacio y con reglas; nada de recuperar a toda prisa."],
  ["En el día que temo, yo en ti confío.", "Salmos 56:3", "Si sientes miedo, reduce tamaño o no operes: también es una decisión."],
  ["Estad quietos, y conoced que yo soy Dios: ensalzado he de ser entre las gentes, ensalzado seré en la tierra.", "Salmos 46:10", "No hacer nada cuando no hay setup es operar bien."],
];
// Runas de abundancia que acompañan la marca. Son un adorno con significado tradicional, no una promesa.
const RUNAS = [["ᚠ", "Fehu", "abundancia y fruto del trabajo"], ["ᛃ", "Jera", "cosecha: lo sembrado con paciencia"], ["ᛋ", "Sowilo", "claridad y buen rumbo"], ["ᚹ", "Wunjo", "alegría y armonía"], ["ᛏ", "Tiwaz", "disciplina y justicia"]];
const runasHtml = () => `<span class="runas" aria-label="Runas de abundancia">${RUNAS.map(r => `<span title="${r[1]}: ${r[2]}" aria-hidden="true">${r[0]}</span>`).join("")}</span>`;
function versoShow() {
  if (document.getElementById("verso")) return;
  const v = VERSOS[Math.floor(Math.random() * VERSOS.length)], el = document.createElement("section");
  el.id = "verso"; el.className = "wrap";
  el.innerHTML = `<div class="verso"><div>${runasHtml()}<blockquote>«${v[0]}»</blockquote><p><b>${v[1]}</b> · <a href="https://ebible.org/Bible/details.php?id=spaRV1909" target="_blank" rel="noopener">Reina-Valera 1909</a></p><p class="dim">${v[2]}</p></div><button type="button" class="btn ghost" id="verso-x" aria-label="Cerrar el versículo">Empezar la sesión</button></div>`;
  document.querySelector("main").before(el);
  document.getElementById("verso-x").addEventListener("click", () => el.remove());
  window.addEventListener("hashchange", () => el.remove(), { once: true }); // se muestra al entrar, no en cada vista
}
versoShow();
document.querySelectorAll("footer .sig").forEach(s => s.insertAdjacentHTML("beforeend", runasHtml()));

// Directo que releva a uno que terminó: el mismo título si el canal lo relanzó; si no, uno del mismo tipo (gamma o heatmap). null si sigue en vivo o no hay relevo.
function monNext(id, prev, now) {
  const live = now.filter(v => v && v.live && /^[\w-]{11}$/.test(v.id)); if (live.some(v => v.id === id)) return null;
  const old = prev.find(v => v.id === id) || now.find(v => v && v.id === id), t = old ? old.t : "", isNq = x => /NQ|Nasdaq|NDX/i.test(x);
  const kind = /gex|gamma/i.test(t) ? /gex|gamma/i : /bookmap|heatmap/i.test(t) ? /bookmap|heatmap/i : null;
  const hit = (t && live.find(v => v.t === t)) || (kind && (live.find(v => kind.test(v.t) && isNq(v.t) === isNq(t)) || live.find(v => kind.test(v.t))));
  return hit ? hit.id : null;
}
// La lista de directos cambió: se repinta la tabla y, si un directo cargado terminó, su ventana pasa sola al que lo releva.
function monRefresh(prev) {
  const frames = [...document.querySelectorAll("#mon-frames iframe")], now = LIVE.videos || [];
  if (!frames.length) { const m = document.getElementById("mon"); if (m) { m.remove(); monitorInject(); } return; }
  const saved = store.get("nq2.mon", {}); let changed = 0;
  frames.forEach((f, i) => { const id = (f.src.match(/embed\/([\w-]{11})(?:\?|$)/) || [])[1], next = id && monNext(id, prev, now); if (!next) return;
    f.src = "https://www.youtube.com/embed/" + next + "?autoplay=1&mute=1"; saved[i ? "b" : "a"] = next; changed++; });
  if (!changed) return; store.set("nq2.mon", saved);
  const box = document.getElementById("mon-frames"); let note = document.getElementById("mon-note");
  if (!note) { note = document.createElement("div"); note.id = "mon-note"; note.className = "verdict go"; note.setAttribute("aria-live", "polite"); box.before(note); }
  note.textContent = "El directo anterior terminó: se cargó el nuevo automáticamente a las " + new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }) + ".";
}
// Monitor de directos (F5): hasta dos directos del canal incrustados, lado a lado, junto a las herramientas.
// Respaldo que no depende de la lista: la pestaña de directos del propio canal. (El reproductor «directo actual del canal» de YouTube se probó y no carga con este canal.)
const monChanBtn = '<a class="btn ghost" href="https://www.youtube.com/@ForexTrading-2023/streams" target="_blank" rel="noopener">Ver los directos en YouTube</a>';
function monitorHtml() {
  const live = (LIVE.videos || []).filter(v => /^[\w-]{11}$/.test(v.id) && v.live);
  if (!live.length) return `<p class="dim">No hay directos en vivo en la última consulta. Si el canal está emitiendo ahora y aún no aparece aquí, ábrelo en YouTube.</p><div class="row">${monChanBtn}</div><div id="mon-frames" class="mon"></div>`;
  const age = (Date.now() - Date.parse(LIVE.updatedAt || "")) / 60000, stale = !(age >= 0 && age < 120);
  const pickId = re => (live.find(v => re.test(v.t) && /NQ|Nasdaq|NDX/i.test(v.t)) || live.find(v => re.test(v.t)) || live[0]).id, saved = store.get("nq2.mon", {});
  const sel = (id, def) => `<label>${id === "a" ? "Ventana 1 · heatmap" : "Ventana 2 · gamma"}<select id="mon-${id}">${live.map(v => `<option value="${v.id}" ${v.id === (saved[id] || def) ? "selected" : ""}>${esc(v.t.slice(0, 70))}</option>`).join("")}</select></label>`;
  return `<form class="calc" onsubmit="return false">${sel("a", pickId(/bookmap|heatmap/i))}${sel("b", pickId(/gex|gamma/i))}<label>&nbsp;<button type="button" class="btn" id="mon-load">Cargar directos</button></label><label>&nbsp;${monChanBtn}</label></form>
  ${stale ? `<div class="verdict no">La lista de directos ${Number.isFinite(age) ? "se consultó hace " + (age >= 120 ? Math.round(age / 60) + " horas" : Math.round(age) + " minutos") : "no tiene fecha de consulta"}: alguno puede haber terminado. Si no carga, revisa el canal.</div>` : ""}
  <div id="mon-frames" class="mon"></div>
  <p class="dim">La lista se renueva cada 15 minutos durante la sesión, no al instante. Si un directo cambió y aún no aparece, ábrelo desde «Ver los directos en YouTube». Los directos son del canal Forex Trading y se ven con la sesión de YouTube de tu navegador. Si uno es solo para miembros y no carga aquí, ábrelo en YouTube con el enlace de la tabla de abajo. El directo llega con unos segundos de retraso: sirve para leer contexto, no para ejecutar al tick.</p>`;
}
function monitorInject() {
  const s = document.getElementById("streams"), app = document.getElementById("app");
  if (!s || !app.querySelector("#lv") || document.getElementById("mon")) return; // solo en la vista Directo
  const h1 = app.querySelector("h1"); if (!h1) return;
  const box = document.createElement("section"); box.id = "mon"; box.style.columnSpan = "all";
  box.innerHTML = `<h2>Monitor en vivo · heatmap y gamma</h2>${monitorHtml()}`;
  (h1.nextElementSibling || h1).after(box);
  const b = document.getElementById("mon-load"); if (!b) return;
  b.addEventListener("click", () => { const ids = [document.getElementById("mon-a").value, document.getElementById("mon-b").value].filter((x, i, a) => /^[\w-]{11}$/.test(x) && a.indexOf(x) === i);
    store.set("nq2.mon", { a: ids[0], b: ids[1] || ids[0] });
    document.getElementById("mon-frames").innerHTML = ids.map(id => `<iframe title="Directo de YouTube" src="https://www.youtube.com/embed/${id}?autoplay=1&mute=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`).join(""); });
}
new MutationObserver(monitorInject).observe(document.getElementById("app"), { childList: true });
