/* ============ HOY (F0): la lección diaria, corta y obligatoria ============
   Un concepto al día en orden, las preguntas de ese concepto y explicarlo en voz alta. La racha no se rompe por el fin de semana. */
const dyDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
// Racha después de completar el día `today`. Los sábados y domingos saltados no la rompen.
function streakAfter(prev, today) {
  if (!prev || !prev.last) return 1;
  if (prev.last === today) return prev.streak || 1;
  if (prev.last > today) return prev.streak || 1;
  for (let t = Date.parse(prev.last + "T12:00:00Z") + 86400000; t < Date.parse(today + "T12:00:00Z"); t += 86400000) { const w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6) return 1; }
  return (prev.streak || 0) + 1;
}
// La racha que se muestra hoy: sigue viva si el último día completado es hoy o el anterior día hábil.
function streakNow(d, today) { return !d || !d.last ? 0 : d.last === today ? d.streak : streakAfter(d, today) > 1 ? d.streak : 0; }
// Orden de los 44 identificadores antes de guardar la cola. Mantener fijo para migrar contadores antiguos.
const DY_LEGACY_ORDER = "futuro contrato ordenes datos esnq pisos amt vp acepta vwap rango incompleta regla footprint delta imbalance absorcion heatmap iceberg stoprun cinco bigtrades tick opciones griegas gex state leergex estrellas vanna dexvc vix iv miedo flow flujo7 darkpool framework clc playbook sltp riesgo condiciones mente".split(" ");

function dyReconcile(state, ids, saved = null, today = "") {
  const n = Number.isSafeInteger(state.n) && state.n > 0 ? state.n : 0;
  const valid = new Set(ids);
  if (state.v !== 3) {
    const position = n % DY_LEGACY_ORDER.length;
    const completed = DY_LEGACY_ORDER.slice(0, position);
    const pending = n ? DY_LEGACY_ORDER.slice(position).filter(id => valid.has(id)) : [...ids];
    const lastLesson = n ? DY_LEGACY_ORDER[(n - 1) % DY_LEGACY_ORDER.length] : null;
    // Si hay un borrador de hoy, su ID es más preciso que un contador sin catálogo.
    if (state.last !== today && saved?.day === today && saved.n === n && valid.has(saved.id)) {
      const index = completed.indexOf(saved.id);
      if (index !== -1) completed.splice(index, 1);
      const following = pending.filter(id => id !== saved.id);
      state = { ...state, n, v: 3, completed, pending: [saved.id, ...following], lastLesson };
    } else {
      state = { ...state, n, v: 3, completed, pending, lastLesson };
    }
  }
  const completed = [...new Set(state.completed || [])];
  const seen = new Set(completed);
  const pending = [];
  for (const id of [...(state.pending || []), ...ids]) {
    if (valid.has(id) && !seen.has(id)) { pending.push(id); seen.add(id); }
  }
  // Al cerrar una vuelta se reinicia con el catálogo actual.
  return pending.length ? { ...state, n, completed, pending } : { ...state, n, completed: [], pending: [...ids] };
}

function dyComplete(state, ids, id, day) {
  if (state.last >= day || !state.pending.includes(id)) return state;
  const streak = streakAfter(state, day);
  return dyReconcile({ ...state, n: state.n + 1, streak, best: Math.max(state.best || 0, streak),
    last: day, lastLesson: id, completed: [...state.completed, id], pending: state.pending.filter(x => x !== id),
    days: [...(state.days || []), day].slice(-60) }, ids);
}

// Orden real de la cola, el del catálogo: las que adelantaste por tu cuenta pasan al final, como repaso. Adelantar no suma día ni racha.
const dyCola = (d, hechas = store.get("nq.done", {})) => { const p = ALL.map(L => L.id).filter(id => d.pending.includes(id)); return [...p.filter(id => !hechas[id]), ...p.filter(id => hechas[id])]; };

function dyState() {
  const state = store.get("nq2.daily", { n: 0, streak: 0, best: 0, last: "", days: [] });
  const day = dyDay(), saved = store.get("nq2.dyprog", null);
  let next = dyReconcile(state, ALL.map(L => L.id), saved, day);
  // La lección del día se fija una vez: leerla o adelantar otra en F2 no la cambia a mitad del día.
  if (next.last !== day && !(next.hoy?.day === day && next.pending.includes(next.hoy.id))) next = { ...next, hoy: { day, id: saved?.day === day && next.pending.includes(saved.id) ? saved.id : dyCola(next)[0] } };
  if (JSON.stringify(state) !== JSON.stringify(next)) store.set("nq2.daily", next);
  return next;
}
const dyDone = () => dyState().last === dyDay();

const dySave = () => DY.repaso || store.set("nq2.dyprog", { v: 2, id: DY.L.id, day: DY.day, n: DY.n, qs: DY.qs, picked: DY.picked, heard: DY.heard });
/* Preguntas de la lección diaria: todas salen del tema de ESA lección, nunca del piso entero al azar.
   1) la idea y el error típico de la lección, contra los de otras lecciones del mismo piso;
   2) los generadores numéricos que practican ese tema (con números nuevos cada vez);
   3) las afirmaciones de verdadero o falso que comparten vocabulario con la lección. */
const DY_GEN = { negocio: ["propNeto"], contrato: ["pnl", "ticks", "symbol"], ordenes: ["aggressor"], datos: ["levelsData"],
  amt: ["state", "accept"], vp: ["poc"], acepta: ["accept", "state"], vwap: ["vwap", "band"],
  regla: ["effort"], footprint: ["imbalance", "delta"], delta: ["delta", "cvd"], imbalance: ["imbalance"], absorcion: ["effort", "wall"], heatmap: ["wall"], iceberg: ["hidden"], stoprun: ["stoprun", "sweep"], cinco: ["hidden", "stoprun"], bigtrades: ["sweep", "effort"], tick: ["tickRead"],
  griegas: ["greekHedge", "greekWhich"], gex: ["gamma", "netgex"], state: ["netgex", "node", "dex"], leergex: ["node", "midrange", "conv"], estrellas: ["node", "midrange"], vanna: ["vanna"], flow: ["dex"], dexvc: ["vanna", "dex", "charmFlow"], vix: ["vixDaily", "vixRegime"], iv: ["ivMove", "straddle"], miedo: ["fearGauge", "macroSurprise"], flujo7: ["flowSide", "flowFilter"], darkpool: ["conv"], rango: ["rangeBars"], fvg: ["fvgMitad"], modelo: ["fiboRet"],
  framework: ["playbook"], clc: ["playbook"], playbook: ["playbook"], cincoplanes: ["playbook"], sltp: ["sl", "rmult"], riesgo: ["size", "expect", "breakeven", "recover", "dayLimit"], condiciones: ["dayLimit"], mente: ["expect", "recover"] };
const dyPlain = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
// Primera frase de un texto (dos si la primera es muy corta), para usarla como opción de respuesta.
const dyLead = s => { const p = dyPlain(s).split(/(?<=[.!?])\s+/); return (p[0].length < 45 && p[1] ? p[0] + " " + p[1] : p[0]).slice(0, 240); };
function lessonQuiz(L, max = 8) {
  const mates = ALL.filter(x => x.lv === L.lv && x.id !== L.id), out = [], seen = new Set(), add = q => { const k = q && q.o.find(o => o.good).t; if (q && !seen.has(k) && out.length < max) { seen.add(k); out.push(q); } };
  const versus = (key, q, mine, others, e) => { const opts = others.filter(o => o.t && o.t !== mine).slice(0, 3); if (opts.length === 3 && mine) add({ key: L.lv + ".leccion", lv: L.lv, q, e, o: shuffle([{ t: mine, good: true }, ...opts]) }); };
  // 1) Idea central y error típico de esta lección frente a los de sus vecinas
  versus("idea", `¿Cuál de estas frases resume la lección <b>«${L.t}»</b>?`, dyLead(L.s), sample(mates, 6).map(x => ({ t: dyLead(x.s), why: `Eso es cierto, pero es la idea de otra lección: «${x.t}».` })), "En simple: " + dyPlain(L.s));
  versus("error", `En <b>«${L.t}»</b>, ¿cuál es el error típico?`, dyLead(L.err), sample(mates, 6).map(x => ({ t: dyLead(x.err), why: `Ese error es real, pero corresponde a «${x.t}».` })), "El error típico de esta lección: " + dyPlain(L.err));
  if (MNEMO[L.id]) versus("mnemo", `¿Qué regla para recordar pertenece a <b>«${L.t}»</b>?`, dyLead(MNEMO[L.id]), sample(mates.filter(x => MNEMO[x.id]), 6).map(x => ({ t: dyLead(MNEMO[x.id]), why: `Esa regla es de «${x.t}».` })), "Para recordarlo: " + dyPlain(MNEMO[L.id]));
  // 2) Práctica numérica del tema: cada generador ligado a la lección, con números nuevos cada vez
  const gens = (DY_GEN[L.id] || []).map(n => GEN[L.lv].find(g => g.name === n)).filter(Boolean);
  for (const g of shuffle(gens)) add(fromGen(g, L.lv));
  versus("haz", `¿Qué ejercicio propone <b>«${L.t}»</b> para practicar?`, dyLead(L.haz), sample(mates, 6).map(x => ({ t: dyLead(x.haz), why: `Ese ejercicio es de «${x.t}».` })), "Hazlo tú: " + dyPlain(L.haz));
  // Términos del glosario que esta lección usa: qué significa cada uno, contra definiciones de otros términos
  const body = " " + vozNorm(L.t + " " + L.s + " " + L.h + " " + L.err) + " ", inLead = " " + vozNorm(L.t + " " + L.s) + " ", terms = shuffle(GLOSS.filter(g => g[0].split(/\s*\/\s*/).some(w => vozNorm(w).trim().length >= 3 && body.includes(" " + vozNorm(w).trim() + " "))));
  // primero los términos que están en el título o en la idea; de los que solo se mencionan de pasada, uno como mucho
  const lead = terms.filter(g => g[0].split(/\s*\/\s*/).some(w => inLead.includes(" " + vozNorm(w).trim() + " "))), aside = terms.filter(g => !lead.includes(g));
  const usados = max > 8 ? [...lead.slice(0, 6), ...aside.slice(0, 4)] : [...lead.slice(0, 3), ...aside.slice(0, lead.length ? 0 : 1)];
  for (const g of usados) add({ key: L.lv + ".leccion", lv: L.lv, q: `En <b>«${L.t}»</b> aparece el término <b>${g[0]}</b>. ¿Qué significa?`, e: `${g[0]}: ${g[1]}`,
    o: shuffle([{ t: g[1], good: true }, ...sample(GLOSS.filter(x => glTipo(x[0]) !== glTipo(g[0]) && !x[1].startsWith("Lo mismo que")), 3).map(x => ({ t: x[1], why: `Esa es la definición de «${x[0]}».` }))]) });
  // En el examen, también al revés: de la definición al término (si la definición no lo delata)
  if (max > 8) for (const g of usados) if (!g[0].split(/\s*\/\s*/).some(w => vozNorm(g[1]).includes(vozNorm(w).trim())) && !g[1].startsWith("Lo mismo que")) add({ key: L.lv + ".leccion", lv: L.lv, q: `¿Qué término de <b>«${L.t}»</b> significa esto? «${g[1]}»`, e: `${g[0]}: ${g[1]}`,
    o: shuffle([{ t: g[0], good: true }, ...sample(GLOSS.filter(x => glTipo(x[0]) !== glTipo(g[0]) && !x[1].startsWith("Lo mismo que")), 3).map(x => ({ t: x[0], why: `${x[0]} significa: ${x[1]}` }))]) });
  // 2) Práctica numérica del tema: cada generador ligado a la lección, hasta dos veces con números distintos
  for (const g of shuffle(gens)) add(fromGen(g, L.lv)); // segunda vuelta con otros números
  // 3) Afirmaciones que hablan de lo mismo: comparten al menos dos raíces de palabra con la lección
  const GENERIC = new Set("merca preci orden nivel opera trade contr compr vende venta sesio leer todo cinco cuatr dato mapa regla setup clasi fondo minut punto donde poner cuand proce compl plan".split(" "));
  const tRoots = new Set(vozNorm(L.t).split(/\s+/).filter(w => w.length >= 3 && !VOZ_STOP.has(w)).map(w => w.slice(0, 5)).filter(r => !GENERIC.has(r)));
  const roots = new Set(vozKeys(L.t + " " + dyPlain(L.s) + " " + dyPlain(L.err), 60).map(w => w.slice(0, 5)));
  const rel = t => { const w = new Set(vozNorm(t).split(/\s+/).filter(x => x.length >= 3).map(x => x.slice(0, 5))); return [...w].some(r => tRoots.has(r)) ? [...w].filter(r => roots.has(r) || tRoots.has(r)).length : 0; };
  const P = FACTS[L.lv], V = shuffle(P.V.filter(t => rel(t) >= 2)), F = shuffle(P.F.filter(f => rel(f[0]) >= 2));
  for (let k = 0; k < 4 && out.length < max; k++) {
    if (k % 2 === 0 && F[k / 2] && V.length >= 3) { const f = F[k / 2]; add({ key: L.lv + ".facts", lv: L.lv, q: `Sobre <b>«${L.t}»</b>: tres de estas afirmaciones son correctas. ¿Cuál es la <b>FALSA</b>?`, e: "Corrección: " + f[1], o: shuffle([{ t: f[0], good: true }, ...sample(V, 3).map(t => ({ t, why: "Esta es correcta. La falsa era otra." }))]) }); }
    else if (k % 2 === 1 && V[(k - 1) / 2] && F.length >= 3) { const v = V[(k - 1) / 2]; add({ key: L.lv + ".facts", lv: L.lv, q: `Sobre <b>«${L.t}»</b>: solo una de estas afirmaciones es <b>correcta</b>. ¿Cuál?`, e: "La correcta: " + v, o: shuffle([{ t: v, good: true }, ...sample(F, 3).map(f => ({ t: f[0], why: f[1] }))]) }); }
  }
  return out;
}
// Examen de la lección (HOY y Lecciones): hasta 8 preguntas distintas en cada intento. Se aprueba con 80%, como los demás exámenes.
const lessonExam = L => shuffle(lessonQuiz(L, 30)).slice(0, 8), examMin = n => Math.ceil(0.8 * n);
const dyAprobada = () => DY.qs.filter((q, i) => DY.picked[i] != null && q.o[DY.picked[i]].good).length >= examMin(DY.qs.length);
// Diapositivas de la lección: 0 = concepto, 1..N = preguntas, N+1 = dilo en voz alta. Devuelve hasta cuál se puede avanzar.
function dyReach(heard, picked) { if (!heard) return 0; const i = picked.findIndex(x => x == null); return i < 0 ? picked.length + 1 : i + 1; }
let DY = null; // sesión en curso: { day, L, qs, picked[], heard, spoke }
function hoy() {
  const d = dyState(), day = dyDay(), done = d.last === day;
  const n = Math.max(0, d.n - (done ? 1 : 0));
  const L = ALL.find(x => x.id === (done ? d.lastLesson : d.hoy.id)) || ALL.find(x => x.id === d.pending[0]);
  if (!L) return;
  if (!DY || DY.day !== day || DY.n !== n || DY.L.id !== L.id) {
    const saved = store.get("nq2.dyprog", null), ok = saved && saved.day === day && saved.n === n && saved.id === L.id && saved.v === 2 && Array.isArray(saved.qs) && saved.qs.length >= 2 && Array.isArray(saved.picked) && saved.picked.length === saved.qs.length && !done;
    const qs = ok ? saved.qs : lessonExam(L);
    DY = { day, n, L, qs, picked: ok ? saved.picked : qs.map(() => null), heard: ok ? !!saved.heard : done, spoke: done, cumplida: done, repaso: done };
  }
  const answered = DY.picked.filter(x => x != null).length, okQ = DY.qs.filter((q, i) => DY.picked[i] != null && q.o[DY.picked[i]].good).length;
  const step = !DY.heard ? 1 : answered < DY.qs.length ? 2 : !DY.spoke ? 3 : 4, racha = streakNow(d, day);
  const week = [...Array(7)].map((_, i) => { const t = new Date(Date.parse(day + "T12:00:00Z") - (6 - i) * 86400000), k = t.toISOString().slice(0, 10); return `<div style="text-align:center;border:1px solid var(--line);padding:6px 0;background:var(--panel)"><small class="dim">${"DLMXJVS"[t.getUTCDay()]}</small><br><b class="${(d.days || []).includes(k) ? "up" : "dim"}">${(d.days || []).includes(k) ? "■" : "□"}</b></div>`; }).join("");
  const text = `${L.t}. ${vozPlain(L.s)} ${MNEMO[L.id] ? "Para recordarlo: " + vozPlain(MNEMO[L.id]) : ""} Error típico: ${vozPlain(L.err)}`;
  const N = DY.qs.length, reach = dyReach(DY.heard, DY.picked); if (DY.sl == null || DY.sl > reach) DY.sl = reach; const sl = DY.sl, qi = sl - 1;
  const dots = [...Array(N + 2)].map((_, i) => `<button type="button" data-dysl="${i}" ${i > reach ? "disabled" : ""} class="${i === sl ? "on" : i < reach || (i === N + 1 && DY.spoke) ? "ok" : ""}" aria-label="Diapositiva ${i + 1} de ${N + 2}" ${i === sl ? 'aria-current="step"' : ""}></button>`).join("");
  const navRow = `<div class="dynav"><button class="btn ghost" data-dysl="${sl - 1}" ${sl === 0 ? "disabled" : ""}>← Anterior</button><span class="dim">${sl + 1} / ${N + 2}</span>${sl === 0 && !DY.heard ? '<button class="btn" data-dy="heard">Entendido, a las preguntas →</button>' : sl <= N ? `<button class="btn" data-dysl="${sl + 1}" ${sl + 1 > reach ? "disabled" : ""}>Siguiente →</button>` : "<span></span>"}</div>`;
  const cola = dyCola(d).filter(id => done || id !== L.id), sig = ALL.find(x => x.id === cola[0]);
  // Ya cumplida al abrir: se dice claro. Antes volvía a la pregunta 1 en blanco y parecía sin hacer.
  const paso = DY.cumplida ? `<div class="verdict go"><b>✓ Lección de hoy cumplida: «${esc(L.t)}».</b><br>Racha: ${racha} día${racha === 1 ? "" : "s"}. Mañana toca: ${esc(sig?.t || "")}.</div>
  <p class="dim">Ya cuenta en tu avance y en tu racha. Repasarla no cambia nada. Si adelantas lecciones no cuentan para el día siguiente: mañana te tocará la primera que no hayas hecho.</p>
  <div class="row"><button type="button" class="btn" data-go="diario">Ir a la checklist de la sesión</button>${sig ? `<button type="button" class="btn ghost" data-lesson="${sig.id}">Adelantar la siguiente lección</button>` : ""}<button type="button" class="btn ghost" data-dy="repaso">Repasar esta lección</button></div>` : `
  <p class="dim">Cinco minutos al día: un concepto, su examen (apruebas con 80%) y explicarlo en voz alta. Es lo primero que se hace antes de abrir el gráfico.</p>
  ${done && step !== 4 ? `<div class="verdict go"><b>Lección de hoy completada.</b> Mañana toca: ${esc(sig?.t || "")}. Estas preguntas son repaso: no cambian tu racha.</div>` : ""}
  <div class="dydots" role="group" aria-label="Avance de la lección">${dots}</div>
  ${sl === 0 ? `<h2>1 · Escucha o lee el concepto</h2>
  <span class="tag">${lvName(L.lv)}</span><h3 style="margin:8px 0 0;color:var(--amber);font-size:17px">${L.t}</h3>
  <div class="simple"><b>EN SIMPLE</b><p>${L.s}</p></div>${MNEMO[L.id] ? `<div class="simple mn"><b>PARA RECORDARLO</b><p>${MNEMO[L.id]}</p></div>` : ""}<div class="simple warn"><b>ERROR TÍPICO</b><p>${L.err}</p></div>
  ${vozBar("hoy", text)}
  <div class="row"><button class="btn ghost" data-dy="full">Ver la lección completa</button></div>` : ""}
  ${sl >= 1 && sl <= N ? `<h2>2 · Examen · pregunta ${sl} de ${N} · ${esc(L.t)}</h2><div data-dyq="${qi}">${qHtml(DY.qs[qi], DY.picked[qi], "dyo")}</div>` : ""}
  ${sl === N + 1 && !done && !dyAprobada() ? `<h2>Aún no: ${okQ}/${N}</h2><div class="verdict no">Para completar la lección necesitas ${examMin(N)} aciertos. Repasa el concepto y haz otro examen: las preguntas cambian.</div><div class="row"><button type="button" class="btn" data-dy="otro">Hacer otro examen</button><button type="button" class="btn ghost" data-dysl="0">Repasar el concepto</button></div>` : sl === N + 1 ? `<h2>3 · Dilo en voz alta</h2>${hablaBox("hoy", `Explica <b>${esc(L.t)}</b> como se lo contarías a alguien que empieza. Sin leer.`, L.s)}${done ? '<p class="dim">Explicarla es lo que más ayuda a recordarla. Es opcional: tu avance y tu racha ya están guardados.</p>' : '<div class="row"><button type="button" class="btn" data-dy="fin">Práctica completa</button></div>'}${step === 4 ? `<div class="verdict go" style="margin-top:14px"><b>Lección de hoy completada.</b> ${okQ}/${N} en las preguntas. Racha: ${racha} día${racha === 1 ? "" : "s"}. Mañana toca: ${esc(sig?.t || "")}.<div data-dy-guardado role="status"></div></div><div class="row"><button class="btn" data-go="diario">Ir a la checklist de la sesión</button><button class="btn ghost" data-quiz="mix">Práctica extra · 5 preguntas</button></div>` : ""}` : ""}
  ${navRow}`;
  $("#app").innerHTML = `${sinBanner()}<div class="hoy"><section><h1>Lección de hoy</h1>
  ${paso}</section>
  <section><h2 style="margin-top:0">Tu racha</h2><div class="out" style="margin-top:0"><div><small>Racha</small><b class="${racha ? "am" : ""}">${racha} día${racha === 1 ? "" : "s"}</b></div><div><small>Mejor racha</small><b>${d.best || 0}</b></div><div><small>Lecciones diarias hechas</small><b>${d.n}</b></div><div><small>Hoy</small><b class="${done ? "up" : "down"}" style="font-size:14px">${done ? "Completada" : "Pendiente"}</b></div></div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px" aria-label="Últimos siete días">${week}</div>
  <h2>La lección en ${N + 2} pasos</h2><div class="out" style="margin-top:0"><div><small>1 · Concepto</small><b class="${DY.heard ? "up" : ""}" style="font-size:14px">${DY.heard ? "✓ Hecho" : "Pendiente"}</b></div><div><small>2 · Examen de «${esc(L.t)}»</small><b class="${DY.cumplida ? "up" : ""}" style="font-size:14px">${DY.cumplida ? "✓ Hecho" : `${answered}/${N} · ${okQ} bien`}</b></div><div><small>3 · En voz alta</small><b style="font-size:14px">Opcional</b></div></div>
  ${(n => n ? `<h2>Repaso de hoy</h2><div class="verdict no" style="margin-top:0"><b>${n} tema${n === 1 ? "" : "s"} que fallaste toca${n === 1 ? "" : "n"} hoy.</b> Preguntas nuevas de cada uno; si aciertas, se alejan.</div><div class="row"><button class="btn" data-quiz="repaso">Repasar ahora</button></div>` : "")(srsDue(srs, day).length)}
  <h2>Lo que viene</h2><ol class="dynext">${cola.slice(0, 6).map((id, i) => { const x = ALL.find(y => y.id === id); return x ? `<li><small>${i ? "+" + (i + 1) + " días" : "Mañana"}</small><span>${esc(x.t)} <span class="tag">${lvName(x.lv).split(" ·")[0]}</span></span></li>` : ""; }).join("")}</ol>
  </section></div>`;
}
document.addEventListener("click", e => {
  if (!DY || !document.querySelector(".hoy")) return;
  const b = e.target.closest("[data-dy]"), o = e.target.closest("[data-dyo]"), s = e.target.closest("[data-dysl]");
  if (s && !s.disabled) { DY.sl = Math.max(0, Math.min(+s.dataset.dysl, dyReach(DY.heard, DY.picked))); vozStop(); hoy(); const h = document.querySelector(".hoy h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ block: "nearest" }); } }
  if (b && b.dataset.dy === "heard") { DY.heard = true; DY.sl = 1; dySave(); vozStop(); hoy(); }
  if (b && b.dataset.dy === "fin") dyFin();
  if (b && b.dataset.dy === "otro") { DY.qs = lessonExam(DY.L); DY.picked = DY.qs.map(() => null); DY.sl = 1; dySave(); hoy(); }
  if (b && b.dataset.dy === "repaso") { DY.cumplida = false; DY.sl = 0; hoy(); }
  if (b && b.dataset.dy === "full") { cur.lesson = DY.L.id; go("lecciones"); }
  if (o) { const i = +o.closest("[data-dyq]").dataset.dyq; if (DY.picked[i] != null) return; DY.picked[i] = +o.dataset.dyo; dySave(); record(DY.qs[i], DY.qs[i].o[DY.picked[i]].good); hoy(); dyFin(); }
});
// Cierra la lección del día: avance y racha quedan en este navegador y, con código, también en el perfil en ese momento.
function dyFin() {
  if (!DY || DY.spoke || dyReach(DY.heard, DY.picked) <= DY.qs.length) return; // antes hay que terminar el concepto y el examen
  if (!dyAprobada()) return; // contestar no basta: hay que aprobar
  const d = dyState(), day = dyDay();
  if (DY.day !== day) { hoy(); return; }
  const completed = dyComplete(d, ALL.map(L => L.id), DY.L.id, day);
  if (completed === d) return;
  store.set("nq2.daily", completed); DY.spoke = true;
  // Se conserva lo que el usuario dijo y el veredicto al volver a pintar la pantalla.
  const caja = () => document.querySelector('[data-habla="hoy"]'), dicho = caja()?.querySelector("[data-habla-text]").value || "", out = caja()?.querySelector("[data-habla-out]").innerHTML || "";
  hoy(); if (caja()) { caja().querySelector("[data-habla-text]").value = dicho; caja().querySelector("[data-habla-out]").innerHTML = out; }
  nav(); dyGuardar(); document.querySelector("[data-dy-guardado]")?.scrollIntoView({ block: "center" });
}
// Examen aprobado en Lecciones: si es la de hoy, cierra también el día y la racha. Devuelve si lo cerró.
const dyEsHoy = id => { const d = dyState(); return d.last !== dyDay() && d.hoy?.id === id; };
function dyCompletar(id) {
  if (!dyEsHoy(id)) return false;
  store.set("nq2.daily", dyComplete(dyState(), ALL.map(L => L.id), id, dyDay())); DY = null; return true;
}
async function dyGuardar() {
  const di = t => { const el = document.querySelector("[data-dy-guardado]"); if (el) el.textContent = t; };
  if (!syncState().code) return di("Guardado en este navegador ✓. Con un código tuyo lo tendrás en cualquier equipo.");
  di("Guardando en tu perfil…");
  try { await syncPush(); di("Guardado en tu perfil ✓"); saveStatus(syncPerfil() + " · guardado ✓"); } catch (e) { di("Guardado en este navegador ✓. Se subirá a tu perfil cuando haya conexión."); }
}
document.addEventListener("habla", e => { if (e.detail.key === "hoy" && e.detail.ok) dyFin(); });

/* Más variedad para el examen del piso 4 (riesgo): tres generadores con números distintos cada vez. */
GEN.n4.push(function breakeven() {
  const R = pick([1.5, 2, 2.5, 3, 4]), be = 100 / (1 + R), f = x => x.toFixed(1) + "%";
  return { q: `Tu objetivo paga ${R}R y tu stop cuesta 1R. Sin contar comisiones, ¿qué porcentaje mínimo de aciertos necesitas para no perder dinero?`, good: f(be),
    bad: [{ t: f(100 / R), why: "Eso es 1 ÷ R. Falta sumar lo que arriesgas: 1 ÷ (1 + R)." }, { t: f(100 * R / (1 + R)), why: "Ese es el porcentaje que puedes fallar, no el que debes acertar." },
      { t: f(50), why: "El 50% solo es el punto de equilibrio cuando ganas lo mismo que arriesgas (1R)." }, { t: f(be + 10), why: "No existe un margen fijo de diez puntos: el equilibrio sale de 1 ÷ (1 + R)." }, { t: f(be / 2), why: "Con la mitad de ese acierto las pérdidas superan a las ganancias." }],
    e: `1 ÷ (1 + ${R}) = ${f(be)}. Por encima de eso el sistema gana; por debajo, pierde.` };
}, function recover() {
  const L = pick([10, 20, 25, 30, 40, 50]), need = 100 * L / (100 - L), f = x => x.toFixed(1) + "%";
  return { q: `Tu cuenta cae un ${L}%. ¿Cuánto tiene que subir desde ahí para volver al punto de partida?`, good: f(need),
    bad: [{ t: f(L), why: "Subes sobre una base más pequeña: el mismo porcentaje no alcanza." }, { t: f(L / 2), why: "Recuperar siempre exige más porcentaje que el que se perdió, no menos." },
      { t: f(L * 1.1), why: "No es «un poco más»: la cuenta sale de pérdida ÷ lo que queda." }, { t: f(need * 2), why: "Es demasiado: basta con pérdida ÷ lo que queda." }],
    e: `Te quedan ${100 - L} de cada 100. Para volver a 100 necesitas ${L} ÷ ${100 - L} = ${f(need)}.` };
}, function dayLimit() {
  const risk = pick([50, 75, 100, 150]), lim = pick([200, 300, 400, 500]), n = Math.floor(lim / risk);
  return { q: `Arriesgas $${risk} por operación y tu pérdida máxima del día es $${lim}. ¿Cuántas pérdidas completas seguidas caben antes de tener que parar?`, good: `${n}`,
    bad: [{ t: `${n + 1}`, why: "La siguiente pérdida ya te dejaría por encima de tu límite." }, { t: `${n + 2}`, why: "Con esas pérdidas habrías superado tu límite diario." }, { t: `${n * 2}`, why: "Eso duplica lo que tu límite permite." },
      { t: "Las que hagan falta hasta recuperar", why: "El límite se fija antes de abrir y se respeta: seguir para recuperar es el patrón de venganza." }],
    e: `$${lim} ÷ $${risk} = ${(lim / risk).toFixed(2)}: caben ${n} pérdidas completas.` };
});
