/* ============ HOY (F0): la lección diaria, corta y obligatoria ============
   Un concepto al día en orden, tres preguntas y explicarlo en voz alta. La racha no se rompe por el fin de semana. */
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
const dyState = () => store.get("nq2.daily", { n: 0, streak: 0, best: 0, last: "", days: [] });
const dyDone = () => dyState().last === dyDay();

const dySave = () => store.set("nq2.dyprog", { day: DY.day, n: DY.n, qs: DY.qs, picked: DY.picked, heard: DY.heard });
let DY = null; // sesión en curso: { day, L, qs, picked[], heard, spoke }
function hoy() {
  const d = dyState(), day = dyDay(), done = d.last === day;
  if (!DY || DY.day !== day || DY.n !== d.n - (done ? 1 : 0)) {
    const n = d.n - (done ? 1 : 0), L = ALL[((n % ALL.length) + ALL.length) % ALL.length], prev = ALL[(((n - 1) % ALL.length) + ALL.length) % ALL.length];
    const saved = store.get("nq2.dyprog", null), ok = saved && saved.day === day && saved.n === n && Array.isArray(saved.qs) && saved.qs.length === 3 && !done;
    DY = { day, n, L, qs: ok ? saved.qs : buildExam([...new Set([L.lv, prev.lv])], 3, miss), picked: ok ? saved.picked : [null, null, null], heard: ok ? !!saved.heard : done, spoke: done };
  }
  const L = DY.L, answered = DY.picked.filter(x => x != null).length, okQ = DY.qs.filter((q, i) => DY.picked[i] != null && q.o[DY.picked[i]].good).length;
  const step = !DY.heard ? 1 : answered < 3 ? 2 : !DY.spoke ? 3 : 4, racha = streakNow(d, day);
  const week = [...Array(7)].map((_, i) => { const t = new Date(Date.parse(day + "T12:00:00Z") - (6 - i) * 86400000), k = t.toISOString().slice(0, 10); return `<div style="text-align:center;border:1px solid var(--line);padding:6px 0;background:var(--panel)"><small class="dim">${"DLMXJVS"[t.getUTCDay()]}</small><br><b class="${(d.days || []).includes(k) ? "up" : "dim"}">${(d.days || []).includes(k) ? "■" : "□"}</b></div>`; }).join("");
  const text = `${L.t}. ${vozPlain(L.s)} ${MNEMO[L.id] ? "Para recordarlo: " + vozPlain(MNEMO[L.id]) : ""} Error típico: ${vozPlain(L.err)}`;
  const head = (n, t) => `<h2>${step > n ? '<span class="up">✓</span> ' : ""}${n} · ${t}</h2>`;
  $("#app").innerHTML = `<div class="hoy"><section><h1>Lección de hoy</h1>
  <p class="dim">Cinco minutos al día: un concepto, tres preguntas y explicarlo en voz alta. Es lo primero que se hace antes de abrir el gráfico.</p>
  ${head(1, "Escucha o lee el concepto")}
  <span class="tag">${lvName(L.lv)}</span><h3 style="margin:8px 0 0;color:var(--amber);font-size:17px">${L.t}</h3>
  <div class="simple"><b>EN SIMPLE</b><p>${L.s}</p></div>${MNEMO[L.id] ? `<div class="simple mn"><b>PARA RECORDARLO</b><p>${MNEMO[L.id]}</p></div>` : ""}<div class="simple warn"><b>ERROR TÍPICO</b><p>${L.err}</p></div>
  ${vozBar("hoy", text)}
  <div class="row">${step === 1 ? '<button class="btn" data-dy="heard">Entendido, a las preguntas →</button>' : ""}<button class="btn ghost" data-dy="full">Ver la lección completa</button></div></section>
  <section><h2 style="margin-top:0">Tu racha</h2><div class="out" style="margin-top:0"><div><small>Racha</small><b class="${racha ? "am" : ""}">${racha} día${racha === 1 ? "" : "s"}</b></div><div><small>Mejor racha</small><b>${d.best || 0}</b></div><div><small>Lecciones diarias hechas</small><b>${d.n}</b></div><div><small>Hoy</small><b class="${done ? "up" : "down"}" style="font-size:14px">${done ? "Completada" : "Pendiente"}</b></div></div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px" aria-label="Últimos siete días">${week}</div>
  ${step === 1 ? '<h2>2 · Tres preguntas</h2><p class="dim">Se abren cuando pulses «Entendido». Si fallas, te explican por qué.</p><h2>3 · Dilo en voz alta</h2><p class="dim">Explicas el concepto con el micrófono o por escrito, y se compara con la respuesta de referencia.</p>' : ""}
  ${step >= 2 ? `${head(2, "Tres preguntas")}${DY.qs.map((q, i) => (i === 0 || DY.picked[i - 1] != null) ? `<div data-dyq="${i}">${qHtml(q, DY.picked[i], "dyo")}</div>` : "").join("")}` : ""}
  ${step >= 3 ? `${head(3, "Dilo en voz alta")}${hablaBox("hoy", `Explica <b>${esc(L.t)}</b> como se lo contarías a alguien que empieza. Sin leer.`, L.s)}${done ? "" : '<p class="dim">Cuenta como hecho cuando tu explicación pasa la comprobación. Si no tienes micrófono, escríbela.</p>'}` : ""}
  ${step === 4 ? `<div class="verdict go" style="margin-top:14px"><b>Lección de hoy completada.</b> ${okQ}/3 en las preguntas. Mañana toca: ${esc(ALL[(DY.n + 1) % ALL.length].t)}.</div><div class="row"><button class="btn" data-go="diario">Ir a la checklist de la sesión</button><button class="btn ghost" data-quiz="mix">Práctica extra · 5 preguntas</button></div>` : ""}</section></div>`;
}
document.addEventListener("click", e => {
  if (!DY || !document.querySelector(".hoy")) return;
  const b = e.target.closest("[data-dy]"), o = e.target.closest("[data-dyo]");
  if (b && b.dataset.dy === "heard") { DY.heard = true; dySave(); vozStop(); hoy(); }
  if (b && b.dataset.dy === "full") { cur.lesson = DY.L.id; go("lecciones"); }
  if (o) { const i = +o.closest("[data-dyq]").dataset.dyq; if (DY.picked[i] != null) return; DY.picked[i] = +o.dataset.dyo; dySave(); record(DY.qs[i], DY.qs[i].o[DY.picked[i]].good); hoy(); }
});
document.addEventListener("habla", e => {
  if (e.detail.key !== "hoy" || !DY || DY.spoke || !e.detail.ok) return;
  const d = dyState(), day = dyDay(); DY.spoke = true;
  if (d.last !== day) { const streak = streakAfter(d, day); store.set("nq2.daily", { n: d.n + 1, streak, best: Math.max(d.best || 0, streak), last: day, days: [...(d.days || []), day].slice(-60) }); }
  // Se conserva lo que el usuario dijo y el veredicto: solo se añade el cierre debajo.
  const out = document.querySelector('[data-habla="hoy"]'); if (out) out.insertAdjacentHTML("afterend", `<div class="verdict go" style="margin-top:14px"><b>Lección de hoy completada.</b> Racha: ${streakNow(dyState(), day)} día(s).</div><div class="row"><button class="btn" data-go="diario">Ir a la checklist de la sesión</button></div>`);
  nav();
});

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
