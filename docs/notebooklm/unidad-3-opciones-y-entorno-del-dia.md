# Piso 3 · Opciones y entorno del día

> Resumen de estudio de NQ Academy para repasar en audio. Sale de las lecciones públicas del curso y no las sustituye. Es material educativo: no es una recomendación de compra o venta.

**Meta de la unidad:** Saber qué tipo de día esperar y leer el flujo de opciones sin confundirlo con una señal.

**Lecciones (15):** 1. Opciones en cinco minutos · 2. Las griegas a fondo · 3. GEX clásico: resorte o gasolina · 4. GEX intradía: el mapa del flujo de hoy · 5. Leer el GEX en orden: cinco pasos · 6. Operar un nivel de gamma: setups por estrellas · 7. ATAS en tu estrategia: una herramienta por setup y el GEX · 8. Vanna y charm · 9. DEX, vanna y charm: tres motivos para recubrir · 10. El VIX y el S&P 500 · 11. Volatilidad implícita y movimiento esperado · 12. Sentimiento macro: el miedo que el VIX no enseña · 13. Flujo de opciones y COT · 14. Flujo de opciones filtrado: prima, volumen sobre interés abierto y 0–7 DTE · 15. Dark pools: las operaciones fuera de bolsa

## 1. Opciones en cinco minutos

**En simple:** Una call gana si el precio sube; una put gana si baja. Quien te la vende (el dealer) no quiere apostar, así que compra o vende futuros para cubrirse. Esa cobertura es lo que llega al NQ.

### Puntos clave
- Delta — Cuánto cambia la opción si el subyacente se mueve 1 punto. También es cuánta cobertura necesita el dealer. — —
- Gamma — Qué tan rápido cambia el delta. Máxima cerca del precio y cerca del vencimiento. — El precio
- Vanna — Cuánto cambia el delta si cambia la volatilidad implícita. — La volatilidad
- Charm — Cuánto cambia el delta solo por pasar el tiempo. — El tiempo
- Vega / Theta — Cuánto cambia el precio de la opción por volatilidad / por día. — —
- Ojo con la palabra «delta».
- El delta del footprint (compras menos ventas agresivas) no tiene nada que ver con el delta de las opciones.
- Para el NQ se miran las opciones del NDX y del QQQ.

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Leer una prima grande en calls como una apuesta alcista. Puede ser cobertura, una venta, o una pata de un spread. Sin saber quién inició y contra qué, no hay dirección.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: Opciones en cinco minutos. — *Respuesta:* Una call gana si el precio sube; una put gana si baja. Quien te la vende (el dealer) no quiere apostar, así que compra o vende futuros para cubrirse. Esa cobertura es lo que llega al NQ.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Leer una prima grande en calls como una apuesta alcista. Puede ser cobertura, una venta, o una pata de un spread. Sin saber quién inició y contra qué, no hay dirección.
3. Ejercicio: Calcula la razón NQ/QQQ de hoy (la barra superior te la da) y convierte un strike redondo de QQQ a precio de NQ.

## 2. Las griegas a fondo

**En simple:** Las griegas son los mandos de una opción. Cada una dice cuánto cambia algo cuando se mueve una sola cosa: el precio, el tiempo o el miedo. Te importan porque cambian cuánto tiene que cubrirse el dealer, y esa cobertura se hace con futuros.

### Puntos clave
- El delta se parece a una probabilidad. Una call con delta 0.25 tiene, a grandes rasgos, una de cuatro de acabar en el dinero. No es exacto, pero sirve para pensar.
- Gamma y theta son la misma moneda. Quien compra opciones tiene gamma a favor y paga theta. Quien las vende cobra theta y sufre la gamma. Por eso el vendedor de opciones tiene que cubrirse sin parar.
- A menos tiempo, más gamma en el dinero. Una opción que vence hoy pasa de delta 0.10 a 0.90 con un movimiento pequeño. Eso explica por qué el flujo de 0DTE mueve tanto la cobertura intradía.
- Deja todo igual y baja los días de 30 a 1. ¿Qué pasa con la gamma cuando strike y subyacente están cerca?
- Con 1 día, sube el subyacente de 650 a 656. ¿Cuánto cambia el delta? Compáralo con 30 días.
- Baja la volatilidad de 30 a 15 con el strike lejos. ¿Hacia dónde va el delta? Eso es vanna.
- Delta — Cambio de la opción por 1 punto del subyacente — El «acelerador». Una call con delta 0.40 se mueve como 40 acciones de cada 100. — Es la cobertura del dealer: si vende esa call, compra el 40% en subyacente.
- Gamma — Cambio del delta por 1 punto — Qué tan sensible es el acelerador. Máxima cuando la opción está «en el dinero» y cerca de vencer. — Mucha gamma = el dealer reajusta mucho con cada movimiento. De ahí salen los nodos.

### Reglas y patrones que enseña
- Deja todo igual y baja los días de 30 a 1. ¿Qué pasa con la gamma cuando strike y subyacente están cerca?
- Delta — Cambio de la opción por 1 punto del subyacente — El «acelerador». Una call con delta 0.40 se mueve como 40 acciones de cada 100. — Es la cobertura del dealer: si vende esa call, compra el 40% en subyacente.
- Gamma — Cambio del delta por 1 punto — Qué tan sensible es el acelerador. Máxima cuando la opción está «en el dinero» y cerca de vencer. — Mucha gamma = el dealer reajusta mucho con cada movimiento. De ahí salen los nodos.
- **Error típico:** Confundir el delta de las opciones con el delta del footprint. Y creer que una griega «da señal»: las griegas explican por qué se mueve la cobertura, no cuándo entrar.

### Ejemplo con números
```
Un fondo compra 100 calls de QQQ, delta 0.40 → el dealer queda vendido de esas calls
Para quedar neutral, el dealer COMPRA → 100 × 100 × 0.40 = 4,000 acciones equivalentes
QQQ sube y el delta pasa a 0.55 (eso es gamma) → ahora necesita 5,500: compra 1,500 más
Baja la volatilidad y el delta cae a 0.50 (vanna) → le sobran 500: las vende
Pasa el día y el delta cae a 0.45 (charm) → le sobran otras 500
```

### Autoevaluación
1. Explica con tus palabras: Las griegas a fondo. — *Respuesta:* Las griegas son los mandos de una opción. Cada una dice cuánto cambia algo cuando se mueve una sola cosa: el precio, el tiempo o el miedo. Te importan porque cambian cuánto tiene que cubrirse el dealer, y esa cobertura se hace con futuros.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Confundir el delta de las opciones con el delta del footprint. Y creer que una griega «da señal»: las griegas explican por qué se mueve la cobertura, no cuándo entrar.
3. Ejercicio: Haz los tres ejercicios y escribe una frase por cada uno con lo que viste.

## 3. GEX clásico: resorte o gasolina

**En simple:** El GEX estima cuántos futuros tienen que comprar o vender los dealers cuando el precio se mueve. Con gamma positiva actúan como un resorte que devuelve el precio. Con gamma negativa actúan como gasolina sobre el movimiento que ya existe.

### Puntos clave
- Call wall / Major Call: mayor concentración de gamma de calls. Put wall / Major Put: la de puts.
- Gamma flip: precio donde el GEX neto cruza cero. El momento más delicado del día es cruzarlo hacia abajo: los soportes que aguantaban empiezan a ceder.
- Cerca de cero el mercado está en transición: el régimen puede cambiar rápido.
- Si el precio sube, los dealers — venden — compran
- Si el precio baja, los dealers — compran — venden
- Efecto — Amortigua — Amplifica
- Día típico — Rango, vuelta a la media, rupturas que fallan — Tendencia, rupturas que se extienden, barridos
- Stop y tamaño — Stop ajustado, tamaño normal — Stop amplio, tamaño reducido

### Reglas y patrones que enseña
- Si el precio sube, los dealers — venden — compran
- Si el precio baja, los dealers — compran — venden
- Stop y tamaño — Stop ajustado, tamaño normal — Stop amplio, tamaño reducido
- El signo nunca predice dirección.
- **Error típico:** «Gamma positiva = mercado alcista.» Habla de estabilidad, no de dirección. Y vender solo porque el precio tocó el call wall.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: GEX clásico: resorte o gasolina. — *Respuesta:* El GEX estima cuántos futuros tienen que comprar o vender los dealers cuando el precio se mueve. Con gamma positiva actúan como un resorte que devuelve el precio. Con gamma negativa actúan como gasolina sobre el movimiento que ya existe.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* «Gamma positiva = mercado alcista.» Habla de estabilidad, no de dirección. Y vender solo porque el precio tocó el call wall.
3. Ejercicio: Anota cada mañana flip, call wall y put wall convertidos a NQ. Al cierre: ¿el día se comportó como el régimen esperaba?

## 4. GEX intradía: el mapa del flujo de hoy

**En simple:** Hay un segundo tipo de GEX que no mira el inventario acumulado sino las posiciones nuevas de la sesión. Es un mapa que cambia minuto a minuto: muestra dónde se está concentrando la gamma hoy.

### Puntos clave
- Barra grande = nodo de gamma. Es una estación en el mapa. Al llegar, el precio puede: (1) ser atraído y girar, (2) quedar clavado alrededor (pinning), (3) atravesarlo y acelerar.
- Barras pequeñas = zona de poca gamma. Tramo de tránsito: el precio lo recorre rápido hasta el nodo siguiente.
- Gamma concentrada en un solo nodo cerca del precio: reacción más clara. Repartida en varios: el precio puede pasar por varios niveles sin frenarse.
- Una barra de calls encima del precio no es alcista. Dice dónde hay convexidad al alza. Si la crearon compradores de calls, al llegar pueden tomar ganancias y el nodo hace de techo; si la crearon vendedores, la cobertura puede empujar la ruptura.
- Dato — Interés abierto — Operaciones de hoy, clasificadas
- Cambia — Una vez al día — Minuto a minuto
- Net GEX positivo significa — Dealers largos de gamma (estimado) — Más desequilibrio de calls que de puts. No implica dealers largos de gamma
- Herramientas como GEXBot clasifican cada operación de opciones del día, cancelan lo que se compensa y convierten el desequilibrio que queda en gamma por strike.

### Reglas y patrones que enseña
- Una barra de calls encima del precio no es alcista. Dice dónde hay convexidad al alza. Si la crearon compradores de calls, al llegar pueden tomar ganancias y el nodo hace de techo; si la crearon vendedores, la cobertura puede empujar la ruptura.
- **Error típico:** Aplicar a State la regla «positivo = rango, negativo = tendencia». Esa regla es del modelo de inventario.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: GEX intradía: el mapa del flujo de hoy. — *Respuesta:* Hay un segundo tipo de GEX que no mira el inventario acumulado sino las posiciones nuevas de la sesión. Es un mapa que cambia minuto a minuto: muestra dónde se está concentrando la gamma hoy.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Aplicar a State la regla «positivo = rango, negativo = tendencia». Esa regla es del modelo de inventario.
3. Ejercicio: Si tienes acceso a una herramienta de este tipo, anota cada 30 minutos dónde están Major Call y Major Put. ¿Se movieron?

## 5. Leer el GEX en orden: cinco pasos

**En simple:** Ubicación, estructura, cambio, sesgo y gatillo. En ese orden. El flujo de opciones es la causa posible; el precio es la prueba.

### Puntos clave
- 09:47 — El precio cae 14 puntos bajo el Major Put con DEX negativo. Net GEX casi neutro. No se caza el suelo: la pregunta es si acepta debajo o recupera.
- 09:53 — Recupera el Major Put. La ruptura falló: trampa bajista. Largo de corto recorrido, no «día alcista».
- 10:17 — Net GEX salta a positivo y el precio ya subió 180 puntos. Confirmación, pero lejos de la invalidación: se gestiona, no se persigue.
- 10:56 — Net GEX vuelve a negativo y el nodo de calls de arriba se desmonta. Sesgo a neutral.
- 13:12 — El Major Call baja 280 puntos y queda justo sobre el precio. Aparece un pico enorme de DEX positivo y el precio no rompe: compras absorbidas. Sesgo bajista.
- 15:01 — Estructura bajista, pero el precio está a 35 puntos del Major Put: mala ubicación para un corto nuevo.
- 15:52 — Flujo negativo grande que ya no hace mínimos nuevos: ventas absorbidas. Recupera la zona y sube al cierre.
- 1 — State — ¿El precio está encima, debajo o entre Major Call y Major Put? ¿A qué distancia? — Opinar de dirección sin saber la ubicación

### Reglas y patrones que enseña
- 4 — Aggregate DEX — ¿El flujo direccional acumulado está sobre o bajo cero? ¿Con qué pendiente? — Usarlo como gatillo
- Cuando los datos chocan, manda lo que el precio confirma.
- **Error típico:** Comprar porque apareció una barra enorme de DEX positivo. Si el precio no la sigue, esa barra es evidencia de vendedores absorbiendo.

### Ejemplo con números
- 09:47 — El precio cae 14 puntos bajo el Major Put con DEX negativo. Net GEX casi neutro. No se caza el suelo: la pregunta es si acepta debajo o recupera.
- 09:53 — Recupera el Major Put. La ruptura falló: trampa bajista. Largo de corto recorrido, no «día alcista».

### Autoevaluación
1. Explica con tus palabras: Leer el GEX en orden: cinco pasos. — *Respuesta:* Ubicación, estructura, cambio, sesgo y gatillo. En ese orden. El flujo de opciones es la causa posible; el precio es la prueba.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Comprar porque apareció una barra enorme de DEX positivo. Si el precio no la sigue, esa barra es evidencia de vendedores absorbiendo.
3. Ejercicio: Escribe los cinco pasos en una tarjeta. En tu próxima sesión rellénalos antes de mirar el footprint.

## 6. Operar un nivel de gamma: setups por estrellas

**En simple:** El precio es atraído al pico de gamma y, al tocarlo, suele girar. La idea es esperar a que llegue al nivel, comprobar unas condiciones y operar el rechazo con el stop al otro lado. Cuantas más condiciones se cumplen, más «estrellas».

### Puntos clave
- Si el precio llega despacio: se entra cuando toca el nivel y rechaza.
- Si llega con fuerza: se espera a que lo cruce y regrese.
- El stop va al otro lado de ese extremo.
- No da objetivo fijo: toma ganancia rápida con parte de la posición y deja el resto correr.
- Ubicación — El precio llega al pico — El precio llega al pico
- Nada más allá — Sin gamma relevante por encima — Si debajo hay otra barra mayor al 50% del pico, se descarta: tirará del precio más abajo
- Cambio de flujo — Max Change pasa de verde a rojo (entran puts) — Max Change pasa de negativo a positivo
- 3 — Mismo setup, pero por la mañana (9:45 a 11:00). El paso del tiempo presiona menos, así que pide stop muy ajustado y confirmar con footprint.

### Reglas y patrones que enseña
- Si el precio llega despacio: se entra cuando toca el nivel y rechaza.
- El stop va al otro lado de ese extremo.
- No da objetivo fijo: toma ganancia rápida con parte de la posición y deja el resto correr.
- Nada más allá — Sin gamma relevante por encima — Si debajo hay otra barra mayor al 50% del pico, se descarta: tirará del precio más abajo
- 3 — Mismo setup, pero por la mañana (9:45 a 11:00). El paso del tiempo presiona menos, así que pide stop muy ajustado y confirmar con footprint.
- **Error típico:** Vender en cuanto el precio toca el nivel de gamma. Sin acumulación, sin el cambio de flujo y sin mirar qué hay más allá del nivel, es solo una línea en el gráfico.

### Ejemplo con números
- Nada más allá — Sin gamma relevante por encima — Si debajo hay otra barra mayor al 50% del pico, se descarta: tirará del precio más abajo
- 3 — Mismo setup, pero por la mañana (9:45 a 11:00). El paso del tiempo presiona menos, así que pide stop muy ajustado y confirmar con footprint.

### Autoevaluación
1. Explica con tus palabras: Operar un nivel de gamma: setups por estrellas. — *Respuesta:* El precio es atraído al pico de gamma y, al tocarlo, suele girar. La idea es esperar a que llegue al nivel, comprobar unas condiciones y operar el rechazo con el stop al otro lado. Cuantas más condiciones se cumplen, más «estrellas».
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Vender en cuanto el precio toca el nivel de gamma. Sin acumulación, sin el cambio de flujo y sin mirar qué hay más allá del nivel, es solo una línea en el gráfico.
3. Ejercicio: Durante una semana anota cada vez que el NQ toque un pico de gamma: hora, si había acumulación, qué había más allá y qué hizo el precio. Sin operar.

## 7. ATAS en tu estrategia: una herramienta por setup y el GEX

**En simple:** ATAS trae más de 300 indicadores y la mayoría repite lo que el precio ya dice. La forma útil de elegir es al revés: primero tu setup, después la pregunta que te falta por contestar, y solo entonces el indicador que la contesta. El GEX no da entradas: dice si hoy la cobertura frena los movimientos o los acelera.

### Puntos clave
- Zero Gamma: por encima, la cobertura suele ir contra el movimiento y lo frena; por debajo, suele ir a favor y lo acelera.
- Call Wall y Put Wall: strikes con más gamma. Son candidatos a freno o a soporte, no paredes.
- Max Pain: el precio donde vencería sin valor más prima. Solo pesa cerca del vencimiento.
- Movimiento esperado: comprueba si tu objetivo cabe dentro de lo que descuentan las opciones.
- Más de cien indicadores clásicos (RSI, MACD, Estocástico, Bollinger…): se calculan con el mismo precio que ya miras. Sumar tres no son tres confirmaciones, es una repetida.
- Icebergs, stops y barridas con datos MBO: desde el 7 de diciembre de 2026 son un complemento aparte del plan Ultra. Tu Stop Runs lo estima con la cinta.
- Los de cripto (liquidaciones, ratio largo/corto): no aplican al Nasdaq.
- Absorción en un nivel — ¿Alguien aguanta los golpes aquí? — Absorption y la huella (clusters) de 1 minuto — El precio acepta al otro lado del nivel

### Reglas y patrones que enseña
- Movimiento esperado: comprueba si tu objetivo cabe dentro de lo que descuentan las opciones.
- Icebergs, stops y barridas con datos MBO: desde el 7 de diciembre de 2026 son un complemento aparte del plan Ultra. Tu Stop Runs lo estima con la cinta.
- Stop run y reclaim — ¿Fue una carrera de stops y ya volvió? — NQA · Stop Runs y Speed of Tape — Sin vuelta al nivel no hay reclaim
- **Error típico:** Llenar el gráfico de indicadores y contar los que coinciden. Si todos salen del mismo precio, coinciden siempre. Y tratar el Zero Gamma como una señal de entrada: la propia guía de ATAS dice que es una referencia de régimen.

### Ejemplo con números
- Icebergs, stops y barridas con datos MBO: desde el 7 de diciembre de 2026 son un complemento aparte del plan Ultra. Tu Stop Runs lo estima con la cinta.
- Absorción en un nivel — ¿Alguien aguanta los golpes aquí? — Absorption y la huella (clusters) de 1 minuto — El precio acepta al otro lado del nivel

### Autoevaluación
1. Explica con tus palabras: ATAS en tu estrategia: una herramienta por setup y el GEX. — *Respuesta:* ATAS trae más de 300 indicadores y la mayoría repite lo que el precio ya dice. La forma útil de elegir es al revés: primero tu setup, después la pregunta que te falta por contestar, y solo entonces el indicador que la contesta. El GEX no da entradas: dice si hoy la cobertura frena los movimientos o los acelera.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Llenar el gráfico de indicadores y contar los que coinciden. Si todos salen del mismo precio, coinciden siempre. Y tratar el Zero Gamma como una señal de entrada: la propia guía de ATAS dice que es una referencia de régimen.
3. Ejercicio: Durante cinco sesiones anota antes de abrir tres datos: si el precio está por encima o por debajo del Zero Gamma, el Call Wall y el Put Wall. Al cierre escribe si el día fue de rango o de tendencia. Con cinco notas aún no hay prueba, pero sí un registro propio.

## 8. Vanna y charm

**En simple:** Vanna: cuando baja el miedo (la volatilidad implícita), los dealers recompran futuros y el mercado sube suave. Cuando el miedo sube de golpe, venden y la caída se acelera. Charm produce un efecto parecido, pero causado por el paso del tiempo.

### Puntos clave
- Los inversores compran puts para protegerse. Los dealers se las venden.
- Para cubrirse, los dealers venden futuros.
- Si la volatilidad implícita baja, el delta de esas puts se encoge. Los dealers necesitan menos cobertura y recompran futuros.
- Si la volatilidad implícita sube, el delta crece. Los dealers venden más futuros. La caída se alimenta sola.
- VIX / VXN bajando varios días — Compra de futuros — Subida lenta, caídas que se compran
- VIX / VXN subiendo rápido — Venta de futuros — Caídas más veloces de lo normal
- Cada día que pasa, las opciones fuera del dinero pierden delta.
- Los dealers van deshaciendo cobertura aunque el precio no se mueva.

### Reglas y patrones que enseña
- Si la volatilidad implícita baja, el delta de esas puts se encoge. Los dealers necesitan menos cobertura y recompran futuros.
- Si la volatilidad implícita sube, el delta crece. Los dealers venden más futuros. La caída se alimenta sola.
- **Error típico:** Confundir las tres: gamma responde al precio, vanna a la volatilidad, charm al tiempo.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: Vanna y charm. — *Respuesta:* Vanna: cuando baja el miedo (la volatilidad implícita), los dealers recompran futuros y el mercado sube suave. Cuando el miedo sube de golpe, venden y la caída se acelera. Charm produce un efecto parecido, pero causado por el paso del tiempo.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Confundir las tres: gamma responde al precio, vanna a la volatilidad, charm al tiempo.
3. Ejercicio: Pon el VXN en una ventana. Durante una semana anota: ¿subió o bajó?, ¿cómo se comportaron las caídas intradía del NQ?

## 9. DEX, vanna y charm: tres motivos para recubrir

**En simple:** El DEX es cuánto delta tienen los dealers ahora mismo, es decir, cuántos futuros necesitan para quedar neutrales. Ese delta cambia por tres motivos: porque se mueve el precio (gamma), porque cambia la volatilidad implícita (vanna) o porque pasa el tiempo (charm). Cada cambio obliga a comprar o vender futuros.

### Puntos clave
- DEX grande y negativo en puts (protección comprada por inversores): los dealers están vendidos en futuros para cubrirla.
- Si el miedo baja o simplemente pasan los días sin que el precio caiga, esa cobertura sobra y se recompra: viento a favor suave. Es vanna y charm empujando en la misma dirección.
- Si el precio cae y la IV sube a la vez, gamma negativa y vanna suman ventas: la caída se alimenta.
- El precio — Gamma — Compras o ventas que frenan (gamma positiva) o aceleran (gamma negativa) el movimiento — Cerca de strikes con mucho interés abierto y en 0DTE
- La volatilidad implícita — Vanna — Si la IV baja, se recompran futuros; si sube de golpe, se venden — Después de un evento (FOMC, CPI) cuando la IV se desinfla, o en un susto
- El tiempo — Charm — Las opciones fuera del dinero pierden delta cada hora: la cobertura se va deshaciendo sola — La semana del vencimiento mensual y la tarde de los días con mucho 0DTE
- DEX (exposición delta) suma, strike por strike, el delta de todas las opciones abiertas.
- Dice cuánta cobertura existe hoy.

### Reglas y patrones que enseña
- Si el miedo baja o simplemente pasan los días sin que el precio caiga, esa cobertura sobra y se recompra: viento a favor suave. Es vanna y charm empujando en la misma dirección.
- Si el precio cae y la IV sube a la vez, gamma negativa y vanna suman ventas: la caída se alimenta.
- La volatilidad implícita — Vanna — Si la IV baja, se recompran futuros; si sube de golpe, se venden — Después de un evento (FOMC, CPI) cuando la IV se desinfla, o en un susto
- Un pico de DEX de flujo solo cuenta si el precio lo confirma; si aparece mucho delta comprador y el precio no sube, fue absorbido.
- **Error típico:** Leer el DEX como una señal de dirección. El DEX dice cuánta cobertura hay; lo que mueve el precio es el cambio de esa cobertura, y hay que comprobarlo en el precio.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: DEX, vanna y charm: tres motivos para recubrir. — *Respuesta:* El DEX es cuánto delta tienen los dealers ahora mismo, es decir, cuántos futuros necesitan para quedar neutrales. Ese delta cambia por tres motivos: porque se mueve el precio (gamma), porque cambia la volatilidad implícita (vanna) o porque pasa el tiempo (charm). Cada cambio obliga a comprar o vender futuros.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Leer el DEX como una señal de dirección. El DEX dice cuánta cobertura hay; lo que mueve el precio es el cambio de esa cobertura, y hay que comprobarlo en el precio.
3. Ejercicio: Abre las griegas a fondo y baja la volatilidad con el strike lejos del precio: mira cómo cambia el delta (vanna). Luego baja los días: eso es charm.

## 10. El VIX y el S&P 500

**En simple:** El VIX es la volatilidad que el mercado espera para el S&P 500 en los próximos 30 días, sacada del precio de sus opciones. Normalmente se mueve al revés que el índice: cuando el S&P 500 cae, la gente paga más por protegerse y el VIX sube. Dividido entre 16 da una aproximación por sesión con 252 sesiones al año.

### Puntos clave
- CBOE toma las opciones del S&P 500 (SPX) con vencimiento de viernes a más de 23 y menos de 37 días.
- Usa los precios medios de muchas puts y calls fuera del dinero, no un solo strike. Los strikes lejanos pesan más de lo que parece: por eso el VIX recoge el miedo a las colas.
- Interpola para que el resultado represente exactamente 30 días y lo expresa como volatilidad anualizada en porcentaje.
- Lo habitual: S&P 500 sube y VIX baja; S&P 500 cae y VIX sube. Cboe describe una relación inversa histórica. El valor cercano a 0.8 que cita para la magnitud de la correlación no es un conteo de días con signos opuestos.
- S&P 500 sube y VIX también sube: ambos pueden subir el mismo día. El VIX por sí solo no identifica qué órdenes explican el cambio.
- S&P 500 cae y VIX no sube: la caída del índice no vino acompañada de una subida del VIX. Esa observación no identifica coberturas de dealers.
- Menos de 15 — Menos de ±0.9% — Calma — Volatilidad implícita relativamente baja
- 15 a 20 — ±0.9% a ±1.25% — Normal (Cboe citó una media cercana a 19.5 desde 1990 en un análisis publicado en 2022) — Referencia histórica del nivel

### Reglas y patrones que enseña
- Para NQ se aplica la misma regla: VXN ÷ 16.
- Cuando VIX9D o VIX quedan por encima de VIX3M (curva invertida), el mercado está pagando miedo inmediato.
- **Error típico:** Leer el VIX como un indicador de dirección o creer que «VIX bajo» quiere decir que no puede caer. El VIX mide cuánto se paga por movimiento, no hacia dónde.

### Ejemplo con números
- CBOE toma las opciones del S&P 500 (SPX) con vencimiento de viernes a más de 23 y menos de 37 días.
- Interpola para que el resultado represente exactamente 30 días y lo expresa como volatilidad anualizada en porcentaje.

### Autoevaluación
1. Explica con tus palabras: El VIX y el S&P 500. — *Respuesta:* El VIX es la volatilidad que el mercado espera para el S&P 500 en los próximos 30 días, sacada del precio de sus opciones. Normalmente se mueve al revés que el índice: cuando el S&P 500 cae, la gente paga más por protegerse y el VIX sube. Dividido entre 16 da una aproximación por sesión con 252 sesiones al año.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Leer el VIX como un indicador de dirección o creer que «VIX bajo» quiere decir que no puede caer. El VIX mide cuánto se paga por movimiento, no hacia dónde.
3. Ejercicio: Cada mañana anota VIX y VXN, divídelos entre 16 y compáralo al cierre con lo que se movieron de verdad el ES y el NQ. Hazlo diez sesiones.

## 11. Volatilidad implícita y movimiento esperado

**En simple:** La volatilidad implícita (IV) es la volatilidad que hace falta para justificar el precio actual de una opción. Con ella se calcula el movimiento esperado: precio × IV × raíz de (días ÷ 365). Es el rango que el mercado está pagando por cubrirse hasta ese vencimiento.

### Puntos clave
- SPY → ES: multiplica por la razón del día (ES ÷ SPY, cerca de 10). Un ±5 en SPY son unos ±50 puntos de ES.
- QQQ → NQ: multiplica por la razón NQ/QQQ, que está en la cabecera de esta página.
- El precio de una opción depende de cosas conocidas (precio del subyacente, strike, días, tipos de interés) y de una desconocida: cuánto se va a mover.
- Se despeja esa incógnita a partir del precio al que se negocia la opción.
- Eso es la IV: no se observa, se deduce, y sube cuando hay más gente dispuesta a pagar por protección.
- Una desviación típica quiere decir que, bajo una aproximación normal, alrededor del 68% de los resultados cae dentro de una desviación típica.
- La distribución real y la IV pueden cambiar.
- Un straddle es comprar la call y la put del strike que está en el dinero.

### Reglas y patrones que enseña
- Eso es la IV: no se observa, se deduce, y sube cuando hay más gente dispuesta a pagar por protección.
- Si la IV está muy por encima de la realizada, se paga mucho seguro.
- Las puts fuera del dinero casi siempre tienen más IV que las calls a la misma distancia: hay más demanda de seguro contra caídas.
- Cuando esa diferencia crece, alguien está pagando por protegerse aunque el índice no caiga.
- **Error típico:** Tomar el movimiento esperado como un límite. Es una estimación de una desviación típica. La proporción de resultados dentro del rango depende de cómo se distribuya el precio.

### Ejemplo con números
```
Movimiento esperado (1 desviación) = Precio × IV × √(días ÷ 365)

SPY a 680, IV 14%, vence en 1 día:
680 × 0.14 × √(1 ÷ 365) = 680 × 0.14 × 0.0523 = ±4.98
Rango pagado: 675.02 a 684.98
```

### Autoevaluación
1. Explica con tus palabras: Volatilidad implícita y movimiento esperado. — *Respuesta:* La volatilidad implícita (IV) es la volatilidad que hace falta para justificar el precio actual de una opción. Con ella se calcula el movimiento esperado: precio × IV × raíz de (días ÷ 365). Es el rango que el mercado está pagando por cubrirse hasta ese vencimiento.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Tomar el movimiento esperado como un límite. Es una estimación de una desviación típica. La proporción de resultados dentro del rango depende de cómo se distribuya el precio.
3. Ejercicio: Antes de la apertura calcula el movimiento esperado de SPY para hoy, pásalo a puntos de ES y marca los dos extremos en el gráfico. Al cierre, anota si el precio quedó dentro.

## 12. Sentimiento macro: el miedo que el VIX no enseña

**En simple:** El VIX es un promedio de 30 días y puede estar tranquilo mientras el miedo aparece en otro sitio: en el plazo corto, en las puts lejanas, en los bonos, en el crédito o en el dólar. El sentimiento macro se lee juntando varios termómetros, y las noticias mueven el precio por la sorpresa frente a lo esperado, no por el dato en sí.

### Puntos clave
- Antes de abrir: ¿hay dato hoy y a qué hora? Está en el calendario del panel.
- ¿Los termómetros coinciden con el VIX o lo contradicen?
- Si lo contradicen, baja el tamaño y exige más confirmación en el nivel. El contexto no da la entrada.
- CPI y PCE — Inflación — Más inflación de la esperada aleja las bajadas de tipos: suben los rendimientos y pesa en tecnología
- Empleo (NFP), peticiones de desempleo — Mercado laboral — Mueve la expectativa sobre la Reserva Federal
- Decisión y conferencia de la Fed (FOMC) — Tipos de interés — El comunicado mueve; la conferencia suele mover más
- PIB, ISM, ventas minoristas — Actividad — Cambia el relato de crecimiento o recesión
- Subastas de bonos del Tesoro — Demanda de deuda — Una subasta floja sube los rendimientos de golpe

### Reglas y patrones que enseña
- Si lo contradicen, baja el tamaño y exige más confirmación en el nivel. El contexto no da la entrada.
- La regla: el mercado ya descontó el consenso.
- **Error típico:** Mirar solo el VIX y concluir que no hay miedo. El VIX promedia 30 días: el miedo de esta semana se ve antes en VIX9D, en el skew y en los bonos.

### Ejemplo con números
- Rendimiento del bono a 10 años y MOVE — Tensión en los bonos — Rendimientos subiendo rápido: presión sobre el Nasdaq

### Autoevaluación
1. Explica con tus palabras: Sentimiento macro: el miedo que el VIX no enseña. — *Respuesta:* El VIX es un promedio de 30 días y puede estar tranquilo mientras el miedo aparece en otro sitio: en el plazo corto, en las puts lejanas, en los bonos, en el crédito o en el dólar. El sentimiento macro se lee juntando varios termómetros, y las noticias mueven el precio por la sorpresa frente a lo esperado, no por el dato en sí.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Mirar solo el VIX y concluir que no hay miedo. El VIX promedia 30 días: el miedo de esta semana se ve antes en VIX9D, en el skew y en los bonos.
3. Ejercicio: Durante una semana anota cada mañana VIX, VIX9D, rendimiento a 10 años y dólar. Marca los días en que no cuentan la misma historia y mira qué hizo el NQ.

## 13. Flujo de opciones y COT

**En simple:** El GEX es el mapa de lo que ya existe. El flujo es lo que se está negociando ahora. El COT es la foto semanal de quién tiene qué. Ninguno se lee solo.

### Puntos clave
- Actividad inusual — Volumen muy superior al interés abierto del strike — Posición nueva
- Sweep de opciones — Orden agresiva repartida en varias bolsas — Urgencia
- Block — Operación grande negociada en bloque — Institucional, a menudo cobertura
- Para interpretar el flujo de verdad hace falta la cinta con condiciones y el mejor bid y ask del momento, para saber quién inició.
- Sin eso, es una pista floja.
- Informe semanal de la CFTC con las posiciones por tipo de participante.
- Para índices se usa el de futuros financieros.
- Sirve para el sesgo de semanas: lo útil son el cambio semanal y los extremos.

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Seguir a ciegas un bloque enorme de puts. Muy a menudo es el seguro de una cartera comprada.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Con el índice en 27,000 y una volatilidad implícita anual de 16 %, el movimiento esperado de un día es 27,000 × 0.16 ÷ √252 ≈ 272 puntos.

### Autoevaluación
1. Explica con tus palabras: Flujo de opciones y COT. — *Respuesta:* El GEX es el mapa de lo que ya existe. El flujo es lo que se está negociando ahora. El COT es la foto semanal de quién tiene qué. Ninguno se lee solo.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Seguir a ciegas un bloque enorme de puts. Muy a menudo es el seguro de una cartera comprada.
3. Ejercicio: Elige un día con mucho flujo en un strike. ¿El precio llegó? ¿Qué hizo allí?

## 14. Flujo de opciones filtrado: prima, volumen sobre interés abierto y 0–7 DTE

**En simple:** Una tabla de flujo enseña cada operación de opciones. Para quedarse con lo relevante se filtra: prima alta, volumen mayor que el interés abierto previo (actividad elevada) y vencimiento cercano, de 0 a 7 días. Después se mira de qué lado se ejecutó: en el ask compró con prisa, en el bid vendió con prisa.

### Puntos clave
- La prima se comprueba: 453 × $26.97 × 100 = $1,221,741. Coincide con $1.22 M.
- Las dos calls de las 2:13 podrían ser patas de un spread. Hora visible, cantidad y strikes vecinos permiten agruparlas para revisar, pero sin un identificador de estrategia no queda confirmado que pertenezcan a la misma orden ni el sentido de la cartera.
- MULTI, COB y AUCT son etiquetas de la tabla. OPRA distingue, entre otros códigos, MLET (ejecución electrónica de varias patas en el libro complejo), MLAT (subasta de varias patas) y SLAN (subasta de una pata sin ISO). Consulta el mapeo del proveedor antes de equiparar sus abreviaturas con códigos OPRA.
- La etiqueta de sentimiento la pone el programa con la regla de la tabla anterior. La comparación con bid y ask es una inferencia. La etiqueta y la condición OPRA no dicen si se abrió o cerró una posición ni si forma parte de una cobertura.
- Quédate con los strikes donde se repite prima grande del mismo lado, no con una fila suelta.
- Pasa el strike a futuros (SPX ≈ ES, NDX ≈ NQ, con la diferencia del día) y márcalo como nivel.
- Espera a que el precio llegue y mira el order flow allí. El flujo de opciones dice dónde mirar; no dice cuándo entrar.
- Prima alta — Operaciones de cientos de miles de dólares o más — Prima = precio × contratos × 100. Separa el dinero grande del ruido

### Reglas y patrones que enseña
- La etiqueta de sentimiento la pone el programa con la regla de la tabla anterior. La comparación con bid y ask es una inferencia. La etiqueta y la condición OPRA no dicen si se abrió o cerró una posición ni si forma parte de una cobertura.
- Volumen > interés abierto — Strikes donde hoy se negoció más de lo que había abierto — El interés abierto se publica una vez al día. Si el volumen de hoy lo supera, esa serie negoció más contratos que los que quedaron abiertos en el dato previo. El filtro no identifica aperturas ni el cambio neto de interés abierto
- **Error típico:** Leer cada fila por separado. Una pata de un spread o la cobertura de una cartera llevan etiqueta «alcista» o «bajista» y no son una apuesta direccional.

### Ejemplo con números
- La prima se comprueba: 453 × $26.97 × 100 = $1,221,741. Coincide con $1.22 M.
- Las dos calls de las 2:13 podrían ser patas de un spread. Hora visible, cantidad y strikes vecinos permiten agruparlas para revisar, pero sin un identificador de estrategia no queda confirmado que pertenezcan a la misma orden ni el sentido de la cartera.

### Autoevaluación
1. Explica con tus palabras: Flujo de opciones filtrado: prima, volumen sobre interés abierto y 0–7 DTE. — *Respuesta:* Una tabla de flujo enseña cada operación de opciones. Para quedarse con lo relevante se filtra: prima alta, volumen mayor que el interés abierto previo (actividad elevada) y vencimiento cercano, de 0 a 7 días. Después se mira de qué lado se ejecutó: en el ask compró con prisa, en el bid vendió con prisa.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Leer cada fila por separado. Una pata de un spread o la cobertura de una cartera llevan etiqueta «alcista» o «bajista» y no son una apuesta direccional.
3. Ejercicio: Toma una tabla de flujo de hoy, aplica los tres filtros y agrupa las filas que comparten hora exacta y cantidad. ¿Cuántas parecen relacionadas y en cuántas puedes confirmar el vínculo?

## 15. Dark pools: las operaciones fuera de bolsa

**En simple:** Un dark pool es un sistema alternativo de negociación (ATS) donde pueden cruzarse órdenes de acciones y ETF sin mostrarlas antes en el libro público. La operación se publica después de ejecutarse. En SPY y QQQ, los precios donde se acumulan muchas de esas operaciones se usan como niveles, convertidos a ES y NQ.

### Puntos clave
- Localiza en SPY o QQQ el precio donde se concentran las operaciones grandes del día o de la semana.
- Conviértelo: nivel de QQQ × razón NQ/QQQ del día; nivel de SPY × razón ES/SPY.
- Trátalo como un nodo de volumen más: zona donde hubo mucho negocio. Si el precio vuelve y se queda por encima, quienes compraron allí van ganando; por debajo, van perdiendo.
- Precio, tamaño y hora de publicación — Quién compró y quién vendió: toda operación tiene las dos partes
- En qué precios se acumula mucho volumen — Si es una apuesta, una cobertura o un rebalanceo
- Si el tamaño es raro para ese ETF — La hora real: algunas operaciones se publican tarde
- Un dark pool puede cruzar operaciones de distintos tamaños sin mostrar antes la orden.
- Las ejecuciones se reportan.

### Reglas y patrones que enseña
- Trátalo como un nodo de volumen más: zona donde hubo mucho negocio. Si el precio vuelve y se queda por encima, quienes compraron allí van ganando; por debajo, van perdiendo.
- En qué precios se acumula mucho volumen — Si es una apuesta, una cobertura o un rebalanceo
- La Regla 526 de CME permite negociar en privado operaciones en bloque para productos elegibles.
- **Error típico:** Dar dirección a una operación de dark pool. No se sabe quién inició: el mismo bloque puede ser una compra, una venta o una cobertura.

### Ejemplo con números
- La Regla 526 de CME permite negociar en privado operaciones en bloque para productos elegibles.

### Autoevaluación
1. Explica con tus palabras: Dark pools: las operaciones fuera de bolsa. — *Respuesta:* Un dark pool es un sistema alternativo de negociación (ATS) donde pueden cruzarse órdenes de acciones y ETF sin mostrarlas antes en el libro público. La operación se publica después de ejecutarse. En SPY y QQQ, los precios donde se acumulan muchas de esas operaciones se usan como niveles, convertidos a ES y NQ.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Dar dirección a una operación de dark pool. No se sabe quién inició: el mismo bloque puede ser una compra, una venta o una cobertura.
3. Ejercicio: Marca en tu gráfico de NQ el nivel de QQQ con más volumen de dark pool de la semana, convertido con la razón de hoy. Anota cómo reaccionó el precio al tocarlo.

## Repaso de la unidad: ¿verdadero o falso?
- El GEX calculado con interés abierto es una estimación: no muestra la posición real de los dealers. — **Verdadero.**
- El Net GEX de un modelo de flujo intradía mide el desequilibrio de posiciones nuevas de la sesión, no el inventario total. — **Verdadero.**
- En una lectura intradía de Net GEX, la dirección del cambio suele importar más que el signo. — **Verdadero.**
- Un nodo grande de gamma puede atraer al precio, clavarlo o servir de punto de ruptura. — **Verdadero.**
- Gamma positiva significa que el mercado va a subir. — **Falso.** Significa que la cobertura amortigua. No da dirección.
- El call wall es una resistencia fija que no se mueve durante la sesión. — **Falso.** Los nodos se construyen, se desplazan y se desmontan con el flujo intradía.
- Si el Aggregate DEX es positivo, hay que comprar. — **Falso.** Es un sesgo acumulado, no un gatillo. Sin confirmación del precio puede estar siendo absorbido.
- Una barra de call GEX grande por encima del precio es alcista. — **Falso.** Solo indica dónde hay convexidad al alza. Puede ser objetivo, zona de toma de ganancias o punto de giro.
