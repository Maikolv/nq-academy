# Plan por fases del observatorio NQ Academy

Actualizado: 2026-12-16. Cada fase se aplica solo cuando escribas **«Aplica la fase N»**. Ninguna fase compra datos, conecta cuentas ni envía órdenes. Si una fase tiene costo, lo decides tú antes de empezar.

Copia de trabajo duradera en este equipo (rama `observatorio`). Acceso directo «NQ Academy» en el escritorio.

## Fases

| Fase | Qué incluye | Estado | Quién | Costo | Falta |
|---|---|---|---|---|---|
| **0** | Retirar de GitHub Pages las velas de CME | ✅ Hecha y publicada (`b6eee7e`) | Claude | $0 | — |
| **0b** | Práctica pública con sesiones simuladas (no son el mercado) | ✅ Hecha y publicada (`0d6c079`) | Claude | $0 | — |
| **1** | Prueba en vivo local: puente + complemento con MNQ/NQ separados | 🟡 A medias: el complemento del puente no se ha arrancado | **Tú** (Run en Strategy Runner) | $0 | Arrancar el complemento y revisar `/estado` |
| **1b** | Indicadores NQA en Quantower (9) | ✅ En NQ 5m, MNQ 5m, NQ 1H, ES 5m y MES 5m | Claude | $0 | Big Trades solo en vivo |
| **1c** | Sesiones automáticas en Tradesea (Asia, Londres, NY con máximo y mínimo) | ✅ Guardado y comprobado el 16-dic (recarga y pestaña nueva) | Claude | $0 | — |
| **2** | Publicar el observatorio (F4, catálogo, documentos, MNQ separado) | ✅ Publicada el 16-dic | Claude | $0 | Depende de la fase 1 |
| **3** | Calidad de datos (secuencia, horas, latencia, libro) | 🟡 Iniciada: `bridge/calidad.mjs` revisa lo que graba el puente desde Quantower, sin costo. Falta la parte de Databento (flags, snapshot MBO) | Claude | Databento: cotizar; solo con tu «AUTORIZO», tope 125 USD | Un día grabado en vivo; tu clave y tu «AUTORIZO» para Databento |
| **4** | Contrato v2 en el puente y el complemento | ✅ Hecha: contrato, hora de llegada, secuencia del puente, motivos de rechazo, conteos en `/estado`, hora en el libro y procedencia por columna en el footprint de F4 | Claude | $0 | Solo su prueba en vivo, que es la fase 1 |
| **5** | Repetición evento a evento sin mirar al futuro | 🟡 Iniciada: el puente graba (`--grabar`) y repite un día en su orden y a su ritmo (`--repetir`) | Claude | $0 | Un día grabado en vivo para repetir; controles de pausa en la página |
| **6** | Profundidad en vivo (Level 2): icebergs, pulls, heatmap | ⏳ Pendiente | **Tú** compras; Claude activa | $13/mes | Tu decisión de compra |
| **7** | Opciones (option flow), COT y macro con fuente autorizada | 🟡 Iniciada: COT de la CFTC publicado en el observatorio (156 semanas, se actualiza solo) | **Tú** eliges proveedor de opciones | COT $0; opciones según proveedor | Flujo de opciones y macro |
| **8** | Laboratorio estadístico fuera del sitio | ⏳ Pendiente | Claude | $0 | Todo |

## Indicadores NQA en Quantower

Solo lectura: no usan cuentas, posiciones ni órdenes, y no envían datos fuera de Quantower.

| Indicador | Datos | Historial |
|---|---|---|
| Delta de la vela | Volume Analysis | Sí |
| CVD (reinicio 18:00 NY) | Volume Analysis | Sí |
| Delta Flow (QT01) | Volume Analysis | Sí |
| Rotación y COT High/Low | Volume Analysis | Sí |
| Microprice L1 | Mejor bid y ask | Solo en vivo |
| Sesiones y niveles clave | Velas | Sí |
| Big Trades Delta | Operaciones en vivo | Solo en vivo |
| Velocidad de la cinta | Volume Analysis | Sí |
| Stop Runs | Velas cerradas | Sí |

Pruebas: 119 pasan, 0 fallan (`node --test scripts/update.test.mjs scripts/observatorio.test.mjs`).

## Tradesea (gráfico MNQ 5m) — 16 de diciembre

El indicador nativo «Trading Sessions» de Tradesea marca solo las sesiones: Asia 18:00–03:00, Londres 03:00–09:30 y Nueva York 09:30–16:00 (hora de Nueva York), con etiquetas «H» y «L» en cada caja, proyección del máximo y mínimo, y máximo y mínimo del día anterior. Comprobado el 16 de diciembre tras recargar y tras cerrar y abrir una pestaña nueva.

Por qué fallaba: cambiar los ajustes de un indicador ya puesto no se guardaba en el diseño. Lo que sí quedó: guardar los ajustes como predeterminados («Defaults → Save as default»), quitar el indicador, volver a añadirlo desde «Indicators» y pulsar «Save» en el diseño. Si alguna vez vuelve a Tokio/Londres, basta con quitarlo y añadirlo otra vez.


Los pasos de la fase 1, como prompt para un agente y con la regla de no operar: [PROMPT_FASE_1.md](PROMPT_FASE_1.md).
