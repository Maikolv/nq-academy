/* ============ LECCIONES · pisos 3 y 4, biblioteca y glosario ============ */
LEVELS.push(
{id:"n3", name:"Piso 3 · Opciones y entorno del día", goal:"Saber qué tipo de día esperar y leer el flujo de opciones sin confundirlo con una señal.", lessons:[
{id:"opciones", t:"Opciones en cinco minutos", s:"Una call gana si el precio sube; una put gana si baja. Quien te la vende (el dealer) no quiere apostar, así que compra o vende futuros para cubrirse. Esa cobertura es lo que llega al NQ.",
h:`<div class="tw"><table><tr><th>Griega</th><th>En simple</th><th>Qué mueve el delta</th></tr>
<tr><td><b>Delta</b></td><td>Cuánto cambia la opción si el subyacente se mueve 1 punto. También es cuánta cobertura necesita el dealer.</td><td>—</td></tr>
<tr><td><b>Gamma</b></td><td>Qué tan rápido cambia el delta. Máxima cerca del precio y cerca del vencimiento.</td><td>El <b>precio</b></td></tr>
<tr><td><b>Vanna</b></td><td>Cuánto cambia el delta si cambia la volatilidad implícita.</td><td>La <b>volatilidad</b></td></tr>
<tr><td><b>Charm</b></td><td>Cuánto cambia el delta solo por pasar el tiempo.</td><td>El <b>tiempo</b></td></tr>
<tr><td>Vega / Theta</td><td>Cuánto cambia el precio de la opción por volatilidad / por día.</td><td>—</td></tr></table></div>
<p><b>Ojo con la palabra «delta».</b> El delta del footprint (compras menos ventas agresivas) no tiene nada que ver con el delta de las opciones.</p>
<p>Para el NQ se miran las opciones del <b>NDX</b> y del <b>QQQ</b>. Para pasar un nivel de QQQ a NQ: nivel × (precio del NQ ÷ precio del QQQ) de hoy. Es una aproximación: el ETF y el futuro no se mueven idénticos.</p>
<p><b>0DTE</b> son opciones que vencen hoy. Tienen muchísima gamma, así que la cobertura cambia rápido durante la sesión.</p>`,
err:"Leer una prima grande en calls como una apuesta alcista. Puede ser cobertura, una venta, o una pata de un spread. Sin saber quién inició y contra qué, no hay dirección.",
haz:"Calcula la razón NQ/QQQ de hoy (la barra superior te la da) y convierte un strike redondo de QQQ a precio de NQ."},
{id:"gex", t:"GEX clásico: resorte o gasolina", s:"El GEX estima cuántos futuros tienen que comprar o vender los dealers cuando el precio se mueve. Con gamma positiva actúan como un resorte que devuelve el precio. Con gamma negativa actúan como gasolina sobre el movimiento que ya existe.",
h:`<div class="tw"><table><tr><th></th><th>Gamma positiva</th><th>Gamma negativa</th></tr>
<tr><td>Si el precio sube, los dealers</td><td>venden</td><td>compran</td></tr>
<tr><td>Si el precio baja, los dealers</td><td>compran</td><td>venden</td></tr>
<tr><td>Efecto</td><td>Amortigua</td><td>Amplifica</td></tr>
<tr><td>Día típico</td><td>Rango, vuelta a la media, rupturas que fallan</td><td>Tendencia, rupturas que se extienden, barridos</td></tr>
<tr><td>Stop y tamaño</td><td>Stop ajustado, tamaño normal</td><td>Stop amplio, tamaño reducido</td></tr></table></div>
<ul><li><b>Call wall / Major Call:</b> mayor concentración de gamma de calls. <b>Put wall / Major Put:</b> la de puts.</li>
<li><b>Gamma flip:</b> precio donde el GEX neto cruza cero. El momento más delicado del día es cruzarlo hacia abajo: los soportes que aguantaban empiezan a ceder.</li>
<li>Cerca de cero el mercado está en transición: el régimen puede cambiar rápido.</li></ul>
<p><b>El signo nunca predice dirección.</b> Gamma negativa no significa que el precio baje: significa que lo que se mueva, se moverá más.</p>
<p><b>Límite honesto:</b> este GEX se calcula con el interés abierto, que se publica una vez al día, y con supuestos sobre quién está comprado y quién vendido. Es una estimación. Gamma positiva no garantiza reversión.</p>`,
err:"«Gamma positiva = mercado alcista.» Habla de estabilidad, no de dirección. Y vender solo porque el precio tocó el call wall.",
haz:"Anota cada mañana flip, call wall y put wall convertidos a NQ. Al cierre: ¿el día se comportó como el régimen esperaba?"},
{id:"state", t:"GEX intradía: el mapa del flujo de hoy", s:"Hay un segundo tipo de GEX que no mira el inventario acumulado sino las posiciones nuevas de la sesión. Es un mapa que cambia minuto a minuto: muestra dónde se está concentrando la gamma hoy.",
h:`<p>Herramientas como GEXBot clasifican cada operación de opciones del día, cancelan lo que se compensa y convierten el desequilibrio que queda en gamma por strike. A ese mapa lo llaman <b>State</b>.</p>
<div class="tw"><table><tr><th></th><th>GEX de inventario</th><th>GEX de flujo (State)</th></tr>
<tr><td>Dato</td><td>Interés abierto</td><td>Operaciones de hoy, clasificadas</td></tr>
<tr><td>Cambia</td><td>Una vez al día</td><td>Minuto a minuto</td></tr>
<tr><td>Net GEX positivo significa</td><td>Dealers largos de gamma (estimado)</td><td>Más desequilibrio de calls que de puts. <b>No</b> implica dealers largos de gamma</td></tr></table></div>
<h3>Cómo se leen las barras</h3>
<ul><li><b>Barra grande = nodo de gamma.</b> Es una estación en el mapa. Al llegar, el precio puede: (1) ser atraído y girar, (2) quedar clavado alrededor (<i>pinning</i>), (3) atravesarlo y acelerar.</li>
<li><b>Barras pequeñas = zona de poca gamma.</b> Tramo de tránsito: el precio lo recorre rápido hasta el nodo siguiente.</li>
<li><b>Gamma concentrada en un solo nodo</b> cerca del precio: reacción más clara. <b>Repartida en varios:</b> el precio puede pasar por varios niveles sin frenarse.</li>
<li>Una barra de calls encima del precio no es alcista. Dice dónde hay convexidad al alza. Si la crearon compradores de calls, al llegar pueden tomar ganancias y el nodo hace de techo; si la crearon vendedores, la cobertura puede empujar la ruptura.</li></ul>
<p>Major Call y Major Put <b>no son soporte y resistencia fijos</b>. Se construyen, se mueven y se desmontan. Incluso pueden cruzarse (el Major Call por debajo del Major Put): esa franja se trata como zona de compresión y de decisión.</p>`,
err:"Aplicar a State la regla «positivo = rango, negativo = tendencia». Esa regla es del modelo de inventario.",
haz:"Si tienes acceso a una herramienta de este tipo, anota cada 30 minutos dónde están Major Call y Major Put. ¿Se movieron?"},
{id:"leergex", t:"Leer el GEX en orden: cinco pasos", s:"Ubicación, estructura, cambio, sesgo y gatillo. En ese orden. El flujo de opciones es la causa posible; el precio es la prueba.",
h:`<div class="tw"><table><tr><th>Paso</th><th>Dato</th><th>Pregunta</th><th>Trampa</th></tr>
<tr><td>1</td><td><b>State</b></td><td>¿El precio está encima, debajo o entre Major Call y Major Put? ¿A qué distancia?</td><td>Opinar de dirección sin saber la ubicación</td></tr>
<tr><td>2</td><td><b>Net GEX</b></td><td>¿Mejora o se deteriora respecto a la lectura anterior?</td><td>Mirar solo el signo</td></tr>
<tr><td>3</td><td><b>Max Change GEX</b></td><td>¿En qué strikes se añade o se quita gamma (1, 5, 10, 15, 30 min)?</td><td>Creer que el precio «debe ir» al strike que más cambia</td></tr>
<tr><td>4</td><td><b>Aggregate DEX</b></td><td>¿El flujo direccional acumulado está sobre o bajo cero? ¿Con qué pendiente?</td><td>Usarlo como gatillo</td></tr>
<tr><td>5</td><td><b>DEX order flow + precio</b></td><td>¿El flujo nuevo mueve el precio en su dirección?</td><td>Mirar el tamaño de la barra y no el resultado</td></tr></table></div>
<pre>
DEX positivo + el precio sube        → flujo confirmado
DEX positivo + el precio NO sube     → compras absorbidas (fuerza vendedora)
DEX negativo + el precio baja        → flujo confirmado
DEX negativo + el precio NO baja     → ventas absorbidas (fuerza compradora)
</pre>
<h3>Una sesión real, resumida</h3>
<ul><li><b>09:47</b> — El precio cae 14 puntos bajo el Major Put con DEX negativo. Net GEX casi neutro. No se caza el suelo: la pregunta es si acepta debajo o recupera.</li>
<li><b>09:53</b> — Recupera el Major Put. La ruptura falló: trampa bajista. Largo de corto recorrido, no «día alcista».</li>
<li><b>10:17</b> — Net GEX salta a positivo y el precio ya subió 180 puntos. Confirmación, pero lejos de la invalidación: se gestiona, no se persigue.</li>
<li><b>10:56</b> — Net GEX vuelve a negativo y el nodo de calls de arriba se desmonta. Sesgo a neutral.</li>
<li><b>13:12</b> — El Major Call baja 280 puntos y queda justo sobre el precio. Aparece un pico enorme de DEX positivo y el precio no rompe: compras absorbidas. Sesgo bajista.</li>
<li><b>15:01</b> — Estructura bajista, pero el precio está a 35 puntos del Major Put: mala ubicación para un corto nuevo.</li>
<li><b>15:52</b> — Flujo negativo grande que ya no hace mínimos nuevos: ventas absorbidas. Recupera la zona y sube al cierre.</li></ul>
<p><b>Dos lecciones:</b> el Aggregate DEX estuvo positivo mientras el precio hacía mínimos más bajos; y una buena señal no significa una buena ubicación de entrada. Cuando los datos chocan, manda lo que el precio confirma.</p>`,
err:"Comprar porque apareció una barra enorme de DEX positivo. Si el precio no la sigue, esa barra es evidencia de vendedores absorbiendo.",
haz:"Escribe los cinco pasos en una tarjeta. En tu próxima sesión rellénalos antes de mirar el footprint."},
{id:"vanna", t:"Vanna y charm", s:"Vanna: cuando baja el miedo (la volatilidad implícita), los dealers recompran futuros y el mercado sube suave. Cuando el miedo sube de golpe, venden y la caída se acelera. Charm produce un efecto parecido, pero causado por el paso del tiempo.",
h:`<h3>Vanna, paso a paso</h3>
<ol><li>Los inversores compran puts para protegerse. Los dealers se las venden.</li>
<li>Para cubrirse, los dealers venden futuros.</li>
<li>Si la volatilidad implícita <b>baja</b>, el delta de esas puts se encoge. Los dealers necesitan menos cobertura y <b>recompran futuros</b>.</li>
<li>Si la volatilidad implícita <b>sube</b>, el delta crece. Los dealers <b>venden más futuros</b>. La caída se alimenta sola.</li></ol>
<div class="tw"><table><tr><th>Lo que ves</th><th>Flujo de vanna</th><th>Efecto habitual en NQ</th></tr>
<tr><td>VIX / VXN bajando varios días</td><td>Compra de futuros</td><td>Subida lenta, caídas que se compran</td></tr>
<tr><td>VIX / VXN subiendo rápido</td><td>Venta de futuros</td><td>Caídas más veloces de lo normal</td></tr></table></div>
<h3>Charm</h3>
<p>Cada día que pasa, las opciones fuera del dinero pierden delta. Los dealers van deshaciendo cobertura aunque el precio no se mueva. Se nota más en la semana de vencimiento mensual y en la tarde de los días con mucho 0DTE.</p>
<p><b>Uso:</b> como viento de fondo. Explican por qué un día «no quiere bajar» o por qué una caída se vuelve violenta. La entrada sigue saliendo del order flow en un nivel.</p>
<p class="dim">Todo esto asume el posicionamiento más común (dealers vendidos en puts de protección). Con otro posicionamiento el signo cambia; por eso es contexto y no señal.</p>`,
err:"Confundir las tres: gamma responde al precio, vanna a la volatilidad, charm al tiempo.",
haz:"Pon el VXN en una ventana. Durante una semana anota: ¿subió o bajó?, ¿cómo se comportaron las caídas intradía del NQ?"},
{id:"flow", t:"Flujo de opciones y COT", s:"El GEX es el mapa de lo que ya existe. El flujo es lo que se está negociando ahora. El COT es la foto semanal de quién tiene qué. Ninguno se lee solo.",
h:`<div class="tw"><table><tr><th>Señal</th><th>Qué es</th><th>Lectura prudente</th></tr>
<tr><td>Actividad inusual</td><td>Volumen muy superior al interés abierto del strike</td><td>Posición nueva</td></tr>
<tr><td>Sweep de opciones</td><td>Orden agresiva repartida en varias bolsas</td><td>Urgencia</td></tr>
<tr><td>Block</td><td>Operación grande negociada en bloque</td><td>Institucional, a menudo cobertura</td></tr></table></div>
<pre>
Nodo de calls arriba  +  sweeps de calls en ese strike  =  presión hacia el nodo
GEX positivo alto     +  flujo pequeño y mixto          =  día de rango
GEX negativo          +  sweeps direccionales           =  día de tendencia
</pre>
<p>Para interpretar el flujo de verdad hace falta la cinta con condiciones y el mejor bid y ask del momento, para saber quién inició. Sin eso, es una pista floja.</p>
<h3>COT</h3>
<p>Informe semanal de la CFTC con las posiciones por tipo de participante. Para índices se usa el de futuros financieros. Sirve para el sesgo de semanas: lo útil son el cambio semanal y los extremos. Un dato que impresiona: en el ES, un puñado de participantes concentra una parte enorme de las posiciones; el minorista apenas cuenta.</p>`,
err:"Seguir a ciegas un bloque enorme de puts. Muy a menudo es el seguro de una cartera comprada.",
haz:"Elige un día con mucho flujo en un strike. ¿El precio llegó? ¿Qué hizo allí?"}
]},
{id:"n4", name:"Piso 4 · Estrategia y ejecución", goal:"Convertir la lectura en decisiones repetibles, con el riesgo escrito antes de entrar.", lessons:[
{id:"framework", t:"El proceso completo", s:"Contexto, ubicación, confirmación, entrada. Si falta un paso, no hay operación. Si las herramientas se contradicen, tampoco.",
h:`<pre>
1. CONTEXTO      ¿balance o desbalance en los últimos 5–10 días? · régimen de gamma · calendario
2. UBICACIÓN     ¿el precio está en un nivel de la lista? Si no → esperar
3. CONFIRMACIÓN  heatmap: ¿liquidez real? · footprint: ¿absorción, imbalances, agotamiento?
4. ENTRADA       reacción: reclaim, ruptura de estructura o retesteo débil
5. GESTIÓN       stop en la invalidación · objetivo en el siguiente nivel · tamaño por cuenta
</pre>
<h3>Antes de elegir un setup, tres respuestas</h3>
<ol><li><b>Régimen:</b> ¿tendencia o rango?</li>
<li><b>Ubicación:</b> ¿dónde está el precio respecto a la liquidez importante?</li>
<li><b>Respuesta:</b> cuando aparece agresión, ¿cómo reacciona el precio?</li></ol>
<h3>La gestión cambia con el contexto</h3>
<ul><li><b>Balance o contratendencia:</b> objetivos cercanos (el centro del rango). Se sale entero.</li>
<li><b>A favor de tendencia:</b> objetivos amplios y stop que acompaña.</li></ul>
<p>Los autores no coinciden en esto. Unos sacan una parte en el primer objetivo y mueven el stop a la entrada; otros advierten que moverlo demasiado pronto te saca de operaciones buenas. Elige una regla, escríbela y mídela 20 veces.</p>`,
err:"Buscar confirmaciones antes que contexto. Y saltarse un filtro «porque la señal es muy clara».",
haz:"Usa la lista de confluencia de la pestaña F4 antes de cada operación en simulador. Mínimo 3 de 5."},
{id:"playbook", t:"El playbook", s:"Un setup es una receta con condiciones exactas. Si falta una, no es el setup. Empieza con uno y repítelo 20 veces antes de cambiar nada.",
h:`<div class="tw"><table><tr><th>Setup</th><th>Contexto</th><th>Condiciones</th><th>Stop</th><th>Objetivo</th></tr>
<tr><td><b>Rechazo en el borde</b></td><td>Balance</td><td>VAH/VAL alineado con un máximo o mínimo previo + absorción + giro del flujo; entrar en el retroceso débil</td><td>Detrás del extremo recién formado</td><td>Centro del rango (POC)</td></tr>
<tr><td><b>Subasta fallida</b></td><td>Balance</td><td>Sale del valor sin volumen, CVD débil, vuelve dentro</td><td>Más allá del extremo</td><td>POC; ambicioso: borde opuesto</td></tr>
<tr><td><b>Ruptura y aceptación</b></td><td>Desbalance</td><td>Cierra fuera con volumen, pasa tiempo fuera, retesteo del borde que aguanta</td><td>Dentro del valor</td><td>Siguiente nodo</td></tr>
<tr><td><b>Defensa del LVN</b></td><td>Tendencia</td><td>Impulso crea un LVN → se forma valor nuevo → retrocede al LVN → quienes lo crearon recargan (pasivo + agresivo del mismo lado)</td><td>Al otro lado del retesteo; 2–3 puntos en ES</td><td>Siguiente liquidez pasiva o nivel clave</td></tr>
<tr><td><b>Retesteo de liquidez</b></td><td>Tendencia</td><td>Vuelve a una zona ya defendida; agresión contraria que no rompe; recargas</td><td>Detrás de la zona</td><td>Siguiente zona de liquidez</td></tr>
<tr><td><b>Retroceso al VWAP</b></td><td>Tendencia</td><td>Precio del lado correcto del VWAP con pendiente; retrocede a VWAP o ±1; la agresión contraria es absorbida</td><td>Al otro lado del VWAP</td><td>Banda ±2 o extremo previo</td></tr>
<tr><td><b>Los cinco de iceberg</b></td><td>Según el caso</td><td>Ver la lección del piso 2</td><td colspan="2">Estructural; objetivo por liquidez</td></tr></table></div>
<h3>Cuándo NO tomar la defensa de un LVN</h3>
<ul><li>El LVN alcista está pegado a una zona de oferta.</li><li>No hay confirmación.</li>
<li>Tres rebotes sin máximo nuevo: lo probable es que rompa.</li>
<li>Se construye valor dentro del LVN: ya no es un LVN.</li></ul>
<p>«Si no funciona enseguida, probablemente no funcione.» En los setups de continuación, la reacción correcta es rápida.</p>
<h3>Cómo se forma un suelo</h3>
<p>Es una secuencia: agotamiento con absorción → nuevo testeo → trampa a los vendedores → cambio de estructura → entrada. Solo se busca en balance o tras un movimiento extendido, en buena ubicación (VWAP −2/−3, VAL, HVN). En medio de una tendencia fuerte, buscar suelo es apostar.</p>`,
err:"Operar en contra de cada zona de alto volumen durante una tendencia. Ahí lo probable es continuación; el giro llega la primera vez que una de esas zonas falla.",
haz:"Elige UN setup. Escribe sus condiciones en una tarjeta y etiqueta candidatos en 20 sesiones de repetición antes de operar."},
{id:"sltp", t:"Dónde poner el stop y el objetivo", s:"El stop va donde tu idea deja de ser cierta, no donde te duele menos. El objetivo va en el siguiente nivel del mapa, no en un número redondo de dólares.",
h:`<h3>Stop loss</h3>
<ul><li>Al otro lado de la estructura que te hizo entrar: el extremo de la absorción, del clúster de imbalances, de la mecha del barrido o de la zona del iceberg.</li>
<li>Más un colchón: el NQ suele hacer una última sonda. En gamma negativa, el doble.</li>
<li>En una zona de <b>poca</b> liquidez del heatmap. Los stops pegados a un extremo obvio están donde están los de todos.</li>
<li><b>Salida anticipada:</b> si el muro se rompe o el iceberg deja de reponerse, sal sin esperar al stop.</li>
<li>Un stop no garantiza el precio de salida: en un hueco se ejecuta peor.</li></ul>
<h3>Take profit</h3>
<ul><li>TP1 en el primer imán: VWAP, POC o el HVN más cercano.</li>
<li>TP2 en el siguiente nivel: borde opuesto del valor, naked POC, nodo de gamma.</li>
<li>Coloca la orden un poco <b>antes</b> del nivel y antes de la liquidez pasiva grande.</li>
<li>Si el TP1 queda a menos de 1.5 veces el riesgo, la operación no compensa. No se fuerza acercando el stop.</li></ul>
<p>La ventaja del order flow no es acertar más. Es que el stop queda en el punto exacto de invalidación, más cerca que con velas, y por eso cada acierto paga más.</p>`,
err:"Elegir primero cuántos contratos quieres y luego poner el stop donde te alcance. Es al revés.",
haz:"Abre F4 · TP/SL y calcula tres operaciones que viste hoy. ¿Cuántas llegaban a 1.5R?"},
{id:"riesgo", t:"Riesgo y tamaño", s:"El tamaño sale de una cuenta: lo que aceptas perder dividido entre lo que cuesta el stop. Si da cero, no se opera.",
h:`<pre>
contratos = redondear hacia ABAJO( presupuesto ÷ (puntos de stop × valor del punto + costos) )

Cuenta fondeada de 50k con drawdown de $2,000 · riesgo = 10% del drawdown = $200
Stop de 12 puntos en MNQ = $24 por contrato  →  8 MNQ
</pre>
<ul><li><b>Cuenta de fondeo:</b> el riesgo se mide sobre el drawdown permitido, no sobre los 50k nominales. Con 10% del drawdown aguantas 10 pérdidas seguidas.</li>
<li><b>Cuenta propia:</b> lo habitual es 0.25% a 2% por operación.</li>
<li><b>Mismo importe en todas las operaciones.</b> Ganar $400 arriesgando $200 y luego perder $400 te deja en cero.</li>
<li><b>Límite diario:</b> tres pérdidas y se apaga la pantalla.</li>
<li>Si el stop necesario es más amplio, baja el tamaño (pasa a micros). No estreches el stop.</li>
<li>Gamma negativa o noticia fuerte: mitad de tamaño.</li></ul>
<h3>Acierto mínimo para no perder</h3>
<div class="tw"><table><tr><th>Cada acierto paga</th><th>1R</th><th>2R</th><th>3R</th><th>4R</th></tr>
<tr><td>Necesitas acertar más del</td><td>50%</td><td>33%</td><td>25%</td><td>20%</td></tr></table></div>
<p>Esperanza por operación = acierto × pago − (1 − acierto) × 1R. Con 40% de aciertos y 2R: 0.4 × 2 − 0.6 = +0.2R.</p>
<h3>Una señal famosa no es una ventaja</h3>
<p>@williamgiskegjerde0 (TikTok) contó cuántas veces acertaban diez señales dos horas después, en Bitcoin y velas de 15 minutos, desde 2020:</p>
<div class="tw"><table><tr><th>Señal</th><th>Acierto</th><th>Señal</th><th>Acierto</th></tr>
<tr><td>Hombro-cabeza-hombro</td><td>41.9%</td><td>Hueco de precio (FVG)</td><td>51.9%</td></tr>
<tr><td>Cruce dorado 50/200</td><td>44.8%</td><td>Barrido de liquidez</td><td>53.2%</td></tr>
<tr><td>Doble techo o suelo</td><td>47.0%</td><td>Soporte y resistencia</td><td>54.7%</td></tr>
<tr><td>MACD</td><td>49.2%</td><td>RSI</td><td>55.3%</td></tr>
<tr><td>Fibonacci</td><td>50.9%</td><td>Bandas de Bollinger</td><td>56.2%</td></tr></table></div>
<p>La mejor ganaba 0.58% al acertar y perdía 0.71% al fallar. Quedaba 0.015% por operación y la comisión era 0.1%: <b>acertaba más de la mitad y aun así perdía dinero.</b></p>
<ul><li><b>El costo se mide en R.</b> Ejemplo: $2 de costos en un MNQ son 0.05R con un stop de 20 puntos y 0.10R con uno de 10. Cuanto más corto el stop, más pesa.</li>
<li><b>Probar muchas versiones engaña.</b> De 240 combinaciones, la mejor llegó al 57.8%; alguna siempre sale bien por azar.</li>
<li><b>Límites del estudio:</b> es Bitcoin, no NQ; sale a las dos horas, sin stop ni objetivo, y no mira el order flow. Es un dato de su autor, sin comprobar aquí. No dice cuánto acierta tu setup: eso solo lo dice tu diario.</li></ul>`,
err:"Doblar el tamaño tras dos pérdidas para «recuperar». Y creer que reducir tamaño es ganar menos: es seguir en el juego.",
haz:"Calcula tu riesgo en dólares por operación y tu límite diario. Escríbelos en un papel pegado a la pantalla."},
{id:"condiciones", t:"Cuándo no operar", s:"No operar es una decisión válida y frecuente. La mayoría de las pérdidas evitables vienen de operar cuando las condiciones no acompañan.",
h:`<ul><li><b>Noticias de alto impacto</b> (CPI, FOMC, empleo): los creadores de mercado retiran sus órdenes milisegundos antes. El libro queda casi vacío y el precio vuela por falta de liquidez, no solo por agresión.</li>
<li><b>En medio del rango,</b> lejos de cualquier nivel.</li>
<li><b>Datos que se contradicen:</b> el footprint dice una cosa y el heatmap otra.</li>
<li><b>Descubrimiento de precio:</b> movimiento rápido y vacío.</li>
<li><b>Feed con retraso o sin lado del agresor:</b> solo observar.</li>
<li><b>Ya tocaste el límite diario,</b> o llevas tres entradas.</li>
<li><b>Urgencia por entrar:</b> si la sientes, lo más probable es que seas la liquidez de otro.</li></ul>
<p>Los grandes no necesitan que el precio se mueva ya. Necesitan liquidez para llenar su tamaño. Por eso el precio puede quedarse quieto con mucho volumen, y por eso fallan tantas rupturas.</p>`,
err:"Pensar que esperar es no hacer nada.",
haz:"Durante una semana, cuenta las veces que no operaste por una de estas razones. Ese número es parte de tu resultado."},
{id:"mente", t:"Plan, diario y progresión", s:"Estrategia, riesgo y cabeza son las tres patas. El order flow no sube tu porcentaje de aciertos: te dice rápido cuándo te equivocaste, y solo sirve si lo respetas.",
h:`<h3>Diario: campos mínimos</h3>
<pre>
Fecha · contrato · setup
Contexto (balance / tendencia) · régimen de gamma · nivel operado · confluencias (x de 5)
Señal de footprint · lectura del heatmap
Entrada · stop · objetivo · resultado en R
¿Seguí el plan? · error (entrada anticipada, sin confluencia, stop movido, FOMO)
</pre>
<p>Revisa por <b>sesiones</b>, no por cada ejecución suelta. La métrica que manda al empezar: porcentaje de operaciones dentro del plan.</p>
<h3>Progresión por criterio, no por calendario</h3>
<div class="tw"><table><tr><th>Etapa</th><th>Qué haces</th><th>Pasas cuando</th></tr>
<tr><td>1 · Conceptos</td><td>Esta guía y sus exámenes</td><td>80% o más en cada piso, dos intentos seguidos</td></tr>
<tr><td>2 · Repetición sin órdenes</td><td>Marcar niveles y etiquetar candidatos en 20 sesiones</td><td>Tu etiquetado cumple las reglas en 90% de los casos</td></tr>
<tr><td>3 · Repetición con órdenes simuladas</td><td>Stop, objetivo y diario completos</td><td>Cero violaciones de riesgo</td></tr>
<tr><td>4 · Simulador en vivo</td><td>Operar en tiempo real sin dinero</td><td>Resultados medidos y comparados con «no operar»</td></tr></table></div>
<p>Tras una racha de nueve pérdidas o una cuenta quemada, se vuelve al simulador. Si la evidencia no sostiene una ventaja, la conclusión honesta es «sin ventaja demostrada», no «necesito otro indicador».</p>
<p><b>Regla de las 20:</b> no cambies un setup hasta ejecutarlo 20 veces al pie de la letra.</p>`,
err:"Abandonar un setup tras tres pérdidas seguidas. Es estadísticamente normal incluso con ventaja real.",
haz:"Escribe hoy tu plan en una página: horario, rutina previa, un setup, riesgo por operación y límite diario."}
]});

/* ---------- Biblioteca ---------- */
/* [id, título, piso, 1 = solo miembros, 2 = nivel de membresía superior (no accesible)] */
const VIDEOS = [
["q73k2FFQp4o","Órdenes agresivas y pasivas en Bookmap","n0"],["x9xczQCZDfg","ES vs NQ: liquidez","n0"],["F6I_j5MlmFs","CFD vs futuros","n0"],
["33uit-wAKSE","Estrategia de perfil de volumen","n1"],["G0-Ob1gL1FI","VWAP: el valor justo institucional","n1"],["2zf5BkkLkb0","Bandas de VWAP ±1, ±2, ±3","n1"],["6HL7cZFNLDk","VWAP + Bookmap: absorción e icebergs","n1"],["DL76YYZiIL8","Auction Market Theory en Bookmap","n1",1],
["B6__6Ai2vos","Cómo usar Bookmap: eventos del heatmap","n2"],["DM5V_IpzjdM","Bookmap de la forma correcta","n2"],["vLemqMjUbIo","Puntos de entrada con Bookmap","n2"],["oCYsX6VATWk","Icebergs, sell sweep y lift ask","n2"],["RvDAquoPpy4","Big trades en NinjaTrader","n2"],["IOJBkqrXCrk","Gráficos footprint","n2"],["QszREuilmu4","Esfuerzo contra resultado","n2"],["wiEaEVS-Fvw","Market volume stop","n2"],
["ybG8GMQjq1Y","Cómo leer Bookmap · parte 1: datos, iniciativa y respuesta","n2",1],["XdpNgOm42Xo","Cómo leer Bookmap · parte 2: stacking, pulling, layering","n2",1],["vOoXs2kKaSg","Cómo leer Bookmap · parte 3: absorción, sweep, stop run","n2",1],
["idWYvZh1wxs","Qué es un sweep","n2",1],["UmUqGM-YWtY","P1 · Breaking Ice","n2",1],["zBTooSzsGCc","P2 · Double Whammy","n2",1],["lhR9ZjEFnXs","P3 · Dumb & Dumber","n2",1],["z4Ep1QXyLXg","P4 · Stop & Hold","n2",1],["RUJMScEerpM","P5 · Titanic","n2",1],
["kR3nyyRnDvc","GEX P1 · Qué mide State","n3",1],["NPVizG1P5d4","GEX P2 · Net GEX, DEX y niveles","n3",1],["8owwOsrOOHk","GEX P3 · Leer los gráficos en orden","n3",1],["yvAMi1radTg","El informe COT","n3"],
["A7x4fwOGuxE","Bookmap: setups reales","n4",1],["grPcr-0imVg","Layout: del DOM a los strikes","n4"],["IBrKhc5YYA4","Cómo se identifican los suelos","n4"],["udOhj7TVmLc","Primero la gestión de riesgo","n4"],["YFWgYF-ZlVs","Mentalidad de trading","n4"],
["sLZXQHPpq1Q","Zonas de compra y venta según el flujo institucional","n4",2]
];
/* [nombre, id de lista, piso, qué aporta, videos clave [id, título]] */
const PLAYLISTS = [
["Matt Owen · Start Trading with Orderflow","PLCjIftChEW1SbuUGTSrMOCB2hFkWcnSB1","n1","El embudo de cuatro filtros y un setup de reversión a la media en NQ, paso a paso.",[["mAWxZ21vBb0","Auction Market Theory"],["HVZhV-LOslI","Framework de entrada"],["64d2gLFWBVc","Mean reversion en NQ"]]],
["cbrackn · Order Flow Bootcamp (17 días)","PLNHEB-HFS9xziAOkhH4wsNKKKSQVT2vNa","n2","Bases, absorción, LVN como «línea en la arena» y gestión de riesgo con números para cuentas de fondeo.",[["xT77Go7HK6s","Día 1: bases"],["U4dDFBFYH10","Día 10: setups de absorción"],["JeZ-lPh8Qys","Día 12: setups de LVN"],["q-tkd0tBfeg","Día 15: riesgo"]]],
["Andrea Cimi · Complete Orderflow Course","PLBVwIU37953qr7DBLMJVXqcaVrJAaQy3D","n2","Footprint, CVD, icebergs y por qué los «stop hunts» no son lo que se cuenta.",[["h4emw9_2LU8","Guía de footprint"],["Ni6quY00dcw","Guía de CVD"],["2Mm_1wS40m0","Los bancos no cazan tu stop"],["qihraSSdI_M","Perfiles de volumen"]]],
["Bookmap · Order Flow Education (34 clips)","PLzaGy-3oukoRG8hEJGHdQ8pOUqFmmcqlO","n2","Ejemplos cortos de heatmap: spoofing, absorción, flips y rupturas fallidas.",[["GvJzspRHqCU","Heatmap para principiantes"],["cQzjyn3YaL4","Algoritmos y spoofing"],["H-pgj4pGSPQ","Stops e icebergs"],["7EPZco0Dg-8","Anatomía de un giro"]]],
["Jigsaw Trading · Order Flow","PL8VjC6IBQ3896_-Rc-o1thwFBgnaxpu06","n4","La mirada del operador de DOM: tendencia como movimiento-rango-movimiento y entradas a favor.",[["ypyhHqzJovo","Reversiones y rupturas"],["ktuJceNp4EQ","Order Flow Boot Camp"]]],
["Bookmap Education Course · Parte 1","","n0","Mecánica básica del mercado, DOM y profundidad (1 h 08 min).",[["3m_Stn4hxCQ","Basic Market Mechanics"]]]
];
const ACADEMY = [
[651,"Fundamentos del trading de futuros","Carmine Rosato","n0","5 lecciones, 1.7 h. Qué es un futuro y quién lo usa; puntos y ticks (ES $50, NQ $20 por punto) y por qué empezar en micros; símbolos y vencimientos; por qué pesan las dos primeras horas; velas, tipos de orden y perfil; reversión a la media y gestión de riesgo."],
[433,"Auction Market Theory y seguimiento de tendencia","Rajan Dhall","n1","7 lecciones, 2.5 h. Subasta y perfil para hallar el valor justo; estrategia de tendencia con media de 21 en tres marcos (diario, horario, 5 min) con objetivo 2 a 1; acierto necesario para 1:1, 2:1 y 3:1; sentimiento antes de la sesión (Fed, VIX, refugios)."],
[331,"Estrategia de order flow","Carmine Rosato","n2","8 lecciones, 3.5 h. Nivel 2, heatmap y footprint; regla CLC: contexto, ubicación y confirmación antes de cada entrada; compradores atrapados contra muros pasivos; riesgo constante; el retesteo de ruptura, donde la entrada es el segundo paso y no la ruptura."],
[301,"El sistema de trading de liquidez","Marco Accettone","n2",""],
[648,"Dominando los niveles GEX","Fredy Sarmiento","n3","11 lecciones, 1.3 h. Superficie de volatilidad (la implícita mira al futuro); lógica de exposición del creador de mercado; setups de 3, 4 y 5 estrellas, cortos y largos, en ES, NQ, SPX y QQQ; los largos buscan rebote en niveles grandes de gamma negativa; por qué funcionan los niveles, visto desde cliente y creador de mercado."],
[430,"Masterclass de opciones","Usman Ashraf","n3","Bases, griegas y volatilidad implícita, 0DTE"],
[432,"Sistema intradía de opciones y futuros","Gala Trades","n3",""],
[364,"Masterclass de psicología","Rande Howell","n4",""],
[609,"El juego mental del trading","Jared Tendler","n4",""]
];
const GLOSS = [
["Absorción","Esfuerzo sin recompensa: mucho volumen agresivo contra un bloque de precios que no cede."],
["Aceptación","El precio sale de una zona y se queda negociando afuera con volumen."],
["Aggregate DEX","Flujo direccional de opciones acumulado desde la apertura. Sesgo, no gatillo."],
["Agotamiento","El precio avanza con cada vez menos volumen agresivo."],
["AMT","Auction Market Theory: leer el mercado como una subasta que busca valor."],
["Área de valor","Rango con cerca del 70% del volumen. Bordes: VAH y VAL."],
["Ask / Bid","Mejor venta pasiva / mejor compra pasiva. A mercado se compra en el ask y se vende en el bid."],
["Balance","Estado lateral con acuerdo entre compradores y vendedores."],
["Breaking Ice","Setup: un iceberg defiende, falla, y sus salidas forzadas alimentan el movimiento contrario."],
["Charm","Cambio del delta de una opción por el paso del tiempo."],
["COT","Informe semanal de posiciones por tipo de participante (CFTC)."],
["CVD","Delta acumulado de la sesión. Mide agresión, no razón."],
["Delta (order flow)","Compras agresivas menos ventas agresivas. No es el delta de opciones."],
["DEX order flow","Flujo direccional (delta) de las operaciones de opciones, minuto a minuto."],
["Descubrimiento de precio","Movimiento rápido y con poco volumen en busca de liquidez nueva."],
["DOM","Escalera con las órdenes límite pendientes en este instante."],
["Double Whammy","Setup: stop run y iceberg contrario al mismo tiempo."],
["Dumb & Dumber","Setup: stop run que falla sin participación de dinero grande; se opera en contra."],
["FIFO","Regla de cola: la orden que llegó primero al precio se ejecuta primero."],
["Flipping","Un nivel defendido pasa al lado contrario: el soporte se vuelve resistencia."],
["Footprint","Vela desglosada por precio en volumen al bid y al ask."],
["Gamma flip","Precio donde el GEX neto cambia de signo."],
["GEX","Exposición gamma. De inventario (interés abierto, diario) o de flujo (intradía)."],
["Heatmap","Historia de la liquidez del libro, con las operaciones encima."],
["HVN / LVN","Nodo de alto / bajo volumen en el perfil."],
["Iceberg","Orden grande que muestra solo una parte y se repone al ejecutarse."],
["Imbalance","Desproporción de 3 a 1 o más entre agresión compradora y vendedora, en diagonal."],
["Initial Balance","Rango de la primera hora de la sesión regular."],
["Iniciativa / respuesta","El lado que ataca con órdenes a mercado / el que defiende con límites."],
["Layering","Capas de órdenes grandes. Estático puede ser real; dinámico suele ser presión falsa."],
["Major Call / Major Put","Strike con mayor desequilibrio de gamma de calls / de puts."],
["Max Change GEX","Strike donde más gamma se añadió o se quitó en una ventana de tiempo."],
["MBO / MBP","Datos por orden / datos agregados por precio."],
["MNQ / NQ","Micro ($2 por punto) y E-mini ($20 por punto) del Nasdaq-100."],
["Naked POC","POC de un día previo aún no revisitado."],
["POC","Precio con más volumen del perfil."],
["Poor high / low","Extremo sin rechazo claro."],
["Pull / Stack","Retirar / añadir liquidez a un nivel."],
["R","Unidad de riesgo. 2R = ganar el doble de lo arriesgado."],
["Reclaim","El precio recupera un nivel que había perdido."],
["RTH","Sesión regular de Nueva York, 09:30 a 16:00 ET."],
["Spoofing","Órdenes grandes sin intención de ejecutarse. Ilegal."],
["State","Mapa intradía de gamma por strike construido con el flujo del día."],
["Stop & Hold","Setup: stop run aceptado y defendido; se opera a favor en el retesteo."],
["Stop run","Cadena de stops que se disparan y barren el libro."],
["Subasta fallida","El precio sale del rango sin fuerza y vuelve a entrar."],
["Sweep","Orden agresiva que consume varios niveles de una vez."],
["Tick","Movimiento mínimo: 0.25 puntos en NQ y MNQ."],
["Titanic","Setup: el precio choca con un iceberg, no pasa y es rechazado."],
["TPO","Perfil por tiempo: cuánto rato estuvo el precio en cada nivel."],
["Vanna","Cambio del delta de una opción cuando cambia la volatilidad implícita."],
["VWAP","Precio promedio de la sesión ponderado por volumen."],
["0DTE","Opciones que vencen el mismo día."]
];
