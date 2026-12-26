/* ============ LECCIONES AÑADIDAS: volatilidad, VIX, flujo de opciones filtrado, sentimiento macro, dark pools y barras de rango ============
   Son contexto para leer el día. Ninguna da señal de compra o venta: la entrada sigue saliendo del order flow en un nivel. */

addLesson("n3", "vanna", {id:"dexvc", t:"DEX, vanna y charm: tres motivos para recubrir", s:"El DEX es cuánto delta tienen los dealers ahora mismo, es decir, cuántos futuros necesitan para quedar neutrales. Ese delta cambia por tres motivos: porque se mueve el precio (gamma), porque cambia la volatilidad implícita (vanna) o porque pasa el tiempo (charm). Cada cambio obliga a comprar o vender futuros.",
h:`<h3>El DEX es la foto; las otras tres son la película</h3>
<p>DEX (exposición delta) suma, strike por strike, el delta de todas las opciones abiertas. Dice cuánta cobertura existe hoy. No dice qué va a pasar: para eso hay que saber <b>qué hace cambiar ese delta</b>.</p>
<div class="tw"><table><tr><th>Lo que cambia</th><th>Griega</th><th>Qué provoca en la cobertura</th><th>Cuándo pesa más</th></tr>
<tr><td>El precio</td><td>Gamma</td><td>Compras o ventas que frenan (gamma positiva) o aceleran (gamma negativa) el movimiento</td><td>Cerca de strikes con mucho interés abierto y en 0DTE</td></tr>
<tr><td>La volatilidad implícita</td><td>Vanna</td><td>Si la IV baja, se recompran futuros; si sube de golpe, se venden</td><td>Después de un evento (FOMC, CPI) cuando la IV se desinfla, o en un susto</td></tr>
<tr><td>El tiempo</td><td>Charm</td><td>Las opciones fuera del dinero pierden delta cada hora: la cobertura se va deshaciendo sola</td><td>La semana del vencimiento mensual y la tarde de los días con mucho 0DTE</td></tr></table></div>
<h3>Cómo se lee junto</h3>
<ol><li><b>DEX grande y negativo en puts</b> (protección comprada por inversores): los dealers están vendidos en futuros para cubrirla.</li>
<li>Si el miedo baja o simplemente pasan los días sin que el precio caiga, esa cobertura sobra y <b>se recompra</b>: viento a favor suave. Es vanna y charm empujando en la misma dirección.</li>
<li>Si el precio cae y la IV sube a la vez, gamma negativa y vanna suman ventas: la caída se alimenta.</li></ol>
<h3>DEX de posición y DEX de flujo</h3>
<p>El DEX de posición usa el interés abierto y cambia despacio. El <b>DEX order flow</b> mide el delta que entra con cada operación de hoy: es la versión intradía. Un pico de DEX de flujo solo cuenta si el precio lo confirma; si aparece mucho delta comprador y el precio no sube, fue absorbido.</p>
<p class="dim">Todo depende del supuesto sobre quién está comprado y quién vendido. Los proveedores estiman ese signo; no lo conocen. Por eso es contexto.</p>`,
err:"Leer el DEX como una señal de dirección. El DEX dice cuánta cobertura hay; lo que mueve el precio es el cambio de esa cobertura, y hay que comprobarlo en el precio.",
haz:"Abre las griegas a fondo y baja la volatilidad con el strike lejos del precio: mira cómo cambia el delta (vanna). Luego baja los días: eso es charm."});

addLesson("n3", "dexvc", {id:"vix", t:"El VIX y el S&P 500", s:"El VIX es la volatilidad que el mercado espera para el S&P 500 en los próximos 30 días, sacada del precio de sus opciones. Normalmente se mueve al revés que el índice: cuando el S&P 500 cae, la gente paga más por protegerse y el VIX sube. Dividido entre 16 da una aproximación por sesión con 252 sesiones al año.",
h:`<h3>Cómo se mide</h3>
<ol><li>CBOE toma las opciones del S&P 500 (SPX) con vencimiento de viernes a más de 23 y menos de 37 días.</li>
<li>Usa los precios medios de muchas <b>puts y calls fuera del dinero</b>, no un solo strike. Los strikes lejanos pesan más de lo que parece: por eso el VIX recoge el miedo a las colas.</li>
<li>Interpola para que el resultado represente exactamente 30 días y lo expresa como <b>volatilidad anualizada en porcentaje</b>.</li></ol>
<p>VIX 20 significa: «las opciones pagan un S&P 500 que se mueve un 20% anualizado». No es una predicción de dirección.</p>
<h3>De VIX a movimiento diario: la regla del 16</h3>
<p>Un año tiene unas 252 sesiones y la raíz de 252 es casi 16. Entonces <b>VIX ÷ 16 ≈ movimiento diario esperado en %</b> (una desviación típica bajo una convención de 252 sesiones). Para un día calendario, Cboe usa VIX ÷ √365. Ninguna de las dos cifras garantiza una frecuencia observada.</p>
<div class="tw"><table><tr><th>VIX</th><th>Movimiento diario que se paga</th><th>Cómo suele llamarse</th><th>Cómo leer la cifra</th></tr>
<tr><td>Menos de 15</td><td>Menos de ±0.9%</td><td>Calma</td><td>Volatilidad implícita relativamente baja</td></tr>
<tr><td>15 a 20</td><td>±0.9% a ±1.25%</td><td>Normal (Cboe citó una media cercana a 19.5 desde 1990 en un análisis publicado en 2022)</td><td>Referencia histórica del nivel</td></tr>
<tr><td>20 a 30</td><td>±1.25% a ±1.9%</td><td>Volatilidad elevada</td><td>Mayor dispersión implícita</td></tr>
<tr><td>Más de 30</td><td>Más de ±1.9%</td><td>Estrés. Por encima de 40, pánico</td><td>Dispersión implícita aún mayor</td></tr></table></div>
<p class="dim">Las zonas son convenciones descriptivas de esta tabla. La metodología de Cboe calcula el índice sin clasificar sesiones por esos cortes.</p>
<h3>La relación con el índice</h3>
<ul><li><b>Lo habitual:</b> S&P 500 sube y VIX baja; S&P 500 cae y VIX sube. Cboe describe una relación inversa histórica. El valor cercano a 0.8 que cita para la magnitud de la correlación no es un conteo de días con signos opuestos.</li>
<li><b>S&P 500 sube y VIX también sube:</b> ambos pueden subir el mismo día. El VIX por sí solo no identifica qué órdenes explican el cambio.</li>
<li><b>S&P 500 cae y VIX no sube:</b> la caída del índice no vino acompañada de una subida del VIX. Esa observación no identifica coberturas de dealers.</li></ul>
<h3>Para el Nasdaq</h3>
<p>El equivalente del Nasdaq-100 es el <b>VXN</b>, que suele ir varios puntos por encima del VIX. Para NQ se aplica la misma regla: VXN ÷ 16.</p>
<h3>La curva del VIX</h3>
<p>VIX9D mide 9 días, VIX 30 días y VIX3M tres meses. Lo normal es que el corto plazo sea más barato que el largo. Cuando <b>VIX9D o VIX quedan por encima de VIX3M</b> (curva invertida), el mercado está pagando miedo inmediato.</p>`,
err:"Leer el VIX como un indicador de dirección o creer que «VIX bajo» quiere decir que no puede caer. El VIX mide cuánto se paga por movimiento, no hacia dónde.",
haz:"Cada mañana anota VIX y VXN, divídelos entre 16 y compáralo al cierre con lo que se movieron de verdad el ES y el NQ. Hazlo diez sesiones."});

addLesson("n3", "vix", {id:"iv", t:"Volatilidad implícita y movimiento esperado", s:"La volatilidad implícita (IV) es la volatilidad que hace falta para justificar el precio actual de una opción. Con ella se calcula el movimiento esperado: precio × IV × raíz de (días ÷ 365). Es el rango que el mercado está pagando por cubrirse hasta ese vencimiento.",
h:`<h3>De dónde sale</h3>
<p>El precio de una opción depende de cosas conocidas (precio del subyacente, strike, días, tipos de interés) y de una desconocida: cuánto se va a mover. Se despeja esa incógnita a partir del precio al que se negocia la opción. Eso es la IV: <b>no se observa, se deduce</b>, y sube cuando hay más gente dispuesta a pagar por protección.</p>
<h3>La cuenta</h3>
<pre>
Movimiento esperado (1 desviación) = Precio × IV × √(días ÷ 365)

SPY a 680, IV 14%, vence en 1 día:
680 × 0.14 × √(1 ÷ 365) = 680 × 0.14 × 0.0523 = ±4.98
Rango pagado: 675.02 a 684.98
</pre>
<p>Una desviación típica quiere decir que, bajo una aproximación normal, alrededor del 68% de los resultados cae dentro de una desviación típica. La distribución real y la IV pueden cambiar.</p>
<h3>El atajo del straddle</h3>
<p>Un straddle es comprar la call y la put del strike que está en el dinero. Su precio es lo que cuesta cubrir el movimiento en las dos direcciones, y sus puntos de equilibrio están en <b>strike ± precio del straddle</b>. Para un straddle cerca del precio a plazo y de vencimiento corto, el modelo Black–Scholes aproxima la prima a √(2/π), cerca del 80%, de precio × IV × √tiempo, suponiendo descuento despreciable. La prima observada también depende del strike, tipos, dividendos y volatilidades de las dos patas.</p>
<h3>Pasarlo a futuros</h3>
<ul><li><b>SPY → ES:</b> multiplica por la razón del día (ES ÷ SPY, cerca de 10). Un ±5 en SPY son unos ±50 puntos de ES.</li>
<li><b>QQQ → NQ:</b> multiplica por la razón NQ/QQQ, que está en la cabecera de esta página.</li></ul>
<div class="box" id="ivk"><b>Calculadora de movimiento esperado</b>
<form class="calc" onsubmit="return false" style="margin-top:8px"><label>Precio del subyacente<input id="iv-S" inputmode="decimal" value="680"></label><label>Volatilidad implícita (%)<input id="iv-V" inputmode="decimal" value="14"></label><label>Días al vencimiento<input id="iv-D" inputmode="decimal" value="1"></label><label>Razón futuro ÷ subyacente<input id="iv-R" inputmode="decimal" value="10"></label></form>
<div id="ivres"></div></div>
<h3>Cara o barata</h3>
<p>La IV sola no dice si la protección está cara. Se compara con su propio historial (<b>rango de IV</b>: dónde está respecto a su mínimo y máximo del año) y con lo que el precio se movió de verdad (<b>volatilidad realizada</b>). Si la IV está muy por encima de la realizada, se paga mucho seguro.</p>
<h3>El skew</h3>
<p>Las puts fuera del dinero casi siempre tienen más IV que las calls a la misma distancia: hay más demanda de seguro contra caídas. Cuando esa diferencia crece, alguien está pagando por protegerse aunque el índice no caiga.</p>`,
err:"Tomar el movimiento esperado como un límite. Es una estimación de una desviación típica. La proporción de resultados dentro del rango depende de cómo se distribuya el precio.",
haz:"Antes de la apertura calcula el movimiento esperado de SPY para hoy, pásalo a puntos de ES y marca los dos extremos en el gráfico. Al cierre, anota si el precio quedó dentro."});

addLesson("n3", "iv", {id:"miedo", t:"Sentimiento macro: el miedo que el VIX no enseña", s:"El VIX es un promedio de 30 días y puede estar tranquilo mientras el miedo aparece en otro sitio: en el plazo corto, en las puts lejanas, en los bonos, en el crédito o en el dólar. El sentimiento macro se lee juntando varios termómetros, y las noticias mueven el precio por la sorpresa frente a lo esperado, no por el dato en sí.",
h:`<h3>Las noticias que mueven el día</h3>
<div class="tw"><table><tr><th>Dato</th><th>Qué mide</th><th>Por qué importa al Nasdaq</th></tr>
<tr><td>CPI y PCE</td><td>Inflación</td><td>Más inflación de la esperada aleja las bajadas de tipos: suben los rendimientos y pesa en tecnología</td></tr>
<tr><td>Empleo (NFP), peticiones de desempleo</td><td>Mercado laboral</td><td>Mueve la expectativa sobre la Reserva Federal</td></tr>
<tr><td>Decisión y conferencia de la Fed (FOMC)</td><td>Tipos de interés</td><td>El comunicado mueve; la conferencia suele mover más</td></tr>
<tr><td>PIB, ISM, ventas minoristas</td><td>Actividad</td><td>Cambia el relato de crecimiento o recesión</td></tr>
<tr><td>Subastas de bonos del Tesoro</td><td>Demanda de deuda</td><td>Una subasta floja sube los rendimientos de golpe</td></tr></table></div>
<p><b>La regla:</b> el mercado ya descontó el consenso. Lo que mueve es la diferencia entre el dato y lo esperado, y después la reacción del precio a esa sorpresa. Un dato «malo» que no hace caer al índice es información.</p>
<h3>Termómetros de miedo además del VIX</h3>
<div class="tw"><table><tr><th>Termómetro</th><th>Qué enseña</th><th>Lectura de miedo</th></tr>
<tr><td>VIX9D frente a VIX</td><td>Miedo a días frente a miedo a un mes</td><td>VIX9D por encima del VIX: se paga protección inmediata</td></tr>
<tr><td>Skew (IV de puts lejanas frente a calls)</td><td>Demanda de seguro contra una caída fuerte</td><td>Skew subiendo con VIX bajo: cobertura silenciosa</td></tr>
<tr><td>VVIX</td><td>Volatilidad del propio VIX</td><td>VVIX subiendo antes que el VIX</td></tr>
<tr><td>Razón put/call</td><td>Cuántas puts se negocian por cada call</td><td>Extremos, sobre todo si cambia de golpe</td></tr>
<tr><td>Rendimiento del bono a 10 años y MOVE</td><td>Tensión en los bonos</td><td>Rendimientos subiendo rápido: presión sobre el Nasdaq</td></tr>
<tr><td>Diferenciales de crédito (bonos de alto rendimiento)</td><td>Miedo a impagos</td><td>Crédito cayendo mientras la bolsa aguanta</td></tr>
<tr><td>Dólar (DXY), oro, yen</td><td>Búsqueda de refugio</td><td>Suben a la vez que cae la bolsa</td></tr>
<tr><td>Amplitud</td><td>Cuántas acciones acompañan al índice</td><td>El índice sube con pocas acciones</td></tr></table></div>
<h3>Cómo usarlo</h3>
<ol><li>Antes de abrir: ¿hay dato hoy y a qué hora? Está en el calendario del panel.</li>
<li>¿Los termómetros coinciden con el VIX o lo contradicen?</li>
<li>Si lo contradicen, baja el tamaño y exige más confirmación en el nivel. El contexto no da la entrada.</li></ol>`,
err:"Mirar solo el VIX y concluir que no hay miedo. El VIX promedia 30 días: el miedo de esta semana se ve antes en VIX9D, en el skew y en los bonos.",
haz:"Durante una semana anota cada mañana VIX, VIX9D, rendimiento a 10 años y dólar. Marca los días en que no cuentan la misma historia y mira qué hizo el NQ."});

addLesson("n3", "flow", {id:"flujo7", t:"Flujo de opciones filtrado: prima, volumen sobre interés abierto y 0–7 DTE", s:"Una tabla de flujo enseña cada operación de opciones. Para quedarse con lo relevante se filtra: prima alta, volumen mayor que el interés abierto previo (actividad elevada) y vencimiento cercano, de 0 a 7 días. Después se mira de qué lado se ejecutó: en el ask compró con prisa, en el bid vendió con prisa.",
h:`<h3>Los tres filtros</h3>
<div class="tw"><table><tr><th>Filtro</th><th>Qué deja pasar</th><th>Por qué</th></tr>
<tr><td>Prima alta</td><td>Operaciones de cientos de miles de dólares o más</td><td>Prima = precio × contratos × 100. Separa el dinero grande del ruido</td></tr>
<tr><td>Volumen &gt; interés abierto</td><td>Strikes donde hoy se negoció más de lo que había abierto</td><td>El interés abierto se publica una vez al día. Si el volumen de hoy lo supera, esa serie negoció más contratos que los que quedaron abiertos en el dato previo. El filtro no identifica aperturas ni el cambio neto de interés abierto</td></tr>
<tr><td>0 a 7 días al vencimiento</td><td>Opciones que vencen esta semana</td><td>Separa vencimientos cercanos. El flujo no muestra la posición neta ni la cobertura del dealer</td></tr></table></div>
<h3>De qué lado se ejecutó</h3>
<div class="tw"><table><tr><th>Opción</th><th>Lado</th><th>Lado inferido</th><th>Etiqueta de esta tabla</th></tr>
<tr><td>Call</td><td>A · en el ask</td><td>Probable comprador</td><td>Alcista</td></tr>
<tr><td>Call</td><td>B · en el bid</td><td>Probable vendedor</td><td>Bajista</td></tr>
<tr><td>Put</td><td>A · en el ask</td><td>Probable comprador</td><td>Bajista</td></tr>
<tr><td>Put</td><td>B · en el bid</td><td>Probable vendedor</td><td>Alcista</td></tr>
<tr><td>Cualquiera</td><td>M · en el medio</td><td>No se sabe</td><td>Neutral</td></tr></table></div>
<h3>Un ejemplo real, fila por fila</h3>
<p>Flujo de SPX y NDX del 30 de noviembre de 2026, opciones que vencen al día siguiente:</p>
<div class="tw"><table><tr><th>Hora</th><th>Contrato</th><th>Cant.</th><th>Precio</th><th>Lado</th><th>Prima</th><th>Etiqueta</th><th>Tipo</th></tr>
<tr><td>3:10 PM</td><td>SPX 7,340 Put</td><td>453</td><td>$26.97</td><td>B</td><td>$1.22 M</td><td class="up">Alcista</td><td>Varias patas</td></tr>
<tr><td>2:13 PM</td><td>SPX 7,400 Call</td><td>339</td><td>$8.67</td><td>B</td><td>$293.91 K</td><td class="down">Bajista</td><td>Varias patas</td></tr>
<tr><td>2:13 PM</td><td>SPX 7,405 Call</td><td>339</td><td>$7.52</td><td>A</td><td>$254.93 K</td><td class="up">Alcista</td><td>Varias patas</td></tr>
<tr><td>3:00 PM</td><td>NDX 27,370 Call</td><td>106</td><td>$40.43</td><td>B</td><td>$428.56 K</td><td class="down">Bajista</td><td>Subasta</td></tr>
<tr><td>8:47 AM</td><td>SPX 7,340 Put</td><td>200</td><td>$39.67</td><td>A</td><td>$793.40 K</td><td class="down">Bajista</td><td>Varias patas</td></tr></table></div>
<ul><li><b>La prima se comprueba:</b> 453 × $26.97 × 100 = $1,221,741. Coincide con $1.22 M.</li>
<li><b>Las dos calls de las 2:13 podrían ser patas de un spread.</b> Hora visible, cantidad y strikes vecinos permiten agruparlas para revisar, pero sin un identificador de estrategia no queda confirmado que pertenezcan a la misma orden ni el sentido de la cartera.</li>
<li><b>MULTI, COB y AUCT</b> son etiquetas de la tabla. OPRA distingue, entre otros códigos, <b>MLET</b> (ejecución electrónica de varias patas en el libro complejo), <b>MLAT</b> (subasta de varias patas) y <b>SLAN</b> (subasta de una pata sin ISO). Consulta el mapeo del proveedor antes de equiparar sus abreviaturas con códigos OPRA.</li>
<li><b>La etiqueta de sentimiento la pone el programa</b> con la regla de la tabla anterior. La comparación con bid y ask es una inferencia. La etiqueta y la condición OPRA no dicen si se abrió o cerró una posición ni si forma parte de una cobertura.</li></ul>
<h3>Cómo usarlo para NQ y ES</h3>
<ol><li>Quédate con los strikes donde se repite prima grande del mismo lado, no con una fila suelta.</li>
<li>Pasa el strike a futuros (SPX ≈ ES, NDX ≈ NQ, con la diferencia del día) y márcalo como nivel.</li>
<li>Espera a que el precio llegue y mira el order flow allí. El flujo de opciones dice dónde mirar; no dice cuándo entrar.</li></ol>`,
err:"Leer cada fila por separado. Una pata de un spread o la cobertura de una cartera llevan etiqueta «alcista» o «bajista» y no son una apuesta direccional.",
haz:"Toma una tabla de flujo de hoy, aplica los tres filtros y agrupa las filas que comparten hora exacta y cantidad. ¿Cuántas parecen relacionadas y en cuántas puedes confirmar el vínculo?"});

addLesson("n3", "flujo7", {id:"darkpool", t:"Dark pools: las operaciones fuera de bolsa", s:"Un dark pool es un sistema alternativo de negociación (ATS) donde pueden cruzarse órdenes de acciones y ETF sin mostrarlas antes en el libro público. La operación se publica después de ejecutarse. En SPY y QQQ, los precios donde se acumulan muchas de esas operaciones se usan como niveles, convertidos a ES y NQ.",
h:`<h3>Qué son</h3>
<p>Un dark pool puede cruzar operaciones de distintos tamaños sin mostrar antes la orden. Las ejecuciones se reportan. FINRA publica por separado los volúmenes fuera de bolsa en ATS y fuera de ATS.</p>
<h3>Qué se ve y qué no</h3>
<div class="tw"><table><tr><th>Se ve</th><th>No se ve</th></tr>
<tr><td>Precio, tamaño y hora de publicación</td><td>Quién compró y quién vendió: toda operación tiene las dos partes</td></tr>
<tr><td>En qué precios se acumula mucho volumen</td><td>Si es una apuesta, una cobertura o un rebalanceo</td></tr>
<tr><td>Si el tamaño es raro para ese ETF</td><td>La hora real: algunas operaciones se publican tarde</td></tr></table></div>
<h3>Cómo se usan como nivel</h3>
<ol><li>Localiza en SPY o QQQ el precio donde se concentran las operaciones grandes del día o de la semana.</li>
<li>Conviértelo: nivel de QQQ × razón NQ/QQQ del día; nivel de SPY × razón ES/SPY.</li>
<li>Trátalo como un nodo de volumen más: zona donde hubo mucho negocio. Si el precio vuelve y se queda por encima, quienes compraron allí van ganando; por debajo, van perdiendo.</li></ol>
<h3>Los futuros no tienen dark pool</h3>
<p>La Regla 526 de CME permite negociar en privado <b>operaciones en bloque</b> para productos elegibles. Los tamaños mínimos y plazos de reporte dependen del producto. CME también reconoce intercambios de futuros por físico. Los niveles de SPY y QQQ corresponden a esos ETF de acciones.</p>
<p class="dim">Parte de la actividad fuera de bolsa ocurre fuera de los ATS. La SEC documenta que los brókeres minoristas suelen enviar órdenes negociables de acciones a mayoristas. Los totales ATS y no ATS de FINRA no permiten deducir por sí solos la proporción minorista ni quién inició una operación concreta.</p>`,
err:"Dar dirección a una operación de dark pool. No se sabe quién inició: el mismo bloque puede ser una compra, una venta o una cobertura.",
haz:"Marca en tu gráfico de NQ el nivel de QQQ con más volumen de dark pool de la semana, convertido con la razón de hoy. Anota cómo reaccionó el precio al tocarlo."});

addLesson("n1", "vwap", {id:"rango", t:"Barras de rango: el gráfico sin reloj", s:"Una barra de rango no se cierra por tiempo sino por distancia: la altura objetivo se fija en ticks y normalmente se abre una nueva cuando el precio rompe ese rango. Si el mercado está parado no se dibuja nada; si corre, salen muchas barras. Quita el ruido de los minutos muertos.",
h:`<h3>Cómo se construye</h3>
<ol><li>Eliges un rango, por ejemplo 40 ticks en NQ (10 puntos).</li>
<li>La barra crece mientras su máximo menos su mínimo no pase de ese rango.</li>
<li>Cuando el precio lo supera, la barra se cierra <b>en su máximo o en su mínimo</b> y empieza otra.</li></ol>
<div class="tw"><table><tr><th></th><th>Vela de tiempo</th><th>Barra de rango</th></tr>
<tr><td>Se cierra cuando</td><td>Pasa el reloj</td><td>El precio recorre el rango</td></tr>
<tr><td>Altura</td><td>Distinta cada vela</td><td>Rango objetivo fijo. Puede quedar incompleta al corte de sesión según la plataforma</td></tr>
<tr><td>En un mercado parado</td><td>Muchas velas pequeñas</td><td>Ninguna barra nueva</td></tr>
<tr><td>En una noticia</td><td>Una vela enorme</td><td>Muchas barras: se ve el camino por dentro</td></tr></table></div>
<h3>Para qué sirve en order flow</h3>
<ul><li><b>Footprint más limpio:</b> cada barra tiene los mismos niveles de precio, así que el delta y los imbalances de una barra se comparan directamente con los de otra.</li>
<li><b>Giros más claros:</b> una barra que cierra en contra después de varias a favor ya recorrió el rango entero en sentido contrario.</li>
<li><b>Sin relleno:</b> la sesión nocturna ocupa pocas barras; la apertura, muchas.</li></ul>
<h3>Lo que pierdes</h3>
<ul><li>El eje horizontal ya no es tiempo: dos barras seguidas pueden estar separadas por segundos o por una hora.</li>
<li>El VWAP y los niveles de sesión siguen siendo de tiempo y volumen; se calculan igual, pero su dibujo se ve irregular.</li>
<li>Elegir el rango es una decisión: con volatilidad alta un rango pequeño llena la pantalla de barras. Un punto de partida es una fracción del recorrido habitual de cinco minutos.</li></ul>
<h3>Parientes</h3>
<p>Gráfico de <b>ticks</b>: barra nueva cada cierto número de operaciones. De <b>volumen</b>: cada cierto número de contratos. <b>Renko</b>: ladrillos de tamaño fijo que solo usan el cierre. Todos cambian el reloj por actividad.</p>`,
err:"Leer las barras de rango como si fueran velas de tiempo: contar «tres barras» como si fueran tres minutos, o poner el stop según cuánto tardó.",
haz:"Pon el mismo tramo de la apertura en velas de 1 minuto y en barras de rango de 40 ticks. Cuenta cuántas barras salen en los primeros cinco minutos y cuántas entre las 12:00 y las 13:00."});

MNEMO.dexvc = "«<b>DEX</b> es la foto; <b>gamma, vanna y charm</b> son la película». Precio mueve gamma, miedo mueve vanna, reloj mueve charm.";
MNEMO.vix = "«<b>VIX entre 16</b>, lo que se mueve el día». Menos de 15 calma, 15 a 20 normal, 20 a 30 elevado, más de 30 estrés.";
MNEMO.iv = "«<b>Precio por IV por raíz de días entre 365</b>». Cerca del 68% dentro si se supone una distribución normal.";
MNEMO.miedo = "«El VIX promedia, el miedo se adelanta»: mira <b>corto plazo, skew, bonos y crédito</b>. Y en noticias: «mueve la sorpresa, no el dato».";
MNEMO.flujo7 = "«<b>Prima grande, volumen sobre abierto, vence pronto</b>». Y el lado: «en el ask compra, en el bid vende, en el medio no se sabe».";
MNEMO.darkpool = "«Se ve el <b>dónde</b> y el <b>cuánto</b>, nunca el <b>quién</b>». Nivel sí, dirección no.";
MNEMO.rango = "«<b>Sin recorrido no hay barra</b>». El rango manda. El corte de sesión puede cerrar una barra incompleta.";

GLOSS.push(
  ["VIX", "Volatilidad anualizada que las opciones del S&P 500 pagan para los próximos 30 días. Dividido entre 16 da el movimiento diario esperado en porcentaje."],
  ["VXN", "El equivalente del VIX para el Nasdaq-100. Suele ir varios puntos por encima."],
  ["Volatilidad implícita / IV", "Volatilidad que justifica el precio actual de una opción. Se deduce del precio; sube cuando se paga más por protección."],
  ["Movimiento esperado", "Rango de una desviación típica que pagan las opciones: precio × IV × raíz de (días ÷ 365)."],
  ["Straddle", "Call y put del mismo strike y vencimiento. Su precio marca los puntos de equilibrio a cada lado del strike."],
  ["Skew", "Diferencia de volatilidad implícita entre puts y calls fuera del dinero. Mide la demanda de seguro contra caídas."],
  ["Interés abierto", "Contratos de opciones o futuros que siguen abiertos. En opciones se publica una vez al día."],
  ["Prima", "Lo que se paga por una opción: precio × contratos × 100."],
  ["DTE", "Días que faltan para el vencimiento de una opción. 0DTE vence hoy."],
  ["Dark pool", "ATS donde se cruzan órdenes de acciones sin mostrarlas antes en el libro público. Se publica la operación, no quién la inició."],
  ["Barras de rango", "Gráfico en el que cada barra mide lo mismo de alto y solo se abre otra cuando el precio recorre ese rango."]
);

GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es")); // los términos nuevos entran en su sitio del glosario

/* ---- Calculadora de movimiento esperado (lección «iv») ---- */
// Movimiento de una desviación típica que paga la volatilidad implícita.
function ivMoveCalc(S, ivPct, days) { return S > 0 && ivPct > 0 && days > 0 ? S * (ivPct / 100) * Math.sqrt(days / 365) : 0; }
const _lec1 = lecciones;
lecciones = function () {
  _lec1(); if (cur.lesson !== "iv" || !$("#ivk")) return;
  const upd = () => { const v = k => parseFloat(String($("#iv-" + k).value).replace(/,/g, "")) || 0, S = v("S"), m = ivMoveCalc(S, v("V"), v("D")), r = v("R"), f = x => x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    $("#ivres").innerHTML = m ? `<div class="out"><div><small>Movimiento esperado</small><b>±${f(m)}</b></div><div><small>En porcentaje</small><b>±${(100 * m / S).toFixed(2)}%</b></div><div><small>Rango pagado</small><b style="font-size:14px">${f(S - m)} a ${f(S + m)}</b></div><div><small>Straddle corto cerca del precio a plazo (aprox. 80%)</small><b>${f(0.8 * m)}</b></div>${r > 0 ? `<div><small>En puntos del futuro</small><b>±${f(m * r)}</b></div>` : ""}</div>` : '<div class="verdict no">Escribe precio, volatilidad y días mayores que cero.</div>'; };
  $("#ivk").addEventListener("input", upd); upd();
};

/* ---- Preguntas de estas lecciones ---- */
GEN.n3.push(function vixDaily() {
  const v = pick([12, 14, 16, 18, 20, 24, 28, 32, 40]), idx = pick([["VIX", "S&P 500"], ["VXN", "Nasdaq-100"]]), f = x => "±" + x.toFixed(2) + "%";
  return { q: `El ${idx[0]} está en ${v}. Con la regla del 16, ¿qué movimiento diario del ${idx[1]} se está pagando?`, good: f(v / 16),
    bad: [{ t: f(v), why: "Ese es el porcentaje anualizado, no el de un día." }, { t: f(v / Math.sqrt(12)), why: "Eso es dividir entre la raíz de 12: sale el movimiento de un mes." }, { t: f(v / 252), why: "Se divide entre la raíz de 252 (unos 16), no entre 252." }, { t: f(v / 100), why: "Eso solo mueve la coma. La regla es dividir entre 16." }],
    e: `${v} ÷ 16 = ${(v / 16).toFixed(2)}% al día (una desviación típica). La raíz de 252 sesiones es aproximadamente 16. Para un día calendario se usa √365.` };
}, function vixRegime() {
  const z = pick([[pick([11, 12, 13, 14]), "Calma: volatilidad implícita relativamente baja."], [pick([16, 17, 18, 19]), "Normal: está en torno a su media histórica."], [pick([22, 24, 26, 28]), "Elevada: mayor dispersión implícita."], [pick([33, 38, 45]), "Estrés: dispersión implícita aún mayor."]]);
  const all = ["Calma: volatilidad implícita relativamente baja.", "Normal: está en torno a su media histórica.", "Elevada: mayor dispersión implícita.", "Estrés: dispersión implícita aún mayor."];
  return { q: `El VIX cierra en ${z[0]}. ¿En qué zona descriptiva de la tabla cae?`, good: z[1],
    bad: all.filter(t => t !== z[1]).map(t => ({ t, why: "Zonas: menos de 15 calma, 15 a 20 normal, 20 a 30 elevada, más de 30 estrés." })),
    e: `VIX ${z[0]}: ${z[1]} Equivale a un ±${(z[0] / 16).toFixed(2)}% diario.` };
}, function ivMove() {
  const S = rnd(640, 720), iv = pick([10, 12, 14, 16, 20, 25, 30]), d = pick([1, 2, 5, 7, 30]), m = S * iv / 100 * Math.sqrt(d / 365), f = x => "±" + x.toFixed(2);
  return { q: `SPY cotiza a ${S}, la volatilidad implícita es ${iv}% y faltan ${d} día${d === 1 ? "" : "s"} para el vencimiento. ¿Qué movimiento esperado (una desviación típica) se está pagando?`, good: f(m),
    bad: [{ t: f(S * iv / 100), why: "Ese es el movimiento de un año entero: falta multiplicar por la raíz de (días ÷ 365)." }, { t: f(S * iv / 100 * d / 365), why: "El tiempo entra con raíz cuadrada, no en proporción directa." }, { t: f(m * 2), why: "Eso son dos desviaciones típicas." }, { t: f(m / 2), why: "Es la mitad de lo que sale de precio × IV × raíz de (días ÷ 365)." }],
    e: `${S} × ${(iv / 100).toFixed(2)} × √(${d} ÷ 365) = ±${m.toFixed(2)}. En ES, unos ±${(m * 10).toFixed(0)} puntos.` };
}, function straddle() {
  const K = rnd(128, 144) * 5, p = rnd(30, 120) / 10, f = x => x.toFixed(2);
  return { q: `El straddle de SPY en el strike ${K} que vence hoy cuesta $${f(p)}. ¿Dónde están sus puntos de equilibrio al vencimiento, sin comisiones?`, good: `${f(K - p)} y ${f(K + p)}`,
    bad: [{ t: `${f(K - p / 2)} y ${f(K + p / 2)}`, why: "El precio del straddle se suma y se resta entero, no la mitad." }, { t: `${f(K - 2 * p)} y ${f(K + 2 * p)}`, why: "Se suma y se resta una vez el precio del straddle." }, { t: `${f(K)} y ${f(K + p)}`, why: "El straddle cubre los dos lados: hay un punto de equilibrio arriba y otro abajo." }, { t: `${f(K - p)} y ${f(K)}`, why: "El straddle cubre los dos lados: hay un punto de equilibrio arriba y otro abajo." }],
    e: `Strike ± precio del straddle: ${K} − ${f(p)} = ${f(K - p)} y ${K} + ${f(p)} = ${f(K + p)}.` };
}, function flowSide() {
  const call = pick([true, false]), side = pick(["A", "B", "M"]), n = rnd(100, 500), where = { A: "en el ask", B: "en el bid", M: "en el punto medio" }[side];
  const txt = { bull: "Alcista", bear: "Bajista", neu: "Neutral" }, key = side === "M" ? "neu" : (call ? side === "A" : side === "B") ? "bull" : "bear";
  const reason = side === "M" ? "en el medio no se sabe quién tuvo la prisa" : side === "A" ? `alguien compró ${call ? "calls" : "puts"} pagando el ask` : `alguien vendió ${call ? "calls" : "puts"} aceptando el bid`;
  return { q: `En la tabla de flujo aparecen ${n} ${call ? "calls" : "puts"} de SPX que vencen mañana, ejecutadas ${where} (lado ${side}). Como fila suelta, ¿qué etiqueta le corresponde?`, good: `${txt[key]}: ${reason}.`,
    bad: [{ t: `${txt[key === "bull" ? "bear" : "bull"]}: ${side === "M" ? "toda operación grande de opciones es direccional" : `las ${call ? "calls" : "puts"} son siempre ${call ? "bajistas" : "alcistas"} cuando hay prisa`}.`, why: "Call comprada en el ask o put vendida en el bid: alcista. Call vendida en el bid o put comprada en el ask: bajista." },
      { t: key === "neu" ? `Alcista: ${call ? "es una call" : "las puts grandes son cobertura y la cobertura sostiene"}.` : "Neutral: el lado de la ejecución no aporta nada.", why: key === "neu" ? "En el punto medio no se sabe quién inició." : "La tabla infiere probable comprador en el ask y probable vendedor en el bid." },
      { t: `${call ? "Alcista: es una call" : "Bajista: es una put"}, sin importar el lado.`, why: "El tipo de opción no basta: una call vendida es bajista y una put vendida es alcista." },
      { t: "No se puede etiquetar ninguna operación de opciones.", why: "Se puede etiquetar por el lado de ejecución; otra cosa es que la etiqueta baste para operar." }],
    e: "Call en el ask o put en el bid: alcista. Call en el bid o put en el ask: bajista. En el medio: neutral. Es la etiqueta estimada de una fila. La estructura completa puede cambiar su lectura." };
}, function flowFilter() {
  const k = x => "$" + x + " K", ok = { p: rnd(30, 90) * 10, v: rnd(30, 90) * 100, d: pick([0, 1, 2, 5, 7]) }, oiOk = Math.round(ok.v * pick([0.2, 0.4, 0.6]) / 100) * 100;
  const row = (p, v, oi, d) => `Prima ${k(p)}, volumen ${v.toLocaleString("en-US")}, interés abierto ${oi.toLocaleString("en-US")}, vence en ${d} día${d === 1 ? "" : "s"}`;
  return { q: "Filtro: prima de al menos $250 K, volumen mayor que el interés abierto y vencimiento de 7 días o menos. ¿Qué operación lo pasa?", good: row(ok.p, ok.v, oiOk, ok.d),
    bad: [{ t: row(rnd(4, 20) * 10, ok.v + 300, oiOk, ok.d), why: "La prima no llega a $250 K." }, { t: row(ok.p + 50, ok.v - 200, (ok.v - 200) * 3, ok.d), why: "Falla la comparación de volumen con interés abierto previo. Esa comparación no identifica aperturas o cierres." },
      { t: row(ok.p + 120, ok.v + 500, oiOk + 100, pick([21, 30, 45])), why: "Vence fuera del límite de 7 días de este filtro." }, { t: row(rnd(5, 24) * 10, ok.v + 700, (ok.v + 700) * 2, pick([14, 30])), why: "Falla los tres filtros." }],
    e: "Tienen que cumplirse los tres a la vez: prima grande, volumen sobre interés abierto y vencimiento cercano." };
}, function charmFlow() {
  const late = pick([true, false]);
  return { q: `Supuesto habitual: los dealers están vendidos en puts fuera del dinero y cubiertos con futuros vendidos. ${late ? "Es la tarde de un día con mucho 0DTE" : "Es la semana del vencimiento mensual"} y el precio apenas se mueve. ¿Qué flujo produce el charm?`, good: "Las puts pierden delta con el paso del tiempo, sobra cobertura y los dealers recompran futuros.",
    bad: [{ t: "Las puts ganan delta con el paso del tiempo y los dealers venden más futuros.", why: "Fuera del dinero, el delta se encoge al acercarse el vencimiento." }, { t: "Ninguno: sin movimiento del precio no hay nada que recubrir.", why: "Eso sería cierto solo para gamma. Charm actúa aunque el precio esté quieto." },
      { t: "Ninguno: el charm depende de la volatilidad implícita, no del tiempo.", why: "Eso es vanna. Charm es el efecto del tiempo sobre el delta." }, { t: "Los dealers compran más puts para alargar la cobertura.", why: "La cobertura de delta se ajusta con el subyacente, no comprando más opciones." }],
    e: "Charm: el delta cambia porque pasa el tiempo. Con puts fuera del dinero vendidas por el dealer, el tiempo reduce la cobertura corta y aparece recompra." };
}, function fearGauge() {
  const c = pick([["El VIX está en 14, pero el VIX9D sube por encima del VIX.", "Se está pagando protección inmediata: hay miedo a los próximos días aunque el VIX de 30 días esté bajo."],
    ["El VIX sigue bajo y el skew de las puts lejanas lleva días subiendo.", "Hay cobertura silenciosa contra una caída fuerte que el VIX todavía no refleja."],
    ["El S&P 500 sube y el VIX sube el mismo día.", "El índice y su volatilidad implícita subieron juntos. Esa coincidencia no revela qué órdenes causaron el cambio."],
    ["El índice hace máximos con cada vez menos acciones subiendo.", "La amplitud se deteriora: el índice depende de pocas acciones."],
    ["El rendimiento del bono a 10 años sube rápido mientras el Nasdaq aguanta.", "Hay tensión en los bonos que suele acabar pesando sobre la tecnología."]]);
  const pool = ["No hay miedo: lo único que cuenta es que el VIX esté por debajo de 20.", "Es una señal de compra inmediata en NQ.", "Es una señal de venta inmediata en NQ.", "No significa nada: esos indicadores solo sirven para acciones individuales.", "El mercado ya no puede caer porque todo el mundo está cubierto."];
  return { q: `${c[0]} ¿Cuál es la lectura prudente?`, good: c[1],
    bad: sample(pool, 4).map(t => ({ t, why: "Los termómetros dan contexto, no entradas, y el VIX no es el único." })),
    e: c[1] + " Es contexto: baja el tamaño y exige más confirmación en el nivel." };
}, function macroSurprise() {
  const d = pick([["CPI", "inflación", 3.1, 0.2], ["PCE subyacente", "inflación", 2.7, 0.2], ["creación de empleo (miles)", "empleo", 180, 60]]), up = pick([true, false]), real = +(d[2] + (up ? 1 : -1) * d[3]).toFixed(1);
  return { q: `El consenso esperaba ${d[2]} para el dato de ${d[0]} y sale ${real}. ¿Qué es lo que mueve al mercado en ese momento?`, good: `La sorpresa de ${Math.abs(real - d[2]).toFixed(1)} frente al consenso, y después cómo reacciona el precio a ella.`,
    bad: [{ t: `El nivel del dato: ${real} es ${real > d[2] ? "alto" : "bajo"} por sí mismo.`, why: "El consenso ya estaba en el precio. Mueve la diferencia." }, { t: "Nada: los datos macro ya no afectan a los índices.", why: "Son de los momentos de más volatilidad del mes." },
      { t: "El dato del mes anterior, que es el que confirma la tendencia.", why: "La revisión del dato anterior importa, pero el primer movimiento es por la sorpresa del nuevo." }, { t: `Siempre lo mismo: ${up ? "sube" : "baja"} el dato, ${up ? "sube" : "baja"} el Nasdaq.`, why: "La reacción depende de lo que implique para los tipos y de lo que estuviera descontado." }],
    e: `Esperado ${d[2]}, publicado ${real}. Mueve la sorpresa en ${d[1]}; la reacción del precio dice cómo la interpreta el mercado.` };
});
GEN.n1.push(function rangeBars() {
  const t = pick([20, 40, 60, 80]), pts = t * 0.25, n = rnd(3, 9), move = n * pts;
  return { q: `En un gráfico de barras de rango de ${t} ticks en NQ, el precio sube ${move} puntos seguidos sin retroceder. ¿Cuántas barras completas se forman?`, good: `${n} barras, tarde lo que tarde`,
    bad: [{ t: `${n * 4} barras, tarde lo que tarde`, why: "Confundiste ticks con puntos: 4 ticks hacen 1 punto." }, { t: "Depende de los minutos que tarde", why: "En barras de rango el tiempo no cuenta: solo la distancia recorrida." }, { t: "Una sola barra, más alta que las demás", why: "Todas las barras miden lo mismo: al superar el rango se abre otra." }, { t: `${n + 2} barras, tarde lo que tarde`, why: `Cada barra mide ${pts} puntos: ${move} ÷ ${pts} = ${n}.` }],
    e: `${t} ticks = ${pts} puntos por barra. ${move} ÷ ${pts} = ${n} barras. El reloj no interviene.` };
});

/* ============ LECCIONES que acompañan a «Sesión por dentro» de la terminal ============ */
addLesson("n1", "incompleta", {id:"tipodia", t:"Balance inicial y tipos de día", s:"El balance inicial es el rango de la primera hora de la sesión regular. Comparar el resto del día con ese rango dice qué clase de subasta hubo: sin extensión, con variación, neutral o de tendencia. Y dónde abre el precio frente al área de valor de ayer dice desde qué contexto empieza.",
h:`<h3>El balance inicial</h3>
<p>En la teoría de subasta (Steidlmayer, Dalton) la primera hora de la sesión regular, de 9:30 a 10:30 de Nueva York, marca el <b>balance inicial</b>: su máximo y su mínimo. Es el rango que fijan los participantes de corto plazo antes de que entren los de plazo más largo.</p>
<div class="tw"><table><tr><th>Tipo de día</th><th>Qué pasa con el balance inicial</th><th>Qué describe</th></tr>
<tr><td>Normal · sin extensión</td><td>El día se queda dentro, o casi</td><td>Balance: nadie de plazo largo empujó</td></tr>
<tr><td>Normal con variación</td><td>Se extiende por un lado, menos del doble del balance</td><td>Un lado gana algo de terreno</td></tr>
<tr><td>Neutral</td><td>Se extiende por los dos lados</td><td>Compradores y vendedores de plazo largo activos; cierre al centro = empate</td></tr>
<tr><td>Tendencia</td><td>Balance estrecho, extensión de más del doble y cierre cerca del extremo</td><td>Un solo lado manda todo el día</td></tr></table></div>
<p>Los umbrales (el doble del balance, el cuarto final del rango) son convenciones para clasificar, no leyes. La terminal usa esos mismos y los enseña junto al perfil.</p>
<h3>La apertura frente al valor de ayer</h3>
<ul><li><b>Dentro del área de valor previa:</b> el mercado acepta los precios de ayer. Lo esperable es más balance mientras no salga.</li>
<li><b>Fuera del área de valor, dentro del rango:</b> hay desacuerdo. O vuelve al valor, o lo abandona.</li>
<li><b>Fuera del rango de ayer:</b> el contexto cambió durante la noche. Es donde más probable es un día de tendencia, y también un fallo rápido.</li></ul>
<h3>La «regla del 80 %»</h3>
<p>Dice que si el precio abre fuera del área de valor previa, vuelve a entrar y se queda dos periodos de 30 minutos, suele recorrerla hasta el otro lado. Es una regla popular de mesa: <b>el 80 % no es una estadística verificada</b>. Úsala como hipótesis que el precio tiene que confirmar, no como probabilidad.</p>
<h3>Cómo leerlo en la terminal</h3>
<p>En <b>F4 · Sesión por dentro</b> eliges una sesión y ves el balance inicial, su extensión por arriba y por abajo, el tipo de día y si abrió y cerró por encima, dentro o por debajo del valor de la sesión anterior.</p>`,
err:"Decidir el tipo de día a las 10:30 y operarlo como si ya estuviera escrito. El tipo de día solo se conoce al cierre; durante la sesión es una hipótesis que cada extensión confirma o desmiente.",
haz:"Abre F4 · Sesión por dentro y recorre las sesiones guardadas. Anota de cada una el tipo de día y dónde abrió frente al valor previo. Busca si los días que abrieron fuera del valor se parecen entre sí."});
MNEMO.tipodia = "«<b>Primera hora, la vara de medir</b>»: sin extensión, balance; por un lado, variación; por los dos, neutral; el doble y cierre al extremo, tendencia.";

addLesson("n2", "bigtrades", {id:"estimado", t:"Flujo estimado sin cinta: qué dice y qué no", s:"Sin cinta no se sabe quién fue el agresor. Con velas de un minuto solo se puede estimar: se reparte el volumen de cada vela según dónde cierra dentro de su rango. Sirve para ver la forma de la sesión y estudiar; no sustituye a un footprint ni a un delta reales.",
h:`<h3>Qué dato falta</h3>
<p>El delta real suma, operación por operación, si se ejecutó contra el ask (compra agresiva) o contra el bid (venta agresiva). Ese dato viaja en la cinta. Una vela de un minuto solo trae apertura, máximo, mínimo, cierre y volumen total: <b>el lado se ha perdido</b>.</p>
<h3>Cómo se estima</h3>
<p>La terminal usa la regla más simple: parte compradora = (cierre − mínimo) / (máximo − mínimo). Una vela que cierra en su máximo cuenta como toda compradora; en su mínimo, toda vendedora; en el centro, mitad y mitad.</p>
<div class="tw"><table><tr><th>Vela</th><th>Rango</th><th>Cierre</th><th>Parte compradora</th><th>Delta estimado con 1,000 contratos</th></tr>
<tr><td>A</td><td>100 – 110</td><td>110</td><td>100 %</td><td>+1,000</td></tr>
<tr><td>B</td><td>100 – 110</td><td>105</td><td>50 %</td><td>0</td></tr>
<tr><td>C</td><td>100 – 110</td><td>101</td><td>10 %</td><td>−800</td></tr></table></div>
<p>Es pariente de la <b>regla del tick</b> y de la clasificación de volumen en bloque (BVC) de Easley, López de Prado y O'Hara, que también asignan lado sin ver cada operación.</p>
<h3>Qué sí enseña</h3>
<ul><li><b>El perfil de volumen:</b> el volumen por precio casi no depende del lado. El POC y el área de valor estimados quedan cerca de los reales.</li>
<li><b>La forma del día:</b> en qué tramos hubo presión sostenida y en cuáles el precio avanzó sin ella.</li>
<li><b>Discrepancias gruesas:</b> media hora que sube con delta estimado negativo merece mirarse en un gráfico con datos reales.</li></ul>
<h3>Qué no enseña</h3>
<ul><li><b>Absorción:</b> mucho volumen agresivo que no mueve el precio produce una vela pequeña que cierra al centro. La estimación la lee como neutra, justo al revés de lo que importa.</li>
<li><b>Imbalances diagonales exactos, icebergs y stop runs:</b> necesitan cada operación y el libro.</li>
<li><b>Nada en vivo:</b> son sesiones cerradas.</li></ul>
<p>Por eso el footprint de la terminal va marcado como estimado: enseña a leer la tabla (ventas × compras, dónde un lado triplica al otro), y el dato fino lo pone tu plataforma.</p>`,
err:"Tomar el delta estimado por delta real y buscar en él absorciones o divergencias finas. La estimación sale del propio precio: casi siempre le da la razón, y falla justo en los casos en que el flujo real lo contradice.",
haz:"Elige en F4 una sesión que también tengas en tu plataforma. Compara el POC y el área de valor estimados con los reales, y luego el delta de un tramo de 30 minutos. Anota en cuál de los dos se parece más y por qué."});
MNEMO.estimado = "«<b>El perfil se estima bien; el lado, a medias; la absorción, nada</b>».";
GLOSS.push(["Balance inicial", "Rango de la primera hora de la sesión regular (9:30 a 10:30 de Nueva York). Vara para medir el resto del día."], ["Delta estimado", "Reparto aproximado de compras y ventas de una vela según dónde cierra en su rango. No usa la cinta."]);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));

/* ---- ATAS: herramienta por setup y lectura del GEX (guías oficiales de ATAS, 26-dic-2026) ---- */
addLesson("n3", "estrellas", {id:"atas", t:"ATAS en tu estrategia: una herramienta por setup y el GEX", s:"ATAS trae más de 300 indicadores y la mayoría repite lo que el precio ya dice. La forma útil de elegir es al revés: primero tu setup, después la pregunta que te falta por contestar, y solo entonces el indicador que la contesta. El GEX no da entradas: dice si hoy la cobertura frena los movimientos o los acelera.",
h:`<h3>Una pregunta, un indicador</h3>
<div class="tw"><table><tr><th>Tu setup</th><th>La pregunta</th><th>En ATAS</th><th>Qué te haría descartarlo</th></tr>
<tr><td>Absorción en un nivel</td><td>¿Alguien aguanta los golpes aquí?</td><td>Absorption y la huella (clusters) de 1 minuto</td><td>El precio acepta al otro lado del nivel</td></tr>
<tr><td>Stop run y reclaim</td><td>¿Fue una carrera de stops y ya volvió?</td><td>NQA · Stop Runs y Speed of Tape</td><td>Sin vuelta al nivel no hay reclaim</td></tr>
<tr><td>Ruptura y retesteo</td><td>¿La ruptura llevó volumen de verdad?</td><td>Relative Volume y Stacked Imbalance</td><td>Volumen normal para esa hora</td></tr>
<tr><td>Vuelta al VWAP o al valor</td><td>¿Dónde está el valor ahora?</td><td>VWAP y el perfil de volumen</td><td>El valor migra a favor de la tendencia</td></tr>
<tr><td>Rango de apertura</td><td>¿Qué rango dejó la primera hora?</td><td>Initial Balance</td><td>Extensión por los dos lados: día neutral</td></tr></table></div>
<p>«Unfinished Auction» marca extremos donde se negoció por los dos lados: es un sitio al que el precio puede volver, no una señal.</p>
<h3>Qué GEX se puede ver, y sobre qué</h3>
<div class="tw"><table><tr><th>Familia</th><th>De dónde salen los datos</th><th>Dónde funciona</th><th>Plan de ATAS</th></tr>
<tr><td><b>Options Chain</b></td><td>Opciones de tu propia conexión (Rithmic o Interactive Brokers); el interés abierto cambia una vez al día</td><td>NQ, ES y otros futuros, si tu conexión entrega opciones</td><td>Pro y Ultra</td></tr>
<tr><td><b>Options X-Ray</b></td><td>Opciones del SPX, posición por tipo de participante cada minuto</td><td>Solo ES, MES, SPY y US 500. En NQ no dibuja nada</td><td>Ultra</td></tr></table></div>
<p>Para el NQ mandan los niveles de <b>Options Chain</b>. El mapa de X-Ray sirve de contexto: dice en qué régimen está el S&P 500, pero sus precios son del ES y no se copian al NQ.</p>
<h3>Cómo leerlo en 30 segundos</h3>
<ol><li><b>Zero Gamma:</b> por encima, la cobertura suele ir contra el movimiento y lo frena; por debajo, suele ir a favor y lo acelera.</li>
<li><b>Call Wall y Put Wall:</b> strikes con más gamma. Son candidatos a freno o a soporte, no paredes.</li>
<li><b>Max Pain:</b> el precio donde vencería sin valor más prima. Solo pesa cerca del vencimiento.</li>
<li><b>Movimiento esperado:</b> comprueba si tu objetivo cabe dentro de lo que descuentan las opciones.</li></ol>
<p><b>Ejemplo.</b> Con el NQ en 28,246 y el Max Pain del lunes en 28,150, la distancia son 96 puntos: $192 por cada MNQ. Es un dato de contexto; la entrada sigue saliendo de tu nivel y de la reacción.</p>
<h3>Lo que no entra, y por qué</h3>
<ul><li><b>Más de cien indicadores clásicos</b> (RSI, MACD, Estocástico, Bollinger…): se calculan con el mismo precio que ya miras. Sumar tres no son tres confirmaciones, es una repetida.</li>
<li><b>Icebergs, stops y barridas con datos MBO:</b> desde el 7 de diciembre de 2026 son un complemento aparte del plan Ultra. Tu Stop Runs lo estima con la cinta.</li>
<li><b>Los de cripto</b> (liquidaciones, ratio largo/corto): no aplican al Nasdaq.</li></ul>
<p class="dim">Fuente: centro de ayuda de ATAS (Options Chain vs Options X-Ray, Options GEX Profile, MBO Indicators), consultado el 26 de diciembre de 2026.</p>`,
err:"Llenar el gráfico de indicadores y contar los que coinciden. Si todos salen del mismo precio, coinciden siempre. Y tratar el Zero Gamma como una señal de entrada: la propia guía de ATAS dice que es una referencia de régimen.",
haz:"Durante cinco sesiones anota antes de abrir tres datos: si el precio está por encima o por debajo del Zero Gamma, el Call Wall y el Put Wall. Al cierre escribe si el día fue de rango o de tendencia. Con cinco notas aún no hay prueba, pero sí un registro propio."});
MNEMO.atas = "«<b>Setup, pregunta, indicador</b>»: en ese orden. Y del GEX: «dice cómo se mueve, no hacia dónde».";
GLOSS.push(["Call Wall", "Strike por encima del precio con más gamma de calls. Candidato a freno; no es una pared."], ["Put Wall", "Strike por debajo del precio con más gamma de puts. Candidato a soporte, o a acelerar la caída si se pierde."], ["Options Chain", "Indicadores de ATAS que calculan GEX e interés abierto con las opciones de tu propia conexión. Valen para el NQ."], ["Options X-Ray", "Indicadores de ATAS con la posición en opciones del SPX minuto a minuto. Solo dibujan en ES, MES, SPY y US 500."]);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));

/* ---- Cinco estrategias que cruzan order flow y opciones, con el origen de cada dato (26-dic-2026) ---- */
addLesson("n4", "playbook", {id:"cincoplanes", t:"Cinco estrategias: order flow más opciones", s:"Las opciones dicen dónde mirar y qué tipo de día puede ser. El order flow dice si alguien defiende ese precio ahora. Se entra solo cuando las dos cosas y tu nivel coinciden; si falta una, se espera.",
h:`<p>Son hipótesis para probar, no entradas ganadoras. Salen de las clases y guías que ya están en esta página y ninguna tiene todavía un resultado comprobado con tus operaciones. Cada una usa el mismo nombre que el setup de tu diario, para que puedas medirla.</p>
<h3>Primero, el tipo de día</h3>
<ul><li><b>Precio por encima del Zero Gamma:</b> la cobertura suele frenar. Encajan mejor las estrategias 1, 4 y 5.</li>
<li><b>Precio por debajo:</b> la cobertura suele acelerar. Encajan mejor la 2 y la 3, con la mitad de tamaño.</li>
<li><b>Sin dato de opciones:</b> no lo supongas. Usa solo el nivel y el order flow, y anótalo.</li></ul>
<h3>1 · Absorción en un nivel</h3>
<div class="tw"><table><tr><th>Paso</th><th>Qué tiene que pasar</th></tr>
<tr><td>Opciones</td><td>Encima del Zero Gamma, con un Call Wall o Put Wall cerca de tu nivel</td></tr>
<tr><td>Lugar</td><td>PDH, PDL, VAH, VAL o extremo de Asia o Londres</td></tr>
<tr><td>Order flow</td><td>Mucho volumen agresivo contra el nivel y el precio no avanza; después aparece agresión del lado contrario</td></tr>
<tr><td>Entrada</td><td>Retesteo con poco volumen</td></tr>
<tr><td>Stop y objetivo</td><td>Más allá de la absorción; siguiente nivel o POC</td></tr>
<tr><td>No operar si</td><td>El precio acepta al otro lado del nivel</td></tr></table></div>
<h3>2 · Stop run y reclaim</h3>
<div class="tw"><table><tr><th>Paso</th><th>Qué tiene que pasar</th></tr>
<tr><td>Opciones</td><td>Mejor si debajo (o encima, en cortos) no hay otro strike mayor que siga atrayendo el precio</td></tr>
<tr><td>Lugar</td><td>Máximo o mínimo visible: día anterior, Asia o Londres</td></tr>
<tr><td>Order flow</td><td>Barrida rápida, delta de más del 25 % del volumen hacia un lado, y vuelta dentro del nivel</td></tr>
<tr><td>Entrada</td><td>Al recuperar el nivel o en su retesteo</td></tr>
<tr><td>Stop y objetivo</td><td>Más allá del extremo de la barrida; VWAP o el nivel contrario</td></tr>
<tr><td>No operar si</td><td>No vuelve: entonces no hay reclaim, hay ruptura</td></tr></table></div>
<h3>3 · Ruptura y retesteo</h3>
<div class="tw"><table><tr><th>Paso</th><th>Qué tiene que pasar</th></tr>
<tr><td>Opciones</td><td>Debajo del Zero Gamma, o poca gamma en el camino hasta el siguiente nivel</td></tr>
<tr><td>Lugar</td><td>Borde del balance o de la primera hora</td></tr>
<tr><td>Order flow</td><td>Volumen relativo alto, imbalances apilados a favor y CVD que acompaña</td></tr>
<tr><td>Entrada</td><td>En la vuelta al nivel roto, si lo defienden. Nunca en la ruptura</td></tr>
<tr><td>Stop y objetivo</td><td>Detrás del extremo del retesteo; siguiente nodo o nivel</td></tr>
<tr><td>No operar si</td><td>El volumen es el normal de esa hora o el precio regresa al rango</td></tr></table></div>
<h3>4 · Rebote en nodo de gamma</h3>
<div class="tw"><table><tr><th>Paso</th><th>Qué tiene que pasar</th></tr>
<tr><td>Opciones</td><td>El precio llega al strike con más gamma del NQ y no hay otro mayor justo detrás</td></tr>
<tr><td>Lugar</td><td>Ese strike coincide con un nivel tuyo</td></tr>
<tr><td>Order flow</td><td>Absorción o agotamiento en el toque; si llega con fuerza, espera a que lo cruce y regrese</td></tr>
<tr><td>Entrada</td><td>Tras el rechazo, no en el primer toque</td></tr>
<tr><td>Stop y objetivo</td><td>Al otro lado del extremo; siguiente strike o POC</td></tr>
<tr><td>No operar si</td><td>Hay noticia de alto impacto cerca o la gamma de ese strike se está deshaciendo</td></tr></table></div>
<h3>5 · Vuelta al VWAP o al valor</h3>
<div class="tw"><table><tr><th>Paso</th><th>Qué tiene que pasar</th></tr>
<tr><td>Opciones</td><td>Encima del Zero Gamma y dentro del movimiento esperado del día</td></tr>
<tr><td>Lugar</td><td>Banda ±2 del VWAP, VAH o VAL, en día de balance</td></tr>
<tr><td>Order flow</td><td>El precio marca un extremo nuevo y el CVD no lo acompaña</td></tr>
<tr><td>Entrada</td><td>Cuando vuelve dentro de la banda o del área de valor</td></tr>
<tr><td>Stop y objetivo</td><td>Más allá del extremo; VWAP o POC</td></tr>
<tr><td>No operar si</td><td>El valor migra a favor del movimiento: es tendencia</td></tr></table></div>
<h3>De dónde sale cada lectura</h3>
<div class="tw"><table><tr><th>Dato</th><th>De dónde viene</th><th>Dónde lo ves</th><th>Límite</th></tr>
<tr><td>Precio, volumen, delta, CVD, huella</td><td>Operaciones de CME que llegan por tu conexión Rithmic</td><td>ATAS y, por el puente local, la terminal</td><td>Solo con ATAS conectado</td></tr>
<tr><td>Libro y heatmap</td><td>Profundidad de CME por la misma conexión</td><td>ATAS</td><td>Las órdenes se retiran. Sin MBO, un iceberg es una estimación</td></tr>
<tr><td>PDH, PDL, POC, VWAP, sesiones</td><td>Cálculo propio sobre esas velas</td><td>NQA · Zonas</td><td>Si faltan velas, el nivel sale «parcial»</td></tr>
<tr><td>GEX, walls y movimiento esperado del NQ</td><td>Opciones del NQ que entrega tu conexión, con el modelo de ATAS</td><td>Options Chain</td><td>El interés abierto cambia una vez al día. Es un modelo, no el libro real del creador de mercado</td></tr>
<tr><td>Gamma del S&P 500</td><td>Opciones del SPX que publica ATAS</td><td>Options X-Ray, en ES y MES</td><td>No se copia al NQ</td></tr>
<tr><td>Operaciones de opciones una por una (sweeps, prima, lado)</td><td>Hace falta un proveedor de OPRA</td><td>No disponible aquí</td><td>Ninguna estrategia de esta lección lo exige</td></tr>
<tr><td>Noticias y COT</td><td>Calendario de la página e informe de la CFTC</td><td>F8</td><td>El COT es semanal: contexto, no entrada</td></tr></table></div>
<p class="dim">Origen de las reglas: absorción, barridas, playbook y condiciones, de las lecciones de los pisos 1 a 4; ruptura y retesteo, de «Order Flow Strategy» (Carmine Rosato); nodo de gamma, de «Mastering GEX Levels» (Fredy Sarmiento); Zero Gamma, walls y familias de opciones, del centro de ayuda de ATAS. La combinación de las piezas es de esta página y está sin validar.</p>`,
err:"Entrar porque el precio tocó un Call Wall o un Put Wall. El nivel de opciones solo dice dónde mirar; sin la reacción del order flow no hay entrada. El segundo error es mezclar dos estrategias en una misma operación para justificarla.",
haz:"Elige una sola de las cinco durante 20 operaciones. Antes de cada una escribe las tres piezas: opciones, lugar y order flow. Guárdala en el diario con el mismo nombre de setup y su costo. A las 20 mira el resultado promedio después de costos, no los aciertos."});
MNEMO.cincoplanes = "«<b>Opciones, lugar, reacción</b>»: dónde mirar, qué nivel y quién lo defiende. Si falta una, se espera.";
