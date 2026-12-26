// Glosario por tipo de concepto, y la sección «Indicadores» con lo que tienes cargado en Quantower y Tradesea.
GLOSS.push(
  ["Prop firm", "Empresa que evalúa a traders a cambio de una cuota y reparte ganancias con quien cumple sus reglas. La cuenta puede ser simulada o real según el contrato."],
  ["Drawdown", "Caída desde un máximo de la cuenta. En una prop firm, el drawdown máximo es lo que puedes perder antes de que la cierren: tu capital de verdad."],
  ["Payout", "Retiro de ganancias que paga la prop firm, ya con su reparto, su tope y sus condiciones."],
  ["Lvl2 (Quantower)", "Quantower. Libro de nivel 2 dibujado junto al precio: contratos esperando en cada nivel de compra y de venta. Con el plan actual de Lucid llega solo el mejor nivel; el complemento Market Depth añade más."],
  ["NQA · Microprice L1", "Quantower. Precio medio ponderado por los tamaños del mejor bid y del mejor ask. Dice hacia qué lado pesa el libro ahora; no predice dirección. Solo en vivo."],
  ["NQA · Sesiones y niveles clave", "Quantower. Máximo y mínimo de Asia, Londres y Nueva York, y de la sesión de NY anterior, en hora de Nueva York. Ahí se acumulan stops y el precio acepta o rechaza."],
  ["NQA · Stop Runs", "Quantower. Marca la vela que pasó un máximo o mínimo reciente por pocos ticks, con volumen, y cerró de vuelta dentro: una barrida ya ocurrida, no una señal."],
  ["NQA · Delta de la vela", "Quantower. Compras agresivas menos ventas agresivas de cada vela. Delta grande con la vela quieta suele ser absorción. Incluye el % de volumen sin lado conocido."],
  ["NQA · CVD", "Quantower. Delta acumulado con reinicio a las 18:00 de Nueva York. Precio en máximo nuevo sin el CVD acompañando es divergencia."],
  ["NQA · Delta Flow (QT01)", "Quantower. Delta de la vela multiplicado por su rango: alto si la agresión mueve el precio, bajo si la agresión no consigue avanzar."],
  ["NQA · Rotación y COT High/Low", "Quantower. Delta desde el último pivote confirmado y desde el máximo y el mínimo de la ventana: la agresión acumulada desde que el precio giró. No es el informe COT de la CFTC."],
  ["NQA · Big Trades Delta", "Quantower. Volumen de las operaciones grandes de compra y de venta por vela, contado desde que se carga el indicador."],
  ["NQA · Velocidad de la cinta", "Quantower. Operaciones por vela y tamaño medio por operación: muchas pequeñas es actividad minorista; pocas y grandes, participantes grandes."],
  ["Volumen (barras)", "Quantower y Tradesea. Contratos de cada vela al pie del gráfico. Mídelo contra la misma hora de otros días (volumen relativo), no contra la vela anterior."],
  ["VPVR (Tradesea)", "Tradesea. Perfil de volumen del rango visible: volumen por precio del tramo en pantalla, con compras y ventas separadas. Muestra POC, HVN y LVN; cambia al mover el gráfico."],
  ["VWAP de sesión (Tradesea)", "Tradesea. VWAP con precio típico hlc3 que arranca en cada sesión. Referencia de valor del día: por encima, el comprador de hoy va ganando en promedio."],
  ["Trading Sessions (Tradesea)", "Tradesea. Cajas de Asia (18:00–03:00), Londres (03:00–09:30) y Nueva York (09:30–16:00) con su máximo y mínimo, en hora de Nueva York."],
  ["Stoch RSI (Tradesea)", "Tradesea. Oscilador de 0 a 100 que ubica el RSI dentro de su propio rango (14, 14, 3, 3). Arriba de 80 o abajo de 20 es extensión, no giro. Indicador de precio, no de flujo."],
  ["PDH / PDL", "Máximo y mínimo del día anterior. Niveles de referencia donde suelen estar los stops; Tradesea los rotula en el borde derecho."]
);
GLOSS.sort((a, b) => a[0].localeCompare(b[0], "es"));

// Tipo de cada término. Un término sin tipo cae en «Otros» (la prueba avisa si pasa).
const GL_TIPOS = [
  ["Subasta y perfil (AMT)", ["AMT", "Aceptación", "Área de valor", "Balance", "Balance inicial", "Initial Balance", "Descubrimiento de precio", "HVN / LVN", "Iniciativa / respuesta", "Naked POC", "Perfil compuesto", "POC", "POC en desarrollo", "Poor high / low", "Subasta fallida", "TPO", "Reclaim", "Retesteo", "Flipping"]],
  ["Order flow y footprint", ["Absorción", "Agotamiento", "Ask / Bid", "CVD", "Delta (order flow)", "Delta estimado", "Esfuerzo y resultado", "Footprint", "Imbalance", "Stop run", "Sweep", "Barras de rango"]],
  ["Conceptos de precio (ICT)", ["FVG", "CE", "IFVG", "NDOG / NWOG", "AMD", "SFP", "Delta unwind", "CISD", "Order block", "Bloque de rechazo", "SMT", "DOL", "MMXM", "Vela por volumen", "Día interior"]],
  ["Volumen", ["RVOL", "Curva de volumen", "Clímax de volumen", "VWAP"]],
  ["Libro y heatmap", ["DOM", "Heatmap", "Iceberg", "Layering", "MBO / MBP", "Pull / Stack", "Spoofing", "FIFO", "Breaking Ice", "Titanic", "Double Whammy", "Dumb & Dumber", "Stop & Hold"]],
  ["Opciones y gamma", ["0DTE", "Aggregate DEX", "Call Wall", "Charm", "DEX order flow", "DTE", "Gamma flip", "GEX", "Interés abierto", "Major Call / Major Put", "Max Change GEX", "Movimiento esperado", "Options Chain", "Options X-Ray", "Prima", "Put Wall", "Skew", "State", "Straddle", "Vanna", "Volatilidad implícita / IV"]],
  ["Mercado y riesgo", ["COT", "Dark pool", "Drawdown", "MNQ / NQ", "Payout", "Prop firm", "R", "RTH", "Tick", "VIX", "VXN"]],
  ["Indicadores", ["Lvl2 (Quantower)", "NQA · Microprice L1", "NQA · Sesiones y niveles clave", "NQA · Stop Runs", "NQA · Delta de la vela", "NQA · CVD", "NQA · Delta Flow (QT01)", "NQA · Rotación y COT High/Low", "NQA · Big Trades Delta", "NQA · Velocidad de la cinta", "Volumen (barras)", "VPVR (Tradesea)", "VWAP de sesión (Tradesea)", "Trading Sessions (Tradesea)", "Stoch RSI (Tradesea)", "PDH / PDL"]]
];
const glTipo = t => (GL_TIPOS.find(x => x[1].includes(t)) || ["Otros"])[0];
