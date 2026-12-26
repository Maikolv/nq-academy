/* ============ EXÁMENES: cada pregunta se fabrica en el momento ============
   Tres fuentes: (1) generadores numéricos con datos al azar, (2) escenarios armados por piezas,
   (3) bancos de afirmaciones verdaderas y falsas. Las opciones incorrectas salen de errores reales:
   cada una lleva su "why" para explicar la trampa cuando el alumno cae en ella. */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[rnd(0, a.length - 1)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const tk = x => Math.round(x * 4) / 4;
const px = x => x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = x => (x < 0 ? "−$" : "$") + Math.abs(x).toLocaleString("en-US", { maximumFractionDigits: 2 });
const base = () => tk((MARKET.last || 27000) + rnd(-400, 400) / 4);
const PV = { NQ: 20, MNQ: 2 };
const MONTHS = { H: "marzo", M: "junio", U: "septiembre", Z: "diciembre" };

const GEN = {
/* ---------- NIVEL 0 ---------- */
n0: [
function propNeto() {
  const fee = pick([80, 100, 120, 150]), n = rnd(2, 4), act = pick([100, 130, 150]), pay = pick([700, 800, 900, 1000, 1200]), split = pick([80, 90]), cobrado = pay * split / 100, neto = cobrado - n * fee - act;
  return { q: `En una prop firm pagaste ${n} evaluaciones de $${fee} y una activación de $${act}. Pediste un retiro de $${pay} con reparto del ${split} % para ti. ¿Cuál es el resultado de tu negocio?`, good: usd(neto),
    bad: [{ t: usd(cobrado), why: "Eso es lo que cobras. Falta restar todo lo que pagaste." }, { t: usd(pay), why: "Ese es el retiro completo: falta el reparto con la firma y lo pagado." },
      { t: usd(pay - n * fee - act), why: "Olvidaste el reparto: la firma se queda su parte del retiro." }, { t: usd(cobrado - fee - act), why: "Contaste una sola evaluación; los reintentos también se pagan." }, { t: usd(cobrado - n * fee), why: "Olvidaste la activación." }],
    e: `$${pay} × ${split} % = ${usd(cobrado)} cobrados. Menos ${n} × $${fee} y $${act} de activación: ${usd(neto)}.` };
},
function pnl() {
  const c = pick(["NQ", "MNQ"]), o = c === "NQ" ? "MNQ" : "NQ", n = rnd(1, 4), pts = rnd(20, 240) / 4, dir = pick(["sube", "baja"]), side = pick(["comprado", "vendido"]);
  const win = (dir === "sube") === (side === "comprado") ? 1 : -1, v = win * pts * PV[c] * n;
  return { q: `Estás ${side} con ${n} contrato${n > 1 ? "s" : ""} ${c} y el precio ${dir} ${pts} puntos. ¿Cuál es tu resultado?`, good: usd(v),
    bad: [{ t: usd(-v), why: "Signo invertido: comprado gana cuando sube, vendido gana cuando baja." },
      { t: usd(win * pts * PV[o] * n), why: `Usaste el valor por punto de ${o}. ${c} vale $${PV[c]} por punto.` },
      { t: usd(win * pts * (PV[c] / 4) * n), why: "Multiplicaste puntos por el valor del TICK. Un punto son 4 ticks." },
      { t: usd(win * pts * PV[c]), why: "Olvidaste multiplicar por el número de contratos." },
      { t: usd(win * pts * 4 * PV[c] * n), why: "Convertiste a ticks y luego multiplicaste por el valor del PUNTO: lo contaste cuatro veces." }],
    e: `${pts} puntos × $${PV[c]} × ${n} = ${usd(Math.abs(v))}, ${win > 0 ? "a favor" : "en contra"}.` };
},
function ticks() {
  const a = base(), d = rnd(3, 90) / 4, b = tk(a + pick([1, -1]) * d), c = pick(["NQ", "MNQ"]), tv = PV[c] / 4;
  return { q: `${c} pasa de ${px(a)} a ${px(b)}. ¿Cuántos ticks se movió y cuánto vale ese movimiento por contrato?`, good: `${d * 4} ticks · ${usd(d * PV[c])}`,
    bad: [{ t: `${d} ticks · ${usd(d * tv)}`, why: "Eso son puntos, no ticks. Cada punto tiene 4 ticks de 0.25." },
      { t: `${d * 4} ticks · ${usd(d * 4 * PV[c])}`, why: "Los ticks están bien, pero multiplicaste ticks por el valor del punto." },
      { t: `${d} ticks · ${usd(d * PV[c])}`, why: "El dinero está bien; el conteo de ticks no: son 4 por punto." },
      { t: `${d * 4} ticks · ${usd(d * PV[c === "NQ" ? "MNQ" : "NQ"])}`, why: "Usaste el multiplicador del otro contrato." }],
    e: `${d} puntos ÷ 0.25 = ${d * 4} ticks. Cada tick de ${c} vale ${usd(tv)}.` };
},
function symbol() {
  const m = pick(Object.keys(MONTHS)), y = rnd(7, 9), r = pick(["NQ", "MNQ"]), others = Object.keys(MONTHS).filter(k => k !== m);
  return { q: `¿Qué contrato es ${r}${m}${y}?`, good: `${r === "NQ" ? "E-mini" : "Micro"} Nasdaq-100, vencimiento ${MONTHS[m]} de 202${y}`,
    bad: [{ t: `${r === "NQ" ? "E-mini" : "Micro"} Nasdaq-100, vencimiento ${MONTHS[others[0]]} de 202${y}`, why: "Confundiste la letra del mes. H marzo, M junio, U septiembre, Z diciembre." },
      { t: `${r === "NQ" ? "Micro" : "E-mini"} Nasdaq-100, vencimiento ${MONTHS[m]} de 202${y}`, why: "La M inicial distingue al Micro: MNQ es el micro, NQ es el E-mini." },
      { t: `${r === "NQ" ? "E-mini" : "Micro"} Nasdaq-100, vencimiento ${MONTHS[others[1]]} de 202${y}`, why: "Letra de mes equivocada." },
      { t: `${r === "NQ" ? "E-mini" : "Micro"} Nasdaq-100, sesión ${m === "Z" ? "nocturna" : "regular"} del día ${y}`, why: "La letra y el dígito indican mes y año de vencimiento, no la sesión." }],
    e: `${m} = ${MONTHS[m]}; ${y} = 202${y}. El contrato vence el tercer viernes de ese mes.` };
},
function aggressor() {
  const S = [
    ["envía una compra a mercado", "Agresiva · se ejecuta en el ask · columna ASK / burbuja verde"],
    ["envía una venta a mercado", "Agresiva · se ejecuta en el bid · columna BID / burbuja roja"],
    ["deja una compra límite por debajo del precio y se la ejecutan", "Pasiva · estaba en el bid · quien la golpeó aparece en la columna BID"],
    ["deja una venta límite por encima del precio y se la ejecutan", "Pasiva · estaba en el ask · quien la levantó aparece en la columna ASK"],
    ["tenía un stop de venta bajo un mínimo y el precio lo toca", "Agresiva · el stop se vuelve orden a mercado · se ejecuta en el bid"],
    ["tenía un stop de compra sobre un máximo y el precio lo toca", "Agresiva · el stop se vuelve orden a mercado · se ejecuta en el ask"]];
  const i = rnd(0, 5), why = ["", "", "", "", "", ""];
  return { q: `Un trader ${S[i][0]}. ¿Cómo queda registrada su orden?`, good: S[i][1],
    bad: S.filter((_, k) => k !== i).map((s, k) => ({ t: s[1], why: i >= 4 ? "Un stop, al dispararse, es una orden a mercado: consume liquidez, no la aporta." : "Revisa quién espera (pasivo, límite) y quién llega (agresivo, a mercado), y en qué lado del libro." })),
    e: "A mercado = agresiva: compra en el ask, vende en el bid. Límite = pasiva: espera en el libro. Un stop disparado se convierte en orden a mercado." };
},
function levelsData() {
  const S = [["el mejor bid, el mejor ask, el último precio y el volumen total", "Nivel 1"],
    ["el volumen total que espera en cada nivel de precio, sin distinguir órdenes", "Nivel 2 (market by price)"],
    ["cada orden por separado, su lugar en la cola, y cuándo se añade, se cancela o se repone", "Nivel 3 (market by order)"]];
  const i = rnd(0, 2);
  return { q: `Tu plataforma te muestra ${S[i][0]}. ¿Qué tipo de dato es?`, good: S[i][1],
    bad: [...S.filter((_, k) => k !== i).map(s => ({ t: s[1], why: "Nivel 1 = resultado final. Nivel 2 = cuánto hay por precio. Nivel 3 = quién cambia la liquidez, orden por orden." })),
      { t: "Time & Sales", why: "La cinta muestra operaciones ejecutadas, no órdenes en espera." },
      { t: "Footprint", why: "El footprint ordena lo ya ejecutado por precio; no muestra el libro." }],
    e: "Solo con datos por orden (MBO) se pueden distinguir icebergs, recargas y muros que se retiran." };
}],
/* ---------- NIVEL 1 ---------- */
n1: [
function poc() {
  const top = base(), vols = shuffle([rnd(900, 1400), rnd(500, 850), rnd(300, 480), rnd(120, 260), rnd(40, 100), rnd(560, 880), rnd(200, 420)]);
  const rows = vols.map((v, i) => [tk(top - i * 5), v]), s = [...rows].sort((a, b) => b[1] - a[1]), low = [...rows].sort((a, b) => a[1] - b[1]);
  const ask = pick(["POC", "LVN"]), good = ask === "POC" ? s[0][0] : low[0][0];
  return { q: `Perfil de volumen de la sesión:<pre>${rows.map(r => px(r[0]) + "   " + String(r[1]).padStart(5)).join("\n")}</pre>¿En qué precio está el ${ask === "POC" ? "POC" : "nodo de menor volumen (LVN)"}?`, good: px(good),
    bad: [{ t: px(ask === "POC" ? s[1][0] : low[1][0]), why: "Es el segundo, no el primero. Compara los volúmenes uno por uno." },
      { t: px(rows[0][0]), why: "Ese es el precio más alto de la lista. El perfil mide volumen, no altura." },
      { t: px(rows[3][0]), why: "Ese es el precio del medio. El centro geométrico no es el centro de volumen." },
      { t: px(ask === "POC" ? low[0][0] : s[0][0]), why: ask === "POC" ? "Ese es el de MENOR volumen: un LVN." : "Ese es el de MAYOR volumen: el POC." }],
    e: ask === "POC" ? "El POC es el precio con más volumen: aquí el mercado encontró más acuerdo." : "El LVN es el precio con menos volumen: poco acuerdo, el precio lo cruza rápido o lo rechaza." };
},
function vwap() {
  const p0 = base(), t = [[p0, rnd(1, 3) * 100], [tk(p0 + rnd(8, 30)), rnd(4, 9) * 100], [tk(p0 - rnd(4, 20)), rnd(1, 3) * 100]];
  const V = t.reduce((a, x) => a + x[1], 0), vw = t.reduce((a, x) => a + x[0] * x[1], 0) / V, avg = (t[0][0] + t[1][0] + t[2][0]) / 3;
  return { q: `En la sesión solo ha habido tres bloques de operaciones:<pre>${t.map(x => px(x[0]) + "  ×  " + x[1] + " contratos").join("\n")}</pre>¿Dónde está el VWAP?`, good: px(vw),
    bad: [{ t: px(avg), why: "Ese es el promedio simple de los tres precios. El VWAP pesa cada precio por su volumen." },
      { t: px(t[2][0]), why: "Ese es el último precio negociado, no el promedio." },
      { t: px((Math.max(...t.map(x => x[0])) + Math.min(...t.map(x => x[0]))) / 2), why: "Ese es el punto medio del rango. No tiene en cuenta dónde hubo más volumen." },
      { t: px(t[1][0]), why: "Ese es el precio con más volumen (se parece al POC), no el promedio ponderado." }],
    e: `Suma de precio × volumen dividida entre el volumen total (${V}). El bloque grande arrastra el VWAP hacia su precio.` };
},
function accept() {
  const edge = pick(["VAH", "VAL"]), up = edge === "VAH", lvl = base(), mins = rnd(12, 45), out = rnd(8, 30);
  const acc = pick([true, false]);
  const text = acc ? `Lleva ${mins} minutos negociando fuera, hizo un retroceso al ${edge} que aguantó y el CVD ${up ? "sube" : "baja"} con el precio.`
    : `Avanzó ${out} puntos con poco volumen, el CVD apenas se movió y en ${rnd(2, 6)} minutos volvió dentro del área de valor.`;
  const good = acc ? `Aceptación: el valor migra. Buscar entradas a favor de la salida, con el ${edge} como referencia.` : `Subasta fallida: el mercado rechazó el precio nuevo. Buscar la vuelta hacia el POC.`;
  return { q: `El precio rompe el ${edge} (${px(lvl)}) hacia ${up ? "arriba" : "abajo"}. ${text} ¿Cómo lo lees?`, good,
    bad: [{ t: acc ? `Subasta fallida: el mercado rechazó el precio nuevo. Buscar la vuelta hacia el POC.` : `Aceptación: el valor migra. Buscar entradas a favor de la salida, con el ${edge} como referencia.`, why: "Aceptación = se queda fuera y negocia ahí. Rechazo = sale y vuelve rápido, sin volumen." },
      { t: `Sobre${up ? "compra" : "venta"}: está fuera del 70% del volumen, así que hay que operar en contra de inmediato.`, why: "Estar fuera del valor no es señal por sí solo. Lo que decide es si el mercado acepta o rechaza ese precio." },
      { t: `Poor ${up ? "high" : "low"}: el extremo quedó débil y será barrido antes de cualquier otra cosa.`, why: "Un extremo débil se define por la forma del extremo (sin mecha, varias velas iguales), no por romper el área de valor." },
      { t: `Día de balance en forma de D: seguir operando los dos bordes hacia el centro.`, why: acc ? "Con aceptación fuera del valor ya no es un día de balance." : "Puede ser, pero la lectura concreta de ESTE movimiento es el rechazo de la ruptura." }],
    e: acc ? "Tiempo + volumen + retesteo que aguanta = el mercado aceptó el precio. Se deja de operar hacia el centro." : "Ruptura sin volumen, CVD débil y vuelta rápida = setup de subasta fallida. Suele dar una reversión fuerte." };
},
function state() {
  const S = [[["Precio lateral, volumen alto en ambos lados, heatmap parejo y CVD plano.", "El precio rota alrededor de un centro y cada salida vuelve dentro."], "Balance", "Operar solo los bordes hacia el centro; el medio no tiene ventaja."],
    [["Un lado consume las órdenes límite del otro, el CVD se empina y se barren niveles.", "El precio sale del rango con burbujas grandes a favor y no vuelve."], "Desbalance", "Aquí nacen rupturas y tendencias: operar a favor."],
    [["El precio corre rápido, el volumen cae y el heatmap se ve vacío.", "Movimiento veloz casi sin negociación, sin resistencia a la vista."], "Descubrimiento de precio", "No perseguir. Esperar a que se forme un balance nuevo."]];
  const i = rnd(0, 2);
  return { q: `${pick(S[i][0])} ¿En qué estado de la subasta está el mercado y qué corresponde hacer?`, good: `${S[i][1]}. ${S[i][2]}`,
    bad: [...S.filter((_, k) => k !== i).map(s => ({ t: `${s[1]}. ${s[2]}`, why: "Balance = lateral con volumen en ambos lados. Desbalance = un lado gana. Descubrimiento = rápido y vacío." })),
      { t: `${S[i][1]}. ${S[(i + 1) % 3][2]}`, why: "Identificaste bien el estado, pero la acción corresponde a otro estado." },
      { t: `Absorción. Entrar de inmediato en contra del último movimiento.`, why: "La absorción es un evento en un nivel, no un estado de la subasta. Y nunca se opera sin ver la reacción." }],
    e: "Los tres estados piden conductas distintas: bordes en balance, a favor en desbalance, paciencia en descubrimiento." };
},
function band() {
  const sd = rnd(18, 45), vw = base(), k = pick([2, -2, 3, -3]), trend = pick([true, false]), p = tk(vw + k * sd + rnd(-2, 2));
  const up = k > 0, good = trend
    ? `No operar en contra solo por la banda. En tendencia el precio camina por ±${Math.abs(k) - 1}/±${Math.abs(k)}; esperar un retroceso para entrar a favor.`
    : `Zona de extensión en un día lateral: vigilar absorción y, si aparece, operar de vuelta hacia el VWAP.`;
  return { q: `VWAP en ${px(vw)}, cada desviación mide ${sd} puntos y el precio está en ${px(p)}. ${trend ? `El VWAP tiene pendiente clara y el precio lleva toda la sesión del mismo lado.` : `El VWAP está plano y el precio lo ha cruzado varias veces.`} ¿Qué haces?`, good,
    bad: [{ t: trend ? `Zona de extensión en un día lateral: vigilar absorción y, si aparece, operar de vuelta hacia el VWAP.` : `No operar en contra. En tendencia el precio camina por las bandas; esperar un retroceso para entrar a favor.`, why: "Leíste mal el contexto. VWAP con pendiente y precio de un solo lado = tendencia. VWAP plano y cruces = lateral." },
      { t: `${up ? "Vender" : "Comprar"} a mercado ahora: ±${Math.abs(k)} desviaciones es un extremo estadístico y el precio tiene que volver.`, why: "Tocar una banda nunca es señal automática. La banda dice dónde está el precio respecto al valor, no qué va a hacer." },
      { t: `${up ? "Comprar" : "Vender"} la ruptura: ya superó la banda, así que el movimiento se acelera.`, why: "Perseguir el precio en un extremo de banda es el error de FOMO clásico." },
      { t: `Ignorar el VWAP: con el precio a más de 2 desviaciones el indicador deja de ser válido.`, why: "Sigue siendo válido como mapa de valor; lo que no se hace es usar las bandas de forma mecánica." }],
    e: `El precio está a unas ${Math.abs(k)} desviaciones. La banda da la zona; el contexto y el order flow deciden.` };
}],
/* ---------- NIVEL 2 ---------- */
n2: [
function delta() {
  const top = base(), rows = [0, 1, 2, 3].map(i => [tk(top - i * 0.25), rnd(20, 420), rnd(20, 420)]);
  const B = rows.reduce((a, r) => a + r[1], 0), A = rows.reduce((a, r) => a + r[2], 0), d = A - B, mx = Math.max(...rows.map(r => r[2] - r[1]));
  const sg = x => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x);
  return { q: `Footprint de una vela:<pre>PRECIO        BID x ASK\n${rows.map(r => px(r[0]) + "   " + String(r[1]).padStart(4) + " x " + String(r[2]).padStart(4)).join("\n")}</pre>¿Cuál es el delta de la vela?`, good: sg(d),
    bad: [{ t: sg(-d), why: "Restaste al revés. Delta = ASK − BID (compras agresivas menos ventas agresivas)." },
      { t: sg(A + B), why: "Eso es el volumen total, no el delta." },
      { t: sg(mx), why: "Ese es el delta del nivel más comprador, no el de la vela completa." },
      { t: sg(A), why: "Eso es solo el volumen comprado al ask; falta restar lo vendido al bid." },
      { t: sg(rows[0][2] - rows[3][1]), why: "Mezclaste niveles. El delta suma TODOS los niveles: total ASK menos total BID." }],
    e: `ASK total ${A} − BID total ${B} = ${sg(d)}.` };
},
function imbalance() {
  const top = base(), a = rnd(180, 520), b = rnd(40, 130), rows = [[top, rnd(30, 120), a], [tk(top - 0.25), b, rnd(60, 200)], [tk(top - 0.5), rnd(60, 200), rnd(60, 200)]];
  const r = Math.round(a / b * 100), same = Math.round(a / rows[0][1] * 100), yes = r >= 300;
  return { q: `Umbral de imbalance: 300%.<pre>PRECIO        BID x ASK\n${rows.map(x => px(x[0]) + "   " + String(x[1]).padStart(4) + " x " + String(x[2]).padStart(4)).join("\n")}</pre>¿Hay imbalance comprador en ${px(top)}?`, good: `${yes ? "Sí" : "No"}: ${a} ÷ ${b} = ${r}%`,
    bad: [{ t: `${same >= 300 ? "Sí" : "No"}: ${a} ÷ ${rows[0][1]} = ${same}%`, why: "Comparaste en horizontal. El imbalance se mide en DIAGONAL: ASK del nivel contra BID del nivel de abajo." },
      { t: `${!yes ? "Sí" : "No"}: ${a} ÷ ${b} = ${r}%`, why: `La cuenta está bien, pero ${r}% ${yes ? "sí" : "no"} alcanza el umbral de 300%.` },
      { t: `${Math.round(b / a * 100) >= 300 ? "Sí" : "No"}: ${b} ÷ ${a} = ${Math.round(b / a * 100)}%`, why: "Dividiste al revés: para imbalance comprador va el ASK arriba." },
      { t: `Sí: en ${px(top)} hay más ASK que BID, y eso basta`, why: "Más ASK que BID no es imbalance. Hace falta superar el ratio configurado, medido en diagonal." }],
    e: `ASK de ${px(top)} (${a}) contra BID de ${px(rows[1][0])} (${b}): ${r}%. Uno solo es ruido; se operan tres o más apilados, en un nivel clave.` };
},
function effort() {
  const up = pick([true, false]), w = up ? "comprador" : "vendedor", vol = rnd(18, 60) * 100, small = rnd(20, 60) * 10, i = rnd(0, 2);
  const S = [[`entran ${vol} contratos de volumen ${w} agresivo y el precio avanza ${rnd(25, 60)} puntos sin pausa`, "Esfuerzo y resultado coinciden: movimiento real. Continuación."],
    [`entran ${vol} contratos de volumen ${w} agresivo en un HVN y el precio avanza solo ${rnd(1, 4)} ticks`, `Mucho esfuerzo, poco resultado: absorción. Alguien grande recibe todo; preparar la reversión, pero esperar la reacción.`],
    [`el precio avanza ${rnd(25, 60)} puntos a través de un LVN con apenas ${small} contratos`, `Poco esfuerzo, mucho resultado: el lado contrario desapareció. Continuación; no ponerse en contra.`]];
  return { q: `En ${rnd(2, 5)} minutos ${S[i][0]}. ¿Qué te dice?`, good: S[i][1],
    bad: [...S.filter((_, k) => k !== i).map(s => ({ t: s[1], why: "Compara esfuerzo (volumen) contra resultado (recorrido). Son tres casos distintos." })),
      { t: i === 2 ? "Movimiento sin volumen: es falso y hay que operar en contra." : `Volumen ${w} muy alto: los ${w}es dominan, entrar ${up ? "largo" : "corto"} a mercado.`, why: i === 2 ? "Poco volumen con mucho recorrido significa que nadie se opone: es de los movimientos más peligrosos para quien va en contra." : "El volumen por sí solo no da dirección. Importa qué le hace ese volumen al precio." },
      { t: "Agotamiento: el volumen cae vela a vela mientras el precio sigue avanzando.", why: "El agotamiento se ve a lo largo de varias velas con volumen decreciente; aquí se describe un solo tramo." }],
    e: "Volumen grande + precio lo acompaña = continuación. Volumen grande + precio quieto = absorción. Poco volumen + precio corre = sin oposición." };
},
function wall() {
  const n = rnd(3, 12) * 100, p = base(), side = pick(["comprador", "vendedor"]);
  const S = [["crece conforme el precio se acerca y, al ser golpeado, aguanta", "Stack con absorción: defensa real. Es el único caso que confirma el nivel."],
    ["desaparece justo antes de que el precio lo toque", "Pull: era señuelo o el defensor cambió de idea. El nivel probablemente cede."],
    ["se va moviendo junto con el precio, siempre a la misma distancia, y nunca se ejecuta", "Layering dinámico: presión psicológica sin intención de ejecutar. No vale como soporte ni resistencia."],
    ["recibe golpes, se consume y el precio lo atraviesa y se queda al otro lado", "El defensor falló y queda atrapado: sus salidas alimentan la continuación."],
    ["sigue ahí, quieto, pero el precio todavía no lo ha tocado", "Solo dice que hay liquidez mostrada. No se sabe si aguantará hasta que lo prueben."]];
  const i = rnd(0, 4);
  return { q: `En el heatmap hay un muro ${side} de ${n} contratos en ${px(p)}. El muro ${S[i][0]}. ¿Cómo lo lees?`, good: S[i][1],
    bad: sample(S.filter((_, k) => k !== i), 3).map(s => ({ t: s[1], why: "Lo que cuenta no es el tamaño del muro sino qué hace cuando el precio llega: crece, se va, se mueve, aguanta o cede." }))
      .concat([{ t: `Con ${n} contratos es un muro grande: ${side === "comprador" ? "comprar" : "vender"} delante de él con el stop detrás.`, why: "Operar un muro solo por su tamaño es el error número uno. La liquidez mostrada se puede cancelar." }]),
    e: "La liquidez se puede falsear; la reacción después del ataque, no." };
},
function stoprun() {
  const ins = pick(["NQ", "ES", "MNQ"]), up = pick([true, false]), lvl = up ? "el máximo del día anterior" : "el mínimo de la sesión", n = rnd(150, 900), ice = rnd(120, 700);
  const dirW = up ? "arriba" : "abajo", opp = up ? "vendedor" : "comprador", same = up ? "comprador" : "vendedor";
  const S = [
    [`Al mismo tiempo aparece un iceberg ${opp} de ${ice} contratos que absorbe todo; se sigue negociando volumen pero el precio ya no se extiende.`, `Double Whammy: los stops dan la liquidez y el iceberg la recoge. Operar la reversión cuando el precio se aleje.`],
    [`No aparece ningún iceberg. El precio no logra sostenerse más allá del nivel, la agresión cambia de lado y nadie grande acompaña.`, `Dumb & Dumber: stop run sin dinero grande detrás. Operar en contra cuando la agresión gira; stop más allá del origen del barrido.`],
    [`No hay absorción en contra. El precio se estabiliza más allá del nivel, lo retestea y vuelven las burbujas ${same}as.`, `Stop & Hold: el barrido fue aceptado. Entrar a favor en el retesteo; inválido si el precio reentra del todo en la zona.`]];
  const I = [
    [`Sin stop run previo, el precio llega con fuerza a ${lvl}, choca con un iceberg ${opp} de ${ice}, se golpea varias veces con rango estrecho y se aleja rápido.`, `Titanic: el iceberg aguanta y rechaza. Entrada conservadora en el retesteo; objetivo la zona de liquidez opuesta.`],
    [`Sin stop run previo, un iceberg ${opp} de ${ice} defiende ${lvl}, pero la agresión sigue, lo atraviesa y el precio acepta al otro lado. Luego vuelve a la zona y no la recupera.`, `Breaking Ice: la defensa falló. Los atrapados salen y alimentan el movimiento hacia ${dirW}; entrar a favor tras el retesteo fallido.`]];
  const all = [...S.map(s => [`El precio rompe ${lvl} hacia ${dirW} y se dispara un stop run de ${n} contratos. ${s[0]}`, s[1]]), ...I];
  const i = rnd(0, 4);
  return { q: `${ins}. ${all[i][0]} ¿Qué setup es y qué corresponde hacer?`, good: all[i][1],
    bad: all.filter((_, k) => k !== i).map(s => ({ t: s[1], why: "Árbol de decisión: ¿hubo stop run? ¿Hay iceberg en contra? ¿El precio aguanta o falla más allá del nivel? ¿El iceberg resiste o se rompe?" })),
    e: "Stop run + iceberg contrario = Double Whammy. Stop run que falla = Dumb & Dumber. Stop run aceptado = Stop & Hold. Iceberg que aguanta = Titanic. Iceberg que se rompe = Breaking Ice." };
},
function sweep() {
  const up = pick([true, false]), w = up ? "comprador" : "vendedor", trend = pick([true, false]);
  const q = trend ? `El mercado viene en tendencia ${up ? "alcista" : "bajista"}. Tras un retroceso aparece un sweep ${w} que barre varios niveles; no hay absorción en contra, el CVD acompaña y el precio aguanta.`
    : `El precio lleva un recorrido largo hacia ${up ? "arriba" : "abajo"}. En el extremo aparece un sweep ${w} enorme, pero el rango de la vela es pequeño, el CVD queda plano y se ve un iceberg absorbiendo.`;
  const good = trend ? "Sweep a favor de tendencia. No entrar en la vela del sweep: esperar un retroceso pequeño con agresión contraria cada vez menor y entrar a favor."
    : "Sweep de clímax (contra tendencia). No ir en contra de inmediato: esperar a que rompa la estructura menor y falle el retesteo; stop más allá del extremo del sweep.";
  return { q: q + " ¿Cómo lo operas?", good,
    bad: [{ t: trend ? "Sweep de clímax. Esperar a que rompa la estructura menor y falle el retesteo para entrar en contra." : "Sweep a favor de tendencia. Esperar un retroceso pequeño y entrar a favor.", why: "Mira si hay continuación o no después del sweep: con continuación es de tendencia; con rango pequeño y absorción es clímax." },
      { t: `Entrar ${up ? "largo" : "corto"} a mercado en la misma vela del sweep: alguien grande tiene prisa y hay que ir con él.`, why: "El sweep no es la señal. La señal es la reacción posterior. Entrar en la vela del sweep es comprar el peor precio." },
      { t: `Entrar ${up ? "corto" : "largo"} de inmediato: todo sweep es una cacería de stops que se revierte.`, why: "Un sweep puede continuar. Ir en contra sin confirmación es adivinar." },
      { t: "No significa nada: un sweep es ruido de algoritmos de alta frecuencia.", why: "Sí dice algo: que alguien necesita liquidez ya. Falta saber si es para continuar o para atrapar." }],
    e: "Pregunta útil: ¿este sweep es para continuar el movimiento o para destruir la posición de alguien?" };
},
function hidden() {
  const side = pick(["ASK", "BID"]), tr = rnd(5, 15), vol = rnd(40, 160), pas = vol - rnd(1, 8), p = base(), sell = side === "ASK";
  return { q: `Alerta de tu bot:<pre>HIDDEN ORDER · NQ · Side: ${side}\nTranche Size: ${tr}   Volume: ${vol}   Active: ${vol - pas}   Passive: ${pas}   Price: ${px(p)}</pre>¿Qué está pasando en ${px(p)}?`,
    good: `Un ${sell ? "vendedor" : "comprador"} oculto ya recibió ${vol} contratos mostrando solo ${tr} cada vez. Posible ${sell ? "resistencia" : "soporte"}; falta ver la reacción.`,
    bad: [{ t: `Un ${sell ? "comprador" : "vendedor"} oculto ya recibió ${vol} contratos mostrando solo ${tr} cada vez. Posible ${sell ? "soporte" : "resistencia"}; falta ver la reacción.`, why: `Lado ${side}: la orden oculta está en el ${side.toLowerCase()}, o sea ${sell ? "vende" : "compra"}.` },
      { t: `Un ${sell ? "comprador" : "vendedor"} agresivo acaba de ${sell ? "comprar" : "vender"} ${vol} contratos a mercado: seguirlo.`, why: `Casi todo el volumen es PASIVO (${pas} de ${vol}): quien manda aquí es el que espera, no el que golpea.` },
      { t: `Se dispararon ${vol} contratos de stops en bloques de ${tr}.`, why: "Un stop run es volumen a mercado. Aquí el volumen es pasivo y se repone por tramos: es un iceberg." },
      { t: `Señal de ${sell ? "venta" : "compra"} confirmada: entrar ya con el stop a ${tr} ticks.`, why: "Un iceberg no garantiza giro: puede romperse. Y el tramo de la orden no tiene nada que ver con tu stop." }],
    e: `Mostraba ${tr} y ejecutó ${vol}: es un iceberg en el ${side.toLowerCase()}. Si aguanta los golpes, Titanic; si lo cruzan y aceptan, Breaking Ice.` };
},
function cvd() {
  const p1 = base(), up = pick([true, false]), p2 = tk(p1 + (up ? 1 : -1) * rnd(6, 25)), c1 = rnd(8, 30) * 100 * (up ? 1 : -1), div = pick([true, false]);
  const c2 = div ? Math.round(c1 * rnd(55, 85) / 100) : Math.round(c1 * rnd(115, 150) / 100);
  const good = div ? `Divergencia: nuevo ${up ? "máximo" : "mínimo"} con menos agresión. Es un aviso, no una entrada; falta absorción, estructura y reacción.` : `Confirmación: precio y CVD avanzan juntos. La tendencia tiene calidad.`;
  return { q: `Primer ${up ? "máximo" : "mínimo"}: precio ${px(p1)}, CVD ${c1}. Segundo ${up ? "máximo" : "mínimo"}: precio ${px(p2)}, CVD ${c2}. ¿Qué lectura haces?`, good,
    bad: [{ t: div ? `Confirmación: precio y CVD avanzan juntos. La tendencia tiene calidad.` : `Divergencia: nuevo ${up ? "máximo" : "mínimo"} con menos agresión. Aviso de debilidad.`, why: `Compara el CVD de los dos extremos: pasó de ${c1} a ${c2}.` },
      { t: `Divergencia: señal de entrada. ${up ? "Vender" : "Comprar"} a mercado con el stop en el segundo ${up ? "máximo" : "mínimo"}.`, why: "La divergencia es un aviso, no un gatillo. Sola produce muchas entradas tempranas." },
      { t: `El CVD ${c2 > 0 ? "positivo" : "negativo"} indica quién tiene razón: operar a favor del signo.`, why: "El CVD dice quién es más agresivo, no quién tiene razón." },
      { t: "No se puede comparar: el CVD se reinicia en cada vela.", why: "El CVD es acumulado durante la sesión; justamente por eso se comparan dos extremos." }],
    e: "CVD = esfuerzo; precio = resultado. Lo que se opera es la relación entre los dos." };
}],
/* ---------- NIVEL 3 ---------- */
n3: [
function gamma() {
  const pos = pick([true, false]), up = pick([true, false]);
  const act = (p, u) => (p ? (u ? "venden" : "compran") : (u ? "compran" : "venden")), eff = p => (p ? "amortiguan" : "amplifican");
  const mk = (p, u) => `Los dealers ${act(p, u)} futuros y ${eff(p)} el movimiento.`;
  return { q: `Modelo clásico de inventario: el mercado está en gamma ${pos ? "positiva" : "negativa"} y el precio ${up ? "sube" : "baja"}. ¿Qué hace la cobertura de los dealers?`, good: mk(pos, up),
    bad: [{ t: `Los dealers ${act(!pos, up)} futuros y ${eff(!pos)} el movimiento.`, why: "Ese es el comportamiento del régimen contrario." },
      { t: `Los dealers ${act(pos, up)} futuros y ${eff(!pos)} el movimiento.`, why: "La acción está bien pero el efecto no: ir contra el movimiento amortigua; ir a favor amplifica." },
      { t: `Los dealers ${act(!pos, up)} futuros y ${eff(pos)} el movimiento.`, why: "El efecto está bien pero la acción no cuadra con él." },
      { t: `Nada: la gamma ${pos ? "positiva" : "negativa"} solo indica que el precio va a ${pos ? "subir" : "bajar"}.`, why: "El signo de la gamma NO predice dirección. Indica si la cobertura frena o empuja el movimiento que ya existe." }],
    e: "Gamma positiva: venden cuando sube y compran cuando baja (resorte). Gamma negativa: compran cuando sube y venden cuando baja (gasolina)." };
},
function conv() {
  const q = rnd(6200, 6900) / 10, r = +(MARKET.ratio || 41.5).toFixed(2), name = pick(["call wall", "put wall", "gamma flip"]), g = tk(q * r);
  return { q: `El ${name} de QQQ está en ${q.toFixed(2)}. Hoy NQ cotiza ${px(tk(r * (q + rnd(-3, 3))))} cuando QQQ cotiza a una razón NQ/QQQ de ${r}. ¿En qué precio de NQ marcas el nivel?`, good: px(g),
    bad: [{ t: px(tk(q * 40)), why: "Usaste una razón fija de 40. La razón cambia cada día: se calcula con los precios de hoy." },
      { t: px(tk(q * 100 / 2.4)), why: "Ese factor es inventado. La conversión es nivel de QQQ × (precio NQ ÷ precio QQQ)." },
      { t: px(tk(q + r * 100)), why: "Sumaste en lugar de multiplicar." },
      { t: px(tk(q * (r + 1))), why: "La razón quedó mal calculada: revisa NQ ÷ QQQ." }],
    e: `${q.toFixed(2)} × ${r} = ${px(g)}. Es una aproximación: el futuro y el ETF no se mueven idénticos.` };
},
function netgex() {
  const a = rnd(-300, 300) / 100, better = pick([true, false]), b = +(a + (better ? 1 : -1) * rnd(40, 160) / 100).toFixed(2), f = x => (x > 0 ? "+" : "") + x.toFixed(2);
  const good = better ? `La estructura mejora: lo que importa es que pasó de ${f(a)} a ${f(b)}. ${b < 0 ? "Sigue negativa, pero la presión bajista pierde fuerza." : "Gana soporte."}`
    : `La estructura se deteriora: pasó de ${f(a)} a ${f(b)}. ${b > 0 ? "Sigue positiva, pero pierde fuerza: reducir el sesgo alcista." : "El desequilibrio de puts domina cada vez más."}`;
  return { q: `Lectura intradía de Net GEX (State): hace 15 minutos ${f(a)}, ahora ${f(b)}. ¿Cómo se interpreta?`, good,
    bad: [{ t: `${b > 0 ? "Positivo" : "Negativo"}: el mercado va a ${b > 0 ? "subir" : "bajar"}.`, why: "El signo no predice dirección." },
      { t: `${b > 0 ? "Positivo: día de rango asegurado, vender arriba y comprar abajo." : "Negativo: día de tendencia asegurado, operar rupturas."}`, why: "Esa regla es del modelo de inventario (interés abierto). State mide el desequilibrio del flujo NUEVO de la sesión; y además importa el cambio, no la foto." },
      { t: better ? `La estructura se deteriora: el número ${b < 0 ? "sigue negativo" : "es volátil"}.` : `La estructura mejora: el número ${b > 0 ? "sigue positivo" : "es volátil"}.`, why: "Compara las dos lecturas: la dirección del cambio es más importante que el signo." },
      { t: "No dice nada hasta el cierre: el GEX solo cambia una vez al día con el interés abierto.", why: "El GEX de interés abierto sí es diario; el de flujo intradía (State) cambia minuto a minuto." }],
    e: "Un negativo que mejora puede ser más constructivo que un positivo que cae rápido." };
},
function dex() {
  const pos = pick([true, false]), follows = pick([true, false]), n = rnd(8, 40);
  const good = follows ? `Flujo confirmado: DEX ${pos ? "positivo" : "negativo"} y el precio ${pos ? "sube" : "baja"} con él.` : `Flujo absorbido: aparece DEX ${pos ? "positivo" : "negativo"} y el precio no ${pos ? "sube" : "baja"}. Es señal de fuerza del lado contrario.`;
  return { q: `Aparece un pico de DEX order flow de ${pos ? "+" : "−"}${n} millones. En los minutos siguientes el precio ${follows ? (pos ? "sube y supera el máximo previo" : "cae y pierde el mínimo previo") : (pos ? "apenas rebota y no supera el máximo previo" : "ya no logra hacer un mínimo más bajo")}. ¿Qué concluyes?`, good,
    bad: [{ t: follows ? `Flujo absorbido: el pico fue demasiado grande para ser real.` : `Flujo confirmado: DEX ${pos ? "positivo" : "negativo"}, así que ${pos ? "comprar" : "vender"}.`, why: "El flujo es la causa posible; el precio es la prueba. Mira qué hizo el precio después." },
      { t: `${pos ? "Comprar" : "Vender"} en cuanto aparece el pico: el tamaño de la barra es la señal.`, why: "No mires solo el tamaño de la barra. Mira el resultado que produce en el precio." },
      { t: `El Aggregate DEX manda: si el acumulado del día es ${pos ? "positivo" : "negativo"}, entrar a su favor.`, why: "El Aggregate DEX da un sesgo acumulado, no un gatillo. Puede subir todo el día mientras el precio cae." },
      { t: "Un solo pico basta para declarar día de tendencia.", why: "Un pico aislado no es una secuencia. Hace falta flujo repetido y confirmado por el precio." }],
    e: "DEX positivo + precio sube = confirmado. DEX positivo sin subida = compras absorbidas. Lo mismo, al revés, con el negativo." };
},
function vanna() {
  const down = pick([true, false]);
  const good = down ? "Los dealers necesitan menos cobertura corta y recompran futuros: viento a favor, caídas que se compran." : "Los dealers necesitan más cobertura corta y venden futuros: las caídas se aceleran.";
  return { q: `Supuesto habitual: los dealers están vendidos en puts de protección y cubiertos con futuros vendidos. La volatilidad implícita ${down ? "baja durante varios días" : "sube de golpe"}. ¿Qué flujo de vanna esperas?`, good,
    bad: [{ t: down ? "Los dealers necesitan más cobertura corta y venden futuros: las caídas se aceleran." : "Los dealers necesitan menos cobertura corta y recompran futuros: viento a favor.", why: "Menos volatilidad encoge el delta de las puts; más volatilidad lo agranda." },
      { t: "Ninguno: la vanna solo actúa cuando el precio se mueve, no cuando cambia la volatilidad.", why: "Eso es gamma. Vanna es el cambio del delta cuando cambia la volatilidad implícita." },
      { t: "Ninguno hasta el vencimiento: la vanna es el efecto del paso del tiempo sobre el delta.", why: "Eso es charm. Vanna responde a la volatilidad; charm al tiempo." },
      { t: `${down ? "Compran" : "Venden"} opciones para ajustar su vega, sin tocar los futuros.`, why: "La cobertura de delta se hace con el subyacente; por eso el efecto llega al futuro." }],
    e: "Vanna: delta que cambia por la volatilidad. Charm: delta que cambia por el tiempo. Gamma: delta que cambia por el precio." };
},
function node() {
  const p = base(), d = rnd(8, 25), above = pick([true, false]), n = tk(p + (above ? d : -d)), add = pick([true, false]);
  const good = add ? `El nodo se está reforzando: es más probable una reacción clara ahí (freno, pinning o rechazo). Sigue sin decir si comprar o vender.` : `El nodo se está desmontando: su capacidad de contener el precio baja y es más fácil que lo atraviese.`;
  return { q: `Precio ${px(p)}. El ${above ? "Major Call" : "Major Put"} está en ${px(n)}, a ${d} puntos. La tabla Max Change GEX muestra cambios ${add ? "positivos" : "negativos"} repetidos en ese strike en 1, 5 y 10 minutos${add ? "" : " (la barra actual es más corta que su punto de referencia)"}. ¿Qué implica?`, good,
    bad: [{ t: add ? `El nodo se está desmontando: es más fácil que el precio lo atraviese.` : `El nodo se está reforzando: es más probable una reacción clara ahí.`, why: `Cambios ${add ? "positivos" : "negativos"} repetidos = se ${add ? "añade" : "quita"} gamma en ese strike.` },
      { t: `${above ? "Vender" : "Comprar"} al tocar ${px(n)}: el ${above ? "Major Call es resistencia" : "Major Put es soporte"} por definición.`, why: "No son soporte y resistencia fijos: son nodos que se construyen, se mueven y se desmontan durante la sesión." },
      { t: `${above ? "Comprar" : "Vender"} ya: el precio siempre es atraído al nodo más cercano.`, why: "Puede ser atraído, quedar clavado o atravesarlo. El nodo dice dónde mirar, no qué hacer." },
      { t: "Nada: el tamaño de la barra es lo único que importa.", why: "El tamaño dice dónde está la gamma. Max Change dice si se añade o se quita. Hacen falta los dos." }],
    e: "Un nodo grande que sigue creciendo se comporta distinto de uno grande que se está desmontando." };
},
function midrange() {
  const p = base(), w = rnd(24, 40), cw = tk(p + w + rnd(-2, 2)), pw = tk(p - w + rnd(-2, 2));
  return { q: `Net GEX positivo. Major Call en ${px(cw)}, Major Put en ${px(pw)}, precio en ${px(p)}. ¿Qué haces?`, good: "Esperar. El precio está en medio del rango gamma: poco recorrido hacia cualquiera de los dos lados. Buscar entrada cerca de un borde, con confirmación.",
    bad: [{ t: `Comprar ahora: gamma positiva significa mercado alcista.`, why: "Gamma positiva habla de estabilidad, no de dirección." },
      { t: `Comprar ahora con objetivo en el Major Call: está a solo ${px(cw - p)} puntos.`, why: "Entrar en el medio deja el objetivo cerca y el stop sin estructura: mala relación riesgo/beneficio." },
      { t: `Vender ahora con objetivo en el Major Put: en gamma positiva todo vuelve al centro.`, why: "Ya estás en el centro. La reversión a la media se opera desde los bordes." },
      { t: `Operar la ruptura del primer nivel que toque: en gamma positiva las rupturas se extienden.`, why: "Al revés: en gamma positiva las rupturas fallan más. Se extienden en gamma negativa." }],
    e: "Buena señal no significa buena ubicación. En medio del rango, lo correcto suele ser esperar." };
}],
/* ---------- NIVEL 4 ---------- */
n4: [
function size() {
  const c = pick(["NQ", "MNQ"]), acct = pick([10, 25, 50, 100, 150]) * 1000, rp = pick([0.25, 0.5, 0.75, 1]), sp = rnd(c === "NQ" ? 16 : 24, c === "NQ" ? 60 : 120) / 4;
  const budget = acct * rp / 100, per = sp * PV[c], n = Math.floor(budget / per), o = c === "NQ" ? "MNQ" : "NQ";
  const txt = k => (k < 1 ? "0: no operar (o pasar al micro); no se estrecha el stop" : String(k));
  return { q: `Cuenta de ${usd(acct)}, riesgo de ${rp}% por operación, stop de ${sp} puntos en ${c}. ¿Cuántos contratos?`, good: txt(n),
    bad: [{ t: txt(Math.ceil(budget / per) === n ? n + 1 : Math.ceil(budget / per)), why: "Redondeaste hacia arriba. Siempre hacia abajo: si no cabe, no cabe." },
      { t: txt(Math.floor(budget / (sp * PV[o]))), why: `Usaste el valor por punto de ${o}.` },
      { t: txt(Math.floor(budget / (sp * PV[c] / 4))), why: "Usaste el valor del tick con una distancia en puntos." },
      { t: txt(Math.floor(acct * rp / per)), why: "Olvidaste dividir el porcentaje entre 100." },
      { t: txt(Math.max(1, n + 2)), why: "Ese número no sale de la cuenta: presupuesto ÷ (puntos de stop × valor del punto)." }],
    e: `${usd(budget)} de presupuesto ÷ (${sp} × $${PV[c]} = ${usd(per)}) = ${(budget / per).toFixed(2)} → ${txt(n)}.` };
},
function sl() {
  const long = pick([true, false]), e = base(), dist = rnd(20, 70) / 4, ext = tk(e + (long ? -dist : dist)), buf = pick([4, 6, 8, 12, 16]), good = tk(ext + (long ? -1 : 1) * buf * 0.25);
  return { q: `Entras ${long ? "largo" : "corto"} en ${px(e)}. La vela de absorción que justifica la entrada tiene su ${long ? "mínimo" : "máximo"} en ${px(ext)}. Usas un colchón de ${buf} ticks. ¿Dónde va el stop?`, good: px(good),
    bad: [{ t: px(tk(ext + (long ? 1 : -1) * buf * 0.25)), why: "Pusiste el colchón del lado equivocado: el stop quedó DENTRO de la estructura, donde lo barre el ruido." },
      { t: px(ext), why: "Sin colchón. El NQ suele hacer una última sonda al extremo antes de moverse." },
      { t: px(tk(ext + (long ? -1 : 1) * buf)), why: `Tomaste los ${buf} ticks como ${buf} puntos. Un tick es 0.25.` },
      { t: px(tk(e + (long ? -1 : 1) * buf * 0.25)), why: "Mediste el colchón desde la entrada. El stop se ancla a la estructura, no a la entrada." }],
    e: `${long ? "Mínimo" : "Máximo"} ${px(ext)} ${long ? "−" : "+"} ${buf} × 0.25 = ${px(good)}. Si el precio llega ahí, la lectura estaba equivocada.` };
},
function rmult() {
  const long = pick([true, false]), s = long ? 1 : -1, e = base(), risk = rnd(24, 60) / 4, rew = tk(risk * rnd(60, 320) / 100), slp = tk(e - s * risk), tp = tk(e + s * rew), r = rew / risk, ok = r >= 1.5;
  const f = x => x.toFixed(2) + "R";
  return { q: `${long ? "Largo" : "Corto"} en ${px(e)}, stop en ${px(slp)}, primer objetivo (VWAP) en ${px(tp)}. ¿Cuánto paga y se toma la operación? (mínimo 1.5R)`, good: `${f(r)} · ${ok ? "sí cumple" : "no se toma"}`,
    bad: [{ t: `${f(r)} · ${ok ? "no se toma" : "sí cumple"}`, why: `La cuenta está bien, pero ${f(r)} ${ok ? "sí" : "no"} alcanza el mínimo de 1.5R.` },
      { t: `${f(risk / rew)} · ${risk / rew >= 1.5 ? "sí cumple" : "no se toma"}`, why: "Dividiste al revés: es beneficio ÷ riesgo." },
      { t: `${f(r + 1)} · sí cumple`, why: "Sumaste una unidad de más. R = puntos hasta el objetivo ÷ puntos hasta el stop." },
      { t: `${f(r)} · ${ok ? "sí cumple" : "sí cumple si acerco el stop " + px(risk / 2) + " puntos"}`, why: "Acercar el stop para que cuadre la cuenta rompe la lógica de la entrada: el stop va donde la idea deja de ser cierta." }].filter(b => ok ? true : true),
    e: `Beneficio ${px(rew)} pts ÷ riesgo ${px(risk)} pts = ${f(r)}.` };
},
function expect() {
  const p = pick([30, 35, 40, 45, 50, 55, 60]), W = pick([1, 1.5, 2, 2.5, 3]), ex = p / 100 * W - (1 - p / 100), f = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2) + "R";
  return { q: `Un setup acierta el ${p}% de las veces. Cuando gana paga ${W}R y cuando pierde cuesta 1R. ¿Cuál es su esperanza por operación?`, good: `${f(ex)} · ${ex > 0 ? "tiene ventaja" : ex === 0 ? "ni gana ni pierde" : "pierde dinero"}`,
    bad: [{ t: `${f(p / 100 * W)} · tiene ventaja`, why: "Olvidaste restar las pérdidas: el (100 − acierto)% de las veces pierdes 1R." },
      { t: `${f(-ex || 0.1)} · ${-ex > 0 ? "tiene ventaja" : "pierde dinero"}`, why: "Signo invertido." },
      { t: `${f(W - 1)} · tiene ventaja`, why: "Eso ignora el porcentaje de aciertos." },
      { t: p >= 50 ? `${f(ex)} · ${ex > 0 ? "pierde dinero" : "tiene ventaja"}` : `${f(ex)} · pierde dinero porque acierta menos de la mitad`, why: "Acertar menos del 50% no implica perder: depende de cuánto paga cada acierto." }],
    e: `${p}% × ${W}R − ${100 - p}% × 1R = ${f(ex)}.` };
},
function playbook() {
  const S = [["Gamma positiva y día de balance. El precio llega al VAH, que coincide con VWAP +2; hay absorción vendedora y el CVD diverge.", "Setup de rechazo en el borde: vender, stop sobre el extremo de la vela de absorción, objetivo VWAP/POC."],
    ["Día de balance. El precio está justo en el POC, sin nivel cerca; aparece una burbuja compradora grande.", "No operar: en medio del rango no hay ventaja, por buena que parezca la señal."],
    ["Gamma negativa. El precio sale del área de valor con burbujas a favor, vuelve a tocar el borde y este aguanta con el CVD acompañando.", "Ruptura y aceptación: entrar a favor en el retesteo, stop dentro del valor, objetivo el siguiente nodo."],
    ["Tendencia alcista. El precio retrocede a un muro que antes fue consumido; las ventas a mercado no logran romperlo y los límites de compra se recargan.", "Retesteo de liquidez: comprar a favor de la tendencia, stop bajo el muro, objetivo la siguiente zona de liquidez."],
    ["El footprint muestra absorción compradora en el VAL, pero el heatmap muestra que el muro comprador acaba de desaparecer y el GEX está cruzando el flip hacia abajo.", "No operar: las herramientas se contradicen. La falta de confluencia es la señal."],
    ["Tendencia clara. El precio entra en un LVN y lo recorre con poco volumen y sin oposición.", "Travesía de LVN: a favor, objetivo el HVN del otro lado. No ponerse en contra."]];
  const i = rnd(0, 5);
  return { q: `${S[i][0]} ¿Qué dice el playbook?`, good: S[i][1],
    bad: sample(S.filter((_, k) => k !== i), 3).map(s => ({ t: s[1], why: "Recorre el proceso: contexto, zona, liquidez, confirmación. El setup sale de la combinación, no de una sola pista." }))
      .concat([{ t: "Entrar a mercado con la mitad del tamaño para no perder el movimiento y añadir si confirma.", why: "Entrar sin las condiciones del setup es FOMO con otro nombre." }]),
    e: "Si falta una condición, no es el setup. No operar es una decisión válida y frecuente." };
}]
};

/* ---------- AFIRMACIONES: V = verdadera, F = falsa creíble con su corrección ---------- */
const FACTS = {
n0: { V: [
  "Una prop firm puede ganar dinero con las cuotas de evaluación aunque el trader no pase.",
  "En una prop firm el capital real del trader es el drawdown permitido, no el tamaño anunciado de la cuenta.",
  "El resultado del negocio con prop firms es lo cobrado menos evaluaciones, reintentos, activaciones y datos.",
  "Una cuenta fondeada de una prop firm puede seguir siendo simulada: lo dice su contrato.",
  "Un stop de venta, al dispararse, se convierte en una orden a mercado y consume liquidez del bid.",
  "Estar primero en un precio no garantiza la ejecución: depende del algoritmo de casación de la bolsa.",
  "El margen que pide el bróker no es tu pérdida máxima ni tu presupuesto de riesgo.",
  "El NQ suele tener menos contratos por nivel que el ES, así que la misma orden lo desplaza más.",
  "El precio solo cambia de nivel cuando las órdenes agresivas agotan la liquidez pasiva de ese nivel.",
  "El precio de un CFD lo publica el bróker; el del futuro sale de un libro central en la bolsa.",
  "El contrato continuo sirve para ver historia, pero las órdenes se envían a un vencimiento concreto.",
  "Con datos de nivel 1 solo ves el resultado final: precio, mejor bid y ask, y volumen."],
 F: [
  ["Pasar la evaluación de una prop firm ya es haber ganado dinero.", "Solo has ganado cuando lo cobrado supera todo lo pagado en evaluaciones, reintentos y activación."],
  ["El trading en una prop firm funciona como un sueldo fijo del negocio.", "No hay sueldo: hay reparto de ganancias, sujeto a reglas y topes."],
  ["Una cuenta de $50,000 de una prop firm te permite perder $50,000.", "Solo puedes perder el drawdown máximo; al tocarlo, la cuenta se cierra."],
  ["Como el tick del NQ vale $5 y el del ES $12.50, operar NQ siempre arriesga menos.", "El NQ recorre muchos más puntos; con el mismo número de contratos el riesgo real suele ser mayor."],
  ["Un stop loss garantiza el precio de salida.", "Un stop se vuelve orden a mercado: en un hueco o con poca liquidez se ejecuta peor."],
  ["Una orden límite de compra por debajo del precio es agresiva porque quiere comprar barato.", "Es pasiva: espera en el libro y aporta liquidez. Agresiva es la que cruza el spread."],
  ["Si en el DOM hay más contratos en el bid que en el ask, el precio subirá.", "El DOM muestra intención; esas órdenes se pueden cancelar. Lo que mueve el precio son las ejecuciones."],
  ["El MNQ se mueve la décima parte de puntos que el NQ.", "Se mueve los mismos puntos; lo que es diez veces menor es el valor de cada punto."],
  ["El volumen que muestra tu bróker de CFD es el volumen real del Nasdaq.", "Es solo el volumen de ese bróker, o un dato sintético. El real está en el futuro."],
  ["Con datos de nivel 2 puedes ver quién repone una orden iceberg.", "Nivel 2 agrega por precio. Hace falta dato por orden (MBO) para ver recargas."],
  ["Los primeros cinco minutos de la sesión regular son los más fiables porque hay más volumen.", "Hay volumen, pero también más barridos y ruido; el VWAP aún tiene pocos datos."]] },
n1: { V: [
  "El mercado busca todo el tiempo dos cosas: liquidez y un precio donde ambos lados acepten negociar.",
  "En un día de tendencia, el precio puede caminar pegado a la banda +1 o +2 del VWAP durante horas.",
  "Un POC diario que coincide con el semanal y el mensual pesa más que uno aislado.",
  "En balance, el centro del rango es la peor zona para abrir una operación.",
  "Un perfil con dos panzas separadas por un LVN indica que el valor migró durante la sesión.",
  "Una ruptura del área de valor sin volumen y con CVD débil que vuelve rápido suele dar una reversión fuerte.",
  "El VWAP de la sesión regular y el de la sesión completa pueden dar zonas de valor distintas.",
  "El Initial Balance es el rango de la primera hora de la sesión regular.",
  "En descubrimiento de precio lo correcto es esperar a que se forme un balance nuevo, no perseguir."],
 F: [
  ["El POC es el precio donde el mercado pasó más tiempo.", "Ese es el POC de tiempo (TPO). El POC de volumen es donde se negoció más volumen; no siempre coinciden."],
  ["El área de valor contiene el 70% del rango de precios del día.", "Contiene cerca del 70% del VOLUMEN, no del rango."],
  ["Si el precio toca VWAP +2 hay que vender: está estadísticamente caro.", "La banda no es señal. En tendencia el precio se queda en las bandas; hace falta contexto y order flow."],
  ["Un HVN es una zona que el precio cruza rápido porque ya se negoció todo ahí.", "Al revés: en el HVN el precio rota. Lo que se cruza rápido es el LVN."],
  ["Cuando el precio sale del área de valor, lo más probable siempre es que vuelva.", "Depende de si acepta o rechaza. Con aceptación el valor migra y volver al centro deja de ser el escenario base."],
  ["El VWAP es una media móvil suavizada, como una EMA.", "Es el precio medio ponderado por volumen desde el inicio de la sesión; no es una media de cierres."],
  ["Un poor high es un máximo con muy poco volumen total en la vela.", "Es un máximo sin rechazo claro: varias velas con el mismo extremo o volumen en ambos lados arriba."],
  ["En balance conviene operar las rupturas, porque el rango acumula energía.", "En balance las rupturas fallan más. Se operan los bordes hacia el centro hasta que haya aceptación afuera."],
  ["Un naked POC pierde validez al día siguiente.", "Sigue siendo referencia hasta que el precio lo revisite."]] },
n2: { V: [
  "El CVD indica qué lado es más agresivo, no qué lado tiene razón.",
  "No es la acción la que decide la dirección, sino la reacción que viene después.",
  "La absorción puede terminar en reversión o en continuación; por eso se opera la reacción.",
  "Un stop run no es una señal de giro: es la forma en que el mercado encuentra liquidez.",
  "Para confirmar un iceberg hace falta que la recarga se repita varias veces en el mismo nivel.",
  "Mover una orden límite más cerca del precio muestra intención; pagar el spread a mercado es acción.",
  "Un muro que sigue al precio a distancia constante y nunca se ejecuta no vale como soporte.",
  "Cuando un nivel que absorbía se rompe y es aceptado, suele acelerar el precio en esa dirección.",
  "Un iceberg en medio de la nada vale menos que uno en un máximo previo, el VWAP o un extremo de sesión.",
  "El imbalance se mide en diagonal porque el ask de un nivel compite con el bid del nivel inferior.",
  "Burbujas pesadas con el precio avanzando son continuación, no absorción."],
 F: [
  ["Mucho volumen en la columna ASK significa que el precio va a subir.", "Significa que alguien pagó el ask. Si el precio no sube, hay un vendedor pasivo más grande."],
  ["Un muro grande en el heatmap es soporte o resistencia fiable por su tamaño.", "Los muros se retiran. Vale por lo que aguanta cuando lo golpean."],
  ["Toda retirada de liquidez (pull) es spoofing.", "Puede ser gestión de riesgo o un cambio de intención legítimo."],
  ["Al ver absorción hay que entrar de inmediato para conseguir el mejor precio.", "Se opera la reacción: recuperación del nivel, ruptura de estructura o retesteo."],
  ["Un iceberg siempre provoca una reversión.", "Puede romperse (Breaking Ice), y entonces alimenta el movimiento contrario a quien lo puso."],
  ["Tras un stop run, lo correcto es operar siempre en contra.", "Depende de quién esté activo después: si el barrido es aceptado y defendido, se sigue (Stop & Hold)."],
  ["Una divergencia de CVD es una señal de entrada por sí sola.", "Es un aviso. Necesita ubicación, absorción y reacción."],
  ["Si el precio sube con poco volumen, el movimiento es débil y hay que venderlo.", "Poco esfuerzo con mucho resultado indica que los vendedores desaparecieron: continuación."],
  ["Un solo nivel con imbalance del 400% es una zona operable.", "Uno solo suele ser ruido. Se buscan tres o más apilados, con volumen y en un nivel clave."],
  ["El heatmap muestra las operaciones ejecutadas y el footprint las órdenes en espera.", "Al revés: heatmap = liquidez en espera; footprint = ejecutado."],
  ["En el setup Titanic el stop va lo más ajustado posible, pegado al iceberg.", "Va más allá de la zona o del extremo: suele haber una última sonda que barre los stops ajustados."]] },
n3: { V: [
  "El GEX calculado con interés abierto es una estimación: no muestra la posición real de los dealers.",
  "El Net GEX de un modelo de flujo intradía mide el desequilibrio de posiciones nuevas de la sesión, no el inventario total.",
  "En una lectura intradía de Net GEX, la dirección del cambio suele importar más que el signo.",
  "Un nodo grande de gamma puede atraer al precio, clavarlo o servir de punto de ruptura.",
  "El Aggregate DEX puede seguir subiendo mientras el precio hace mínimos más bajos.",
  "Una prima grande en calls no implica una apuesta alcista: puede ser cobertura o parte de un spread.",
  "Las zonas con muy poca gamma entre dos nodos funcionan como tramos de tránsito rápido.",
  "El Major Call puede quedar por debajo del Major Put; esa franja se trata como zona de decisión.",
  "Trasladar un nivel de QQQ a NQ es una aproximación, porque la razón entre ambos cambia.",
  "Con la volatilidad implícita cayendo, el flujo de vanna más habitual es de compra de futuros."],
 F: [
  ["Gamma positiva significa que el mercado va a subir.", "Significa que la cobertura amortigua. No da dirección."],
  ["El call wall es una resistencia fija que no se mueve durante la sesión.", "Los nodos se construyen, se desplazan y se desmontan con el flujo intradía."],
  ["Si el Aggregate DEX es positivo, hay que comprar.", "Es un sesgo acumulado, no un gatillo. Sin confirmación del precio puede estar siendo absorbido."],
  ["Una barra de call GEX grande por encima del precio es alcista.", "Solo indica dónde hay convexidad al alza. Puede ser objetivo, zona de toma de ganancias o punto de giro."],
  ["Vanna mide cuánto cambia el delta cuando pasa el tiempo.", "Eso es charm. Vanna responde a cambios en la volatilidad implícita."],
  ["El GEX de interés abierto se actualiza tick a tick durante la sesión.", "El interés abierto se publica una vez al día. Lo que cambia intradía son los modelos basados en flujo."],
  ["En gamma negativa las rupturas fallan más y conviene operar la reversión.", "En gamma negativa los movimientos se amplifican: las rupturas se extienden más."],
  ["Un bloque enorme de puts confirma que los institucionales esperan una caída.", "Muy a menudo es protección de una cartera comprada."],
  ["Si el precio toca el Major Call, se vende: es la regla.", "El nodo dice dónde mirar. La dirección la confirman el flujo y la respuesta del precio."],
  ["Con Net GEX positivo en un modelo de flujo intradía, los dealers están largos de gamma.", "No necesariamente: ese dato es desequilibrio de flujo clasificado, no el inventario de los dealers."]] },
n4: { V: [
  "Una señal que acierta el 56% de las veces puede perder dinero si sus fallos son más grandes y además paga comisión.",
  "Si la cuenta de contratos da cero, no se opera; no se estrecha el stop para que quepa.",
  "El objetivo se coloca un poco antes del nivel, porque muchos quieren salir exactamente ahí.",
  "Una buena señal en una mala ubicación sigue siendo una mala operación.",
  "Si la razón de la entrada desaparece, se sale aunque el precio no haya tocado el stop.",
  "Tres pérdidas seguidas son normales incluso en un setup con ventaja real.",
  "Los resultados se revisan por sesiones, no por cada ejecución suelta.",
  "Cuando los datos se contradicen, lo correcto suele ser reducir tamaño o quedarse fuera.",
  "Un stop pegado a un extremo obvio está justo donde se acumulan los stops de todos.",
  "En cuentas de fondeo, el riesgo se calcula sobre el drawdown permitido, no sobre el tamaño nominal.",
  "Pasar a dinero real depende de cumplir criterios medibles en simulador, no de una fecha."],
 F: [
  ["El stop se pone a la distancia que te deje operar el número de contratos que quieres.", "Al revés: el stop lo define la estructura y el tamaño sale de la cuenta."],
  ["Si pruebas 240 versiones de una señal, la que mejor salió ya demuestra que tiene ventaja.", "Entre tantas pruebas alguna sale bien por azar: hay que comprobarla con datos nuevos."],
  ["Un setup con 40% de aciertos no puede ser rentable.", "Con 2R por acierto: 0.4 × 2 − 0.6 = +0.2R por operación."],
  ["Si el objetivo queda a menos de 1.5R, se acerca el stop hasta que cuadre.", "Eso mete el stop dentro del ruido. Si no cuadra, no hay operación."],
  ["El order flow sirve sobre todo para subir el porcentaje de aciertos.", "Su ventaja es dar invalidaciones precisas: saber rápido cuándo estás equivocado."],
  ["Tras dos pérdidas, conviene doblar el tamaño para recuperar en la siguiente.", "Eso rompe el riesgo por operación. Tras el límite diario se apaga la pantalla."],
  ["En gamma negativa se usa el mismo tamaño y un stop más corto, porque el mercado se mueve más rápido.", "Se usa stop más amplio y tamaño menor: la volatilidad se expande."],
  ["La métrica más importante al empezar es la ganancia en dólares de la semana.", "Es el porcentaje de operaciones dentro del plan: mide disciplina, no suerte."],
  ["Si una operación va en contra pero la idea sigue siendo buena, se aleja el stop.", "El stop marca dónde la idea deja de ser cierta. Moverlo es cambiar la tesis después de entrar."],
  ["Se puede tener a la vez una posición en ES y otra en NQ para diversificar el riesgo.", "Están muy correlacionados: es la misma exposición duplicada."],
  ["Un setup rentable debe abandonarse tras tres pérdidas seguidas.", "Regla de las 20: se ejecuta 20 veces al pie de la letra antes de juzgarlo."]] }
};

/* ---------- MOTOR ---------- */
function fromGen(g, lv) {
  for (let k = 0; k < 30; k++) {
    const x = g(), seen = new Set([x.good]), bad = [];
    for (const b of shuffle(x.bad)) if (b && !seen.has(b.t)) { seen.add(b.t); bad.push(b); if (bad.length === 3) break; }
    if (bad.length === 3) return { key: lv + "." + g.name, lv, q: x.q, e: x.e, o: shuffle([{ t: x.good, good: true }, ...bad]) };
  }
  return null;
}
function fromFacts(lv) {
  const P = FACTS[lv], falseMode = Math.random() < 0.5;
  if (falseMode) { const f = pick(P.F);
    return { key: lv + ".facts", lv, q: "Tres de estas afirmaciones son correctas. ¿Cuál es la <b>FALSA</b>?", e: "Corrección: " + f[1],
      o: shuffle([{ t: f[0], good: true }, ...sample(P.V, 3).map(t => ({ t, why: "Esta es correcta. La falsa era otra." }))]) }; }
  const v = pick(P.V);
  return { key: lv + ".facts", lv, q: "Solo una de estas afirmaciones es <b>correcta</b>. ¿Cuál?", e: "La correcta: " + v,
    o: shuffle([{ t: v, good: true }, ...sample(P.F, 3).map(f => ({ t: f[0], why: f[1] }))]) };
}
/* Reparte la mitad en generadores y la mitad en afirmaciones; los generadores que más fallas pesan más. */
function buildExam(levels, n, miss) {
  const gens = levels.flatMap(lv => GEN[lv].map(g => ({ g, lv, w: 1 + 2 * (miss[lv + "." + g.name] || 0) })));
  const out = [], used = new Set(), half = Math.ceil(n * 0.6);
  while (out.length < half && used.size < gens.length) {
    const pool = gens.filter(x => !used.has(x.g)), tot = pool.reduce((a, x) => a + x.w, 0); let r = Math.random() * tot, c = pool[0];
    for (const x of pool) { r -= x.w; if (r <= 0) { c = x; break; } }
    used.add(c.g); const q = fromGen(c.g, c.lv); if (q) out.push(q);
  }
  const texts = new Set();
  for (let guard = 0; out.length < n && guard < 200; guard++) { const q = fromFacts(pick(levels)), k = q.o.find(o => o.good).t; if (!texts.has(k)) { texts.add(k); out.push(q); } }
  return shuffle(out);
}
