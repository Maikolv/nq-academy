# Piso 0 · Fundamentos

> Resumen de estudio de NQ Academy para repasar en audio. Sale de las lecciones públicas del curso y no las sustituye. Es material educativo: no es una recomendación de compra o venta.

**Meta de la unidad:** Saber qué es un futuro, cuánto vale cada movimiento y cómo se encuentra una orden con otra.

**Lecciones (6):** 1. Qué es un futuro y por qué no un CFD · 2. El contrato NQ y el micro MNQ · 3. Órdenes agresivas y pasivas · 4. Qué datos ves: nivel 1, nivel 2 y por orden · 5. ES contra NQ: por qué el NQ corre más · 6. El mapa: cuatro filtros en orden

## 1. Qué es un futuro y por qué no un CFD

**En simple:** Un futuro es un contrato estándar que se negocia en una bolsa real (CME). Todos ven el mismo precio y el mismo volumen. Un CFD es un trato con tu bróker: el precio y el volumen los pone él.

### Puntos clave
- Dónde se negocia — Bolsa regulada, libro central — Contra tu bróker
- Volumen — Real y único — El del bróker, o sintético
- Tus stops — Llegan al mercado — La mayoría no sale del bróker
- Vencimiento — Trimestral — No tiene
- Piensa en un mercado de frutas con una sola pizarra de precios a la vista de todos: eso es el futuro.
- El CFD es comprarle la fruta a un revendedor que mira esa pizarra y te da su propio precio.
- Si operas CFD, lee el futuro igualmente: el CFD copia su precio.
- El volumen, el delta y la liquidez solo existen en el futuro.

### Reglas y patrones que enseña
- Tus stops — Llegan al mercado — La mayoría no sale del bróker
- Si operas CFD, lee el futuro igualmente: el CFD copia su precio.
- **Error típico:** Creer que el volumen de tu gráfico de CFD o el «tick volume» de TradingView es el volumen real. Es una aproximación: el POC y el área de valor salen desplazados.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): El NQ vale $20 por punto y el MNQ $2. Si el precio sube de 27,000 a 27,010 (10 puntos, 40 ticks de 0.25), 1 NQ gana $200 y 1 MNQ gana $20.

### Autoevaluación
1. Explica con tus palabras: Qué es un futuro y por qué no un CFD. — *Respuesta:* Un futuro es un contrato estándar que se negocia en una bolsa real (CME). Todos ven el mismo precio y el mismo volumen. Un CFD es un trato con tu bróker: el precio y el volumen los pone él.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Creer que el volumen de tu gráfico de CFD o el «tick volume» de TradingView es el volumen real. Es una aproximación: el POC y el área de valor salen desplazados.
3. Ejercicio: Abre NQ y NAS100 lado a lado en el mismo minuto. Anota la diferencia de precio y de spread durante una noticia.

## 2. El contrato NQ y el micro MNQ

**En simple:** NQ es el futuro del Nasdaq-100: cada punto vale $20. MNQ es idéntico pero diez veces más pequeño: $2 por punto. Los dos se mueven los mismos puntos. Se empieza en simulador y luego en MNQ.

### Puntos clave
- Asia y Londres: poco volumen. Un bloque de 200 contratos ahí es una anomalía que se nota.
- Nueva York (RTH, 09:30–16:00 ET): el volumen que importa. 2,000 contratos se consumen en milisegundos.
- La apertura trae barridos. El mediodía es lento. Los últimos 10 minutos concentran el mayor volumen del día: cierran los algoritmos intradía y entran fondos.
- Valor por punto — $20 — $2
- Tick (0.25 puntos) — $5 — $0.50
- Movimiento de 50 puntos — $1,000 — $100
- NQZ6 en las alertas de tu bot = NQ, diciembre (Z), 2026 (6).
- Una semana antes del vencimiento el volumen se muda al contrato siguiente (rollover).

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Pensar que el MNQ «se mueve menos». Se mueve igual; lo que cambia es cuánto vale cada punto.

### Ejemplo con números
- Asia y Londres: poco volumen. Un bloque de 200 contratos ahí es una anomalía que se nota.
- Nueva York (RTH, 09:30–16:00 ET): el volumen que importa. 2,000 contratos se consumen en milisegundos.

### Autoevaluación
1. Explica con tus palabras: El contrato NQ y el micro MNQ. — *Respuesta:* NQ es el futuro del Nasdaq-100: cada punto vale $20. MNQ es idéntico pero diez veces más pequeño: $2 por punto. Los dos se mueven los mismos puntos. Se empieza en simulador y luego en MNQ.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Pensar que el MNQ «se mueve menos». Se mueve igual; lo que cambia es cuánto vale cada punto.
3. Ejercicio: Calcula a mano cuánto ganas o pierdes con 3 MNQ si el precio se mueve 17.5 puntos. Luego compruébalo con el examen del piso.

## 3. Órdenes agresivas y pasivas

**En simple:** La orden pasiva (límite) espera en el libro y ofrece liquidez. La orden agresiva (a mercado) llega y la consume. Toda operación es un agresivo contra un pasivo. Siempre hay un comprador por cada vendedor.

### Puntos clave
- El precio no sube porque «haya más compradores». Sube porque los compradores aceptan pagar peores precios para entrar ya.
- Un stop es una orden a mercado dormida. No está en el libro; solo lo ve el bróker. Al dispararse, compra en el ask o vende en el bid: es agresivo.
- Acción contra intención. Pagar el spread a mercado (paying up / down) es acción: dinero comprometido. Acercar una orden límite al precio (bidding up / offering down) es solo intención: todavía no hay operación.
- Grifo y esponja: los agresivos son el grifo, los pasivos la esponja.
- El precio sube cuando el grifo comprador empapa toda la esponja vendedora de un nivel.
- Cuando el grifo se seca, el precio gira.

### Reglas y patrones que enseña
- Un stop es una orden a mercado dormida. No está en el libro; solo lo ve el bróker. Al dispararse, compra en el ask o vende en el bid: es agresivo.
- El precio sube cuando el grifo comprador empapa toda la esponja vendedora de un nivel.
- Cuando el grifo se seca, el precio gira.
- **Error típico:** Decir «las instituciones compran y el minorista vende». 50,000 contratos negociados son 50,000 compras y 50,000 ventas. Lo que cambia es quién fue el agresivo.

### Ejemplo con números
```
VENDEDORES PASIVOS (ask)
27,007.25 ████████ 42
27,007.00 █████ 25 ← mejor ask: aquí COMPRA quien entra a mercado
───────────── precio ─────────────
27,006.75 ██████ 31 ← mejor bid: aquí VENDE quien entra a mercado
27,006.50 █████████ 47
 COMPRADORES PASIVOS (bid)
```

### Autoevaluación
1. Explica con tus palabras: Órdenes agresivas y pasivas. — *Respuesta:* La orden pasiva (límite) espera en el libro y ofrece liquidez. La orden agresiva (a mercado) llega y la consume. Toda operación es un agresivo contra un pasivo. Siempre hay un comprador por cada vendedor.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Decir «las instituciones compran y el minorista vende». 50,000 contratos negociados son 50,000 compras y 50,000 ventas. Lo que cambia es quién fue el agresivo.
3. Ejercicio: Mira el DOM cinco minutos y cuenta cuántas veces una orden grande desaparece antes de ser tocada.

## 4. Qué datos ves: nivel 1, nivel 2 y por orden

**En simple:** No todos ven lo mismo. Con nivel 1 ves el resultado. Con nivel 2 ves cuántos contratos esperan en cada precio. Con datos por orden (MBO) ves cada orden entrar, cancelarse y reponerse.

### Puntos clave
- DOM: foto del libro en este instante. Sin historia.
- Time & Sales (la cinta): quién agrede y con cuánto. No muestra lo que espera.
- Heatmap: el DOM dibujado en el tiempo, con burbujas de lo ejecutado. Da contexto.
- Footprint: lo ejecutado, ordenado por precio dentro de cada vela.
- Nivel 1 — Último precio, mejor bid y ask, volumen — El libro
- Nivel 2 (market by price) — Total de contratos por nivel, unos 10 niveles — Si 100 contratos son una orden o cien
- Nivel 3 (market by order) — Cada orden, su lugar en la cola, altas, bajas y recargas — La intención completa: sigue habiendo liquidez oculta
- En CME lo normal es FIFO: la orden que llegó primero al precio se ejecuta primero.

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Entrar porque «se ve mucha liquidez». La liquidez mostrada se puede cancelar. Lo único que no se puede falsear es la reacción después de que la atacan.

### Ejemplo con números
- Nivel 2 (market by price) — Total de contratos por nivel, unos 10 niveles — Si 100 contratos son una orden o cien
- El dato por orden cuesta alrededor de $100 al mes.

### Autoevaluación
1. Explica con tus palabras: Qué datos ves: nivel 1, nivel 2 y por orden. — *Respuesta:* No todos ven lo mismo. Con nivel 1 ves el resultado. Con nivel 2 ves cuántos contratos esperan en cada precio. Con datos por orden (MBO) ves cada orden entrar, cancelarse y reponerse.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Entrar porque «se ve mucha liquidez». La liquidez mostrada se puede cancelar. Lo único que no se puede falsear es la reacción después de que la atacan.
3. Ejercicio: Identifica en tu plataforma qué nivel de datos tienes contratado y anótalo en tu plan.

## 5. ES contra NQ: por qué el NQ corre más

**En simple:** El ES tiene muchos contratos esperando en cada precio. El NQ tiene menos, así que la misma orden lo empuja más lejos. Más recorrido, más mechas y más riesgo por contrato.

### Puntos clave
- En el heatmap, el ES muestra capas parejas y estables. En el NQ son delgadas y se cancelan rápido.
- El NQ barre máximos y mínimos con mechas profundas y luego revierte, o rompe de verdad si hay impulso.
- El tick del NQ vale menos que el del ES, pero recorre muchos más puntos. Con el mismo número de contratos arriesgas más.
- ES y NQ están muy correlacionados. Tener los dos a la vez no diversifica: duplica la misma apuesta.
- Consecuencia: en NQ el stop necesita más aire, el tamaño es menor y nunca se entra solo porque se ve un muro.

### Reglas y patrones que enseña
- Consecuencia: en NQ el stop necesita más aire, el tamaño es menor y nunca se entra solo porque se ve un muro.
- **Error típico:** Operar NQ con los stops de 2 a 4 puntos que funcionan en ES. Cuando el rango se amplía, el stop tiene que ampliarse y el tamaño bajar.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): El NQ vale $20 por punto y el MNQ $2. Si el precio sube de 27,000 a 27,010 (10 puntos, 40 ticks de 0.25), 1 NQ gana $200 y 1 MNQ gana $20.

### Autoevaluación
1. Explica con tus palabras: ES contra NQ: por qué el NQ corre más. — *Respuesta:* El ES tiene muchos contratos esperando en cada precio. El NQ tiene menos, así que la misma orden lo empuja más lejos. Más recorrido, más mechas y más riesgo por contrato.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Operar NQ con los stops de 2 a 4 puntos que funcionan en ES. Cuando el rango se amplía, el stop tiene que ampliarse y el tamaño bajar.
3. Ejercicio: Compara el rango de la primera hora de ES y NQ durante cinco días, en puntos y en dólares por contrato.

## 6. El mapa: cuatro filtros en orden

**En simple:** Cada herramienta responde una pregunta. Se usan como un embudo: primero el contexto, luego el lugar, luego la confirmación y al final la entrada. Buscar la señal antes que el contexto es adivinar.

### Puntos clave
- 1 · Contexto — ¿Balance o desbalance? ¿Qué tipo de día? — Subasta, perfil de varios días, GEX — 1 y 3
- 2 · Ubicación — ¿El precio está en un nivel que importa? — VAH, VAL, POC, VWAP, máximos y mínimos previos, nodos de gamma — 1 y 3
- 3 · Confirmación — ¿Hay alguien grande participando aquí? — Heatmap, big trades, footprint — 2
- 4 · Entrada — ¿Ya giró el flujo inmediato? — Reacción: reclaim, ruptura de estructura, retesteo — 2 y 4
- El embudo da menos operaciones, no más.
- Sin confirmación solo tienes una ubicación.
- Esperar también es trabajar.

### Reglas y patrones que enseña
- Esta lección es de concepto: su regla práctica es evitar el error típico de abajo.
- **Error típico:** Operar igual todos los días. El mismo patrón se compra en un día de balance y se ignora en un día de tendencia.

### Ejemplo con números
- Ejemplo de la unidad (esta lección no trae cifras propias): El NQ vale $20 por punto y el MNQ $2. Si el precio sube de 27,000 a 27,010 (10 puntos, 40 ticks de 0.25), 1 NQ gana $200 y 1 MNQ gana $20.

### Autoevaluación
1. Explica con tus palabras: El mapa: cuatro filtros en orden. — *Respuesta:* Cada herramienta responde una pregunta. Se usan como un embudo: primero el contexto, luego el lugar, luego la confirmación y al final la entrada. Buscar la señal antes que el contexto es adivinar.
2. ¿Cuál es el error típico en este tema? — *Respuesta:* Operar igual todos los días. El mismo patrón se compra en un día de balance y se ignora en un día de tendencia.
3. Ejercicio: Antes de la próxima sesión escribe una línea por filtro. Si no puedes llenar el primero, no abras el footprint.

## Repaso de la unidad: ¿verdadero o falso?
- Un stop de venta, al dispararse, se convierte en una orden a mercado y consume liquidez del bid. — **Verdadero.**
- Estar primero en un precio no garantiza la ejecución: depende del algoritmo de casación de la bolsa. — **Verdadero.**
- El margen que pide el bróker no es tu pérdida máxima ni tu presupuesto de riesgo. — **Verdadero.**
- El NQ suele tener menos contratos por nivel que el ES, así que la misma orden lo desplaza más. — **Verdadero.**
- Como el tick del NQ vale $5 y el del ES $12.50, operar NQ siempre arriesga menos. — **Falso.** El NQ recorre muchos más puntos; con el mismo número de contratos el riesgo real suele ser mayor.
- Un stop loss garantiza el precio de salida. — **Falso.** Un stop se vuelve orden a mercado: en un hueco o con poca liquidez se ejecuta peor.
- Una orden límite de compra por debajo del precio es agresiva porque quiere comprar barato. — **Falso.** Es pasiva: espera en el libro y aporta liquidez. Agresiva es la que cruza el spread.
- Si en el DOM hay más contratos en el bid que en el ask, el precio subirá. — **Falso.** El DOM muestra intención; esas órdenes se pueden cancelar. Lo que mueve el precio son las ejecuciones.
