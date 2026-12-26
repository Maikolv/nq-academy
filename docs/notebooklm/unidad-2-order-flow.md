# Piso 2 · Order flow

> Resumen de estudio de NQ Academy para repasar en audio. Sale de las lecciones públicas del curso y no las sustituye. Es material educativo: no es una recomendación de compra o venta.

**Meta de la unidad:** Ver quién ataca, quién defiende y, sobre todo, qué pasa después.

**Lecciones (15):** 1. La regla madre: acción y reacción · 2. Footprint: la vela por dentro · 3. Delta y CVD · 4. Volumen en rupturas y retesteos · 5. Imbalance apilado y subasta de la vela · 6. Absorción y agotamiento · 7. Heatmap: stack, pull y layering · 8. Icebergs y las alertas de tu bot · 9. Barridos y stop runs: qué son de verdad · 10. Ruptura fallida (SFP): leer la trampa con el delta · 11. CISD, order block y bloque de rechazo · 12. Cinco setups de iceberg y stop run · 13. Big trades y atrapados · 14. Flujo estimado sin cinta: qué dice y qué no · 15. El TICK: el pulso del mercado entero

## 1. La regla madre: acción y reacción

**En simple:** No es la acción la que decide hacia dónde va el precio. Es la reacción que viene después. Mucho volumen, un muro o un barrido no dicen nada hasta que ves qué hizo el precio con ellos.

### Puntos clave
- Liquidez mostrada: qué está esperando (heatmap, DOM).
- Volumen ejecutado: quién está agrediendo (burbujas, cinta, footprint).
- Respuesta del precio: qué eligió el mercado.
- ¿Quién es agresivo? ¿De dónde viene la iniciativa?
- ¿Hay alguien defendiendo? ¿El movimiento está siendo frenado?
- Después del ataque, ¿el precio continúa, se estanca o gira?
- El mercado no gira por señales.
- Gira cuando un lado ya no puede seguir actuando.

### Reglas y patrones que enseña
- Gira cuando un lado ya no puede seguir actuando.
- **Error típico:** Ver un volumen enorme y entrar en esa dirección. El volumen es el esfuerzo. Falta ver el resultado.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: La regla madre: acción y reacción. — *Respuesta:* No es la acción la que decide hacia dónde va el precio. Es la reacción que viene después. Mucho volumen, un muro o un barrido no dicen nada hasta que ves qué hizo el precio con ellos.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Ver un volumen enorme y entrar en esa dirección. El volumen es el esfuerzo. Falta ver el resultado.
3. Ejercicio: Para cada operación de esta semana escribe tres frases: quién agrede, quién absorbe, y en qué precio exacto estoy equivocado.

## 2. Footprint: la vela por dentro

**En simple:** El footprint abre cada vela y muestra, precio por precio, cuánto se vendió a mercado (izquierda, bid) y cuánto se compró a mercado (derecha, ask). Pasas de ver qué pasó a ver quién lo hizo.

### Puntos clave
- POC de la vela: el precio con más contratos dentro de la vela. Si vela a vela se va desplazando hacia abajo, es la primera señal bajista.
- Vela de iniciativa: delta de al menos 10% del volumen. Con 2 a 5% la vela es equilibrada y no dice nada.
- Usa velas de rango (por ejemplo 5 o 10 puntos en NQ) en lugar de velas de tiempo: tienen menos ruido.
- Iniciación: mucho volumen y el precio se aleja.
- Absorción: mucho volumen en un bloque de precios y el precio no avanza.
- Clímax: volumen extremo en el extremo del recorrido.
- Hay dos diseños de footprint: bid × ask (compra y venta por lados) y volumen + delta.
- Dicen lo mismo; elige uno y no cambies.

### Reglas y patrones que enseña
- POC de la vela: el precio con más contratos dentro de la vela. Si vela a vela se va desplazando hacia abajo, es la primera señal bajista.
- **Error típico:** Leer una vela verde con delta positivo como fuerza. Si el POC está arriba y hay absorción en el máximo, esa vela equivale a una bajista.

### Ejemplo con números
```
NIVEL BID x ASK LECTURA
27,007.00 45 x 310 compra agresiva fuerte
27,006.75 120 x 135 equilibrio
27,006.50 380 x 60 venta agresiva fuerte
```

### Autoevaluación
1. Explica con tus palabras: Footprint: la vela por dentro. — *Respuesta:* El footprint abre cada vela y muestra, precio por precio, cuánto se vendió a mercado (izquierda, bid) y cuánto se compró a mercado (derecha, ask). Pasas de ver qué pasó a ver quién lo hizo.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Leer una vela verde con delta positivo como fuerza. Si el POC está arriba y hay absorción en el máximo, esa vela equivale a una bajista.
3. Ejercicio: Marca 10 celdas con volumen mayor a tres veces el promedio del día y clasifica cada una: iniciación, absorción o clímax.

## 3. Delta y CVD

**En simple:** Delta es compras agresivas menos ventas agresivas. El CVD es la suma del delta en la sesión. Dice quién es más agresivo, no quién tiene razón. Lo que se opera es la relación entre el CVD (esfuerzo) y el precio (resultado).

### Puntos clave
- Delta % = delta ÷ volumen. Ask 11, bid 15: delta −4 sobre 26, cerca de −15%.
- Divergencia de absorción: el CVD rompe y el precio no.
- Divergencia de falta de participación: el precio rompe el extremo y el CVD no.
- En un stop run el CVD sube con la ruptura: no diverge. La pista es lo que pasa después.
- Las divergencias útiles son de muy corto plazo: pocos swings, gráfico de 1 minuto.
- Alerta V-DELTA de tu bot: avisa de un delta inusual en un precio.
- Es una pista de agresión concentrada.
- Mira si el precio avanzó después o no.

### Reglas y patrones que enseña
- En un stop run el CVD sube con la ruptura: no diverge. La pista es lo que pasa después.
- **Error típico:** Ver que el precio cae todo el día mientras el CVD sube y concluir que «tiene que subir». Suele indicar que los grandes están actuando por el lado pasivo. La divergencia es un aviso, no una entrada.

### Ejemplo con números
- Delta % = delta ÷ volumen. Ask 11, bid 15: delta −4 sobre 26, cerca de −15%.
- Las divergencias útiles son de muy corto plazo: pocos swings, gráfico de 1 minuto.

### Autoevaluación
1. Explica con tus palabras: Delta y CVD. — *Respuesta:* Delta es compras agresivas menos ventas agresivas. El CVD es la suma del delta en la sesión. Dice quién es más agresivo, no quién tiene razón. Lo que se opera es la relación entre el CVD (esfuerzo) y el precio (resultado).
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Ver que el precio cae todo el día mientras el CVD sube y concluir que «tiene que subir». Suele indicar que los grandes están actuando por el lado pasivo. La divergencia es un aviso, no una entrada.
3. Ejercicio: Superpón el CVD al precio y busca tres divergencias de 1 minuto. Anota qué pasó en los 15 minutos siguientes.

## 4. Volumen en rupturas y retesteos

**En simple:** Una ruptura sana rompe con volumen alto para esa hora y se mantiene fuera. El retesteo vuelve al nivel con menos volumen y no lo atraviesa. Si rompe con mucho volumen pero no avanza, o si el retesteo trae más volumen que la ruptura, alguien está atrapado.

### Puntos clave
- No persigue la vela de ruptura: espera el seguimiento o el retesteo.
- Mide el volumen de la ruptura contra la misma hora (RVOL), no contra la vela anterior.
- Pone el stop donde la idea queda invalidada: al otro lado del nivel y del LVN más cercano, no a una distancia fija.
- Si el retesteo trae más volumen que la ruptura, no entra.
- 1. Ruptura — RVOL alto, delta a favor, cierre fuera del nivel — Mucho volumen y cierre de vuelta dentro (mecha)
- 2. Seguimiento — Velas siguientes que siguen avanzando — Volumen alto sin avance: absorción al otro lado
- 3. Retesteo — Vuelve con menos volumen y rebota — Vuelve con más volumen que la ruptura y lo atraviesa
- Cuando una ruptura con mucho volumen falla y el precio vuelve dentro del rango, todos los que compraron la ruptura tienen el stop justo debajo.

### Reglas y patrones que enseña
- Pone el stop donde la idea queda invalidada: al otro lado del nivel y del LVN más cercano, no a una distancia fija.
- Si el retesteo trae más volumen que la ruptura, no entra.
- Cuando una ruptura con mucho volumen falla y el precio vuelve dentro del rango, todos los que compraron la ruptura tienen el stop justo debajo.
- **Error típico:** Entrar en la vela de ruptura porque «tiene mucho volumen». El volumen alto también es el de los que salen; sin seguimiento, esa vela es justo donde se forman los atrapados.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: Volumen en rupturas y retesteos. — *Respuesta:* Una ruptura sana rompe con volumen alto para esa hora y se mantiene fuera. El retesteo vuelve al nivel con menos volumen y no lo atraviesa. Si rompe con mucho volumen pero no avanza, o si el retesteo trae más volumen que la ruptura, alguien está atrapado.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Entrar en la vela de ruptura porque «tiene mucho volumen». El volumen alto también es el de los que salen; sin seguimiento, esa vela es justo donde se forman los atrapados.
3. Ejercicio: En F4 busca tres rupturas del balance inicial. Para cada una anota el volumen de la vela de ruptura, el del retesteo y si el precio siguió. Comprueba cuántas cumplieron «retesteo con menos volumen».

## 5. Imbalance apilado y subasta de la vela

**En simple:** Un imbalance es un precio donde un lado superó al otro por mucho. Se mide en diagonal. Uno solo es ruido. Tres o más seguidos marcan una zona que suele defenderse.

### Puntos clave
- Ratio de 300% a 400% (hay quien marca desde 200%). Volumen mínimo por celda.
- Ubicación: en medio del rango vale poco; en VAH, VAL o VWAP ±2 vale mucho.
- Los retesteos de un clúster funcionan mejor al inicio del impulso que al final.
- Agresión compradora llega al máximo.
- Aparecen imbalances vendedores arriba.
- Agotamiento: los dos últimos niveles pasan de 300–400 contratos a menos de 100.
- Los compradores reintentan y son absorbidos.
- Velas de iniciativa bajista con imbalances.

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Comparar bid y ask del mismo renglón. Y dibujar zonas solo con precio sin mirar si hubo órdenes ahí.

### Ejemplo con números
```
BID x ASK
27,007.00 40 x 360 ← ASK 360
27,006.75 100 x 180 ← BID 100 360 ÷ 100 = 360% → imbalance comprador
```

### Autoevaluación
1. Explica con tus palabras: Imbalance apilado y subasta de la vela. — *Respuesta:* Un imbalance es un precio donde un lado superó al otro por mucho. Se mide en diagonal. Uno solo es ruido. Tres o más seguidos marcan una zona que suele defenderse.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Comparar bid y ask del mismo renglón. Y dibujar zonas solo con precio sin mirar si hubo órdenes ahí.
3. Ejercicio: Configura el ratio en 300% con volumen mínimo. Marca los apilados de 3 o más del día y cuenta cuántos aguantaron.

## 6. Absorción y agotamiento

**En simple:** Absorción es esfuerzo sin recompensa: golpean un bloque de precios con todo y no cede. Agotamiento es lo contrario: el precio sigue avanzando pero cada vez con menos fuerza detrás.

### Puntos clave
- La absorción puede terminar en reversión (el atacante falla) o en continuación (el defensor solo retrasó el movimiento; hace de estación de recarga dentro de una tendencia).
- Regla: no se opera al ver absorción. Se opera la reacción. Tres gatillos: reclaim (el precio recupera el nivel), ruptura de estructura menor, o retesteo débil.
- Sitting on the bid: ventas a mercado fuertes y el precio no baja. Un comprador lo está recibiendo todo. Sitting on the offer: lo mismo, arriba.
- Agotamiento: «no sube porque los compradores sean fuertes, sino porque los vendedores desaparecieron». Normalmente es continuación en tramo delgado o fin de tendencia.
- Absorción.
- Aparece agresión del lado contrario.
- Retesteo con volumen débil → entrada. Stop justo más allá de la absorción. Objetivo antes de la siguiente liquidez pasiva.
- Una absorción de continuación tras la apertura puede durar 10 a 20 minutos; una de reversión, 1 a 5.

### Reglas y patrones que enseña
- Regla: no se opera al ver absorción. Se opera la reacción. Tres gatillos: reclaim (el precio recupera el nivel), ruptura de estructura menor, o retesteo débil.
- Retesteo con volumen débil → entrada. Stop justo más allá de la absorción. Objetivo antes de la siguiente liquidez pasiva.
- **Error típico:** Llamar absorción a un delta enorme en un solo precio. La absorción ocupa un bloque de precios. Y usar el indicador de absorción de la plataforma como señal de entrada.

### Ejemplo con números
```
ABSORCIÓN (en un bloque de precios) AGOTAMIENTO (a lo largo de varias velas)
27,112.00 180 x 620 no rompe Vela 1 delta +820 vol 2,400
27,111.75 210 x 540 Vela 3 delta +410 vol 1,500
→ alguien vende pasivo 1,000+ Vela 5 delta +40 vol 700
```

### Autoevaluación
1. Explica con tus palabras: Absorción y agotamiento. — *Respuesta:* Absorción es esfuerzo sin recompensa: golpean un bloque de precios con todo y no cede. Agotamiento es lo contrario: el precio sigue avanzando pero cada vez con menos fuerza detrás.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Llamar absorción a un delta enorme en un solo precio. La absorción ocupa un bloque de precios. Y usar el indicador de absorción de la plataforma como señal de entrada.
3. Ejercicio: Busca un nivel testeado varias veces con volumen creciente y rango cada vez menor. ¿Cómo terminó?

## 7. Heatmap: stack, pull y layering

**En simple:** El heatmap muestra las órdenes límite que esperan, a lo largo del tiempo. Color brillante es mucha liquidez; oscuro es vacío. Lo que se lee no es la foto sino el cambio: si la liquidez crece, se va o aguanta.

### Puntos clave
- Stacking — Se añade liquidez al nivel — Voluntad de defender. O ilusión, si luego se quita.
- Pulling — La liquidez se retira antes del contacto — Protección o cambio de intención. No todo pull es spoofing.
- Absorción — Golpean el muro y aguanta — Lo único que confirma el nivel.
- Layering estático — Órdenes grandes fijas en un precio — Puede ser real. Se sabe cuando lo prueban.
- Layering dinámico — El muro se mueve con el precio y nunca se ejecuta — Presión psicológica. No vale como nivel.
- Escalera — Una oferta baja paso a paso y se retira al llegar el precio — Un algoritmo guía el precio hacia sus compras.
- Flipping — Desaparece el bid fuerte y aparece ask en el mismo nivel — El defensor fue vencido; el otro lado tomó el control.
- Muros de corto y de largo plazo.

### Reglas y patrones que enseña
- Layering estático — Órdenes grandes fijas en un precio — Puede ser real. Se sabe cuando lo prueban.
- Layering dinámico — El muro se mueve con el precio y nunca se ejecuta — Presión psicológica. No vale como nivel.
- Los de largo plazo están en niveles estructurales y absorben de forma consistente; si se rompen, dejan atrapado al defensor y el movimiento continúa con fuerza.
- **Error típico:** Asumir que un muro grande aguantará. La pregunta correcta: ¿lo están golpeando?, ¿aguanta?, ¿o lo ponen y lo quitan?

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: Heatmap: stack, pull y layering. — *Respuesta:* El heatmap muestra las órdenes límite que esperan, a lo largo del tiempo. Color brillante es mucha liquidez; oscuro es vacío. Lo que se lee no es la foto sino el cambio: si la liquidez crece, se va o aguanta.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Asumir que un muro grande aguantará. La pregunta correcta: ¿lo están golpeando?, ¿aguanta?, ¿o lo ponen y lo quitan?
3. Ejercicio: Observa 30 minutos. Identifica tres muros y clasifica cada uno con la tabla.

## 8. Icebergs y las alertas de tu bot

**En simple:** Un iceberg es una orden grande que solo enseña la punta y se repone cada vez que se ejecuta. Es una orden real que quiere ejecutarse sin espantar a nadie. Lo delata un nivel que «tenía» 20 contratos y ya ejecutó cientos.

### Puntos clave
- Nativo: una sola orden cuya cantidad se actualiza; lo gestiona la bolsa. Sintético: muchas órdenes distintas que arma el participante; nunca hay certeza total.
- En el footprint: nivel que no se rompe, POC de la vela ahí, delta enorme sin avance.
- Conducta típica: toca, retrocede, vuelve, rebota varias veces. Una sola vez no confirma un iceberg: tiene que repetirse.
- Puede ser una entrada nueva, una toma de ganancias o un rebalanceo. No sabes cuál.
- Se notan más en Asia y Londres, donde un bloque así es raro. En Nueva York el umbral tiene que ser mucho más alto.
- Side ASK: la orden oculta vende en 27,052.
- Tranche 10: enseña 10 cada vez.
- Volume 59, Passive 57: ya recibió 59 contratos, casi todos de forma pasiva.

### Reglas y patrones que enseña
- Nativo: una sola orden cuya cantidad se actualiza; lo gestiona la bolsa. Sintético: muchas órdenes distintas que arma el participante; nunca hay certeza total.
- Si lo golpean y no pasa → setup Titanic.
- **Error típico:** Creer que todo iceberg aguanta. Muchos terminan cediendo, y cuando ceden el movimiento va en contra de quien lo puso.

### Ejemplo con números
```
TTW HIDDEN ORDER · NQZ6.CME · Side: ASK
Tranche Size: 10 Volume: 59 Active: 2 Passive: 57 Price: 27,052
```

### Autoevaluación
1. Explica con tus palabras: Icebergs y las alertas de tu bot. — *Respuesta:* Un iceberg es una orden grande que solo enseña la punta y se repone cada vez que se ejecuta. Es una orden real que quiere ejecutarse sin espantar a nadie. Lo delata un nivel que «tenía» 20 contratos y ya ejecutó cientos.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Creer que todo iceberg aguanta. Muchos terminan cediendo, y cuando ceden el movimiento va en contra de quien lo puso.
3. Ejercicio: Durante la primera hora anota cada alerta de tu bot: precio, lado, y qué hizo el precio en los 10 minutos siguientes.

## 9. Barridos y stop runs: qué son de verdad

**En simple:** Un stop run es una cadena de stops que se disparan y barren el libro en milisegundos. No lo ejecuta un villano que te busca: los stops son órdenes a mercado, y al activarse en cadena se comen los límites del otro lado.

### Puntos clave
- Movimiento muy rápido más allá de un extremo.
- Agresión de un solo lado: columna llena de un lado, ceros en el otro.
- Delta muy alto (más de 25% del volumen; a menudo sobre 50%).
- Después el libro queda fino y el precio suele volver a rellenar esa zona.
- «Barren los stops»: al revés. Los stops barren; lo barrido son los límites contrarios.
- Encima de un máximo hay stops de compra y límites de venta. Cada nivel tiene los dos lados.
- Nadie sabe cuántos stops hay. Solo se deduce.
- Tras el barrido no siempre hay giro. A veces se reabsorbe y el precio sigue.

### Reglas y patrones que enseña
- «Barren los stops»: al revés. Los stops barren; lo barrido son los límites contrarios.
- Encima de un máximo hay stops de compra y límites de venta. Cada nivel tiene los dos lados.
- Nadie sabe cuántos stops hay. Solo se deduce.
- Tras el barrido no siempre hay giro. A veces se reabsorbe y el precio sigue.
- Stop — Detrás del sweep — Más allá del extremo del sweep
- **Error típico:** Entrar en la misma vela del sweep, o ir en contra de inmediato. El sweep no es la señal; la señal es la reacción.

### Ejemplo con números
- Delta muy alto (más de 25% del volumen; a menudo sobre 50%).

### Autoevaluación
1. Explica con tus palabras: Barridos y stop runs: qué son de verdad. — *Respuesta:* Un stop run es una cadena de stops que se disparan y barren el libro en milisegundos. No lo ejecuta un villano que te busca: los stops son órdenes a mercado, y al activarse en cadena se comen los límites del otro lado.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Entrar en la misma vela del sweep, o ir en contra de inmediato. El sweep no es la señal; la señal es la reacción.
3. Ejercicio: Marca tres rupturas de máximos o mínimos de la semana. Para cada una anota el delta % de la vela: ¿stop run o subasta fallida?

## 10. Ruptura fallida (SFP): leer la trampa con el delta

**En simple:** Un SFP (swing failure pattern) es romper un máximo o un mínimo importante y cerrar de vuelta dentro. Quien entró en la ruptura queda atrapado y su salida empuja en contra. El delta dice si de verdad hubo gente atrapada: agresión fuerte en la ruptura y ningún avance.

### Puntos clave
- El precio llega a un extremo que otros ven: máximo del día anterior, extremos iguales, borde de balance.
- Lo cruza con mucho más volumen que las velas previas, concentrado en la punta.
- Arriba: delta muy positivo y no avanza. Abajo: delta muy negativo y no avanza.
- Cierra dentro, y el delta cambia de signo mientras recupera los niveles pequeños que perdió.
- ¿Quién ataca sin avanzar? — El que rompió — El que va en contra
- ¿Se perdió la estructura? — Sí — No
- Falta una y no es trampa: puede ser una pausa antes de seguir.
- En marcos cortos el patrón pesa menos y manda la tendencia mayor.

### Reglas y patrones que enseña
- En marcos cortos el patrón pesa menos y manda la tendencia mayor.
- Cuando ese lado cierra, el CVD se deshace en sentido contrario.
- Si el precio se frena arriba en rango, conserva su último mínimo y entra venta agresiva que no lo hunde, los atrapados son los vendidos y su recompra es gasolina para seguir.
- **Error típico:** Entrar en contra con la primera mecha. La mecha no prueba nada hasta que la vela cierra dentro y la agresión cambia de bando.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: Ruptura fallida (SFP): leer la trampa con el delta. — *Respuesta:* Un SFP (swing failure pattern) es romper un máximo o un mínimo importante y cerrar de vuelta dentro. Quien entró en la ruptura queda atrapado y su salida empuja en contra. El delta dice si de verdad hubo gente atrapada: agresión fuerte en la ruptura y ningún avance.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Entrar en contra con la primera mecha. La mecha no prueba nada hasta que la vela cierra dentro y la agresión cambia de bando.
3. Ejercicio: Busca tres rupturas de máximo o mínimo previo. En cada una anota delta de la vela, si avanzó y dónde cerró. Decide si fue SFP o ruptura válida antes de mirar lo que vino después.

## 11. CISD, order block y bloque de rechazo

**En simple:** Son tres nombres para el sitio donde cambió el control. CISD es el precio de apertura de la última vela contraria cuando el mercado la supera con un cierre. Order block es esa misma zona si el precio se aleja y vuelve más tarde. Bloque de rechazo es la mecha que barrió un extremo.

### Puntos clave
- CISD · cambio en el estado de entrega — Una vela alcista cierra por encima de la mecha de la última bajista. El nivel es la apertura de esa bajista — La vela bajista había barrido un mínimo o tocado una zona mayor; en 1 h, 4 h o diario
- Order block — La misma zona, pero el precio primero se va y después regresa — Si dejó un FVG al salir
- Bloque de rechazo — La mecha que barrió liquidez y rechazó un nivel; se vigila su mitad — A favor del destino del día y con un CISD en el marco menor
- En el caso bajista todo se da la vuelta.
- Hay autores que piden solo superar la apertura y no la mecha: elige una definición, escríbela y no la cambies a mitad de una prueba.
- Antes de llegar al nivel, el precio gira un poco antes y deja un pequeño extremo.
- Quien entró temprano pone ahí su stop.
- Si después se barre ese extremo y se toca el nivel, los apuntes esperan una reacción más limpia.

### Reglas y patrones que enseña
- Quien entró temprano pone ahí su stop.
- Si después se barre ese extremo y se toca el nivel, los apuntes esperan una reacción más limpia.
- Nadie tiene que haberlo «fabricado»: basta con que los stops estén en el mismo sitio.
- Si el cierre supera la vela con delta pobre, es un dibujo sin participantes detrás.
- **Error típico:** Marcar un order block en cada vela contraria. Si el gráfico está lleno de zonas, siempre habrá una que «funcionó» y no habrás aprendido nada.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: CISD, order block y bloque de rechazo. — *Respuesta:* Son tres nombres para el sitio donde cambió el control. CISD es el precio de apertura de la última vela contraria cuando el mercado la supera con un cierre. Order block es esa misma zona si el precio se aleja y vuelve más tarde. Bloque de rechazo es la mecha que barrió un extremo.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Marcar un order block en cada vela contraria. Si el gráfico está lleno de zonas, siempre habrá una que «funcionó» y no habrás aprendido nada.
3. Ejercicio: En 15 minutos marca solo los CISD que nacieron de un barrido. Anota si el precio volvió a la apertura de la vela, si reaccionó y qué enseñaba el delta.

## 12. Cinco setups de iceberg y stop run

**En simple:** Con dos preguntas se cubren cinco setups. ¿Hubo stop run? ¿El iceberg (si lo hay) aguanta o se rompe? Lo que el precio hace después decide si operas a favor o en contra.

### Puntos clave
- Titanic — Impacto → absorción → rechazo → retesteo con agresión nueva a favor del iceberg — Más allá de la zona del iceberg o de la estructura del retesteo — El precio cruza el iceberg y acepta
- Breaking Ice — Rompe → vuelve a la zona → la zona ya no aguanta — Más allá de la zona del iceberg fallido — El nivel vuelve a defenderse
- Double Whammy — Stop run grande + iceberg contrario sostenido + sin continuación — Más allá del extremo del barrido — El iceberg cede
- Dumb & Dumber — El barrido falla y aparecen órdenes a mercado contrarias — Más allá del origen del stop run — El precio vuelve ahí y construye aceptación
- Stop & Hold — Aguanta más allá del nivel → retesteo → vuelven las burbujas a favor — Justo dentro de la zona del stop run — Reentra del todo, o aparece absorción en contra
- Por qué funciona Breaking Ice: cuando la defensa falla, quien la puso queda atrapado y tiene que salir.
- Sus salidas forzadas empujan el precio.
- El nivel que absorbía pasa a acelerar.

### Reglas y patrones que enseña
- Double Whammy — Stop run grande + iceberg contrario sostenido + sin continuación — Más allá del extremo del barrido — El iceberg cede
- Dumb & Dumber — El barrido falla y aparecen órdenes a mercado contrarias — Más allá del origen del stop run — El precio vuelve ahí y construye aceptación
- Stop & Hold — Aguanta más allá del nivel → retesteo → vuelven las burbujas a favor — Justo dentro de la zona del stop run — Reentra del todo, o aparece absorción en contra
- Por qué funciona Breaking Ice: cuando la defensa falla, quien la puso queda atrapado y tiene que salir.
- Objetivos, siempre por liquidez: zona de liquidez opuesta, pivote previo, VWAP, punto medio de la sesión.
- **Error típico:** «Hubo un stop run, así que opero en contra.» No se opera porque hubo un stop run. Se opera porque el stop run falló, o porque fue aceptado.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: Cinco setups de iceberg y stop run. — *Respuesta:* Con dos preguntas se cubren cinco setups. ¿Hubo stop run? ¿El iceberg (si lo hay) aguanta o se rompe? Lo que el precio hace después decide si operas a favor o en contra.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* «Hubo un stop run, así que opero en contra.» No se opera porque hubo un stop run. Se opera porque el stop run falló, o porque fue aceptado.
3. Ejercicio: En repetición de mercado, busca un ejemplo de cada uno de los cinco. Guarda la captura con tu etiqueta.

## 13. Big trades y atrapados

**En simple:** Una operación grande solo importa por lo que pasa después. Si compran mucho y el precio no sube, esos compradores quedaron atrapados; cuando salgan, sus ventas empujarán el precio contra ellos.

### Puntos clave
- ¿Quién es el agresivo?
- ¿Esa agresión movió el precio? Si no, está atrapada.
- ¿Dónde ocurrió? La ubicación pesa más que el tamaño: máximos, mínimos, VWAP, POC.
- Ruptura verdadera: burbujas grandes repetidas a favor y el precio sigue. Una vela con un volumen muy superior a las anteriores y que avanza es continuación.
- Market volume stop: pico de volumen a mercado justo después de romper un nivel, y el precio se frena. Arriba de una onda: compradores agotados. Con un iceberg en contra, la trampa queda confirmada.
- Retesteo de liquidez: el precio vuelve a una zona donde antes hubo icebergs y absorción. Los grandes no terminaron de llenar su orden y «vuelven al almacén». Se entra si la zona vuelve a defenderse: agresión contraria que no rompe, recargas, liquidez que se queda.
- Un muro consumido deja vendedores atrapados. Cuando el precio vuelve a ese muro, muchos cierran comprando: por eso la resistencia rota hace de soporte.

### Reglas y patrones que enseña
- ¿Esa agresión movió el precio? Si no, está atrapada.
- Market volume stop: pico de volumen a mercado justo después de romper un nivel, y el precio se frena. Arriba de una onda: compradores agotados. Con un iceberg en contra, la trampa queda confirmada.
- Retesteo de liquidez: el precio vuelve a una zona donde antes hubo icebergs y absorción. Los grandes no terminaron de llenar su orden y «vuelven al almacén». Se entra si la zona vuelve a defenderse: agresión contraria que no rompe, recargas, liquidez que se queda.
- Un muro consumido deja vendedores atrapados. Cuando el precio vuelve a ese muro, muchos cierran comprando: por eso la resistencia rota hace de soporte.
- **Error típico:** Creer que entrar a mitad de un movimiento siempre es malo. En tendencia, los que operan cientos de contratos entran ahí. Lo malo es entrar sin saber dónde estás equivocado.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): Una vela con 600 contratos comprados a mercado y 400 vendidos a mercado tiene delta 600 − 400 = +200. Si la siguiente tiene delta −350, el CVD pasa de +200 a −150.

### Autoevaluación
1. Explica con tus palabras: Big trades y atrapados. — *Respuesta:* Una operación grande solo importa por lo que pasa después. Si compran mucho y el precio no sube, esos compradores quedaron atrapados; cuando salgan, sus ventas empujarán el precio contra ellos.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Creer que entrar a mitad de un movimiento siempre es malo. En tendencia, los que operan cientos de contratos entran ahí. Lo malo es entrar sin saber dónde estás equivocado.
3. Ejercicio: Filtra los big trades al tamaño que deje ver 10 a 20 por sesión. Marca cuáles movieron el precio y cuáles no.

## 14. Flujo estimado sin cinta: qué dice y qué no

**En simple:** Sin cinta no se sabe quién fue el agresor. Con velas de un minuto solo se puede estimar: se reparte el volumen de cada vela según dónde cierra dentro de su rango. Sirve para ver la forma de la sesión y estudiar; no sustituye a un footprint ni a un delta reales.

### Puntos clave
- El perfil de volumen: el volumen por precio casi no depende del lado. El POC y el área de valor estimados quedan cerca de los reales.
- La forma del día: en qué tramos hubo presión sostenida y en cuáles el precio avanzó sin ella.
- Discrepancias gruesas: media hora que sube con delta estimado negativo merece mirarse en un gráfico con datos reales.
- Absorción: mucho volumen agresivo que no mueve el precio produce una vela pequeña que cierra al centro. La estimación la lee como neutra, justo al revés de lo que importa.
- Imbalances diagonales exactos, icebergs y stop runs: necesitan cada operación y el libro.
- Nada en vivo: son sesiones cerradas.
- A — 100 – 110 — 110 — 100 % — +1,000
- B — 100 – 110 — 105 — 50 % — 0

### Reglas y patrones que enseña
- Imbalances diagonales exactos, icebergs y stop runs: necesitan cada operación y el libro.
- La terminal usa la regla más simple: parte compradora = (cierre − mínimo) / (máximo − mínimo).
- Es pariente de la regla del tick y de la clasificación de volumen en bloque (BVC) de Easley, López de Prado y O'Hara, que también asignan lado sin ver cada operación.
- **Error típico:** Tomar el delta estimado por delta real y buscar en él absorciones o divergencias finas. La estimación sale del propio precio: casi siempre le da la razón, y falla justo en los casos en que el flujo real lo contradice.

### Ejemplo con números
- A — 100 – 110 — 110 — 100 % — +1,000
- B — 100 – 110 — 105 — 50 % — 0

### Autoevaluación
1. Explica con tus palabras: Flujo estimado sin cinta: qué dice y qué no. — *Respuesta:* Sin cinta no se sabe quién fue el agresor. Con velas de un minuto solo se puede estimar: se reparte el volumen de cada vela según dónde cierra dentro de su rango. Sirve para ver la forma de la sesión y estudiar; no sustituye a un footprint ni a un delta reales.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Tomar el delta estimado por delta real y buscar en él absorciones o divergencias finas. La estimación sale del propio precio: casi siempre le da la razón, y falla justo en los casos en que el flujo real lo contradice.
3. Ejercicio: Elige en F4 una sesión que también tengas en tu plataforma. Compara el POC y el área de valor estimados con los reales, y luego el delta de un tramo de 30 minutos. Anota en cuál de los dos se parece más y por qué.

## 15. El TICK: el pulso del mercado entero

**En simple:** «Tick» significa tres cosas distintas. Es el paso mínimo del precio, es un tipo de gráfico, y es un indicador que cuenta cuántas acciones están subiendo menos cuántas están bajando en este instante. Este último es el pulso de todo el mercado.

### Puntos clave
- Filtro de contexto. Si el TICK lleva toda la mañana sobre cero, no busques cortos de reversión: es desbalance. Si cruza cero una y otra vez, es balance.
- Extremo en un borde. Pico extremo de TICK justo cuando el NQ llega al VAH o a VWAP +2, con absorción en el footprint: tres cosas dicen lo mismo. Es un rechazo en el borde de mejor calidad.
- Divergencia. El NQ hace un máximo nuevo y el pico de TICK es menor que el anterior: menos acciones acompañan. Es un aviso, igual que la divergencia de CVD.
- Tick de precio — Paso mínimo: 0.25 puntos en NQ ($5) y en MNQ ($0.50) — Medir stops, colchones y deslizamiento
- Gráfico de ticks — Cada vela se cierra tras un número fijo de operaciones (por ejemplo 2,000), no tras un tiempo fijo — Velas rápidas cuando hay actividad y lentas cuando no: menos ruido en horas muertas
- Índice TICK — Acciones que acaban de negociar al alza menos las que acaban de negociar a la baja — Ver si el movimiento del futuro lo acompaña el mercado entero
- Entre −400 y +400 — Ruido. Nadie manda.
- Sostenido sobre 0, con retrocesos que no bajan de 0 — Compra amplia y persistente: día de tendencia alcista

### Reglas y patrones que enseña
- Filtro de contexto. Si el TICK lleva toda la mañana sobre cero, no busques cortos de reversión: es desbalance. Si cruza cero una y otra vez, es balance.
- Extremo en un borde. Pico extremo de TICK justo cuando el NQ llega al VAH o a VWAP +2, con absorción en el footprint: tres cosas dicen lo mismo. Es un rechazo en el borde de mejor calidad.
- Tick de precio — Paso mínimo: 0.25 puntos en NQ ($5) y en MNQ ($0.50) — Medir stops, colchones y deslizamiento
- Gráfico de ticks — Cada vela se cierra tras un número fijo de operaciones (por ejemplo 2,000), no tras un tiempo fijo — Velas rápidas cuando hay actividad y lentas cuando no: menos ruido en horas muertas
- **Error típico:** Vender cada pico de +1,000. En un día de tendencia los extremos se repiten y el precio sigue. Primero el contexto, después el extremo.

### Ejemplo con números
- Tick de precio — Paso mínimo: 0.25 puntos en NQ ($5) y en MNQ ($0.50) — Medir stops, colchones y deslizamiento
- Gráfico de ticks — Cada vela se cierra tras un número fijo de operaciones (por ejemplo 2,000), no tras un tiempo fijo — Velas rápidas cuando hay actividad y lentas cuando no: menos ruido en horas muertas

### Autoevaluación
1. Explica con tus palabras: El TICK: el pulso del mercado entero. — *Respuesta:* «Tick» significa tres cosas distintas. Es el paso mínimo del precio, es un tipo de gráfico, y es un indicador que cuenta cuántas acciones están subiendo menos cuántas están bajando en este instante. Este último es el pulso de todo el mercado.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Vender cada pico de +1,000. En un día de tendencia los extremos se repiten y el precio sigue. Primero el contexto, después el extremo.
3. Ejercicio: Pon el TICK en 1 minuto junto al NQ durante tres sesiones. Marca cada pico extremo y anota: ¿era día de rango o de tendencia?, ¿qué hizo el precio en los 10 minutos siguientes?

## Repaso de la unidad: ¿verdadero o falso?
- El CVD indica qué lado es más agresivo, no qué lado tiene razón. — **Verdadero.**
- No es la acción la que decide la dirección, sino la reacción que viene después. — **Verdadero.**
- La absorción puede terminar en reversión o en continuación; por eso se opera la reacción. — **Verdadero.**
- Un stop run no es una señal de giro: es la forma en que el mercado encuentra liquidez. — **Verdadero.**
- Mucho volumen en la columna ASK significa que el precio va a subir. — **Falso.** Significa que alguien pagó el ask. Si el precio no sube, hay un vendedor pasivo más grande.
- Un muro grande en el heatmap es soporte o resistencia fiable por su tamaño. — **Falso.** Los muros se retiran. Vale por lo que aguanta cuando lo golpean.
- Toda retirada de liquidez (pull) es spoofing. — **Falso.** Puede ser gestión de riesgo o un cambio de intención legítimo.
- Al ver absorción hay que entrar de inmediato para conseguir el mejor precio. — **Falso.** Se opera la reacción: recuperación del nivel, ruptura de estructura o retesteo.
