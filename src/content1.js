/* ============ LECCIONES · pisos 0 a 2 ============
   Campos: t título · s "en simple" · h cuerpo · err error típico · haz ejercicio */
const LEVELS = [
{id:"n0", name:"Piso 0 · Fundamentos", goal:"Saber qué es un futuro, cuánto vale cada movimiento y cómo se encuentra una orden con otra.", lessons:[
{id:"negocio", t:"Qué es el trading y cómo ganan dinero las prop firms", s:"Hacer trading es comprar y vender para ganar con el cambio de precio, arriesgando dinero con un plan. Una prop firm vende evaluaciones: pagas por demostrar que respetas sus reglas y, si pasas, reparte contigo lo que ganes.",
h:`<p>El trading es un negocio de probabilidades, no un sueldo. Nadie acierta siempre: se gana cuando el promedio de lo que ganas supera al promedio de lo que pierdes más los costes. En futuros, lo que uno gana lo pierde otro, y los dos pagan comisión. Por eso, sin ventaja ni control del riesgo, el resultado normal es perder.</p>
<h3>Quién cobra en cada operación</h3>
<ul><li><b>La bolsa y el bróker:</b> una comisión por contrato, ganes o pierdas.</li>
<li><b>El proveedor de datos y la plataforma:</b> una cuota mensual.</li>
<li><b>Tú:</b> lo que quede después de pagar todo eso.</li></ul>
<h3>Qué es una prop firm</h3>
<p>En su sentido clásico, una firma de trading propio opera con su capital y sus empleados. Las que se anuncian por internet hacen otra cosa: venden el acceso a una <b>evaluación</b> con objetivo de ganancia y límites de pérdida. Muchas cuentas son simuladas, y a veces también lo es la «fondeada»: el pago lo hace la firma, según su contrato.</p>
<div class="tw"><table><tr><th>De dónde entra el dinero de la firma</th><th>En qué se le va</th></tr>
<tr><td>Cuotas de evaluación, reintentos y activación</td><td>Pagos a quienes cobran (payouts)</td></tr>
<tr><td>Su parte de las ganancias del trader</td><td>Plataforma, datos, soporte y publicidad</td></tr>
<tr><td>A veces, copiar en real a los mejores</td><td>Pérdidas de las cuentas reales</td></tr></table></div>
<p>La consecuencia es clara: la firma puede ganar aunque tú no pases. No es por sí mismo un engaño, pero sus reglas están hechas para limitar lo que ella arriesga, no para cuidar tu cuenta.</p>
<h3>Las cifras que publica una firma</h3>
<p>Topstep, año 2025, según su propia página: se completó el 16.8 % de las evaluaciones iniciadas; el 51.8 % de las personas pasó al menos una; y cobró algún pago el 33.3 % de quienes llegaron al nivel fondeado. Son datos de una sola firma y no predicen tu resultado. Mira siempre sobre qué se calcula cada porcentaje: por intento y por persona dan números muy distintos.</p>
<h3>Lo que hay que leer antes de pagar</h3>
<ul><li><b>Drawdown máximo:</b> es tu capital de verdad. Una cuenta «de $50,000» con $2,000 de drawdown es una cuenta de $2,000.</li>
<li><b>Cómo se mueve ese límite:</b> fijo, al cierre del día o siguiendo tu ganancia en vivo. El último es el más duro.</li>
<li><b>Pérdida diaria, consistencia y días mínimos:</b> puedes ir ganando y no poder cobrar.</li>
<li><b>Pagos:</b> reparto, tope por retiro, y si la cuenta es simulada o real.</li>
<li><b>Coste total:</b> evaluación, reintentos, activación y datos. Las reglas y la propia firma pueden cambiar o cerrar.</li></ul>
<p>Ejemplo inventado: tres evaluaciones de $100 y una activación de $150 son $450. Si cobras $600, tu negocio ganó $150, no $600.</p>`,
err:"Creer que la cuenta fondeada es dinero tuyo o que pasar la evaluación ya es ganar. Lo que cuenta es lo cobrado menos todo lo pagado, y tu margen real es el drawdown, no el tamaño que anuncia la cuenta.",
haz:"Suma lo que has pagado en evaluaciones, reintentos, activaciones y datos, y réstalo de lo que has cobrado: ese es el resultado de tu negocio. Después busca en tu contrato el tipo de drawdown, la regla de consistencia y si la cuenta es simulada."},
{id:"futuro", t:"Qué es un futuro y por qué no un CFD", s:"Un futuro es un contrato estándar que se negocia en una bolsa real (CME). Todos ven el mismo precio y el mismo volumen. Un CFD es un trato con tu bróker: el precio y el volumen los pone él.",
h:`<p>Piensa en un mercado de frutas con una sola pizarra de precios a la vista de todos: eso es el futuro. El CFD es comprarle la fruta a un revendedor que mira esa pizarra y te da su propio precio.</p>
<div class="tw"><table><tr><th></th><th>Futuro (NQ)</th><th>CFD (NAS100)</th></tr>
<tr><td>Dónde se negocia</td><td>Bolsa regulada, libro central</td><td>Contra tu bróker</td></tr>
<tr><td>Volumen</td><td>Real y único</td><td>El del bróker, o sintético</td></tr>
<tr><td>Tus stops</td><td>Llegan al mercado</td><td>La mayoría no sale del bróker</td></tr>
<tr><td>Vencimiento</td><td>Trimestral</td><td>No tiene</td></tr></table></div>
<p>Si operas CFD, lee el futuro igualmente: el CFD copia su precio. El volumen, el delta y la liquidez solo existen en el futuro.</p>`,
err:"Creer que el volumen de tu gráfico de CFD o el «tick volume» de TradingView es el volumen real. Es una aproximación: el POC y el área de valor salen desplazados.",
haz:"Abre NQ y NAS100 lado a lado en el mismo minuto. Anota la diferencia de precio y de spread durante una noticia."},
{id:"contrato", t:"El contrato NQ y el micro MNQ", s:"NQ es el futuro del Nasdaq-100: cada punto vale $20. MNQ es idéntico pero diez veces más pequeño: $2 por punto. Los dos se mueven los mismos puntos. Se empieza en simulador y luego en MNQ.",
h:`<div class="tw"><table><tr><th>Dato</th><th>NQ</th><th>MNQ</th></tr>
<tr><td>Valor por punto</td><td>$20</td><td>$2</td></tr>
<tr><td>Tick (0.25 puntos)</td><td>$5</td><td>$0.50</td></tr>
<tr><td>Movimiento de 50 puntos</td><td>$1,000</td><td>$100</td></tr>
<tr><td>Vencimientos</td><td colspan="2">H marzo · M junio · U septiembre · Z diciembre (tercer viernes)</td></tr>
<tr><td>Horario</td><td colspan="2">Domingo 18:00 a viernes 17:00 ET, con pausa diaria de 17:00 a 18:00</td></tr></table></div>
<p><b>NQZ6</b> en las alertas de tu bot = NQ, diciembre (Z), 2026 (6). Una semana antes del vencimiento el volumen se muda al contrato siguiente (<i>rollover</i>). El gráfico «continuo» sirve para ver historia; las órdenes se envían a un vencimiento concreto.</p>
<h3>Sesiones</h3>
<ul><li><b>Asia y Londres:</b> poco volumen. Un bloque de 200 contratos ahí es una anomalía que se nota.</li>
<li><b>Nueva York (RTH, 09:30–16:00 ET):</b> el volumen que importa. 2,000 contratos se consumen en milisegundos.</li>
<li>La apertura trae barridos. El mediodía es lento. Los últimos 10 minutos concentran el mayor volumen del día: cierran los algoritmos intradía y entran fondos.</li></ul>
<p><b>Margen</b> es el depósito que pide el bróker para abrir. No es tu pérdida máxima ni tu presupuesto de riesgo.</p>`,
err:"Pensar que el MNQ «se mueve menos». Se mueve igual; lo que cambia es cuánto vale cada punto.",
haz:"Calcula a mano cuánto ganas o pierdes con 3 MNQ si el precio se mueve 17.5 puntos. Luego compruébalo con el examen del piso."},
{id:"ordenes", t:"Órdenes agresivas y pasivas", s:"La orden pasiva (límite) espera en el libro y ofrece liquidez. La orden agresiva (a mercado) llega y la consume. Toda operación es un agresivo contra un pasivo. Siempre hay un comprador por cada vendedor.",
h:`<pre>
            VENDEDORES PASIVOS (ask)
27,007.25   ████████  42
27,007.00   █████     25      ← mejor ask: aquí COMPRA quien entra a mercado
───────────── precio ─────────────
27,006.75   ██████    31      ← mejor bid: aquí VENDE quien entra a mercado
27,006.50   █████████ 47
            COMPRADORES PASIVOS (bid)
</pre>
<p><b>Grifo y esponja:</b> los agresivos son el grifo, los pasivos la esponja. El precio sube cuando el grifo comprador empapa toda la esponja vendedora de un nivel. Cuando el grifo se seca, el precio gira.</p>
<ul><li>El precio no sube porque «haya más compradores». Sube porque los compradores aceptan pagar peores precios para entrar ya.</li>
<li><b>Un stop es una orden a mercado dormida.</b> No está en el libro; solo lo ve el bróker. Al dispararse, compra en el ask o vende en el bid: es agresivo.</li>
<li><b>Acción contra intención.</b> Pagar el spread a mercado (<i>paying up / down</i>) es acción: dinero comprometido. Acercar una orden límite al precio (<i>bidding up / offering down</i>) es solo intención: todavía no hay operación.</li></ul>`,
err:"Decir «las instituciones compran y el minorista vende». 50,000 contratos negociados son 50,000 compras y 50,000 ventas. Lo que cambia es quién fue el agresivo.",
haz:"Mira el DOM cinco minutos y cuenta cuántas veces una orden grande desaparece antes de ser tocada."},
{id:"datos", t:"Qué datos ves: nivel 1, nivel 2 y por orden", s:"No todos ven lo mismo. Con nivel 1 ves el resultado. Con nivel 2 ves cuántos contratos esperan en cada precio. Con datos por orden (MBO) ves cada orden entrar, cancelarse y reponerse.",
h:`<div class="tw"><table><tr><th>Dato</th><th>Qué muestra</th><th>Qué no muestra</th></tr>
<tr><td>Nivel 1</td><td>Último precio, mejor bid y ask, volumen</td><td>El libro</td></tr>
<tr><td>Nivel 2 (market by price)</td><td>Total de contratos por nivel, unos 10 niveles</td><td>Si 100 contratos son una orden o cien</td></tr>
<tr><td>Nivel 3 (market by order)</td><td>Cada orden, su lugar en la cola, altas, bajas y recargas</td><td>La intención completa: sigue habiendo liquidez oculta</td></tr></table></div>
<h3>Las herramientas, de menos a más contexto</h3>
<ul><li><b>DOM:</b> foto del libro en este instante. Sin historia.</li>
<li><b>Time &amp; Sales (la cinta):</b> quién agrede y con cuánto. No muestra lo que espera.</li>
<li><b>Heatmap:</b> el DOM dibujado en el tiempo, con burbujas de lo ejecutado. Da contexto.</li>
<li><b>Footprint:</b> lo ejecutado, ordenado por precio dentro de cada vela.</li></ul>
<p><b>Cola de ejecución.</b> En CME lo normal es FIFO: la orden que llegó primero al precio se ejecuta primero. Por eso puedes estar en el precio correcto y no ser ejecutado.</p>
<p>El dato por orden cuesta alrededor de $100 al mes. Solo le saca partido quien hace scalping sobre el libro con experiencia. Para aprender, basta footprint y heatmap.</p>`,
err:"Entrar porque «se ve mucha liquidez». La liquidez mostrada se puede cancelar. Lo único que no se puede falsear es la reacción después de que la atacan.",
haz:"Identifica en tu plataforma qué nivel de datos tienes contratado y anótalo en tu plan."},
{id:"esnq", t:"ES contra NQ: por qué el NQ corre más", s:"El ES tiene muchos contratos esperando en cada precio. El NQ tiene menos, así que la misma orden lo empuja más lejos. Más recorrido, más mechas y más riesgo por contrato.",
h:`<ul><li>En el heatmap, el ES muestra capas parejas y estables. En el NQ son delgadas y se cancelan rápido.</li>
<li>El NQ barre máximos y mínimos con mechas profundas y luego revierte, o rompe de verdad si hay impulso.</li>
<li>El tick del NQ vale menos que el del ES, pero recorre muchos más puntos. Con el mismo número de contratos arriesgas más.</li>
<li>ES y NQ están muy correlacionados. Tener los dos a la vez no diversifica: duplica la misma apuesta.</li></ul>
<p><b>Consecuencia:</b> en NQ el stop necesita más aire, el tamaño es menor y nunca se entra solo porque se ve un muro.</p>`,
err:"Operar NQ con los stops de 2 a 4 puntos que funcionan en ES. Cuando el rango se amplía, el stop tiene que ampliarse y el tamaño bajar.",
haz:"Compara el rango de la primera hora de ES y NQ durante cinco días, en puntos y en dólares por contrato."},
{id:"pisos", t:"El mapa: cuatro filtros en orden", s:"Cada herramienta responde una pregunta. Se usan como un embudo: primero el contexto, luego el lugar, luego la confirmación y al final la entrada. Buscar la señal antes que el contexto es adivinar.",
h:`<div class="tw"><table><tr><th>Filtro</th><th>Pregunta</th><th>Herramientas</th><th>Piso</th></tr>
<tr><td>1 · Contexto</td><td>¿Balance o desbalance? ¿Qué tipo de día?</td><td>Subasta, perfil de varios días, GEX</td><td>1 y 3</td></tr>
<tr><td>2 · Ubicación</td><td>¿El precio está en un nivel que importa?</td><td>VAH, VAL, POC, VWAP, máximos y mínimos previos, nodos de gamma</td><td>1 y 3</td></tr>
<tr><td>3 · Confirmación</td><td>¿Hay alguien grande participando aquí?</td><td>Heatmap, big trades, footprint</td><td>2</td></tr>
<tr><td>4 · Entrada</td><td>¿Ya giró el flujo inmediato?</td><td>Reacción: reclaim, ruptura de estructura, retesteo</td><td>2 y 4</td></tr></table></div>
<p>El embudo da <b>menos</b> operaciones, no más. Sin confirmación solo tienes una ubicación. Esperar también es trabajar.</p>`,
err:"Operar igual todos los días. El mismo patrón se compra en un día de balance y se ignora en un día de tendencia.",
haz:"Antes de la próxima sesión escribe una línea por filtro. Si no puedes llenar el primero, no abras el footprint."}
]},
{id:"n1", name:"Piso 1 · Subasta y valor", goal:"Leer el mercado como una subasta y marcar los precios que importan antes de que abra.", lessons:[
{id:"amt", t:"El mercado es una subasta", s:"El precio sube hasta que nadie quiere comprar más caro y baja hasta que nadie quiere vender más barato. En medio encuentra una zona donde los dos lados aceptan negociar: eso es el valor.",
h:`<p>El mercado hace dos cosas todo el tiempo: busca liquidez y busca acuerdo. Donde hay acuerdo pasa tiempo y acumula volumen. Donde no lo hay, se va rápido.</p>
<div class="tw"><table><tr><th>Estado</th><th>Qué se ve</th><th>Qué hacer</th></tr>
<tr><td><b>Balance</b></td><td>Lateral, volumen alto en ambos lados, heatmap parejo, CVD plano</td><td>Operar los bordes hacia el centro. El medio no tiene ventaja.</td></tr>
<tr><td><b>Desbalance</b></td><td>Un lado consume los límites del otro, CVD empinado, se barren niveles</td><td>Aquí nacen las tendencias. Operar a favor.</td></tr>
<tr><td><b>Descubrimiento</b></td><td>Precio rápido, poco volumen, heatmap vacío</td><td>No perseguir. Esperar un balance nuevo.</td></tr></table></div>
<p>La tendencia no es una línea recta: es <i>movimiento, rango, movimiento, rango</i>. Cada rango es un balance pequeño; cada movimiento, un desbalance.</p>
<p><b>Iniciativa y respuesta.</b> El lado de iniciativa ataca con órdenes a mercado y quiere romper. El lado que responde defiende con límites y quiere mantener el valor. No gana quien ataca más fuerte: gana quien impide al otro seguir.</p>`,
err:"Trazar una línea donde el precio rebotó antes y esperar que se repita. La línea dice dónde estuvo el precio, no por qué.",
haz:"Mira los últimos 10 días en gráfico de 4 horas. Etiqueta cada día como balance o desbalance."},
{id:"vp", t:"Perfil de volumen: POC, área de valor y nodos", s:"El perfil gira el volumen 90 grados: no dice cuándo se negoció, dice a qué precio. Donde hay mucho volumen, el precio rota. Donde hay poco, lo cruza rápido o lo rechaza.",
h:`<pre>
27,140 ▏▏                 LVN  valle: tramo rápido dominado por un lado
27,120 ▏▏▏▏▏▏▏            VAH  borde superior del valor
27,100 ▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏   POC  el precio más negociado
27,080 ▏▏▏▏▏▏▏▏▏▏▏
27,060 ▏▏▏▏▏▏             VAL  borde inferior del valor
27,040 ▏                  LVN
</pre>
<ul><li><b>Área de valor:</b> cerca del 70% del volumen (una desviación estándar). Lo de afuera es anomalía que tiende a volver, salvo que el mercado la acepte.</li>
<li><b>HVN</b> (nodo de alto volumen): hubo tiempo y aceptación de los dos lados. Lo esperable ahí es rotación.</li>
<li><b>LVN</b> (nodo de bajo volumen): es la «línea en la arena». Alcista por encima, bajista por debajo. Lo esperable es rechazo, o un cruce muy rápido.</li>
<li><b>Naked POC:</b> POC de un día previo que no se ha vuelto a tocar. Buen objetivo.</li>
<li><b>POC de volumen y POC de tiempo (TPO)</b> no siempre coinciden: uno mide contratos, el otro tiempo.</li></ul>
<h3>Tres usos</h3>
<ol><li><b>Sesgo:</b> ¿el grueso del volumen de hoy se forma por encima o por debajo del de ayer?</li>
<li><b>Niveles:</b> bordes del área de valor previa, POC diario, semanal y mensual.</li>
<li><b>Gatillo:</b> el perfil de cada vela (footprint).</li></ol>
<p>Usa el perfil de la sesión regular. El compuesto de varios meses sirve para el sesgo largo.</p>`,
err:"Entrar en el POC exacto como si fuera un nivel mágico. Importa el nodo completo, no el tick. Y un POC que coincide en diario, semanal y mensual pesa más que uno suelto.",
haz:"Marca VAH, VAL y POC de ayer y los naked POC de los últimos cinco días. Cuenta cuántos se tocaron hoy."},
{id:"acepta", t:"Aceptación, rechazo y forma del perfil", s:"Si el precio sale del valor y se queda negociando afuera, el mercado aceptó el precio nuevo. Si sale y vuelve rápido, lo rechazó: fue una subasta fallida. La forma del perfil cuenta quién tuvo el control.",
h:`<div class="tw"><table><tr><th>Forma</th><th>Dibujo</th><th>Lectura</th><th>Cómo se opera</th></tr>
<tr><td><b>D</b></td><td>Panza al centro</td><td>Balance</td><td>Vender cada subasta fallida arriba, comprar cada una abajo. Rupturas solo con volumen.</td></tr>
<tr><td><b>P</b></td><td>Impulso y rango arriba</td><td>Valor desplazado al alza</td><td>Comprar la vuelta dentro del rango tras una caída falsa.</td></tr>
<tr><td><b>b</b></td><td>Impulso y rango abajo</td><td>Valor desplazado a la baja</td><td>El espejo de la P.</td></tr>
<tr><td><b>Doble</b></td><td>Dos panzas y un LVN en medio</td><td>El valor migró</td><td>El LVN del medio es la frontera.</td></tr></table></div>
<h3>Cómo distinguir una ruptura real de una fallida</h3>
<ul><li><b>Fallida:</b> algo de volumen al romper, luego se seca, y crece al volver dentro. CVD débil. Vuelve en pocos minutos.</li>
<li><b>Real:</b> volumen creciente, operaciones grandes, delta fuerte. Pasa tiempo afuera y el retesteo del borde aguanta.</li></ul>
<p>En tendencia alcista, el VAH del día anterior debería sostener el precio. Volver dentro del valor previo es la primera señal de debilidad.</p>`,
err:"Operar el primer toque del borde. Los niveles suelen «ensuciarse» antes de reaccionar: hay que ver qué hace el precio ahí.",
haz:"Busca en tres días distintos una salida del área de valor. Clasifícala: aceptada o fallida, y por qué."},
{id:"vwap", t:"VWAP, bandas y VWAP anclado", s:"El VWAP es el precio promedio del día pesando cada precio por su volumen: el precio justo de la sesión. Encima mandan los compradores; debajo, los vendedores. Las bandas dicen qué tan estirado está el precio.",
h:`<p>Los algoritmos de ejecución de las instituciones se miden contra el VWAP: comprar por debajo es comprar barato. Por eso tanta gente reacciona ahí.</p>
<div class="tw"><table><tr><th>Zona</th><th>Significado</th></tr>
<tr><td>VWAP</td><td>Equilibrio de la sesión</td></tr><tr><td>±1 desviación</td><td>Zona normal</td></tr>
<tr><td>±2</td><td>Extensión: vigilar la reacción</td></tr><tr><td>±3</td><td>Extremo: no perseguir</td></tr></table></div>
<ul><li><b>Día lateral</b> (VWAP plano, el precio lo cruza varias veces): ±2 hace de borde; objetivo el VWAP.</li>
<li><b>Día de tendencia</b> (VWAP con pendiente, precio de un solo lado): el precio camina por ±1 y ±2. Los retrocesos al VWAP o a ±1 son entradas a favor.</li>
<li><b>VWAP anclado:</b> calculado desde un evento (un máximo, un mínimo, una noticia, el inicio de semana). Si coincide con el de sesión y con un nivel del perfil, la zona pesa más.</li></ul>
<p>En los primeros 5 a 15 minutos tiene pocos datos. En noticias fuertes (CPI, FOMC, empleo) las bandas no sirven para cazar techos y suelos. Decide si usas el VWAP de la sesión regular o de la completa, y no lo cambies.</p>
<p><b>Fórmula práctica:</b> el VWAP da la zona, el heatmap confirma el flujo, la estructura da el gatillo, el stop marca dónde estás equivocado y las bandas dan el objetivo.</p>`,
err:"Vender porque «tocó +2». La banda dice dónde está el precio respecto al valor, no qué va a hacer. No todas las plataformas calculan las bandas igual: revisa la configuración.",
haz:"Marca el VWAP con bandas durante una semana. Cada día anota: ¿lateral o tendencia? ¿Cómo reaccionó en ±2?"},
{id:"incompleta", t:"Extremos débiles y niveles de referencia", s:"Cuando un máximo o un mínimo queda mal terminado, el mercado suele volver a terminarlo. Esos extremos son imanes. Y hay un puñado de precios que todo el mundo mira antes de abrir.",
h:`<pre>
SUBASTA TERMINADA            SUBASTA INCOMPLETA
27,125.00    0 x 120         27,125.00  180 x 240   ← volumen en ambos lados
27,124.75   85 x  95         27,124.75  120 x 150
Cero en un lado: se agotó.   Números en los dos: probable nuevo testeo.
</pre>
<ul><li><b>Poor high / poor low:</b> varias velas con el mismo extremo, sin mecha de rechazo.</li>
<li><b>Single prints:</b> tramo recorrido tan rápido que casi no hubo negociación. Tiende a rellenarse.</li></ul>
<h3>La lista de cada mañana</h3>
<ul><li>Máximo, mínimo y cierre del día anterior. Máximo y mínimo de la sesión nocturna.</li>
<li>VAH, VAL y POC previos. Naked POC.</li>
<li>Apertura de hoy y rango de la primera hora (<b>Initial Balance</b>).</li>
<li>VWAP de sesión y anclados.</li>
<li>Nodos de gamma (piso 3).</li></ul>`,
err:"Creer que donde hay muchos máximos iguales hay mucho volumen esperando. Medido con order flow, encima de un racimo de máximos suele haber muy poco. El volumen de verdad se negoció dentro del rango.",
haz:"Marca los extremos débiles de ayer. Mañana anota cuáles fueron revisitados en las dos primeras horas."}
]},
{id:"n2", name:"Piso 2 · Order flow", goal:"Ver quién ataca, quién defiende y, sobre todo, qué pasa después.", lessons:[
{id:"regla", t:"La regla madre: acción y reacción", s:"No es la acción la que decide hacia dónde va el precio. Es la reacción que viene después. Mucho volumen, un muro o un barrido no dicen nada hasta que ves qué hizo el precio con ellos.",
h:`<h3>Tres capas que se leen juntas</h3>
<ol><li><b>Liquidez mostrada:</b> qué está esperando (heatmap, DOM).</li>
<li><b>Volumen ejecutado:</b> quién está agrediendo (burbujas, cinta, footprint).</li>
<li><b>Respuesta del precio:</b> qué eligió el mercado.</li></ol>
<pre>
Volumen grande + el precio lo acompaña   → continuación
Volumen grande + el precio se queda      → absorción
Volumen grande + el precio gira          → reversión
Poco volumen   + el precio corre         → el lado contrario desapareció
</pre>
<h3>Las tres preguntas de siempre</h3>
<ol><li>¿Quién es agresivo? ¿De dónde viene la iniciativa?</li>
<li>¿Hay alguien defendiendo? ¿El movimiento está siendo frenado?</li>
<li>Después del ataque, ¿el precio continúa, se estanca o gira?</li></ol>
<p>El mercado no gira por señales. Gira cuando un lado ya no puede seguir actuando.</p>`,
err:"Ver un volumen enorme y entrar en esa dirección. El volumen es el esfuerzo. Falta ver el resultado.",
haz:"Para cada operación de esta semana escribe tres frases: quién agrede, quién absorbe, y en qué precio exacto estoy equivocado."},
{id:"footprint", t:"Footprint: la vela por dentro", s:"El footprint abre cada vela y muestra, precio por precio, cuánto se vendió a mercado (izquierda, bid) y cuánto se compró a mercado (derecha, ask). Pasas de ver qué pasó a ver quién lo hizo.",
h:`<pre>
NIVEL        BID x ASK    LECTURA
27,007.00     45 x 310    compra agresiva fuerte
27,006.75    120 x 135    equilibrio
27,006.50    380 x  60    venta agresiva fuerte
</pre>
<ul><li><b>POC de la vela:</b> el precio con más contratos dentro de la vela. Si vela a vela se va desplazando hacia abajo, es la primera señal bajista.</li>
<li><b>Vela de iniciativa:</b> delta de al menos 10% del volumen. Con 2 a 5% la vela es equilibrada y no dice nada.</li>
<li>Usa velas de rango (por ejemplo 5 o 10 puntos en NQ) en lugar de velas de tiempo: tienen menos ruido.</li></ul>
<h3>Tres tipos de concentración de volumen</h3>
<ul><li><b>Iniciación:</b> mucho volumen y el precio se aleja.</li>
<li><b>Absorción:</b> mucho volumen en un bloque de precios y el precio no avanza.</li>
<li><b>Clímax:</b> volumen extremo en el extremo del recorrido.</li></ul>
<p>Hay dos diseños de footprint: bid × ask (compra y venta por lados) y volumen + delta. Dicen lo mismo; elige uno y no cambies.</p>`,
err:"Leer una vela verde con delta positivo como fuerza. Si el POC está arriba y hay absorción en el máximo, esa vela equivale a una bajista.",
haz:"Marca 10 celdas con volumen mayor a tres veces el promedio del día y clasifica cada una: iniciación, absorción o clímax."},
{id:"delta", t:"Delta y CVD", s:"Delta es compras agresivas menos ventas agresivas. El CVD es la suma del delta en la sesión. Dice quién es más agresivo, no quién tiene razón. Lo que se opera es la relación entre el CVD (esfuerzo) y el precio (resultado).",
h:`<pre>
PRECIO   CVD      LECTURA
  ↑       ↑       armonía: tendencia con calidad
  ↑      → o ↓    el precio sube sin compradores agresivos: falta de participación
  →       ↑       mucho esfuerzo comprador sin avance: absorción (iceberg vendedor)
  ↓       ↑       caída con compras agresivas: alguien grande vende por el lado pasivo
</pre>
<ul><li><b>Delta %</b> = delta ÷ volumen. Ask 11, bid 15: delta −4 sobre 26, cerca de −15%.</li>
<li><b>Divergencia de absorción:</b> el CVD rompe y el precio no.</li>
<li><b>Divergencia de falta de participación:</b> el precio rompe el extremo y el CVD no.</li>
<li>En un stop run el CVD <b>sube con la ruptura</b>: no diverge. La pista es lo que pasa después.</li>
<li>Las divergencias útiles son de muy corto plazo: pocos swings, gráfico de 1 minuto.</li></ul>
<p><b>Alerta V-DELTA de tu bot:</b> avisa de un delta inusual en un precio. Es una pista de agresión concentrada. Mira si el precio avanzó después o no.</p>`,
err:"Ver que el precio cae todo el día mientras el CVD sube y concluir que «tiene que subir». Suele indicar que los grandes están actuando por el lado pasivo. La divergencia es un aviso, no una entrada.",
haz:"Superpón el CVD al precio y busca tres divergencias de 1 minuto. Anota qué pasó en los 15 minutos siguientes."},
{id:"imbalance", t:"Imbalance apilado y subasta de la vela", s:"Un imbalance es un precio donde un lado superó al otro por mucho. Se mide en diagonal. Uno solo es ruido. Tres o más seguidos marcan una zona que suele defenderse.",
h:`<pre>
           BID x ASK
27,007.00   40 x 360   ← ASK 360
27,006.75  100 x 180   ← BID 100      360 ÷ 100 = 360% → imbalance comprador
</pre>
<p>Se compara en diagonal porque el mejor bid y el mejor ask son precios contiguos: esas son las órdenes que compiten.</p>
<h3>Filtros</h3>
<ul><li>Ratio de 300% a 400% (hay quien marca desde 200%). Volumen mínimo por celda.</li>
<li>Ubicación: en medio del rango vale poco; en VAH, VAL o VWAP ±2 vale mucho.</li>
<li>Los retesteos de un clúster funcionan mejor al inicio del impulso que al final.</li></ul>
<h3>Patrón de giro en un máximo</h3>
<ol><li>Agresión compradora llega al máximo.</li><li>Aparecen imbalances vendedores arriba.</li>
<li>Agotamiento: los dos últimos niveles pasan de 300–400 contratos a menos de 100.</li>
<li>Los compradores reintentan y son absorbidos.</li><li>Velas de iniciativa bajista con imbalances.</li></ol>
<p>Zona de entrada: el clúster de imbalances y el nivel de absorción. Eso es lo que otros dibujan «a ojo» como <i>fair value gap</i> y <i>order block</i>; aquí se ve con órdenes.</p>`,
err:"Comparar bid y ask del mismo renglón. Y dibujar zonas solo con precio sin mirar si hubo órdenes ahí.",
haz:"Configura el ratio en 300% con volumen mínimo. Marca los apilados de 3 o más del día y cuenta cuántos aguantaron."},
{id:"absorcion", t:"Absorción y agotamiento", s:"Absorción es esfuerzo sin recompensa: golpean un bloque de precios con todo y no cede. Agotamiento es lo contrario: el precio sigue avanzando pero cada vez con menos fuerza detrás.",
h:`<pre>
ABSORCIÓN (en un bloque de precios)    AGOTAMIENTO (a lo largo de varias velas)
27,112.00  180 x 620  no rompe         Vela 1  delta +820  vol 2,400
27,111.75  210 x 540                   Vela 3  delta +410  vol 1,500
→ alguien vende pasivo 1,000+          Vela 5  delta  +40  vol   700
</pre>
<ul><li>La absorción puede terminar en <b>reversión</b> (el atacante falla) o en <b>continuación</b> (el defensor solo retrasó el movimiento; hace de estación de recarga dentro de una tendencia).</li>
<li><b>Regla:</b> no se opera al ver absorción. Se opera la reacción. Tres gatillos: <i>reclaim</i> (el precio recupera el nivel), ruptura de estructura menor, o retesteo débil.</li>
<li><b>Sitting on the bid:</b> ventas a mercado fuertes y el precio no baja. Un comprador lo está recibiendo todo. <b>Sitting on the offer:</b> lo mismo, arriba.</li>
<li>Agotamiento: «no sube porque los compradores sean fuertes, sino porque los vendedores desaparecieron». Normalmente es continuación en tramo delgado o fin de tendencia.</li></ul>
<h3>Secuencia de una reversión por absorción</h3>
<ol><li>Absorción.</li><li>Aparece agresión del lado contrario.</li>
<li>Retesteo con volumen débil → entrada. Stop justo más allá de la absorción. Objetivo antes de la siguiente liquidez pasiva.</li></ol>
<p>Una absorción de continuación tras la apertura puede durar 10 a 20 minutos; una de reversión, 1 a 5.</p>`,
err:"Llamar absorción a un delta enorme en un solo precio. La absorción ocupa un bloque de precios. Y usar el indicador de absorción de la plataforma como señal de entrada.",
haz:"Busca un nivel testeado varias veces con volumen creciente y rango cada vez menor. ¿Cómo terminó?"},
{id:"heatmap", t:"Heatmap: stack, pull y layering", s:"El heatmap muestra las órdenes límite que esperan, a lo largo del tiempo. Color brillante es mucha liquidez; oscuro es vacío. Lo que se lee no es la foto sino el cambio: si la liquidez crece, se va o aguanta.",
h:`<div class="tw"><table><tr><th>Conducta</th><th>Qué ves</th><th>Qué significa</th></tr>
<tr><td><b>Stacking</b></td><td>Se añade liquidez al nivel</td><td>Voluntad de defender. O ilusión, si luego se quita.</td></tr>
<tr><td><b>Pulling</b></td><td>La liquidez se retira antes del contacto</td><td>Protección o cambio de intención. No todo pull es spoofing.</td></tr>
<tr><td><b>Absorción</b></td><td>Golpean el muro y aguanta</td><td>Lo único que confirma el nivel.</td></tr>
<tr><td><b>Layering estático</b></td><td>Órdenes grandes fijas en un precio</td><td>Puede ser real. Se sabe cuando lo prueban.</td></tr>
<tr><td><b>Layering dinámico</b></td><td>El muro se mueve con el precio y nunca se ejecuta</td><td>Presión psicológica. No vale como nivel.</td></tr>
<tr><td><b>Escalera</b></td><td>Una oferta baja paso a paso y se retira al llegar el precio</td><td>Un algoritmo guía el precio hacia sus compras.</td></tr>
<tr><td><b>Flipping</b></td><td>Desaparece el bid fuerte y aparece ask en el mismo nivel</td><td>El defensor fue vencido; el otro lado tomó el control.</td></tr></table></div>
<p><b>Muros de corto y de largo plazo.</b> Los de corto plazo están cerca del precio, se mueven fácil y dan reacciones intradía. Los de largo plazo están en niveles estructurales y absorben de forma consistente; si se rompen, dejan atrapado al defensor y el movimiento continúa con fuerza.</p>
<p>Una orden que se queda y se llena muestra intención real. Una orden retirada es una puerta abierta.</p>`,
err:"Asumir que un muro grande aguantará. La pregunta correcta: ¿lo están golpeando?, ¿aguanta?, ¿o lo ponen y lo quitan?",
haz:"Observa 30 minutos. Identifica tres muros y clasifica cada uno con la tabla."},
{id:"iceberg", t:"Icebergs y las alertas de tu bot", s:"Un iceberg es una orden grande que solo enseña la punta y se repone cada vez que se ejecuta. Es una orden real que quiere ejecutarse sin espantar a nadie. Lo delata un nivel que «tenía» 20 contratos y ya ejecutó cientos.",
h:`<ul><li><b>Nativo:</b> una sola orden cuya cantidad se actualiza; lo gestiona la bolsa. <b>Sintético:</b> muchas órdenes distintas que arma el participante; nunca hay certeza total.</li>
<li>En el footprint: nivel que no se rompe, POC de la vela ahí, delta enorme sin avance.</li>
<li>Conducta típica: toca, retrocede, vuelve, rebota varias veces. Una sola vez no confirma un iceberg: tiene que repetirse.</li>
<li>Puede ser una entrada nueva, una toma de ganancias o un rebalanceo. No sabes cuál.</li>
<li>Se notan más en Asia y Londres, donde un bloque así es raro. En Nueva York el umbral tiene que ser mucho más alto.</li></ul>
<h3>Cómo leer una alerta HIDDEN ORDER</h3>
<pre>
TTW HIDDEN ORDER · NQZ6.CME · Side: ASK
Tranche Size: 10   Volume: 59   Active: 2   Passive: 57   Price: 27,052
</pre>
<ul><li><b>Side ASK:</b> la orden oculta vende en 27,052.</li><li><b>Tranche 10:</b> enseña 10 cada vez.</li>
<li><b>Volume 59, Passive 57:</b> ya recibió 59 contratos, casi todos de forma pasiva.</li></ul>
<p>Qué hacer: anota el precio y mira la reacción. Si lo golpean y no pasa → setup Titanic. Si lo cruzan y el precio acepta al otro lado → Breaking Ice. Las dos están en la lección siguiente.</p>`,
err:"Creer que todo iceberg aguanta. Muchos terminan cediendo, y cuando ceden el movimiento va en contra de quien lo puso.",
haz:"Durante la primera hora anota cada alerta de tu bot: precio, lado, y qué hizo el precio en los 10 minutos siguientes."},
{id:"stoprun", t:"Barridos y stop runs: qué son de verdad", s:"Un stop run es una cadena de stops que se disparan y barren el libro en milisegundos. No lo ejecuta un villano que te busca: los stops son órdenes a mercado, y al activarse en cadena se comen los límites del otro lado.",
h:`<h3>Cómo reconocer un stop run real</h3>
<ul><li>Movimiento muy rápido más allá de un extremo.</li>
<li>Agresión de un solo lado: columna llena de un lado, ceros en el otro.</li>
<li>Delta muy alto (más de 25% del volumen; a menudo sobre 50%).</li>
<li>Después el libro queda fino y el precio suele volver a rellenar esa zona.</li></ul>
<p>Si el extremo se rompe con delta bajo y poca agresión, no es un stop run: es una <b>subasta fallida</b>. Quien empujó no tenía fuerza.</p>
<h3>Lo que el order flow desmiente</h3>
<ul><li>«Barren los stops»: al revés. Los stops barren; lo barrido son los límites contrarios.</li>
<li>Encima de un máximo hay stops de compra <b>y</b> límites de venta. Cada nivel tiene los dos lados.</li>
<li>Nadie sabe cuántos stops hay. Solo se deduce.</li>
<li>Tras el barrido <b>no</b> siempre hay giro. A veces se reabsorbe y el precio sigue.</li>
<li>En los extremos se pelean los grandes entre sí. El minorista es una fracción pequeña del volumen.</li></ul>
<h3>Sweep: dos tipos</h3>
<div class="tw"><table><tr><th></th><th>A favor de tendencia</th><th>Clímax (contra tendencia)</th></tr>
<tr><td>Contexto</td><td>Tendencia clara, tras un retroceso</td><td>Precio ya extendido, en un extremo</td></tr>
<tr><td>Después</td><td>El precio aguanta, el CVD acompaña</td><td>Rango pequeño, CVD plano, iceberg absorbiendo, rechazo</td></tr>
<tr><td>Entrada</td><td>Esperar un retroceso pequeño con agresión contraria menguante</td><td>Esperar ruptura de estructura menor y fallo del retesteo</td></tr>
<tr><td>Stop</td><td>Detrás del sweep</td><td>Más allá del extremo del sweep</td></tr></table></div>
<p>Pregunta útil: ¿este sweep es para continuar el movimiento o para destruir la posición de alguien?</p>`,
err:"Entrar en la misma vela del sweep, o ir en contra de inmediato. El sweep no es la señal; la señal es la reacción.",
haz:"Marca tres rupturas de máximos o mínimos de la semana. Para cada una anota el delta % de la vela: ¿stop run o subasta fallida?"},
{id:"cinco", t:"Cinco setups de iceberg y stop run", s:"Con dos preguntas se cubren cinco setups. ¿Hubo stop run? ¿El iceberg (si lo hay) aguanta o se rompe? Lo que el precio hace después decide si operas a favor o en contra.",
h:`<pre>
¿HUBO STOP RUN?
 ├─ SÍ ─┬─ iceberg contrario absorbe, el precio no se extiende ── DOUBLE WHAMMY   (reversión)
 │      ├─ sin iceberg; falla y la agresión gira ─────────────── DUMB &amp; DUMBER   (operar en contra)
 │      └─ sin oposición; aguanta y lo retestean a favor ─────── STOP &amp; HOLD     (operar a favor)
 └─ NO ─┬─ el iceberg aguanta y el precio rechaza ────────────── TITANIC         (con el iceberg)
        └─ el iceberg se rompe y el precio acepta ────────────── BREAKING ICE    (contra el iceberg)
</pre>
<div class="tw"><table><tr><th>Setup</th><th>Entrada conservadora</th><th>Stop</th><th>Se invalida si</th></tr>
<tr><td><b>Titanic</b></td><td>Impacto → absorción → rechazo → retesteo con agresión nueva a favor del iceberg</td><td>Más allá de la zona del iceberg o de la estructura del retesteo</td><td>El precio cruza el iceberg y acepta</td></tr>
<tr><td><b>Breaking Ice</b></td><td>Rompe → vuelve a la zona → la zona ya no aguanta</td><td>Más allá de la zona del iceberg fallido</td><td>El nivel vuelve a defenderse</td></tr>
<tr><td><b>Double Whammy</b></td><td>Stop run grande + iceberg contrario sostenido + sin continuación</td><td>Más allá del extremo del barrido</td><td>El iceberg cede</td></tr>
<tr><td><b>Dumb &amp; Dumber</b></td><td>El barrido falla y aparecen órdenes a mercado contrarias</td><td>Más allá del origen del stop run</td><td>El precio vuelve ahí y construye aceptación</td></tr>
<tr><td><b>Stop &amp; Hold</b></td><td>Aguanta más allá del nivel → retesteo → vuelven las burbujas a favor</td><td>Justo dentro de la zona del stop run</td><td>Reentra del todo, o aparece absorción en contra</td></tr></table></div>
<p><b>Por qué funciona Breaking Ice:</b> cuando la defensa falla, quien la puso queda atrapado y tiene que salir. Sus salidas forzadas empujan el precio. El nivel que absorbía pasa a acelerar.</p>
<p><b>Objetivos, siempre por liquidez:</b> zona de liquidez opuesta, pivote previo, VWAP, punto medio de la sesión.</p>`,
err:"«Hubo un stop run, así que opero en contra.» No se opera porque hubo un stop run. Se opera porque el stop run falló, o porque fue aceptado.",
haz:"En repetición de mercado, busca un ejemplo de cada uno de los cinco. Guarda la captura con tu etiqueta."},
{id:"bigtrades", t:"Big trades y atrapados", s:"Una operación grande solo importa por lo que pasa después. Si compran mucho y el precio no sube, esos compradores quedaron atrapados; cuando salgan, sus ventas empujarán el precio contra ellos.",
h:`<h3>Tres preguntas ante cada burbuja grande</h3>
<ol><li>¿Quién es el agresivo?</li><li>¿Esa agresión movió el precio? Si no, está atrapada.</li>
<li>¿Dónde ocurrió? La ubicación pesa más que el tamaño: máximos, mínimos, VWAP, POC.</li></ol>
<ul><li><b>Ruptura verdadera:</b> burbujas grandes repetidas a favor y el precio sigue. Una vela con un volumen muy superior a las anteriores y que avanza es continuación.</li>
<li><b>Market volume stop:</b> pico de volumen a mercado justo después de romper un nivel, y el precio se frena. Arriba de una onda: compradores agotados. Con un iceberg en contra, la trampa queda confirmada.</li>
<li><b>Retesteo de liquidez:</b> el precio vuelve a una zona donde antes hubo icebergs y absorción. Los grandes no terminaron de llenar su orden y «vuelven al almacén». Se entra si la zona vuelve a defenderse: agresión contraria que no rompe, recargas, liquidez que se queda.</li>
<li>Un muro consumido deja vendedores atrapados. Cuando el precio vuelve a ese muro, muchos cierran comprando: por eso la resistencia rota hace de soporte.</li></ul>`,
err:"Creer que entrar a mitad de un movimiento siempre es malo. En tendencia, los que operan cientos de contratos entran ahí. Lo malo es entrar sin saber dónde estás equivocado.",
haz:"Filtra los big trades al tamaño que deje ver 10 a 20 por sesión. Marca cuáles movieron el precio y cuáles no."}
]}
];
