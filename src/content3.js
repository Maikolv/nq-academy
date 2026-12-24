/* ============ LECCIONES AÑADIDAS a partir de las clases de Chart Academy ============ */
const addLesson = (lv, after, l) => { const L = LEVELS.find(x => x.id === lv).lessons, i = L.findIndex(x => x.id === after); L.splice(i < 0 ? L.length : i + 1, 0, l); };

addLesson("n3", "leergex", {id:"estrellas", t:"Operar un nivel de gamma: setups por estrellas", s:"El precio es atraído al pico de gamma y, al tocarlo, suele girar. La idea es esperar a que llegue al nivel, comprobar unas condiciones y operar el rechazo con el stop al otro lado. Cuantas más condiciones se cumplen, más «estrellas».",
h:`<p>Método de la clase «Mastering GEX Levels» (Fredy Sarmiento, excreador de mercado). Su tesis: quien vende opciones a las instituciones tiene que mantenerse neutral y para eso compra o vende ES y NQ. Esa cobertura mueve el precio. Los niveles de gamma no son órdenes límite: son posiciones de opciones ya abiertas.</p>
<h3>«Imán y rechazo»</h3>
<p>El pico de gamma atrae al precio. Al tocarlo, quienes tenían opciones que vencen hoy cierran, el creador de mercado deshace su cobertura y el precio se aleja.</p>
<div class="tw"><table><tr><th>Condición</th><th>Corto (pico de gamma positiva, calls)</th><th>Largo (pico de gamma negativa, puts)</th></tr>
<tr><td>Ubicación</td><td>El precio llega al pico</td><td>El precio llega al pico</td></tr>
<tr><td>Acumulación</td><td colspan="2">Los puntos de referencia muestran que la gamma en ese nivel ha ido creciendo de forma sostenida</td></tr>
<tr><td>Nada más allá</td><td>Sin gamma relevante por encima</td><td>Si debajo hay otra barra mayor al 50% del pico, <b>se descarta</b>: tirará del precio más abajo</td></tr>
<tr><td>Cambio de flujo</td><td>Max Change pasa de verde a rojo (entran puts)</td><td>Max Change pasa de negativo a positivo</td></tr>
<tr><td>Noticias</td><td colspan="2">Sin datos económicos relevantes cerca</td></tr></table></div>
<div class="tw"><table><tr><th>Estrellas</th><th>Qué añade</th></tr>
<tr><td>3</td><td>Mismo setup, pero por la mañana (9:45 a 11:00). El paso del tiempo presiona menos, así que pide stop muy ajustado y confirmar con footprint.</td></tr>
<tr><td>4</td><td>Por la tarde (después de la 1:00–1:30 pm de Nueva York). En largos, evita operar antes de las 11:00.</td></tr>
<tr><td>5</td><td>El nivel de hoy (0DTE) coincide con el call wall o el put wall de las opciones a 90 días.</td></tr></table></div>
<h3>Entrada y stop</h3>
<ul><li>Si el precio llega <b>despacio</b>: se entra cuando toca el nivel y rechaza.</li>
<li>Si llega <b>con fuerza</b>: se espera a que lo cruce y regrese.</li>
<li>El stop va al otro lado de ese extremo.</li>
<li>No da objetivo fijo: toma ganancia rápida con parte de la posición y deja el resto correr.</li></ul>
<p class="dim">El instructor afirma un acierto de 75% (más de 80% en el de cinco estrellas). Son cifras suyas, sin verificar aquí. Él mismo advierte: aparece dos o tres veces por semana, puede exigir horas de espera y falla cuando hay un gamma squeeze.</p>`,
err:"Vender en cuanto el precio toca el nivel de gamma. Sin acumulación, sin el cambio de flujo y sin mirar qué hay más allá del nivel, es solo una línea en el gráfico.",
haz:"Durante una semana anota cada vez que el NQ toque un pico de gamma: hora, si había acumulación, qué había más allá y qué hizo el precio. Sin operar."});

addLesson("n4", "framework", {id:"clc", t:"La regla CLC y el retesteo de ruptura", s:"Antes de operar hacen falta tres cosas: Contexto, Lugar y Confirmación. Y en una ruptura, la entrada no es la ruptura: es la vuelta al nivel roto, si ahí lo defienden.",
h:`<p>De la clase «Order Flow Strategy» (Carmine Rosato).</p>
<h3>El embudo</h3>
<p>Da igual por qué opere cada persona: indicadores, noticias, algoritmos. Al final del embudo siempre sale lo mismo, una orden de compra o de venta. El order flow lee justo eso.</p>
<h3>CLC</h3>
<div class="tw"><table><tr><th>Letra</th><th>Pregunta</th><th>Ejemplo</th></tr>
<tr><td><b>C</b>ontexto</td><td>¿Quién controla y qué pasó antes?</td><td>Tendencia alcista del día, vendedores débiles</td></tr>
<tr><td><b>L</b>ugar</td><td>¿El precio está en un nivel de interés?</td><td>Nivel roto, nodo de bajo volumen, borde del valor</td></tr>
<tr><td><b>C</b>onfirmación</td><td>¿Qué señal de order flow veo ahí?</td><td>Agresión sin continuación, muro que frena, máximo más bajo</td></tr></table></div>
<p>Su fórmula: <b>dónde + por qué = operación</b>. El «dónde» es el nivel. El «por qué» es la reacción.</p>
<h3>Retesteo de ruptura</h3>
<ol><li>El precio rompe un nivel. Eso solo demuestra quién tiene fuerza. <b>No es la entrada.</b></li>
<li>Se espera a que vuelva al nivel roto.</li>
<li>Si el order flow muestra que lo defienden (la resistencia rota hace de soporte), se entra ahí.</li>
<li>Stop tras el extremo que se forma en el nivel. Objetivo fijo en el siguiente nivel.</li></ol>
<h3>Solo dos motivos para cerrar</h3>
<p>Se alcanzó el objetivo o saltó el stop. Todo lo demás es ruido. La duda en medio de la operación estropea la relación riesgo-beneficio sin que te des cuenta.</p>
<h3>Dos pasos adelante, uno atrás</h3>
<ul><li>Mínimo 2 a 1. Con 3 a 1 y solo 30% de aciertos se sigue en positivo.</li>
<li>La misma cantidad de dólares en cada operación: lo que cambia es el número de contratos según el tamaño del stop.</li>
<li>El instructor cuenta un mes con 18 pérdidas seguidas y 25% de aciertos que aun así cerró en positivo, porque cada acierto pagaba varias veces lo que costaba cada pérdida.</li></ul>
<p>«El pescador y el cebo»: los stops y las entradas obvias del minorista son la liquidez que necesita el grande. La idea es operar al lado del pescador.</p>`,
err:"Comprar la ruptura por miedo a perderse el movimiento. La ruptura es la información; la entrada llega después, en el retesteo.",
haz:"Marca tres rupturas de la semana. ¿Hubo retesteo? ¿Aguantó el nivel? ¿Qué mostró el footprint ahí?"});

MNEMO.estrellas = "«Imán, toca y rebota»: el pico de gamma atrae, se toca y rechaza. Lista <b>U-A-N-C-N</b>: Ubicación, Acumulación, Nada más allá, Cambio de flujo, Noticias fuera. «Mañana 3, tarde 4, coincide con 90 días 5».";
MNEMO.negocio = "«El drawdown es tu cuenta; lo cobrado menos lo pagado es tu negocio».";
MNEMO.clc = "<b>C-L-C</b>: Contexto, Lugar, Confirmación. «Dónde + por qué = operación». Y para rupturas: «la ruptura avisa, el retesteo paga».";
