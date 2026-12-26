/* ============ LECCIONES DE CONCEPTOS DE PRECIO (ICT) Y SU LECTURA CON ORDER FLOW ============
   Salen de los apuntes de @ronin_ce y @l3o394 (TikTok), contados con otras palabras. Son definiciones de sus autores, no estadísticas:
   cada lección dice cómo comprobarlas. Ninguna da señal de compra o venta. */
const CON_F = q => `<p class="dim">Fuente de estudio: apuntes de ${q} en TikTok, resumidos con otras palabras. Son reglas de su autor, sin estadística publicada que las respalde.</p>`;

addLesson("n1", "incompleta", {id:"fvg", t:"Huecos de precio: FVG, hueco invertido y huecos de apertura", s:"Un FVG (fair value gap) es la zona que una vela rápida deja entre la mecha de la vela anterior y la mecha de la siguiente. Ahí casi no hubo negociación en los dos sentidos. Muchos traders vigilan si el precio vuelve a esa zona, sobre todo a su mitad.",
h:`<h3>Cómo se marca</h3>
<ul><li><b>FVG alcista:</b> el mínimo de la tercera vela queda por encima del máximo de la primera. El hueco es lo que hay entre los dos.</li>
<li><b>FVG bajista:</b> el máximo de la tercera queda por debajo del mínimo de la primera.</li>
<li><b>CE (mitad del hueco):</b> el punto medio. Con bordes en 27,010 y 27,030, la CE es 27,020.</li>
<li><b>Relleno completo:</b> el precio llega al borde más lejano: el de abajo si es alcista, el de arriba si es bajista.</li>
<li><b>Hueco invertido (IFVG):</b> una vela cierra con el cuerpo al otro lado. La zona deja de servir en su sentido y se estudia en el contrario.</li></ul>
<h3>Huecos de apertura</h3>
<div class="tw"><table><tr><th>Hueco</th><th>Entre qué precios</th></tr>
<tr><td>NDOG · de día nuevo</td><td>Cierre de las 17:00 y reapertura de las 18:00, hora de Nueva York</td></tr>
<tr><td>NWOG · de semana nueva</td><td>Cierre del viernes a las 17:00 y apertura del domingo a las 18:00</td></tr></table></div>
<p>Los apuntes lo llaman «sesgo gratis», pero no lo es: el precio a veces tarda días en volver, o no vuelve. Es un nivel, no una dirección.</p>
<h3>Qué añade el order flow</h3>
<p>Un FVG suele coincidir con un valle de volumen (LVN) o con imbalances apilados. El dibujo solo dice <b>dónde</b> mirar. La reacción se comprueba con absorción, delta y aceptación, como en cualquier otro nivel.</p>${CON_F("@ronin_ce")}`,
err:"Creer que todo hueco se tiene que rellenar y ponerse en contra de un impulso solo porque dejó un FVG atrás.",
haz:"En 5 minutos marca diez FVG de una sesión pasada con su mitad. Apunta cuántos se tocaron el mismo día, cuántos aguantaron y cuántos se invirtieron. Esa es tu estadística, no la del curso."});

addLesson("n1", "tipodia", {id:"ciclo", t:"El ciclo del día: acumulación, manipulación y distribución", s:"El modelo AMD cuenta el día en tres actos: el precio se queda en rango, sale por el lado equivocado y vuelve, y después recorre el camino de verdad. Sirve para ordenar lo que ya pasó en Asia, Londres y Nueva York; no avisa de antemano cuál es el acto actual.",
h:`<h3>Los tres actos, en lenguaje de subasta</h3>
<div class="tw"><table><tr><th>Acto</th><th>Qué se ve</th><th>Nombre en este curso</th></tr>
<tr><td>Acumulación</td><td>Rango estrecho, a menudo en Asia</td><td>Balance</td></tr>
<tr><td>Manipulación</td><td>Sale del rango, barre un extremo y regresa</td><td>Ruptura fallida</td></tr>
<tr><td>Distribución</td><td>Se va con fuerza por el otro lado</td><td>Desequilibrio</td></tr></table></div>
<p>«Manipulación» es el nombre del modelo, no una prueba de que alguien lo hizo a propósito. Lo comprobable es que la ruptura no encontró aceptación.</p>
<h3>Horas clave (Nueva York)</h3>
<ul><li><b>18:00</b> apertura del día de futuros · <b>00:00</b> medianoche · <b>10:00</b> primera media hora ya digerida.</li>
<li>Secundarias: <b>08:30</b> si hay dato, <b>09:30</b> apertura de acciones y <b>13:00</b> tarde.</li>
<li>El precio de apertura de esas horas se usa como nivel: interesa si se cruza con fuerza y luego se retestea.</li></ul>
<h3>Máximo y mínimo de la noticia</h3>
<p>Son los extremos de la vela de un minuto en que sale el dato. Quedan como referencia porque ahí se acumulan stops de los dos lados. Si se toma uno y el precio lo rechaza, el otro es un destino posible, no seguro.</p>
<h3>Sesgo del día, en orden</h3>
<ol><li>Máximo y mínimo del día anterior y huecos en diario y 4 horas.</li><li>Extremos iguales sin barrer.</li><li>Qué tomó Londres: si barrió un extremo y lo rechazó, el plan de los apuntes es mirar hacia el lado contrario.</li><li>Si la sesión anterior ya recorrió mucho, es más probable un rango.</li></ol>${CON_F("@ronin_ce")}`,
err:"Ver «manipulación» en cualquier movimiento que va en tu contra y mantener la posición esperando la «distribución». Sin regreso al rango y aceptación, no hay segundo acto.",
haz:"Con cinco sesiones guardadas, dibuja el rango de Asia y anota si Londres barrió un extremo, si volvió al rango y hacia dónde fue Nueva York. Cuenta también los días que no encajan."});

addLesson("n1", "rango", {id:"velasvol", t:"Velas por volumen, día interior y giro de doble distribución", s:"Una vela por volumen se cierra al negociarse una cantidad fija de contratos, no al pasar el tiempo. Así cada vela pesa lo mismo: si sale alta, el mercado estaba fino; si sale corta, alguien aguantó. Ayuda a ver aceptación y agotamiento sin el ruido de las horas muertas.",
h:`<h3>Cómo se lee una vela por volumen</h3>
<ul><li><b>Mismo volumen y mucho rango:</b> poca liquidez en contra; el precio viaja.</li>
<li><b>Mismo volumen y poco rango:</b> aceptación, o absorción si está en un extremo.</li>
<li><b>Varias velas seguidas cada vez más cortas</b> en un extremo: el empuje se agota.</li></ul>
<p>El tamaño se elige según el contrato y la hora: con 2,000 contratos por vela, una apertura forma muchas y la madrugada, casi ninguna. No compares el MNQ con el NQ usando el mismo número.</p>
<h3>Día interior</h3>
<p>Todo el rango queda dentro del rango del día anterior. Es balance comprimido. Varios seguidos con áreas de valor solapadas dejan un borde claro: interesa la ruptura con <b>más volumen</b> y sin respuesta inmediata del otro lado, no el primer toque.</p>
<h3>Giro de una doble distribución</h3>
<p>Tras un movimiento brusco quedan dos campanas separadas por un valle, y lo normal es suponer continuación. La idea contraria necesita pruebas en orden: venta agresiva que ya no baja el precio, después compra agresiva <b>sostenida</b>, y el precio de vuelta en el valle.</p>
<h3>Dos cifras de los apuntes, con cuidado</h3>
<p>Sin verificar: según los apuntes, un perfil en «b» que cierra por encima del POC se extiende el 78 % de las veces, y una «P» que cierra por debajo, el 80 %, con una muestra de 150. No indican mercado, fechas ni reglas exactas. Aun dando la muestra por buena, el margen de error ronda ±7 puntos. Es una hipótesis para probar.</p>${CON_F("@l3o394")}`,
err:"Creer que cambiar de tipo de vela crea ventaja. Solo cambia cómo se agrupan las mismas operaciones; el nivel y la confirmación siguen haciendo falta.",
haz:"Abre el mismo tramo en 1 minuto y en velas por volumen. Busca el extremo de la sesión y compara cuál de los dos enseña antes que el empuje se acortaba."});

addLesson("n2", "stoprun", {id:"sfp", t:"Ruptura fallida (SFP): leer la trampa con el delta", s:"Un SFP (swing failure pattern) es romper un máximo o un mínimo importante y cerrar de vuelta dentro. Quien entró en la ruptura queda atrapado y su salida empuja en contra. El delta dice si de verdad hubo gente atrapada: agresión fuerte en la ruptura y ningún avance.",
h:`<h3>Las pruebas de la trampa, en orden</h3>
<ol><li>El precio llega a un extremo que <b>otros ven</b>: máximo del día anterior, extremos iguales, borde de balance.</li>
<li>Lo cruza con mucho más volumen que las velas previas, concentrado en la punta.</li>
<li><b>Arriba:</b> delta muy positivo y no avanza. <b>Abajo:</b> delta muy negativo y no avanza.</li>
<li>Cierra dentro, y el delta cambia de signo mientras recupera los niveles pequeños que perdió.</li></ol>
<p>Falta una y no es trampa: puede ser una pausa antes de seguir. En marcos cortos el patrón pesa menos y manda la tendencia mayor.</p>
<h3>El delta que se desenrolla</h3>
<p>Los apuntes lo llaman <b>delta unwind</b>: un lado llevaba el control, el volumen sube pero ya no avanza, el nivel se prueba varias veces y desaparecen los imbalances. Cuando ese lado cierra, el CVD se deshace en sentido contrario.</p>
<h3>El error opuesto: ir siempre en contra</h3>
<p>Vender porque «ya subió mucho» es peligroso. Si el precio se frena arriba en rango, conserva su último mínimo y entra venta agresiva que no lo hunde, los atrapados son los vendidos y su recompra es gasolina para seguir.</p>
<div class="tw"><table><tr><th>Pregunta</th><th>Giro</th><th>Continuación</th></tr>
<tr><td>¿Quién ataca sin avanzar?</td><td>El que rompió</td><td>El que va en contra</td></tr>
<tr><td>¿Se perdió la estructura?</td><td>Sí</td><td>No</td></tr></table></div>${CON_F("@l3o394")}`,
err:"Entrar en contra con la primera mecha. La mecha no prueba nada hasta que la vela cierra dentro y la agresión cambia de bando.",
haz:"Busca tres rupturas de máximo o mínimo previo. En cada una anota delta de la vela, si avanzó y dónde cerró. Decide si fue SFP o ruptura válida antes de mirar lo que vino después."});

addLesson("n2", "sfp", {id:"cisd", t:"CISD, order block y bloque de rechazo", s:"Son tres nombres para el sitio donde cambió el control. CISD es el precio de apertura de la última vela contraria cuando el mercado la supera con un cierre. Order block es esa misma zona si el precio se aleja y vuelve más tarde. Bloque de rechazo es la mecha que barrió un extremo.",
h:`<h3>Definiciones que se pueden comprobar</h3>
<div class="tw"><table><tr><th>Concepto</th><th>Cómo se marca (caso alcista)</th><th>Cuándo pesa más</th></tr>
<tr><td>CISD · cambio en el estado de entrega</td><td>Una vela alcista cierra por encima de la <b>mecha</b> de la última bajista. El nivel es la <b>apertura</b> de esa bajista</td><td>La vela bajista había barrido un mínimo o tocado una zona mayor; en 1 h, 4 h o diario</td></tr>
<tr><td>Order block</td><td>La misma zona, pero el precio primero se va y después regresa</td><td>Si dejó un FVG al salir</td></tr>
<tr><td>Bloque de rechazo</td><td>La mecha que barrió liquidez y rechazó un nivel; se vigila su mitad</td><td>A favor del destino del día y con un CISD en el marco menor</td></tr></table></div>
<p>En el caso bajista todo se da la vuelta. Hay autores que piden solo superar la apertura y no la mecha: elige una definición, escríbela y no la cambies a mitad de una prueba.</p>
<h3>Liquidez «fabricada»</h3>
<p>Antes de llegar al nivel, el precio gira un poco antes y deja un pequeño extremo. Quien entró temprano pone ahí su stop. Si después se barre ese extremo y se toca el nivel, los apuntes esperan una reacción más limpia. Nadie tiene que haberlo «fabricado»: basta con que los stops estén en el mismo sitio.</p>
<h3>Traducción a order flow</h3>
<p>En un footprint, un CISD real enseña imbalances del nuevo lado y un delta que empuja. Si el cierre supera la vela con delta pobre, es un dibujo sin participantes detrás.</p>${CON_F("@ronin_ce")}`,
err:"Marcar un order block en cada vela contraria. Si el gráfico está lleno de zonas, siempre habrá una que «funcionó» y no habrás aprendido nada.",
haz:"En 15 minutos marca solo los CISD que nacieron de un barrido. Anota si el precio volvió a la apertura de la vela, si reaccionó y qué enseñaba el delta."});

addLesson("n4", "planesperfil", {id:"modelo", t:"MMXM, Fibonacci y SMT: del dibujo a una lista comprobable", s:"Un modelo junta varias piezas: destino, barrido, zona, disparo y stop. MMXM describe un viaje de ida y vuelta desde un rango; Fibonacci mide el retroceso; SMT compara el NQ con el ES. Ninguna pieza vale sola: valen si puedes escribirlas antes y contar cuántas veces fallan.",
h:`<h3>Las piezas</h3>
<ul><li><b>Destino (DOL):</b> el extremo o hueco hacia el que apunta la idea. Sin destino no hay operación.</li>
<li><b>MMXM:</b> rango original, bajada con dos pausas, zona mayor, y vuelta que rompe primero la pausa 2 y luego la 1. Entrar en la pausa 2 es antes y más arriesgado. Parejas de marcos: 15 min con 1 min, 1 h con 5 min, 4 h con 15 min.</li>
<li><b>SMT:</b> un índice hace un extremo nuevo y el otro no. Avisa de que el movimiento no va acompañado; no dice cuándo gira.</li></ul>
<h3>Retroceso de Fibonacci</h3>
<p>Los apuntes usan 0.5, 0.62, 0.705 y 0.79. Impulso de 27,000 a 27,100, medido desde arriba:</p>
<pre>0.5   → 27,050
0.62  → 27,038
0.705 → 27,029.5
0.79  → 27,021</pre>
<p>Son proporciones, no imanes: con cuatro niveles en 100 puntos casi siempre habrá uno cerca. Solo suman si coinciden con otra zona que ya tenías marcada.</p>
<h3>El modelo «Powell» de los apuntes, como lista</h3>
<ol><li>¿La mecha barrió liquidez y rechazó una zona?</li><li>¿Había un extremo previo junto a la mitad de la mecha?</li><li>¿Hay destino claro a favor?</li><li>¿SMT entre NQ y ES? (deseable)</li><li>¿Disparo en 1 o 3 minutos: rechazo, hueco invertido o CISD?</li></ol>
<p><b>Ojo con su stop de 5 a 10 puntos, que es muy corto:</b> en NQ una sola vela de un minuto puede recorrer más que eso, así que el ruido puede sacarte aunque la idea sea buena. El stop va donde la idea deja de valer; si no cabe en tu riesgo, no se opera.</p>${CON_F("@ronin_ce")}`,
err:"Sumar confluencias hasta que alguna dé permiso. Cinco conceptos sacados del mismo precio no son cinco pruebas independientes.",
haz:"Escribe el modelo en cinco casillas de sí o no. Revisa treinta casos pasados sin saltarte los malos y anota acierto, ganancia media y pérdida media en R. Con menos no saques conclusiones."});

MNEMO.fvg = "«<b>Tres velas, un hueco, una mitad</b>». Cierre al otro lado: se invierte.";
MNEMO.ciclo = "<b>A-M-D</b>: «Aprieta, Miente, Despega». Sin vuelta al rango no hay mentira.";
MNEMO.velasvol = "«<b>Mismos contratos: alta viaja, corta aguanta</b>».";
MNEMO.sfp = "«<b>Rompe, grita, no avanza, vuelve</b>». Las cuatro o nada.";
MNEMO.cisd = "«<b>Cierra sobre la mecha, marca la apertura</b>». Si se va y vuelve, order block.";
MNEMO.modelo = "«<b>Destino, barrido, zona, disparo, stop</b>». Si no lo puedes contar, no es un modelo.";

FACTS.n1.V.push(
  "En un FVG alcista, el hueco va del máximo de la primera vela al mínimo de la tercera.",
  "La CE de un FVG es la mitad del hueco.",
  "Un FVG se considera hueco invertido cuando una vela cierra con el cuerpo al otro lado.",
  "En el ciclo AMD, la manipulación equivale a una ruptura fallida del rango de acumulación.",
  "En las velas por volumen, todas las velas completas tienen los mismos contratos.",
  "Un día interior queda entero dentro del rango del día anterior: es balance comprimido.");
FACTS.n1.F.push(
  ["Todo FVG acaba rellenándose el mismo día: es un hueco obligatorio.", "Muchos huecos quedan abiertos días o no se tocan. Es un nivel, no una obligación."],
  ["La acumulación del ciclo AMD es el tramo en que el precio recorre más distancia.", "Ese es la distribución; en la acumulación el precio está en rango."],
  ["Una vela por volumen muy alta indica que hubo más contratos que en las demás velas.", "Todas tienen los mismos contratos: si es alta, había poca liquidez en contra."]);
FACTS.n2.V.push(
  "En una ruptura fallida (SFP) por arriba se espera delta muy positivo sin avance y cierre de vuelta dentro.",
  "Un CISD alcista marca la apertura de la última vela bajista superada con un cierre.",
  "Un order block es la misma zona del CISD cuando el precio se aleja primero y vuelve después.");
FACTS.n2.F.push(
  ["Una mecha por encima del máximo previo ya confirma la ruptura fallida o SFP.", "Hace falta que la vela cierre dentro y que la agresión cambie de lado."],
  ["El CISD se marca en el cierre de la vela que rompe.", "Se marca en la apertura de la última vela contraria."]);
FACTS.n4.V.push(
  "En un modelo con SMT, un índice hace un extremo nuevo y el otro no lo confirma.",
  "Un nivel de Fibonacci solo suma al modelo si coincide con una zona marcada antes.");
FACTS.n4.F.push(["En el modelo, cinco confluencias de Fibonacci, SMT y huecos son cinco pruebas independientes.", "Casi todas salen del mismo precio: repiten información, no la multiplican."]);

GEN.n1.push(function fvgMitad() {
  const up = pick([true, false]), w = rnd(3, 12) * 2, lo = 27000 + rnd(0, 80), hi = lo + w, ce = lo + w / 2, f = x => x.toLocaleString("en-US");
  return { q: up ? `En un FVG alcista, el máximo de la primera vela es ${f(lo)} y el mínimo de la tercera es ${f(hi)}. ¿Dónde está la CE?` : `En un FVG bajista, el mínimo de la primera vela es ${f(hi)} y el máximo de la tercera es ${f(lo)}. ¿Dónde está la CE?`, good: f(ce),
    bad: [{ t: f(lo), why: "Ese es el borde de abajo del hueco, no su mitad." }, { t: f(hi), why: "Ese es el borde de arriba del hueco, no su mitad." }, { t: f(hi + w / 2), why: "Mediste desde fuera del hueco." }, { t: f(lo - w / 2), why: "Mediste desde fuera del hueco." }],
    e: `La CE es la mitad del hueco: (${f(lo)} + ${f(hi)}) ÷ 2 = ${f(ce)}.` };
});
GEN.n4.push(function fiboRet() {
  const a = 27000 + rnd(0, 10) * 10, r = pick([100, 200, 300]), k = pick([0.5, 0.62, 0.79]), f = x => x.toLocaleString("en-US"), b = a + r, v = Math.round(b - r * k);
  return { q: `El precio subió de ${f(a)} a ${f(b)}. ¿Dónde queda el retroceso de Fibonacci de ${k}?`, good: f(v),
    bad: [{ t: f(k === 0.5 ? v + r / 5 : Math.round(a + r * k)), why: "El retroceso se mide desde el final del impulso hacia atrás." }, { t: f(Math.round(b + r * k)), why: "Eso es una proyección por encima, no un retroceso." }, { t: f(Math.round(a - r * k)), why: "Queda por debajo del origen: el impulso ya estaría anulado." }, { t: f(a), why: "Ese es el origen: retroceso de 1, no de " + k + "." }],
    e: `${r} puntos × ${k} = ${Math.round(r * k)}. ${f(b)} − ${Math.round(r * k)} = ${f(v)}.` };
});

GLOSS.push(
  ["FVG", "Fair value gap: zona que una vela rápida deja entre la mecha de la vela anterior y la de la siguiente, con poca negociación en los dos sentidos."],
  ["CE", "Consequent encroachment: la mitad exacta de un hueco o de una mecha."],
  ["IFVG", "Hueco invertido: un FVG que una vela atravesó cerrando con el cuerpo al otro lado; se estudia en sentido contrario."],
  ["NDOG / NWOG", "Huecos de apertura de día nuevo (17:00 a 18:00 de Nueva York) y de semana nueva (viernes 17:00 a domingo 18:00)."],
  ["AMD", "Acumulación, manipulación y distribución: rango, salida falsa y recorrido real. Un modelo para describir el día."],
  ["SFP", "Swing failure pattern: el precio rompe un extremo importante y cierra de vuelta dentro."],
  ["Delta unwind", "El delta acumulado se deshace cuando el lado que mandaba deja de avanzar y cierra posiciones."],
  ["CISD", "Cambio en el estado de entrega: un cierre supera la última vela contraria. El nivel es la apertura de esa vela."],
  ["Order block", "Zona de la última vela contraria antes de un impulso, a la que el precio vuelve después de alejarse."],
  ["Bloque de rechazo", "Mecha que barrió un extremo y rechazó un nivel; se vigila su mitad."],
  ["SMT", "Divergencia entre índices: el NQ hace un extremo nuevo y el ES no, o al revés."],
  ["DOL", "Draw on liquidity: el extremo o hueco hacia el que apunta la idea; el destino."],
  ["MMXM", "Modelo de ida y vuelta: rango original, tramo con dos pausas, zona mayor y regreso al rango."],
  ["Vela por volumen", "Vela que se cierra al completar una cantidad fija de contratos, tarde lo que tarde."],
  ["Día interior", "Sesión cuyo rango queda entero dentro del rango del día anterior."]);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));
