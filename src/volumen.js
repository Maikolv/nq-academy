/* ============ VOLUMEN COMO UN PROFESIONAL: lecciones repartidas por los pisos 1, 2 y 4,
   más glosario, nemotecnias, afirmaciones de examen y la medida de volumen relativo del escáner (src/reglas.js) ============ */
addLesson("n1", "vp", {id:"rvol", t:"Volumen relativo: compararlo con la misma hora", s:"Un número de contratos no dice nada solo. 3,000 contratos en un minuto son poco a las 9:31 y muchísimo a las 12:30. El volumen se compara con lo normal para esa hora: eso es el volumen relativo (RVOL). Por encima de 1.5 hay participación de verdad; por debajo de 0.7, el mercado está a medio gas.",
h:`<h3>La curva del día</h3>
<p>El volumen del NQ dibuja una «U» casi todos los días: mucho en la apertura de Nueva York, poco al mediodía, otra subida en la última hora. Antes de las 9:30 hay picos sueltos por los datos de las 8:30 y la apertura de Europa.</p>
<div class="tw"><table><tr><th>Tramo (hora de Nueva York)</th><th>Volumen típico</th><th>Qué significa un RVOL alto ahí</th></tr>
<tr><td>8:30 datos</td><td>Pico corto</td><td>La noticia movió posiciones, no solo precio</td></tr>
<tr><td>9:30 – 10:30</td><td>El más alto</td><td>Participan los grandes: los niveles se respetan o se rompen con fuerza</td></tr>
<tr><td>11:30 – 13:30</td><td>El más bajo</td><td>Raro y valioso: alguien grande actúa cuando nadie mira</td></tr>
<tr><td>15:00 – 16:00</td><td>Sube otra vez</td><td>Rebalanceos y cierres de posición</td></tr></table></div>
<h3>Cómo se calcula</h3>
<p><b>RVOL = volumen del tramo ÷ promedio de ese mismo tramo en los últimos 10 a 20 días.</b> Ejemplo: de 10:00 a 10:15 se negociaron 45,000 contratos; el promedio de ese cuarto de hora es 30,000 → RVOL 1.5.</p>
<p>Sin historial de días, una versión corta sirve para el momento: volumen del último minuto ÷ media de los 20 minutos anteriores. Es la que usa el escáner de tus reglas (F10). Mide aceleración, no participación del día: úsala para saber si «algo está pasando ahora».</p>
<h3>Cómo lo usa un profesional</h3>
<ul><li><b>Filtro, no gatillo:</b> con RVOL bajo, las rupturas fallan más y los rangos se respetan. Con RVOL alto, los niveles se rompen o rechazan con claridad.</li>
<li><b>Tamaño:</b> en días de RVOL alto el rango se amplía; el mismo stop en puntos te saca más fácil. Ajusta contratos, no el stop.</li>
<li><b>Hora:</b> si tu setup funciona en la primera hora, compáralo solo con primeras horas.</li></ul>
<p class="dim">Para ampliar (Chart Academy, resumen en F6 Biblioteca): <a href="https://app.chartacademy.com/masterclasses/433" target="_blank" rel="noopener">Auction Market Theory y seguimiento de tendencia (Rajan Dhall)</a> · <a href="https://app.chartacademy.com/masterclasses/464" target="_blank" rel="noopener">Ruptura del rango de apertura (Andrew Aziz)</a>.</p>`,
err:"Mirar la barra de volumen y decir «es alta» comparándola con la de al lado. A las 9:31 todas son altas y a las 12:30 todas son bajas: sin comparar con la misma hora de otros días, se confunde horario con interés.",
haz:"Durante cinco sesiones anota el volumen de 9:30 a 9:45 y de 12:00 a 12:15. Calcula los promedios y, el sexto día, el RVOL de cada tramo antes de mirar el precio."});

addLesson("n1", "acepta", {id:"esfuerzo", t:"Esfuerzo y resultado: volumen contra rango", s:"El volumen es el esfuerzo; el recorrido del precio es el resultado. Mucho esfuerzo con poco resultado significa que alguien absorbe. Poco esfuerzo con mucho resultado significa que no había nadie en el camino. Cuando esfuerzo y resultado no cuadran, el mercado está avisando.",
h:`<h3>Las cuatro combinaciones</h3>
<div class="tw"><table><tr><th>Volumen</th><th>Rango de la vela</th><th>Lectura</th><th>Qué vigilar después</th></tr>
<tr><td>Alto</td><td>Grande, cierra en el extremo</td><td>Iniciativa: el movimiento es aceptado</td><td>Que el siguiente retroceso venga con menos volumen</td></tr>
<tr><td>Alto</td><td>Pequeño o con mecha larga</td><td>Absorción: el otro lado frena</td><td>Que el precio no vuelva a pasar por ese nivel</td></tr>
<tr><td>Bajo</td><td>Grande</td><td>Vacío: no había liquidez (LVN)</td><td>El precio suele volver a revisarlo</td></tr>
<tr><td>Bajo</td><td>Pequeño</td><td>Desinterés: nadie empuja</td><td>Lo que haga el primer volumen alto</td></tr></table></div>
<h3>El clímax</h3>
<p>Al final de una tendencia larga suele aparecer la vela de más volumen de todo el tramo, con un rango enorme y cierre lejos del extremo. Es el <b>clímax</b>: los últimos que llegan tarde compran (o venden) y los grandes les entregan su posición. No es una entrada en contra por sí sola: es la señal de que el tramo fácil terminó.</p>
<h3>Cómo leerlo en NQ</h3>
<ul><li>Compáralo siempre con el RVOL de esa hora: «alto» es alto para ese tramo.</li>
<li>Confírmalo con el footprint o el delta (piso 2): la absorción se ve como delta fuerte que no mueve el precio.</li>
<li>En el perfil, un clímax deja un HVN en el extremo; un vacío deja un LVN.</li></ul>
<p class="dim">Para ampliar (Chart Academy, resumen en F6 Biblioteca): <a href="https://app.chartacademy.com/masterclasses/331" target="_blank" rel="noopener">Estrategia de order flow (Carmine Rosato)</a> · <a href="https://app.chartacademy.com/masterclasses/608" target="_blank" rel="noopener">DeepCharts y DeepDom (Andrea Cimitan)</a>.</p>`,
err:"Ver una vela enorme y asumir que «entraron los grandes a favor». El volumen no tiene dirección: la misma vela puede ser iniciativa o entrega de posición. Lo decide dónde cierra y lo que pasa en las dos o tres velas siguientes.",
haz:"En una sesión de F4, marca las tres velas de más volumen. Clasifica cada una con la tabla (iniciativa, absorción, vacío o desinterés) y anota qué hizo el precio en los 15 minutos siguientes."});

addLesson("n1", "incompleta", {id:"compuesto", t:"Perfil compuesto, POC en desarrollo y POC desnudos", s:"Un perfil de un día enseña el valor de hoy; uno compuesto de varios días enseña dónde está el valor de la semana. El POC en desarrollo es el de la sesión en curso: si migra arriba, el valor sube con el precio. Un POC desnudo es el de un día anterior que el precio no ha vuelto a tocar: funciona como imán.",
h:`<h3>Tres capas de perfil</h3>
<div class="tw"><table><tr><th>Capa</th><th>Qué abarca</th><th>Para qué sirve</th></tr>
<tr><td>Compuesto (5 a 20 días)</td><td>Todo el volumen de varias sesiones</td><td>Mapa: grandes HVN donde el precio acampa y LVN por donde corre</td></tr>
<tr><td>Día anterior</td><td>Solo ayer</td><td>VAH, VAL y POC de ayer: la referencia de la apertura</td></tr>
<tr><td>En desarrollo</td><td>Hoy hasta ahora</td><td>Si el valor acompaña al precio o se queda atrás</td></tr></table></div>
<h3>La migración del POC</h3>
<ul><li><b>El precio sube y el POC en desarrollo también:</b> el volumen acompaña, el valor se muda. Tendencia sana.</li>
<li><b>El precio sube y el POC se queda abajo:</b> el movimiento va sin aceptación. Es frecuente que vuelva a buscar el POC.</li>
<li><b>El POC salta de golpe:</b> un bloque grande de volumen cambió el centro del día; vigila ese nivel.</li></ul>
<h3>POC desnudos</h3>
<p>Un POC de un día anterior que el precio aún no ha revisitado suele atraer al precio cuando está cerca, sobre todo si no hay HVN en medio. Tras tocarlo, pierde la etiqueta de «desnudo».</p>
<h3>Rutina profesional antes de abrir</h3>
<ol><li>Compuesto de 10 días: anota los dos HVN más grandes y el LVN entre ellos.</li>
<li>Ayer: VAH, POC y VAL.</li>
<li>POC desnudos a menos de 150 puntos.</li>
<li>Abre dentro o fuera del valor de ayer: dentro, espera rotación; fuera, espera aceptación o rechazo (lección «Aceptación, rechazo y forma del perfil»).</li></ol>
<p class="dim">Para ampliar (Chart Academy, resumen en F6 Biblioteca): <a href="https://app.chartacademy.com/masterclasses/433" target="_blank" rel="noopener">Auction Market Theory y seguimiento de tendencia (Rajan Dhall)</a> · <a href="https://app.chartacademy.com/masterclasses/398" target="_blank" rel="noopener">Marco de análisis discrecional (Alistair Crooks)</a>.</p>`,
err:"Tratar un POC desnudo como un muro garantizado. Es un imán probable, no una orden en el libro: si el contexto del día empuja en contra, el precio lo ignora.",
haz:"Construye el compuesto de diez días en tu plataforma. Antes de la apertura escribe tus cinco niveles (dos HVN, un LVN, POC de ayer y el POC desnudo más cercano) y, al cierre, marca cuáles tocó el precio y cómo reaccionó."});

addLesson("n2", "delta", {id:"rupturavol", t:"Volumen en rupturas y retesteos", s:"Una ruptura sana rompe con volumen alto para esa hora y se mantiene fuera. El retesteo vuelve al nivel con menos volumen y no lo atraviesa. Si rompe con mucho volumen pero no avanza, o si el retesteo trae más volumen que la ruptura, alguien está atrapado.",
h:`<h3>La ruptura en tres tiempos</h3>
<div class="tw"><table><tr><th>Tiempo</th><th>Volumen sano</th><th>Señal de alarma</th></tr>
<tr><td>1. Ruptura</td><td>RVOL alto, delta a favor, cierre fuera del nivel</td><td>Mucho volumen y cierre de vuelta dentro (mecha)</td></tr>
<tr><td>2. Seguimiento</td><td>Velas siguientes que siguen avanzando</td><td>Volumen alto sin avance: absorción al otro lado</td></tr>
<tr><td>3. Retesteo</td><td>Vuelve con menos volumen y rebota</td><td>Vuelve con más volumen que la ruptura y lo atraviesa</td></tr></table></div>
<h3>Atrapados</h3>
<p>Cuando una ruptura con mucho volumen falla y el precio vuelve dentro del rango, todos los que compraron la ruptura tienen el stop justo debajo. Su salida es la gasolina del movimiento contrario. Es la misma lógica de la lección «Big trades y atrapados», vista desde el volumen.</p>
<h3>Reglas de un profesional</h3>
<ul><li>No persigue la vela de ruptura: espera el seguimiento o el retesteo.</li>
<li>Mide el volumen de la ruptura contra la misma hora (RVOL), no contra la vela anterior.</li>
<li>Pone el stop donde la idea queda invalidada: al otro lado del nivel y del LVN más cercano, no a una distancia fija.</li>
<li>Si el retesteo trae más volumen que la ruptura, no entra.</li></ul>
<p class="dim">Para ampliar (Chart Academy, resumen en F6 Biblioteca): <a href="https://app.chartacademy.com/masterclasses/431" target="_blank" rel="noopener">Ruptura y retesteo (Vincent Desiano)</a> · <a href="https://app.chartacademy.com/masterclasses/331" target="_blank" rel="noopener">Estrategia de order flow (Carmine Rosato)</a>.</p>`,
err:"Entrar en la vela de ruptura porque «tiene mucho volumen». El volumen alto también es el de los que salen; sin seguimiento, esa vela es justo donde se forman los atrapados.",
haz:"En F4 busca tres rupturas del balance inicial. Para cada una anota el volumen de la vela de ruptura, el del retesteo y si el precio siguió. Comprueba cuántas cumplieron «retesteo con menos volumen»."});

addLesson("n4", "playbook", {id:"checkvol", t:"El proceso profesional con volumen: lista de 6 pasos", s:"Un profesional no opera «porque hay volumen». Recorre siempre los mismos pasos: contexto, hora, ubicación, confirmación, gestión y revisión. El volumen aparece en cada uno con una pregunta concreta. Lo que mejora los resultados no es una señal nueva: es hacer siempre la misma lista y medir cuál paso falla.",
h:`<div class="tw"><table><tr><th>Paso</th><th>Pregunta de volumen</th><th>Dónde se ve en la terminal</th></tr>
<tr><td>1. Contexto</td><td>¿Abrimos dentro o fuera del valor de ayer? ¿Dónde están los HVN y LVN del compuesto?</td><td>F2 · «Perfil compuesto»; F5 directo</td></tr>
<tr><td>2. Hora</td><td>¿El RVOL de este tramo está por encima o por debajo de 1?</td><td>Escáner de tus reglas (F10): «Volumen relativo»</td></tr>
<tr><td>3. Ubicación</td><td>¿Estoy en un borde de valor, un LVN, un POC desnudo, o en medio de nada?</td><td>Perfil de tu plataforma</td></tr>
<tr><td>4. Confirmación</td><td>¿Esfuerzo y resultado cuadran? ¿Hay absorción o iniciativa en el footprint?</td><td>F10 · flujo en tiempo real</td></tr>
<tr><td>5. Gestión</td><td>¿Mi stop está detrás del nivel que invalida la idea? ¿El objetivo es el siguiente HVN o POC?</td><td>F4 TP/SL</td></tr>
<tr><td>6. Revisión</td><td>¿Qué RVOL había al entrar? ¿Gané o perdí más en días de RVOL alto o bajo?</td><td>F9 diario</td></tr></table></div>
<h3>Cómo se obtienen mejores resultados</h3>
<ul><li><b>Menos operaciones, mejor ubicadas:</b> la mayoría de las pérdidas evitables son entradas en medio del valor, donde no hay ventaja.</li>
<li><b>Una sola variable a la vez:</b> si cambias el setup, el horario y el tamaño la misma semana, no sabrás qué funcionó.</li>
<li><b>Anota el RVOL en cada operación:</b> tras 30 operaciones sabrás si tu setup necesita mercado activo o tranquilo.</li>
<li><b>Respeta el límite del día antes de mirar el volumen:</b> ningún volumen justifica pasar tu pérdida máxima.</li>
<li><b>Escribe tus reglas en el escáner:</b> si una lista no llega a todas sus reglas, no es tu setup, aunque el precio «se vea bien».</li></ul>
<p class="dim">Para ampliar (Chart Academy, resumen en F6 Biblioteca): <a href="https://app.chartacademy.com/masterclasses/605" target="_blank" rel="noopener">TradeZella: un proceso repetible (Josh Cutler)</a> · <a href="https://app.chartacademy.com/masterclasses/299" target="_blank" rel="noopener">Marco para la consistencia (Jay Awtani)</a> · <a href="https://app.chartacademy.com/masterclasses/607" target="_blank" rel="noopener">La brecha de ejecución (Imre Gams)</a>.</p>`,
err:"Añadir indicadores de volumen hasta que alguno confirme la idea que ya tenías. Eso no es confirmación: es buscar permiso. La lista se recorre antes de querer entrar, no después.",
haz:"Copia los seis pasos en el escáner de F10 como una lista con tus valores (por ejemplo «Volumen relativo > 1.2» y «Precio − VWAP > 0»). Durante una semana, opera en simulador solo cuando la lista esté completa y anota el resultado en el diario."});

MNEMO.rvol = "«<b>El volumen se mide con su reloj</b>»: compáralo con la misma hora. Más de 1.5, participación; menos de 0.7, medio gas.";
MNEMO.esfuerzo = "«<b>Mucho esfuerzo, poco resultado: alguien frena; poco esfuerzo, mucho resultado: nadie estorba</b>».";
MNEMO.compuesto = "«<b>Compuesto es el mapa, ayer la referencia, hoy la brújula</b>». Y el POC desnudo: imán, no muro.";
MNEMO.rupturavol = "«<b>Rompe fuerte, vuelve flojo</b>». Si el retesteo pesa más que la ruptura, alguien quedó atrapado.";
MNEMO.checkvol = "<b>C-H-U-C-G-R</b>: Contexto, Hora, Ubicación, Confirmación, Gestión, Revisión. «La lista antes del deseo».";

GLOSS.push(
  ["RVOL", "Volumen relativo: el volumen de un tramo dividido por el promedio de ese mismo tramo en días anteriores. Mayor que 1, más actividad de lo normal para esa hora."],
  ["Curva de volumen", "Forma del volumen a lo largo del día. En el NQ suele ser una «U»: mucho en la apertura, poco al mediodía y más en la última hora."],
  ["Esfuerzo y resultado", "Comparar el volumen (esfuerzo) con el recorrido del precio (resultado). Si no cuadran, alguien absorbe o no hay nadie en el camino."],
  ["Clímax de volumen", "La vela de más volumen de un tramo largo, con rango grande y cierre lejos del extremo. Suele marcar el final del tramo fácil."],
  ["Perfil compuesto", "Perfil de volumen que suma varias sesiones (5 a 20). Enseña dónde está el valor de la semana o del mes."],
  ["POC en desarrollo", "El POC de la sesión en curso, que se mueve mientras se negocia. Si migra con el precio, el valor acompaña al movimiento."],
  ["Retesteo", "Vuelta del precio al nivel que acaba de romper. Sano si llega con menos volumen que la ruptura y no lo atraviesa."]
);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));

FACTS.n1.V.push(
  "El volumen de un tramo solo dice algo comparado con el mismo tramo de otros días.",
  "Mucho volumen con poco recorrido del precio indica que el otro lado está absorbiendo.",
  "Si el POC en desarrollo se queda atrás mientras el precio sube, el movimiento va sin aceptación.",
  "Un POC desnudo es el POC de un día anterior que el precio todavía no ha vuelto a tocar."
);
FACTS.n1.F.push(
  ["Una barra de volumen alta a las 9:31 indica que entraron los grandes.", "A esa hora casi todas las barras son altas: hay que compararla con la misma hora de otros días (RVOL)."],
  ["El volumen alto siempre empuja en la dirección de la vela.", "El volumen no tiene dirección: la misma vela puede ser iniciativa o absorción; lo decide dónde cierra y qué pasa después."],
  ["Un POC desnudo funciona como un muro que el precio no puede atravesar.", "Es un imán probable, no una orden en el libro; el contexto del día puede ignorarlo."]
);
FACTS.n2.V.push(
  "En una ruptura sana el retesteo llega con menos volumen que la ruptura.",
  "Una ruptura con mucho volumen que vuelve dentro del rango deja compradores atrapados con el stop cerca."
);
FACTS.n2.F.push(
  ["Hay que entrar en la vela de ruptura porque tiene mucho volumen.", "Ese volumen también es el de los que salen; sin seguimiento ni retesteo, ahí se forman los atrapados."]
);
FACTS.n4.V.push(
  "Anotar el volumen relativo de cada operación permite saber si un setup necesita un mercado activo o tranquilo.",
  "Cambiar setup, horario y tamaño la misma semana impide saber qué cambió el resultado."
);
FACTS.n4.F.push(
  ["Si el volumen confirma con fuerza, se puede pasar el límite de pérdida del día.", "Ningún volumen justifica pasar tu pérdida máxima: el límite se respeta antes de mirar el volumen."]
);
