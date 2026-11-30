/* ============ NEMOTECNIAS, LECTURA DE DIRECTOS Y PROMEDIO DE ENTRADAS ============ */
/* Una por lección: frase corta o sigla para recordar la idea sin releerla. */
const MNEMO = {
futuro: "«Pizarra o revendedor»: el futuro es la pizarra que todos ven; el CFD es el precio del revendedor.",
contrato: "«Veinte y dos, cinco y medio»: NQ $20 el punto y $5 el tick; MNQ $2 el punto y $0.50 el tick. Meses: <b>H-M-U-Z</b>, «Hoy Me Uno al Zoom» (marzo, junio, septiembre, diciembre).",
ordenes: "«El que espera pone la mesa, el que llega se la come»: pasivo = límite = pone liquidez; agresivo = mercado = la consume.",
datos: "«1 el marcador, 2 las gradas, 3 cada aficionado»: nivel 1 resultado, nivel 2 cuánto hay por precio, nivel 3 cada orden.",
esnq: "«ES es un río ancho, NQ un río estrecho»: la misma lluvia sube mucho más el estrecho.",
pisos: "<b>C-U-C-E</b>: Contexto, Ubicación, Confirmación, Entrada. «Con Un Café Entro»: nunca antes del café.",
amt: "<b>B-D-D</b>: Balance, Desbalance, Descubrimiento. «Bordes, De frente, Detente»: operar bordes, ir a favor, esperar.",
vp: "«Montaña y valle»: en la montaña (HVN) el precio acampa; por el valle (LVN) pasa corriendo.",
acepta: "«Si se queda, se muda; si vuelve, fue visita»: aceptación es mudanza del valor; rechazo es una visita corta. Formas: P de «Para arriba», b de «bajó».",
vwap: "«El VWAP es la báscula»: encima pesa más el comprador, debajo el vendedor. Bandas 1-2-3: «normal, ojo, no persigas».",
incompleta: "«Lo que queda a medias, se termina»: extremo con números en los dos lados, extremo que se revisita.",
regla: "<b>A-D-R</b>: ¿quién Ataca?, ¿quién Defiende?, ¿cuál fue la Reacción? «La acción pregunta, la reacción responde».",
footprint: "«Izquierda vende, derecha compra»: bid a la izquierda (ventas a mercado), ask a la derecha (compras a mercado).",
delta: "«El CVD es el esfuerzo, el precio es la nota»: mucho estudio y mala nota = absorción.",
imbalance: "«En diagonal y de a tres»: se compara en diagonal y solo cuentan tres o más apilados.",
absorcion: "«Golpes al muro» contra «gasolina que se acaba»: absorción es pegar y no pasar; agotamiento es avanzar sin fuerza.",
heatmap: "<b>S-P-A</b>: Stack (ponen más), Pull (lo quitan), Absorb (aguanta el golpe). «Si Pone Aguanta» solo vale cuando de verdad lo golpean.",
iceberg: "«Enseña la punta, esconde el bloque»: si un nivel mostraba 10 y ya ejecutó 60, hay iceberg.",
stoprun: "«Los stops no se cazan, se caen como dominó»: es stop <i>run</i>, no stop <i>hunt</i>. Pista: columna llena de un lado y ceros en el otro.",
cinco: "<b>T-B-D-D-S</b>: «Titanic choca, Breaking rompe, Double junta, Dumb falla, Stop aguanta». Titanic = iceberg resiste · Breaking Ice = iceberg cede · Double Whammy = stop run + iceberg · Dumb &amp; Dumber = stop run que falla · Stop &amp; Hold = stop run aceptado.",
bigtrades: "<b>Q-M-D</b>: ¿Quién?, ¿Movió?, ¿Dónde? «Quien no mueve, queda atrapado».",
opciones: "«Gamma precio, Vanna volatilidad, Charm calendario»: <b>G-P, V-V, C-C</b>.",
gex: "«Positiva resorte, negativa gasolina»: el resorte devuelve; la gasolina aviva lo que ya arde. El signo nunca dice hacia dónde.",
state: "«Barra grande, estación; sin barras, autopista»: en los nodos el precio para, gira o acelera; entre nodos corre.",
leergex: "<b>U-E-C-S-G</b>: Ubicación, Estructura, Cambio, Sesgo, Gatillo. «Un Elefante Camina Sin Galopar»: en orden y sin prisa. «El flujo acusa, el precio dicta sentencia».",
vanna: "«Miedo baja, dealers compran; miedo sube, dealers venden».",
flow: "«Mapa, motor y foto»: GEX es el mapa, el flujo es el motor, el COT es la foto de la semana.",
framework: "<b>R-U-R</b>: Régimen, Ubicación, Respuesta, antes de elegir setup. Y <b>C-U-C-E</b> para ejecutarlo.",
playbook: "«Una receta, veinte veces»: un solo setup, veinte repeticiones, antes de tocar nada.",
sltp: "«El stop donde muere la idea, el objetivo donde vive el siguiente nivel». Y «si no da 1.5, no hay trato».",
riesgo: "«Primero el stop, después el tamaño; nunca al revés». Cuenta: dinero ÷ (puntos × valor), <b>siempre hacia abajo</b>.",
condiciones: "<b>N-M-C-V-P</b>: Noticias, Medio del rango, Contradicción, Vacío, Prisa. «No Me Conviene, Vuelvo Pronto».",
mente: "«20 antes de juzgar, 3 y se apaga»: veinte repeticiones por setup; tres pérdidas y se cierra el día."
};

/* Qué es cada panel de los directos del canal (leído de los directos del 30-nov-2026). */
const SCREEN = [
["Mapa de calor (centro)", "Franjas brillantes = órdenes límite esperando. Burbujas verdes = compras a mercado; rojas = ventas a mercado. El número dentro es el tamaño.", "¿El muro crece, se va o aguanta cuando lo golpean?"],
["Línea de CVD (debajo)", "Delta acumulado de la sesión. Sube si domina la compra agresiva; baja si domina la venta.", "¿El precio acompaña al CVD o se queda quieto mientras el CVD se mueve?"],
["Columnas COB · SVP · CQC · Delta (derecha)", "COB = libro actual. SVP = perfil de volumen de la sesión (rojo vendido, verde comprado). Delta = neto por precio.", "¿Dónde está el POC de hoy y de qué lado está el precio?"],
["Medidores Hidden Ask / Hidden Bid", "Volumen de órdenes ocultas (icebergs) detectado en cada lado. Es lo mismo que te avisa tu bot.", "¿Hay un lado oculto mucho mayor que el otro, justo en un nivel?"],
["Imbalance Live · mBid · mAsk", "Desequilibrio actual del libro y volumen a mercado de cada lado.", "Solo como apoyo: cambia cada segundo."],
["Gráficos pequeños (izquierda)", "NQ en marcos mayores con perfil: POC, VAH y VAL del día y previos.", "¿El precio está en un borde o en medio del valor?"],
["Líneas GEX en la escalera", "Niveles de gamma convertidos a precio de NQ.", "¿Qué nodo queda más cerca y a qué distancia?"],
["Panel GEX (directo de miembros)", "Zero gamma, major positive y major negative, net GEX y la tabla Max Change por ventanas de 1 a 30 minutos.", "Los cinco pasos del piso 3, en orden."]
];
const STREAM_SEEDS = [
["1dAA0hLoez4", "NQ Bookmap Live · mapa de calor de NQ", 0], ["Q1FbOHlr5oI", "NQ Footprint Live · velas de 1 y 5 min", 0], ["PwgMjuVQjzM", "NQ y ES Bookmap Live", 0],
["WCnkXFp_F0c", "NQ/NDX · Gamma (GEX) + order flow, sesión de Nueva York", 1], ["SLa-gvJGTxg", "Gamma en tiempo real · ES, NQ y oro", 1], ["qC8XybNb1Es", "ES Heatmap Live", 0], ["UmwkYz26ITo", "ES/SPX · Gamma (GEX) + order flow", 1]
];
const CASE = { when: "30-nov-2026, 09:57 a 10:00 hora de Nueva York", rows: [
["Ubicación", "NQ cerca de 26,975–27,020. Zero gamma en 26,839; major positive en 27,217; major negative en 26,657. El precio está unos 140 puntos sobre el zero gamma y unos 240 bajo el nodo positivo: en medio del rango."],
["Estructura", "Net GEX de flujo +0.64: positivo pero pequeño. Sobre el zero gamma, lo esperable es más rotación que tendencia."],
["Cambio", "Max Change: en 10 minutos se quitó gamma en 27,217 (−0.051) y en 5 minutos se añadió en 26,832 (+0.022). El nodo de arriba se debilita; el de abajo se refuerza."],
["Flujo en el mapa de calor", "El CVD cayó con fuerza hasta −565 y el precio no hizo mínimos nuevos: siguió rotando entre 27,00x y 27,06x. Ventas agresivas sin avance."],
["Órdenes ocultas", "Hidden Ask 2.56 contra Hidden Bid −0.43: más venta oculta que compra oculta en ese momento."],
["Lectura con las reglas", "Señales cruzadas (ventas absorbidas abajo, venta oculta arriba) y precio en medio del rango. Por el playbook: <b>no hay operación</b>. Lo que se vigila: un rechazo con absorción cerca de 27,217, o la reacción en 26,839."]
] };

/* Aplica las reglas del playbook a lo que el alumno dice que ve. No es una señal: es un comprobador de reglas. */
function readLive(o) {
  const no = (t, w) => ({ ok: false, t, w });
  if (o.news === "si") return no("No operar", "Hay una noticia de alto impacto cerca: el libro se vacía y las reglas dejan de funcionar.");
  if (o.loc === "medio") return no("No operar", "El precio está en medio del rango. Sin ubicación, cualquier señal es ruido. Espera a que llegue a un nivel.");
  if (o.react === "no") return no("Esperar", "Todavía no viste la reacción. Se opera la reacción, no la acción: espera un reclaim, una ruptura de estructura menor o un retesteo débil.");
  const S = (t, e, sl, tp) => ({ ok: true, t, e, sl, tp });
  if (o.ev === "stoprun") {
    if (o.liq === "aguanta" && o.resp === "noavanza") return S("Double Whammy", "Stop run absorbido por liquidez contraria: reversión.", "Más allá del extremo del barrido.", "Zona de liquidez opuesta o centro del rango.");
    if (o.resp === "avanza" && o.liq !== "aguanta") return S("Stop & Hold", "El barrido fue aceptado: a favor, en el retesteo.", "Justo dentro de la zona del stop run.", "Siguiente piscina de liquidez.");
    if (o.resp === "noavanza" || o.resp === "gira") return S("Dumb & Dumber", "El barrido falló sin dinero grande detrás: en contra.", "Más allá del origen del stop run.", "Centro del rango.");
    return no("No está claro", "Tras el stop run falta saber si el precio aguanta más allá del nivel o falla. Sigue mirando.");
  }
  if (o.ev === "iceberg") {
    if (o.liq === "aguanta" && (o.resp === "noavanza" || o.resp === "gira")) return S("Titanic", "El iceberg aguanta y el precio rechaza: con el iceberg.", "Más allá de la zona del iceberg.", "Zona de liquidez opuesta, VWAP o pivote previo.");
    if (o.liq === "rompe") return S("Breaking Ice", "El iceberg cedió y el precio aceptó: contra el iceberg, tras el retesteo fallido.", "Más allá de la zona del iceberg roto.", "Siguiente nivel en la dirección de la ruptura.");
    return no("Esperar", "Un iceberg solo no decide: falta ver si aguanta los golpes o se rompe.");
  }
  if (o.liq === "retira") return no("No operar", "La liquidez se retiró antes del contacto. Ese muro no era un nivel.");
  if (o.ctx === "balance") {
    if ((o.loc === "borde" || o.loc === "extremo") && o.resp === "noavanza" && o.liq === "aguanta") return S("Rechazo en el borde", "Balance + borde + absorción: de vuelta hacia el valor.", "Detrás del extremo recién formado.", "Centro del rango: VWAP o POC.");
    if (o.resp === "avanza" && o.cvd === "acompana") return no("Cuidado", "En balance las rupturas fallan más. Solo vale si el precio pasa tiempo fuera y el retesteo del borde aguanta.");
    return no("No operar", "En balance solo se operan los bordes con absorción confirmada.");
  }
  if (o.ctx === "tendencia") {
    if (o.loc === "lvn" && o.liq === "aguanta") return S("Defensa del LVN", "Quienes crearon el LVN lo defienden: a favor de la tendencia.", "Al otro lado del retesteo.", "Siguiente liquidez pasiva o nivel clave.");
    if (o.loc === "zona" && o.liq === "aguanta" && o.resp === "noavanza") return S("Retesteo de liquidez", "La zona ya defendida vuelve a aguantar: a favor de la tendencia.", "Detrás de la zona.", "Siguiente zona de liquidez.");
    if (o.loc === "borde" && o.resp === "noavanza" && o.liq === "aguanta") return S("Retroceso al VWAP o al borde", "La agresión contraria es absorbida en el retroceso: a favor.", "Al otro lado del VWAP o del borde.", "Banda ±2 o extremo previo.");
    if (o.resp === "avanza" && o.cvd === "acompana" && o.ev === "sweep") return S("Sweep a favor de tendencia", "Esperar un retroceso pequeño con agresión contraria menguante.", "Detrás del sweep.", "Siguiente piscina de liquidez.");
  }
  if (o.ctx === "contra") return no("No operar", "Vas contra la tendencia mayor sin un setup de reversión completo. Es la forma más cara de aprender.");
  return no("No hay setup", "Lo que describes no coincide con ningún setup del playbook. Si falta una condición, no es el setup.");
}

/* Promedio de entradas. Regla dura: el riesgo total contra el MISMO stop nunca supera el presupuesto. */
function avgCalc(o) {
  const pv = o.c === "NQ" ? 20 : 2, dir = o.dir === "long" ? 1 : -1, fills = o.fills.filter(f => f.q > 0 && f.p > 0);
  if (!fills.length) return { err: "Escribe al menos una entrada con precio y contratos." };
  const n = fills.reduce((a, f) => a + f.q, 0), avg = fills.reduce((a, f) => a + f.p * f.q, 0) / n;
  const riskPts = dir * (avg - o.stop);
  if (!(riskPts > 0)) return { err: dir > 0 ? "En un largo el stop debe estar por debajo del precio medio." : "En un corto el stop debe estar por encima del precio medio." };
  const risk = riskPts * pv * n, left = o.budget - risk, out = { n, avg, riskPts, risk, left };
  if (o.next > 0) { const d = dir * (o.next - o.stop); out.addErr = d <= 0 ? "Ese precio ya está al otro lado del stop." : null; out.add = d > 0 ? Math.max(0, Math.floor(left / (d * pv))) : 0;
    if (out.add > 0) { const N = n + out.add; out.newAvg = (avg * n + o.next * out.add) / N; out.newRisk = dir * (out.newAvg - o.stop) * pv * N; } }
  if (o.tp > 0) out.r = dir * (o.tp - avg) / riskPts;
  return out;
}
console.assert((r => r.n === 3 && Math.abs(r.avg - 27005) < 1e-9 && r.risk === 90 && r.add === 5)(avgCalc({ c: "MNQ", dir: "long", fills: [{ p: 27010, q: 1 }, { p: 27002.5, q: 2 }], stop: 26990, budget: 200, next: 27000, tp: 0 })), "avgCalc self-check");
