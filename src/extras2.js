/* ============ GRIEGAS, TICK Y CONDICIONES EN TIEMPO REAL ============ */

/* ---- Griegas con Black-Scholes (tipos y dividendos en cero: basta para estudiar cómo se mueven) ---- */
const _phi = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
const _N = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), p = _phi(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x >= 0 ? 1 - p : p; };
function greeks(S, K, days, ivPct, type) {
  const T = Math.max(days, 0.02) / 365, s = ivPct / 100, q = s * Math.sqrt(T), d1 = (Math.log(S / K) + 0.5 * s * s * T) / q, d2 = d1 - q;
  return { delta: type === "put" ? _N(d1) - 1 : _N(d1), gamma: _phi(d1) / (S * q), theta: -S * _phi(d1) * s / (2 * Math.sqrt(T)) / 365,
    vega: S * _phi(d1) * Math.sqrt(T) / 100, vanna: -_phi(d1) * d2 / s / 100, charm: _phi(d1) * d2 / (2 * T) / 365 };
}
console.assert((g => Math.abs(g.delta - 0.5398) < 1e-3 && Math.abs(g.gamma - 0.019848) < 1e-4)(greeks(100, 100, 365, 20, "call")), "greeks self-check");
// Prima con el mismo modelo, y volatilidad implícita por bisección: la prima siempre sube con la volatilidad. Sin solución devuelve null.
function optPrice(S, K, days, ivPct, type) { const T = Math.max(days, 0.02) / 365, q = ivPct / 100 * Math.sqrt(T), d1 = (Math.log(S / K) + q * q / 2) / q, c = S * _N(d1) - K * _N(d1 - q); return type === "put" ? c - S + K : c; }
function impliedVol(price, S, K, days, type) {
  if (![price, S, K, days].every(x => Number.isFinite(x) && x > 0)) return null;
  let lo = 0.5, hi = 500; if (price < optPrice(S, K, days, lo, type) || price > optPrice(S, K, days, hi, type)) return null;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (optPrice(S, K, days, m, type) < price) lo = m; else hi = m; } return (lo + hi) / 2;
}

addLesson("n3", "opciones", {id:"griegas", t:"Las griegas a fondo", s:"Las griegas son los mandos de una opción. Cada una dice cuánto cambia algo cuando se mueve una sola cosa: el precio, el tiempo o el miedo. Te importan porque cambian cuánto tiene que cubrirse el dealer, y esa cobertura se hace con futuros.",
h:`<div class="tw"><table><tr><th>Griega</th><th>Mide</th><th>En simple</th><th>Por qué le importa a un operador de NQ</th></tr>
<tr><td><b>Delta</b></td><td>Cambio de la opción por 1 punto del subyacente</td><td>El «acelerador». Una call con delta 0.40 se mueve como 40 acciones de cada 100.</td><td>Es la cobertura del dealer: si vende esa call, compra el 40% en subyacente.</td></tr>
<tr><td><b>Gamma</b></td><td>Cambio del delta por 1 punto</td><td>Qué tan sensible es el acelerador. Máxima cuando la opción está «en el dinero» y cerca de vencer.</td><td>Mucha gamma = el dealer reajusta mucho con cada movimiento. De ahí salen los nodos.</td></tr>
<tr><td><b>Theta</b></td><td>Lo que pierde la opción por cada día</td><td>El «alquiler» que paga el comprador.</td><td>Por la tarde aprieta a las opciones que vencen hoy: se cierran y se deshacen coberturas.</td></tr>
<tr><td><b>Vega</b></td><td>Cambio de la opción por 1 punto de volatilidad implícita</td><td>Cuánto vale el miedo.</td><td>Un salto de volatilidad encarece todas las opciones a la vez.</td></tr>
<tr><td><b>Vanna</b></td><td>Cambio del delta por 1 punto de volatilidad</td><td>El miedo mueve el acelerador.</td><td>Baja la volatilidad → se recompran futuros. Sube de golpe → se venden.</td></tr>
<tr><td><b>Charm</b></td><td>Cambio del delta por cada día</td><td>El reloj mueve el acelerador.</td><td>Las opciones fuera del dinero pierden delta solas; la cobertura se deshace sin que el precio se mueva.</td></tr></table></div>
<h3>Tres ideas que casi nadie explica</h3>
<ul><li><b>El delta se parece a una probabilidad.</b> Una call con delta 0.25 tiene, a grandes rasgos, una de cuatro de acabar en el dinero. No es exacto, pero sirve para pensar.</li>
<li><b>Gamma y theta son la misma moneda.</b> Quien compra opciones tiene gamma a favor y paga theta. Quien las vende cobra theta y sufre la gamma. Por eso el vendedor de opciones tiene que cubrirse sin parar.</li>
<li><b>A menos tiempo, más gamma en el dinero.</b> Una opción que vence hoy pasa de delta 0.10 a 0.90 con un movimiento pequeño. Eso explica por qué el flujo de 0DTE mueve tanto la cobertura intradía.</li></ul>
<h3>De la griega al futuro, paso a paso</h3>
<pre>
Un fondo compra 100 calls de QQQ, delta 0.40      → el dealer queda vendido de esas calls
Para quedar neutral, el dealer COMPRA             → 100 × 100 × 0.40 = 4,000 acciones equivalentes
QQQ sube y el delta pasa a 0.55 (eso es gamma)    → ahora necesita 5,500: compra 1,500 más
Baja la volatilidad y el delta cae a 0.50 (vanna) → le sobran 500: las vende
Pasa el día y el delta cae a 0.45 (charm)         → le sobran otras 500
</pre>
<p>En índices esa cobertura se hace sobre todo con futuros: ES para SPX y SPY, NQ para NDX y QQQ.</p>
<h3>Calculadora para estudiar</h3>
<p class="dim">Mueve un solo dato cada vez y mira qué griega cambia. Usa el modelo estándar con tipos de interés en cero: sirve para aprender, no para valorar una orden real.</p>
<form class="calc" id="gk">
 <label>Subyacente<input id="g-S" type="number" step="0.5" value="650"></label>
 <label>Strike<input id="g-K" type="number" step="0.5" value="655"></label>
 <label>Días a vencimiento<input id="g-D" type="number" step="0.25" value="1"></label>
 <label>Volatilidad implícita (%)<input id="g-V" type="number" step="0.5" value="22"></label>
 <label>Tipo<select id="g-T"><option value="call">Call</option><option value="put">Put</option></select></label>
 <label>Contratos que vendió el dealer<input id="g-N" type="number" step="1" value="100"></label>
</form><div id="gkres"></div>
<h3>Al revés: del precio de la opción a su volatilidad implícita</h3>
<p class="dim">Escribe lo que cuesta la opción, en puntos. Usa el subyacente, el strike, los días y el tipo de arriba. Vale también para opciones sobre el futuro del NQ: ahí el subyacente es el precio del futuro.</p>
<form class="calc" id="ivf"><label>Precio de la opción (puntos)<input id="g-P" type="number" min="0" step="0.05" value="1.80"></label></form><div id="ivres"></div>
<h3>Ejercicios con la calculadora</h3>
<ol><li>Deja todo igual y baja los días de 30 a 1. ¿Qué pasa con la gamma cuando strike y subyacente están cerca?</li>
<li>Con 1 día, sube el subyacente de 650 a 656. ¿Cuánto cambia el delta? Compáralo con 30 días.</li>
<li>Baja la volatilidad de 30 a 15 con el strike lejos. ¿Hacia dónde va el delta? Eso es vanna.</li></ol>`,
err:"Confundir el delta de las opciones con el delta del footprint. Y creer que una griega «da señal»: las griegas explican por qué se mueve la cobertura, no cuándo entrar.",
haz:"Haz los tres ejercicios y escribe una frase por cada uno con lo que viste."});

const LWIRE = { griegas() {
  const upd = () => { const v = k => parseFloat($("#g-" + k).value) || 0, ty = $("#g-T").value, g = greeks(v("S"), v("K"), v("D"), v("V"), ty), n = v("N"), sh = Math.round(n * 100 * g.delta);
    const f = (x, d) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d);
    $("#gkres").innerHTML = `<div class="out"><div><small>Delta</small><b>${f(g.delta, 3)}</b></div><div><small>Gamma (por punto)</small><b>${g.gamma.toFixed(4)}</b></div>
     <div><small>Theta (por día)</small><b class="down">${f(g.theta, 3)}</b></div><div><small>Vega (por punto de vol.)</small><b>${g.vega.toFixed(3)}</b></div>
     <div><small>Vanna (delta por punto de vol.)</small><b>${f(g.vanna, 4)}</b></div><div><small>Charm (delta por día)</small><b>${f(g.charm, 4)}</b></div></div>
     <div class="verdict go">Si el dealer vendió ${n} ${ty === "put" ? "puts" : "calls"}, para quedar neutral ${sh >= 0 ? "compra" : "vende"} unas <b>${Math.abs(sh).toLocaleString("en-US")}</b> acciones equivalentes.
     Si el subyacente sube 1 punto, el delta cambia en ${g.gamma.toFixed(4)} y tiene que ${ty === "put" ? "recomprar" : "comprar"} unas ${Math.round(Math.abs(n * 100 * g.gamma)).toLocaleString("en-US")} más.</div>`;
    const p = parseFloat($("#g-P").value), iv = impliedVol(p, v("S"), v("K"), v("D"), ty);
    $("#ivres").innerHTML = iv === null ? '<div class="verdict no">Con esos datos no hay una volatilidad posible. Revisa el precio: no puede ser menor que lo que la opción ya vale si vence ahora.</div>'
      : `<div class="out"><div><small>Volatilidad implícita</small><b>${iv.toFixed(1)} %</b></div><div><small>Movimiento de 1 desviación hasta el vencimiento</small><b>±${(v("S") * iv / 100 * Math.sqrt(Math.max(v("D"), 0.02) / 365)).toFixed(2)} puntos</b></div></div>`; };
  $("#gk").addEventListener("input", upd); $("#ivf").addEventListener("input", upd); $("#ivf").addEventListener("submit", e => e.preventDefault()); upd();
} };
const _lec0 = lecciones;
lecciones = function () { _lec0(); if (LWIRE[cur.lesson] && $("#gk")) LWIRE[cur.lesson](); };

/* ---- TICK ---- */
addLesson("n2", "bigtrades", {id:"tick", t:"El TICK: el pulso del mercado entero", s:"«Tick» significa tres cosas distintas. Es el paso mínimo del precio, es un tipo de gráfico, y es un indicador que cuenta cuántas acciones están subiendo menos cuántas están bajando en este instante. Este último es el pulso de todo el mercado.",
h:`<div class="tw"><table><tr><th>Significado</th><th>Qué es</th><th>Para qué sirve</th></tr>
<tr><td><b>Tick de precio</b></td><td>Paso mínimo: 0.25 puntos en NQ ($5) y en MNQ ($0.50)</td><td>Medir stops, colchones y deslizamiento</td></tr>
<tr><td><b>Gráfico de ticks</b></td><td>Cada vela se cierra tras un número fijo de operaciones (por ejemplo 2,000), no tras un tiempo fijo</td><td>Velas rápidas cuando hay actividad y lentas cuando no: menos ruido en horas muertas</td></tr>
<tr><td><b>Índice TICK</b></td><td>Acciones que acaban de negociar al alza menos las que acaban de negociar a la baja</td><td>Ver si el movimiento del futuro lo acompaña el mercado entero</td></tr></table></div>
<h3>Cómo leer el índice TICK</h3>
<p>El clásico es el de la bolsa de Nueva York (suele aparecer como <b>$TICK</b> o TICK-NYSE). Para el Nasdaq existe uno propio (<b>$TICKQ</b> o TICK-NASDAQ, según la plataforma). Se mira en velas de 1 minuto.</p>
<div class="tw"><table><tr><th>Lectura</th><th>Significado habitual</th></tr>
<tr><td>Entre −400 y +400</td><td>Ruido. Nadie manda.</td></tr>
<tr><td>Sostenido sobre 0, con retrocesos que no bajan de 0</td><td>Compra amplia y persistente: día de tendencia alcista</td></tr>
<tr><td>Sostenido bajo 0, con rebotes que no pasan de 0</td><td>Venta amplia y persistente: día de tendencia bajista</td></tr>
<tr><td>Picos de +1,000 o más</td><td>Compra de programa: casi todo sube a la vez. En rango, suele marcar agotamiento; en tendencia, confirma.</td></tr>
<tr><td>Picos de −1,000 o menos</td><td>Lo mismo, del lado vendedor.</td></tr></table></div>
<p class="dim">Los umbrales son los que se usan por costumbre con el TICK de Nueva York; el del Nasdaq se mueve en otra escala. Mira varios días el tuyo antes de fijar números.</p>
<h3>Tres usos que encajan con esta guía</h3>
<ol><li><b>Filtro de contexto.</b> Si el TICK lleva toda la mañana sobre cero, no busques cortos de reversión: es desbalance. Si cruza cero una y otra vez, es balance.</li>
<li><b>Extremo en un borde.</b> Pico extremo de TICK justo cuando el NQ llega al VAH o a VWAP +2, con absorción en el footprint: tres cosas dicen lo mismo. Es un rechazo en el borde de mejor calidad.</li>
<li><b>Divergencia.</b> El NQ hace un máximo nuevo y el pico de TICK es menor que el anterior: menos acciones acompañan. Es un aviso, igual que la divergencia de CVD.</li></ol>
<p>El TICK no ve el libro del NQ. Te dice si el mercado entero empuja en la misma dirección; la entrada sigue saliendo del order flow en un nivel.</p>`,
err:"Vender cada pico de +1,000. En un día de tendencia los extremos se repiten y el precio sigue. Primero el contexto, después el extremo.",
haz:"Pon el TICK en 1 minuto junto al NQ durante tres sesiones. Marca cada pico extremo y anota: ¿era día de rango o de tendencia?, ¿qué hizo el precio en los 10 minutos siguientes?"});

MNEMO.griegas = "«<b>D</b>elta acelerador, <b>G</b>amma sensibilidad, <b>T</b>heta alquiler, <b>V</b>ega miedo». Y las dos cruzadas: «Vanna: el miedo mueve el acelerador. Charm: el reloj mueve el acelerador».";
MNEMO.tick = "«Paso, vela, pulso»: tick de precio, gráfico de ticks, índice TICK. Lectura: «sobre cero empuja, bajo cero pesa, a mil se agota… salvo en tendencia».";

/* ---- Preguntas nuevas ---- */
GEN.n3.push(function greekHedge() {
  const n = pick([50, 100, 200, 500]), d = pick([0.15, 0.25, 0.4, 0.55, 0.7]), put = pick([true, false]), sh = n * 100 * d, f = x => x.toLocaleString("en-US");
  const act = put ? "vende" : "compra", opp = put ? "compra" : "vende";
  return { q: `Un fondo compra ${n} ${put ? "puts" : "calls"} con delta ${put ? "−" : ""}${d}. El dealer que se ${put ? "las" : "las"} vende quiere quedar neutral. ¿Qué hace?`, good: `${act[0].toUpperCase() + act.slice(1)} unas ${f(sh)} acciones equivalentes`,
    bad: [{ t: `${opp[0].toUpperCase() + opp.slice(1)} unas ${f(sh)} acciones equivalentes`, why: put ? "Si vendió puts, queda expuesto al alza del subyacente (delta positivo): para neutralizar, vende." : "Si vendió calls, queda expuesto a la baja (delta negativo): para neutralizar, compra." },
      { t: `${act[0].toUpperCase() + act.slice(1)} unas ${f(n * d)} acciones equivalentes`, why: "Olvidaste que cada contrato de opciones representa 100 acciones." },
      { t: `${act[0].toUpperCase() + act.slice(1)} unas ${f(n * 100)} acciones equivalentes`, why: "Eso sería cubrir el 100%. La cobertura es contratos × 100 × delta." },
      { t: `${act[0].toUpperCase() + act.slice(1)} unas ${f(Math.round(n * 100 * (1 - d)))} acciones equivalentes`, why: "Usaste 1 − delta. Se cubre el delta, no lo que falta para llegar a 1." }],
    e: `${n} contratos × 100 × ${d} = ${f(sh)}. Vendido de ${put ? "puts → vende" : "calls → compra"} subyacente.` };
});
GEN.n3.push(function greekWhich() {
  const S = [["El precio del subyacente sube 5 puntos y el delta de la opción pasa de 0.40 a 0.55.", "Gamma", "el delta cambió porque se movió el PRECIO"],
    ["Nada se mueve, pero pasa un día y la opción vale menos.", "Theta", "es el valor que se pierde por el paso del tiempo"],
    ["El precio no se mueve, la volatilidad implícita cae y el delta de una put lejana pasa de −0.20 a −0.12.", "Vanna", "el delta cambió porque se movió la VOLATILIDAD"],
    ["El precio no se mueve, pasa un día y el delta de una call lejana pasa de 0.20 a 0.15.", "Charm", "el delta cambió solo por el paso del TIEMPO"],
    ["La volatilidad implícita sube 2 puntos y la opción se encarece sin que el precio se mueva.", "Vega", "el PRECIO de la opción cambió por la volatilidad"]];
  const i = rnd(0, 4);
  return { q: `${S[i][0]} ¿Qué griega lo explica?`, good: S[i][1],
    bad: S.filter((_, k) => k !== i).map(s => ({ t: s[1], why: `Aquí ${S[i][2]}. Gamma: delta por precio. Vanna: delta por volatilidad. Charm: delta por tiempo. Theta y vega cambian el precio de la opción, no su delta.` })),
    e: `${S[i][1]}: ${S[i][2]}.` };
});
GEN.n2.push(function tickRead() {
  const up = pick([true, false]), v = rnd(1000, 1300), S = [
    [`Día de rango. El NQ llega al ${up ? "VAH" : "VAL"}, el TICK marca ${up ? "+" : "−"}${v} y en el footprint hay absorción ${up ? "vendedora" : "compradora"}.`, `Extremo de TICK en un borde con absorción: rechazo de buena calidad. Esperar la reacción y operar de vuelta al valor.`],
    [`El TICK lleva dos horas ${up ? "por encima" : "por debajo"} de cero y cada ${up ? "retroceso se frena en cero" : "rebote se frena en cero"}. Ahora marca ${up ? "+" : "−"}${v}.`, `Día de tendencia: el extremo confirma. No operar en contra; buscar ${up ? "retrocesos para comprar" : "rebotes para vender"}.`],
    [`El NQ hace un ${up ? "máximo" : "mínimo"} nuevo. El pico de TICK anterior fue ${up ? "+" : "−"}${v} y este es ${up ? "+" : "−"}${v - rnd(350, 500)}.`, `Divergencia: menos acciones acompañan el movimiento. Es un aviso, no una entrada; falta ubicación y reacción.`],
    [`El TICK oscila entre −${rnd(200, 380)} y +${rnd(200, 380)} y cruza cero cada pocos minutos.`, `Sin dirección amplia: balance. Solo bordes, y sin apoyarse en el TICK.`]];
  const i = rnd(0, 3);
  return { q: `${S[i][0]} ¿Cómo lo lees?`, good: S[i][1],
    bad: S.filter((_, k) => k !== i).map(s => ({ t: s[1], why: "El mismo número de TICK significa cosas distintas según el contexto: en rango un extremo agota; en tendencia confirma." }))
      .concat([{ t: `TICK extremo: ${up ? "vender" : "comprar"} a mercado ya, siempre revierte.`, why: "En un día de tendencia los extremos se repiten y el precio sigue." }]),
    e: "Primero el contexto (¿el TICK vive de un lado de cero o lo cruza?), después el extremo." };
});
FACTS.n3.V.push("Una opción en el dinero que vence hoy tiene mucha más gamma que la misma opción a 30 días.", "Quien compra opciones tiene la gamma a favor y paga theta; quien las vende cobra theta y sufre la gamma.", "El delta de una call va de 0 a 1 y el de una put de −1 a 0.");
FACTS.n3.F.push(["El delta del footprint y el delta de una opción miden lo mismo.", "El del footprint es compras menos ventas agresivas; el de la opción es su sensibilidad al precio del subyacente."],
  ["Theta mide cuánto cambia el delta cuando pasa un día.", "Eso es charm. Theta es el valor que pierde la opción por día."],
  ["La gamma es máxima en las opciones muy fuera del dinero.", "Es máxima cerca del dinero, y crece cuando falta poco para el vencimiento."]);
FACTS.n2.V.push("Un TICK que se mantiene todo el día de un solo lado de cero describe un día de tendencia.", "En un gráfico de ticks cada vela se cierra tras un número fijo de operaciones, no tras un tiempo fijo.");
FACTS.n2.F.push(["Un pico de TICK de +1,000 es señal de venta en cualquier tipo de día.", "En tendencia los extremos confirman y se repiten; solo en rango suelen marcar agotamiento."],
  ["El índice TICK cuenta los ticks que se ha movido el futuro en el último minuto.", "Cuenta acciones que negocian al alza menos acciones que negocian a la baja en ese instante."]);

/* ---- Condiciones del momento: ajustan cuánto se puede añadir. Función pura para poder probarla. ---- */
function conditions(now, cal, o) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).map(x => [x.type, x.value]));
  const m = (+p.hour % 24) * 60 + +p.minute, wk = !["Sat", "Sun"].includes(p.weekday), R = [], hm = `${p.hour}:${p.minute}`;
  let mult = 1; const cut = (k, why) => { mult *= k; R.push([k, why]); };
  const nw = (cal.events || []).map(e => (new Date(e.d).getTime() - now.getTime()) / 60000).find(t => t > -5 && t < 30);
  if (nw != null) cut(0, nw > 0 ? `Noticia de alto impacto en ${Math.ceil(nw)} min: no se añade.` : "Acaba de salir una noticia de alto impacto: espera a que el libro vuelva a llenarse.");
  let phase;
  if (!wk || m < 570 || m >= 960) { phase = "Fuera de la sesión regular"; cut(0.5, "Fuera de la sesión regular hay poca liquidez: mitad de tamaño."); }
  else if (m < 575) { phase = "Apertura (primeros 5 min)"; cut(0.5, "Primeros 5 minutos: barridos y ruido. Mitad de tamaño."); }
  else if (m < 690) phase = "Mañana: la franja con más volumen";
  else if (m < 810) { phase = "Mediodía"; cut(0.75, "Mediodía: mercado lento, los movimientos se devuelven. Tres cuartos."); }
  else if (m < 950) phase = "Tarde";
  else { phase = "Últimos 10 minutos"; cut(0.5, "Cierre: salen los algoritmos intradía. Mitad de tamaño."); }
  const ss = (o.session && o.session.state) || ""; // festivos de CME, si quien llama pasa el estado de la sesión
  if (/^(Cerrado por festivo|Cierre anticipado)/.test(ss)) { phase = ss; cut(0, "Mercado cerrado por festivo: no se añade."); }
  else if (/cierre anticipado/.test(ss)) { phase += " · día de cierre anticipado"; cut(0.5, "Día de cierre anticipado: poca liquidez. Mitad de tamaño."); }
  if (o.gamma === "neg") cut(0.5, "Gamma negativa: movimientos amplificados. Mitad de tamaño.");
  if (o.mode === "contra") cut(0.5, "Añades en contra según tu plan: mitad de lo que cabría.");
  if (o.mode === "sinplan") cut(0, "Añadir en contra sin haberlo planeado es promediar una pérdida: no se añade.");
  return { mult, phase, hm, reasons: R };
}
console.assert(conditions(new Date("2026-12-01T15:00:00Z"), { events: [] }, { gamma: "pos", mode: "favor" }).mult === 1 && conditions(new Date("2026-12-04T13:15:00Z"), { events: [{ d: "2026-12-04T08:30:00-05:00" }] }, { gamma: "pos", mode: "favor" }).mult === 0 && conditions(new Date("2026-12-01T17:30:00Z"), { events: [] }, { gamma: "neg", mode: "contra" }).mult === 0.1875, "conditions self-check");
