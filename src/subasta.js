/* ============ TEORÍA DE SUBASTA Y PERFIL DE VOLUMEN: ocho lecciones repartidas por los pisos 1 y 4 ============
   Resumen propio, con otras palabras, de las ideas del ebook «Teoría de Subasta de Mercado y Perfil de Volumen»
   (TCM · Trading Con Método, primera edición, 2026), que a su vez recoge la tradición de Steidlmayer y Dalton.
   No copia su texto ni sus figuras. Son pautas de estudio atribuidas a su fuente: ninguna es una recomendación de compra o venta. */
const TCM_REF = `<p class="dim">Fuente de estudio: ebook «Teoría de Subasta de Mercado y Perfil de Volumen», de TCM · Trading Con Método (2026). Aquí está resumido con otras palabras; para el detalle, lee el original.</p>`;

addLesson("n1", "amt", {id:"balance", t:"Balance y desequilibrio: los dos estados del mercado", s:"El mercado solo puede estar de dos maneras. En balance, los dos lados están de acuerdo y el precio va y viene dentro de una zona. En desequilibrio, un lado tiene prisa y el precio viaja rápido hasta encontrar otra zona donde vuelvan a ponerse de acuerdo. Lo primero es saber en cuál de los dos estás, porque lo que sirve en uno hace perder en el otro.",
h:`<h3>Precio, tiempo y valor</h3>
<p>El precio es un anuncio: el mercado ofrece un nivel para ver quién lo quiere. El tiempo decide si el anuncio funcionó. Si el precio se queda y se negocia mucho, ese nivel pasa a ser <b>valor aceptado</b>. Si lo tocan unos segundos y lo devuelven con fuerza, fue un <b>exceso</b>, y deja una marca que suele servir después de soporte o de resistencia.</p>
<div class="tw"><table><tr><th></th><th>Balance</th><th>Desequilibrio</th></tr>
<tr><td>Qué se ve</td><td>Precio lateral, perfil gordo en forma de campana</td><td>Precio que se desplaza, perfil delgado y alargado</td></tr>
<tr><td>Quién manda</td><td>El operador de corto plazo, que compra abajo y vende arriba</td><td>El de largo plazo (fondos, coberturas), que entra con decisión</td></tr>
<tr><td>Volumen</td><td>Se apila en el centro</td><td>Queda poco por el camino</td></tr>
<tr><td>Lógica que encaja</td><td>Vuelta a la media: de un extremo al otro</td><td>A favor del impulso, hasta la siguiente referencia</td></tr></table></div>
<h3>Cómo se rompe un balance</h3>
<p>Un balance largo es como una batería cargándose: cuanto más dura, más órdenes se juntan a los dos lados (stops de los que operan el rango y órdenes de los que esperan la salida). La palabra que decide es <b>aceptación</b>:</p>
<ol><li><b>Sale y se queda</b>: construye volumen y pasa tiempo fuera. El desequilibrio se confirma y el precio suele ir hasta la siguiente referencia: un POC antiguo, un nodo de alto volumen o el borde de un balance anterior.</li>
<li><b>Sale y vuelve</b>: nadie quiso negociar ahí. Es la ruptura fallida («mira arriba y falla», en palabras de James Dalton). Lo habitual después es que el precio recorra el rango hacia el lado contrario.</li></ol>
<p>El mercado pasa la mayor parte del tiempo en balance y se mueve de verdad en desequilibrio.</p>${TCM_REF}`,
err:"Usar la misma lógica todos los días: comprar abajo y vender arriba en un día de desequilibrio, o perseguir rupturas en un día de balance.",
haz:"Abre el NQ en 5 minutos, sin indicadores, y elige una sesión reciente. Marca a mano dónde pasó más tiempo el precio y dónde lo rechazaron rápido. Escribe en una línea: ¿balance o desequilibrio?"});

addLesson("n1", "vp", {id:"tpo", t:"Market Profile y TPO: el perfil por tiempo", s:"Antes del perfil de volumen existió el Market Profile, que no cuenta contratos sino tiempo. Divide la sesión en tramos de 30 minutos, le pone una letra a cada tramo y la escribe en cada precio que se tocó. Donde se juntan más letras, el mercado pasó más tiempo. Cada letra se llama TPO.",
h:`<h3>De dónde sale</h3>
<p>Lo presentó en los años ochenta J. Peter Steidlmayer, operador del Chicago Board of Trade. Su idea: el mercado existe para facilitar el intercambio, y el precio se mueve para encontrar el nivel donde más se negocia. TPO significa «oportunidad de precio en el tiempo»: una ocasión que el mercado dio para operar a ese precio en ese tramo.</p>
<h3>Cuatro lecturas del TPO</h3>
<div class="tw"><table><tr><th>Lo que ves</th><th>Qué dice</th></tr>
<tr><td>Cola: letras sueltas en un extremo</td><td>Rechazo rápido. Una cola en el mínimo indica compra agresiva; cuanto más larga, más fiable</td></tr>
<tr><td>Extensión de rango</td><td>Un tramo posterior supera el máximo o el mínimo de la primera hora: entró el participante de largo plazo</td></tr>
<tr><td>Perfil ancho o delgado</td><td>Ancho y simétrico: balance. Delgado y alargado: prisa y desequilibrio</td></tr>
<tr><td>Migración del POC</td><td>Si el nivel con más letras sube durante la sesión, los compradores van ganando; si baja, los vendedores</td></tr></table></div>
<h3>Tiempo no es lo mismo que volumen</h3>
<p>El TPO mide aceptación por <b>tiempo</b>; el perfil de volumen, por <b>contratos</b>. En mercados líquidos suelen coincidir. Cuando no coinciden (mucho tiempo con poco volumen, o un pico de volumen en una zona poco visitada) pesa más el volumen, porque ahí se comprometió dinero.</p>
<p>Si solo puedes tener uno, quédate con el de volumen. El TPO añade el orden en que se formó la sesión.</p>${TCM_REF}`,
err:"Creer que el POC de tiempo y el POC de volumen son siempre el mismo precio, y marcar uno pensando que es el otro.",
haz:"Dibuja en papel una sesión de 6 tramos de 30 minutos con letras de la A a la F. Marca la fila con más letras (POC por tiempo), el rango de A y B (balance inicial) y si hay alguna cola."});

addLesson("n1", "acepta", {id:"siluetas", t:"Seis siluetas del perfil: D, P, b, B, tendencia y neutral", s:"Cada sesión deja una silueta, y esa silueta resume quién ganó la subasta y cómo. Hay seis formas clásicas que se reconocen de un vistazo. Pero la forma sola engaña: hay que saber en qué orden se construyó, porque la misma figura puede significar cosas opuestas.",
h:`<div class="tw"><table><tr><th>Silueta</th><th>Cómo es</th><th>Qué pasó</th><th>Qué se vigila</th></tr>
<tr><td><b>D</b></td><td>Campana simétrica</td><td>Acuerdo sobre el valor; domina el corto plazo</td><td>Rotación entre VAL y VAH con el POC en medio. Varios días en D cargan una ruptura</td></tr>
<tr><td><b>P</b></td><td>Volumen arriba, cola fina abajo</td><td>Subida rápida y luego valor construido arriba. Típico cuando los vendidos recompran</td><td>Que el precio no vuelva a aceptarse por debajo del cuerpo de la P</td></tr>
<tr><td><b>b</b></td><td>Volumen abajo, cola fina arriba</td><td>Caída rápida y valor construido abajo. Típico cuando los comprados liquidan</td><td>La zona delgada de arriba queda como resistencia</td></tr>
<tr><td><b>B</b></td><td>Dos campanas y un valle</td><td>Se hizo valor en una zona, se abandonó y se hizo valor en otra</td><td>El valle (LVN) es la frontera: si el precio lo cruza de vuelta, suele ir al POC de la zona antigua</td></tr>
<tr><td><b>Tendencia</b></td><td>Delgado y largo, sin campana</td><td>Alguien con prisa empujó toda la sesión</td><td>No se opera en contra. El día siguiente suele ser más contenido</td></tr>
<tr><td><b>Neutral</b></td><td>Campana ancha con colas en los dos extremos</td><td>Se exploró arriba y abajo y se rechazó todo</td><td>Indecisión: frecuente antes de datos macro. Las colas quedan como referencia</td></tr></table></div>
<h3>La regla que evita el error</h3>
<p>No memorices figuras: <b>reconstruye la subasta</b>. Pregunta siempre qué vino primero, el impulso o el balance. Una P después de una caída larga puede señalar un suelo; la misma P en plena subida solo confirma la fuerza que ya había.</p>${TCM_REF}`,
err:"Operar la silueta sin mirar la secuencia: tratar igual una P al final de una caída que una P en mitad de una subida.",
haz:"Etiqueta las últimas diez sesiones del NQ con su letra (D, P, b, B, tendencia o neutral) y anota al lado qué hizo el precio al día siguiente."});

addLesson("n1", "compuesto", {id:"migracion", t:"Migración del valor, tres aperturas y tres capas", s:"Una tendencia no es una fila de máximos más altos: es el área de valor cambiando de sitio día tras día. Si el valor sube, mandan los compradores aunque haya retrocesos. Y cada mañana, lo primero es ver dónde abre el precio frente al valor de ayer, porque eso decide el guion del día.",
h:`<h3>El valor como brújula</h3>
<ul><li><b>Valor que sube</b> (VAH y VAL más altos cada día): control comprador.</li>
<li><b>Valor que baja</b>: control vendedor.</li>
<li><b>Valores solapados</b>: balance; lo esperable es rotación.</li>
<li><b>Precio que sube mientras el valor se queda atrás</b>: sospechoso. Es anuncio sin aceptación.</li></ul>
<h3>Las tres aperturas</h3>
<div class="tw"><table><tr><th>Dónde abre</th><th>Qué significa</th><th>Guion base</th></tr>
<tr><td>Dentro del valor de ayer</td><td>Acuerdo con el precio de ayer</td><td>Rotación entre VAH y VAL</td></tr>
<tr><td>Fuera del valor, dentro del rango</td><td>Desacuerdo moderado</td><td>Mirar si lo aceptan fuera o lo devuelven dentro. De aquí nace la regla del 80 %</td></tr>
<tr><td>Fuera del rango de ayer</td><td>Desacuerdo total</td><td>La mayor probabilidad de día de tendencia; las reversiones son lo menos conveniente</td></tr></table></div>
<h3>Tres capas, tres preguntas</h3>
<ol><li><b>Estructura (mensual y semanal): dónde.</b> ¿El precio está dentro de un nodo gordo, cruzando un valle o en una zona sin historia? El precio viaja de nodo gordo a nodo gordo y cruza rápido los valles.</li>
<li><b>Contexto (diario): qué esperar.</b> ¿Cómo migró el valor estos días? ¿Qué POC desnudos quedan cerca?</li>
<li><b>Ejecución (intradía): cuándo.</b> Apertura frente al valor, tipo de día y aceptación o rechazo en cada referencia.</li></ol>
<p>Un nodo gordo antiguo cambia de papel según por dónde se llega: sostuvo como soporte y, si el precio lo pierde y vuelve desde abajo, suele frenar como resistencia. En las <b>zonas sin historia</b> (máximos nunca vistos) no hay mapa: el precio se mueve rápido y errático.</p>${TCM_REF}`,
err:"Llamar tendencia a un precio que sube sin que el área de valor lo acompañe, o analizar el día sin mirar antes dónde abrió frente al valor de ayer.",
haz:"Dibuja como cajas las áreas de valor de los últimos cinco días del NQ. ¿Suben, bajan o se solapan? Mañana, antes de las 8:30, anota en cuál de las tres aperturas estás."});

addLesson("n1", "tipodia", {id:"configperfil", t:"Configurar el perfil en tu plataforma", s:"Dos plataformas mal configuradas pueden dar un POC distinto para el mismo día. Antes de discutir niveles hay que saber con qué datos se construye el perfil. Son cuatro decisiones: qué tipo de perfil, cuántas filas, qué porcentaje de área de valor y qué horario de sesión.",
h:`<div class="tw"><table><tr><th>Decisión</th><th>Opciones</th><th>Criterio</th></tr>
<tr><td>Tipo de perfil</td><td>De sesión, de rango fijo, de rango visible (VPVR), compuesto</td><td>De sesión para el día a día; compuesto semanal o mensual para el contexto; el de rango visible solo para explorar, porque cambia al hacer zoom</td></tr>
<tr><td>Filas</td><td>De pocas a muchas</td><td>Muy finas: perfil dentado y ruidoso. Muy gruesas: se borran los valles. Ajusta hasta que los nodos se reconozcan a simple vista (entre 30 y 80 filas por sesión)</td></tr>
<tr><td>Área de valor</td><td>70 % es el estándar</td><td>Mantenerlo, para hablar el mismo idioma que el resto</td></tr>
<tr><td>Horario</td><td>Sesión regular (RTH) o completa (ETH)</td><td>Las referencias cambian. La lectura clásica de subasta se construyó sobre la sesión regular</td></tr></table></div>
<h3>Dónde funciona mejor</h3>
<p>Hace falta volumen real y centralizado. Los <b>futuros</b> son su terreno natural. Las acciones líquidas funcionan en sesión regular. En divisas al contado no hay volumen centralizado: se usan aproximaciones y conviene desconfiar más.</p>
<h3>Cuántas líneas marcar</h3>
<p>Menos de las que crees: POC, VAH y VAL de ayer, uno o dos POC desnudos cercanos, los bordes del balance vigente y dos o tres zonas del compuesto. Un gráfico lleno de líneas sirve tan poco como uno vacío. Y el POC es una <b>zona</b>, no un precio exacto.</p>${TCM_REF}`,
err:"Tomar decisiones con el perfil de rango visible sin fijar el rango: el POC se mueve cada vez que cambias el zoom.",
haz:"Abre los ajustes del perfil en Tradesea o Quantower y anota: tipo, número de filas, porcentaje del área de valor y horario. Comprueba que el POC de ayer coincide en las dos plataformas."});

addLesson("n4", "playbook", {id:"planesperfil", t:"Cinco planes clásicos con el perfil", s:"La tradición de subasta describe cinco situaciones que se repiten. Todas tienen la misma gramática: contexto, ubicación, confirmación y gestión. Si falta una de las cuatro, no hay operación. Aquí se estudian como recetas para practicar en simulado, no como señales.",
h:`<div class="tw"><table><tr><th>Plan</th><th>Contexto</th><th>Qué se espera ver</th><th>Qué lo invalida</th></tr>
<tr><td>1 · Rotación en día balanceado</td><td>Apertura dentro del valor, perfil en D, valores solapados</td><td>Rechazo en el VAL o en el VAH; destino: primero el POC, después el otro extremo</td><td>Aceptación fuera del área de valor</td></tr>
<tr><td>2 · Regla del 80 %</td><td>Apertura fuera del valor de ayer</td><td>Reingreso al valor que se mantiene dos periodos de 30 minutos; destino: el otro extremo</td><td>Volver a aceptarse fuera por donde entró</td></tr>
<tr><td>3 · Ruptura con aceptación</td><td>Varios días de valor solapado o un perfil en B formándose</td><td>El precio sale y construye un perfil pequeño fuera; se mira el retesteo del borde roto</td><td>Reingreso y aceptación dentro del balance</td></tr>
<tr><td>4 · POC desnudo</td><td>El precio llega a un POC sin revisitar tras un movimiento largo</td><td>Es un lugar donde el movimiento puede terminar: sirve mejor como objetivo que como entrada</td><td>Lo atraviesa con volumen</td></tr>
<tr><td>5 · Valle (LVN) en tendencia</td><td>Día de tendencia o compuesto con valles claros</td><td>En la corrección, rechazo en el valle más cercano; el riesgo queda al otro lado del valle</td><td>Lo cruza y lo aceptan: viaja rápido al siguiente nodo gordo</td></tr></table></div>
<h3>Riesgo leído en el perfil</h3>
<ul><li>El stop <b>nunca dentro de un nodo gordo</b>: ahí el ruido es máximo. Va al otro lado del nodo o del valle que sostiene la idea.</li>
<li>El objetivo va en la <b>siguiente referencia de volumen</b>, no en una cifra redonda.</li>
<li>Menos tamaño en días sin tendencia y cuando la apertura va fuera del rango en contra de tu idea.</li>
<li>Pérdida máxima del día y de la semana escrita de antemano: protege del peor caso, que es leer mal el estado del mercado toda la sesión.</li></ul>${TCM_REF}`,
err:"Entrar a ciegas en un POC desnudo como si garantizara un giro, o poner el stop en medio de un nodo de alto volumen.",
haz:"Elige el plan 1 o el 2 y síguelo en el simulador durante diez sesiones. Anota contexto, disparador, entrada, stop, objetivo y resultado. El fin no es ganar: es ejecutar el mismo plan diez veces sin improvisar."});

addLesson("n4", "planesperfil", {id:"regla80", t:"La regla del 80 %, paso a paso", s:"Es la pauta más fácil de estudiar. Si el precio abre fuera del área de valor de ayer, vuelve a entrar y se mantiene dentro durante dos tramos de 30 minutos, tiende a recorrer el área entera hasta el otro extremo. Su nombre viene de la probabilidad con la que se popularizó; trátala como hipótesis a comprobar en tu registro, no como garantía.",
h:`<h3>Un caso completo</h3>
<p>Ayer quedó un perfil en D con el POC centrado. Durante la noche una noticia empuja el precio y hoy abre <b>por debajo del VAL</b>, pero dentro del rango de ayer: desacuerdo moderado.</p>
<ol><li><b>Primeros 30 minutos.</b> El precio cotiza bajo el VAL sin construir volumen: los precios bajos no atraen vendedores nuevos. Primera pista de rechazo.</li>
<li><b>Reingreso.</b> El precio cruza el VAL hacia arriba. Todavía no hay nada: los reingresos fallidos son frecuentes.</li>
<li><b>Confirmación.</b> Completa dos tramos de 30 minutos dentro del área de valor. La pauta queda activa.</li>
<li><b>Lugar.</b> Dentro del valor; lo ideal es un retesteo del VAL desde arriba.</li>
<li><b>Invalidación.</b> Unos ticks por debajo del VAL. Si lo aceptan de nuevo fuera, la hipótesis murió.</li>
<li><b>Gestión.</b> Primera parte en el POC, que es el imán central; el resto hacia el VAH.</li>
<li><b>Cierre.</b> En el VAH se mira el comportamiento: rechazo, se cierra todo; aceptación por encima, puede quedar una parte.</li></ol>
<pre>VAH de ayer   28,180   objetivo final
POC de ayer   28,130   primera parcial
VAL de ayer   28,080   línea de la hipótesis
Entrada en el retesteo: 28,085 · stop: 28,070 (15 puntos)
Hasta el POC: 45 puntos (3 a 1) · hasta el VAH: 95 puntos (6.3 a 1)
Con 1 MNQ ($2 por punto): riesgo $30, POC $90, VAH $190</pre>
<p>Son cifras inventadas para la cuenta. En ningún momento se predijo nada: se definió qué comportamiento valida la idea, dónde muere y cuáles son los destinos lógicos.</p>
<h3>El perfil como película</h3>
<p>No mires solo el perfil terminado. Durante la sesión el POC se va moviendo, y hacia dónde migra dice quién va ganando mucho antes de que la silueta final sea evidente.</p>${TCM_REF}`,
err:"Entrar en cuanto el precio cruza el borde del valor, sin esperar los dos tramos dentro, o mantener la posición cuando el precio vuelve a aceptarse fuera.",
haz:"Busca en el simulador tres días que abrieran fuera del área de valor del día anterior. En cada uno, anota si hubo dos tramos de 30 minutos dentro y hasta dónde llegó el precio."});

addLesson("n4", "checkvol", {id:"premercado", t:"Preparación de 15 minutos, siete errores y hoja de ruta", s:"El operador de subasta no improvisa: antes de la apertura responde por escrito seis preguntas y deja dos o tres escenarios con su plan. Así la sesión consiste en ejecutar un guion. Ese orden también ayuda a la cabeza: una pérdida pasa a ser el coste de comprobar una hipótesis, no un juicio sobre ti.",
h:`<h3>Seis preguntas antes de abrir</h3>
<ol><li>¿Dónde está el precio en la estructura compuesta: nodo gordo, valle o zona sin historia?</li>
<li>¿Cómo migró el valor en los últimos tres a cinco días: sube, baja o se solapa?</li>
<li>¿Qué queda pendiente: POC desnudos, bordes de balance, colas sin revisitar?</li>
<li>¿Dónde están el POC, el VAH y el VAL de ayer y el cierre de la sesión nocturna?</li>
<li>¿Hay datos macro que puedan cambiar el estado del mercado?</li>
<li>¿Cuáles son los dos o tres escenarios de apertura y qué plan toca en cada uno?</li></ol>
<h3>Siete errores frecuentes</h3>
<ul><li>Operar la forma sin la secuencia.</li>
<li>Ignorar el marco superior: un VAL diario en medio de un valle semanal va contra la estructura.</li>
<li>Usar el perfil de rango visible sin fijar el rango.</li>
<li>Tratar el POC como una línea exacta y no como una zona.</li>
<li>Anticipar rupturas sin esperar la aceptación: la mayoría de las salidas del valor fallan.</li>
<li>Cambiar de marco temporal para justificar una posición perdedora.</li>
<li>Operar todos los días igual: en un día sin tendencia, muchas veces lo mejor es no operar.</li></ul>
<h3>Hoja de ruta</h3>
<div class="tw"><table><tr><th>Etapa</th><th>Qué se hace</th></tr>
<tr><td>Semanas 1 y 2</td><td>Marcar cada día POC, VAH y VAL de la sesión anterior y clasificar el tipo de día. Sin operar</td></tr>
<tr><td>Semanas 3 y 4</td><td>Añadir la lectura de apertura y una hipótesis escrita cada mañana; revisarla al cierre</td></tr>
<tr><td>Mes 2</td><td>Simular rotación y regla del 80 %, con captura del perfil en cada operación</td></tr>
<tr><td>Mes 3</td><td>Sumar rupturas, POC desnudos y valles; tamaño mínimo solo donde el registro muestre ventaja</td></tr></table></div>
<p>Orden de herramientas: primero el perfil y la subasta (el mapa), después el VWAP (la referencia que se mueve) y al final el order flow (el microscopio). Empezar por el microscopio sin mapa lleva a la parálisis.</p>${TCM_REF}`,
err:"Abrir la plataforma sin escenarios escritos y decidir sobre la marcha, vela a vela.",
haz:"Mañana, 15 minutos antes de la apertura, responde las seis preguntas por escrito en tu diario. Al cierre, marca cuál de tus escenarios ocurrió."});

MNEMO.balance = "«<b>En balance se rota, en desequilibrio se viaja</b>». Antes de cualquier idea: ¿cuál de los dos es hoy?";
MNEMO.tpo = "«<b>Letra es tiempo, barra es dinero</b>». Si no coinciden, manda el volumen.";
MNEMO.siluetas = "«<b>No memorices la silueta: cuenta en qué orden se dibujó</b>».";
MNEMO.migracion = "«<b>La estructura dice dónde, el contexto qué esperar, el intradía cuándo</b>».";
MNEMO.configperfil = "<b>T-F-V-H</b>: Tipo, Filas, Valor al 70 %, Horario. «Primero los datos, después los niveles».";
MNEMO.planesperfil = "<b>C-U-C-G</b>: Contexto, Ubicación, Confirmación, Gestión. «Si falta una, no hay operación».";
MNEMO.regla80 = "«<b>Abre fuera, entra, aguanta dos, cruza entero</b>».";
MNEMO.premercado = "«<b>Seis preguntas antes de la campana; después, solo ejecutar el guion</b>».";

FACTS.n1.V.push(
  "Bajo la óptica de subasta el mercado solo tiene dos estados: balance y desequilibrio.",
  "Una ruptura que no construye volumen ni tiempo fuera del rango es una ruptura fallida, y suele llevar el precio al lado contrario.",
  "En un perfil TPO, cada letra representa un tramo de 30 minutos en el que el precio tocó ese nivel.",
  "Cuando el POC de tiempo y el de volumen no coinciden, pesa más el de volumen porque ahí se comprometió dinero.",
  "Un perfil en «P» concentra el volumen arriba y deja una cola fina abajo.",
  "En un perfil en «B», el valle entre las dos campanas actúa como frontera entre la distribución nueva y la antigua.",
  "En términos de subasta, la tendencia es la migración del área de valor, no solo máximos más altos.",
  "Una apertura fuera del rango del día anterior es el escenario con más probabilidad de día de tendencia.",
  "El perfil de rango visible cambia al hacer zoom; para decisiones serias se usa el de sesión o el de rango fijo.");
FACTS.n1.F.push(
  ["El mercado pasa la mayor parte del tiempo en desequilibrio.", "Pasa la mayor parte del tiempo en balance; el desequilibrio es el tramo en que se desplaza."],
  ["Un perfil en «b» concentra el volumen en la parte alta del rango.", "Lo concentra abajo, con una cola fina arriba; el que lo concentra arriba es el perfil en «P»."],
  ["Una «P» significa lo mismo al final de una caída que en mitad de una subida.", "La secuencia cambia la lectura: tras una caída puede señalar un suelo; en plena subida solo confirma fuerza."],
  ["Si el precio sube mientras el área de valor se queda atrás, la tendencia está confirmada.", "Es al revés: precio sin valor que lo acompañe es anuncio sin aceptación."]);
FACTS.n4.V.push(
  "La regla del 80 % pide que el precio reingrese al área de valor y se mantenga dentro dos tramos de 30 minutos.",
  "Toda estrategia de subasta tiene cuatro piezas: contexto, ubicación, confirmación y gestión.",
  "Un POC desnudo funciona mejor como objetivo que como entrada a ciegas.",
  "El stop no se coloca dentro de un nodo de alto volumen, porque ahí el ruido es máximo.",
  "La preparación previa a la apertura termina con dos o tres escenarios escritos, cada uno con su plan.");
FACTS.n4.F.push(
  ["En la regla del 80 % se entra en cuanto el precio cruza el borde del área de valor.", "Se espera a que se mantenga dentro dos tramos de 30 minutos; los reingresos fallidos son frecuentes."],
  ["El objetivo de una operación con perfil se pone en una cifra redonda de puntos.", "Se pone en la siguiente referencia de volumen: POC, borde del valor o nodo."]);

GLOSS.push(
  ["Cola (tail)", "Impresiones sueltas en un extremo del perfil: prueba de rechazo rápido."],
  ["Extensión de rango", "El precio supera el balance inicial después de la primera hora; delata al participante de largo plazo."],
  ["Liquidación de largos", "Cierre forzado de posiciones compradas; suele dejar un perfil en «b»."],
  ["Migración del valor", "Desplazamiento del área de valor de un día al siguiente. Es la tendencia vista como subasta."],
  ["Perfil en D, P, b y B", "Siluetas del perfil: D balance, P volumen arriba, b volumen abajo, B dos distribuciones separadas por un valle."],
  ["Regla del 80 %", "Pauta clásica: si el precio reingresa al área de valor y se mantiene dos tramos de 30 minutos, tiende a recorrerla entera."],
  ["Rotación", "Vaivén del precio dentro del balance, típico del operador de corto plazo."],
  ["Short covering", "Recompra de posiciones vendidas que quedaron atrapadas; suele dejar un perfil en «P»."],
  ["Subasta doble", "Compradores y vendedores pujan a la vez; el precio sube hasta que nadie compra más caro y baja hasta que nadie vende más barato."],
  ["VPVR", "Perfil de volumen del rango visible: se recalcula con lo que hay en pantalla y cambia con el zoom."],
  ["Zona sin historia", "Precios donde nunca se construyó volumen (por ejemplo, máximos históricos): no hay referencias y el precio se mueve rápido."]);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));
