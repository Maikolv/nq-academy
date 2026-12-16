# Contrato de datos — NQ Academy (verificado 2026-12-15)

Fuentes leídas hoy: documentación de Databento, páginas legales de Databento, CFTC (API pública y comunicado), Massive, ORATS, Tradier, Cboe DataShop y SpotGamma. Lo que no pude confirmar en una fuente primaria aparece como **DESCONOCIDO**.

---

## 0. Convenciones comunes (GLBX.MDP3)

| Concepto | Valor verificado | Fuente |
|---|---|---|
| Precio | `int64` de precisión fija: "every 1 unit corresponds to 1e-9". Precio real = `price / 1e9`. NQ con tick 0.25 → 250 000 000 unidades | docs/standards-and-conventions/common-fields-enums-types |
| `ts_event` | "the time that the event is received by the matching engine". En CME es el tag 60-TransactTime | common-fields; venues-and-datasets/glbx-mdp3 |
| `ts_recv` | Hora de captura en el servidor de Databento, sincronizada con UTC a menos de un microsegundo; "always guaranteed to be monotonic for any given symbol". **Úsalo para ordenar y para hacer replay.** | common-fields |
| `ts_in_delta` | `int32`: "The matching-engine-sending timestamp expressed as the number of nanoseconds before `ts_recv`". Hora de envío = `ts_recv - ts_in_delta` | schemas/trades |
| `sequence` | `uint32`: "The message sequence number assigned at the venue" | schemas/trades |
| Orden | "Messages for a single instrument_id are never reordered, even if they have the same timestamps." | glbx-mdp3 |
| Historial | "full coverage of all futures and options on futures beginning in June 2010". Antes de mayo de 2017 el protocolo era FIX/FAST y no hay MBO | glbx-mdp3 |

### Flags (bits de `flags`, `uint8`)
| Bit | Nombre | Significado (cita literal) |
|---|---|---|
| 128 | F_LAST | "Marks the last record in a single event for a given `instrument_id`." → solo dibuja o recalcula cuando llega este bit |
| 64 | F_TOB | "Top-of-book message, not an individual order." |
| 32 | F_SNAPSHOT | "Message sourced from a replay, such as a snapshot server." |
| 16 | F_MBP | "Aggregated price level message, not an individual order." |
| 8 | F_BAD_TS_RECV | "The `ts_recv` value is inaccurate due to clock issues or packet reordering." |
| 4 | F_MAYBE_BAD_BOOK | "An unrecoverable gap was detected in the channel." → invalida el libro hasta el siguiente snapshot o clear |
| 2 | F_PUBLISHER_SPECIFIC | "Semantics depend on the `publisher_id`." |

### `side` (punto crítico)
- **En registros de trade, `side` es el lado del AGRESOR**, no el del libro.
  - Enum común: A = "The trade aggressor was a seller"; B = "The trade aggressor was a buyer".
  - Esquema trades: "The side that initiates the trade. Can be **A**sk for a sell aggressor in a trade, **B**id for a buy aggressor…"
  - Conclusión: **A = vendedor agresivo = la orden golpeó el BID**, no el ask. Por eso, en un delta, `A` cuenta como volumen de venta y `B` como volumen de compra.
- En Add, Modify y Cancel (MBO/MBP), `side` es el lado de la orden en reposo: A = "A resting sell order updated the book", B = "A resting buy order…".
- N = "No side specified". En CME: "Implied trades may not have an aggressing side set… normalized with side set to **N**one." → **excluye N del delta y repórtalo aparte.**

### Acciones (`action`)
| Código | Significado literal | ¿Cambia el libro? |
|---|---|---|
| A | "Insert a new order into the book." | Sí |
| M | "Change an order's price and/or size." | Sí |
| C | "Fully or partially cancel an order from the book." | Sí |
| R | "Remove all resting orders for the instrument." | Sí: vacía el libro |
| T | "An aggressing order traded. Does not affect the book." | No |
| F | "A resting order was filled. Does not affect the book." | No |
| N | "No action: does not affect the book, but may carry `flags` or other information." | No |

---

## 1. Tablas por esquema

### ohlcv-1m (rtype 33; también existen -1s = 32, -1h = 34 y -1d = 35)
| campo | significado | unidad |
|---|---|---|
| ts_event | Inicio del intervalo, incluido; se basa en el `ts_recv` de los trades | ns UNIX |
| rtype | 33 | — |
| publisher_id | Dataset y venue | id |
| instrument_id | Instrumento | id |
| open / high / low / close | Precios del intervalo, tomados solo de trades | 1e-9 |
| volume | Volumen negociado | contratos |

Notas: "If no trade occurs within the interval, no record is printed" (hay huecos). ohlcv-1d usa fechas **UTC**, no la sesión de CME, y no coincide con el settlement (para eso está el esquema `statistics`). No hay delta ni lado del agresor. Si incluye o no trades de spreads: **DESCONOCIDO**.

### trades (rtype 0)
| campo | significado | unidad |
|---|---|---|
| ts_recv | Captura en Databento | ns UNIX |
| ts_event | Recepción en el motor de matching | ns UNIX |
| rtype | 0 | — |
| publisher_id / instrument_id | ids | — |
| action | Siempre T | char |
| side | Lado del agresor: A = venta, B = compra, N = sin lado | char |
| depth | Nivel del libro donde ocurrió | nivel |
| price | Precio del trade | 1e-9 |
| size | Cantidad | contratos |
| flags | Bits (ver §0) | bitfield |
| ts_in_delta | ns antes de `ts_recv` en que el motor envió el mensaje | ns |
| sequence | Secuencia del venue | uint32 |

### tbbo
Los mismos campos que trades más `bid_px_00, ask_px_00, bid_sz_00, ask_sz_00, bid_ct_00, ask_ct_00`. El BBO es "the BBO immediately _before_ the effect of each trade". "TBBO is in trade space, while MBP-1 is in book update space."

### mbp-1
Los mismos campos que trades (con `action` A/C/M/R/T y `side` según la acción) más el nivel 00:
| campo | significado | unidad |
|---|---|---|
| bid_px_00 / ask_px_00 | Mejor bid y mejor ask | 1e-9 |
| bid_sz_00 / ask_sz_00 | Tamaño en el mejor nivel | contratos |
| bid_ct_00 / ask_ct_00 | Número de órdenes en el mejor nivel | órdenes |

Nota CME: el libro implícito se combina en **CMBP-1**: "Databento combines the real and implied books, publishing the merged top-of-book on the CMBP-1 schema." Si MBP-1 trae o no las órdenes implícitas en GLBX: **DESCONOCIDO**.

### bbo-1s (rtype 195) / bbo-1m (rtype 196)
| campo | significado | unidad |
|---|---|---|
| ts_recv | Fin del intervalo, alineado al segundo o al minuto | ns UNIX |
| ts_event | Hora de motor del último trade; indefinida si no hubo trade | ns UNIX |
| side | Agresor del último trade (A/B/N) | char |
| price / size | Último trade (price indefinido y size = 0 si no hubo trade) | 1e-9 / contratos |
| flags, sequence | Bits; secuencia de la última actualización | — |
| bid/ask_px_00, _sz_00, _ct_00 | BBO | 1e-9 / contratos / órdenes |

Muestreo: "If no trade or BBO update occurs within the interval, no record is printed". Los campos que no cambian se arrastran del intervalo anterior.

### mbp-10 (rtype 10)
Los mismos campos que mbp-1, pero con niveles 00 a 09 (`bid_px_NN, ask_px_NN, bid_sz_NN, ask_sz_NN, bid_ct_NN, ask_ct_NN`). "Includes every trade" (registros con action T y `side` = agresor). **No trae `order_id`.**

### mbo (rtype 160)
| campo | significado | unidad |
|---|---|---|
| ts_recv, ts_event | Ver §0 | ns UNIX |
| rtype | 160 | — |
| publisher_id, instrument_id | ids | — |
| action | A/C/M/R/T/F/N | char |
| side | Lado de la orden en reposo (A/C/M) o del agresor (T) | char |
| price | Precio de la orden | 1e-9 |
| size | Cantidad de la orden | contratos |
| channel_id | Canal asignado por Databento (empieza en 0) | id |
| order_id | ID de la orden asignado por el venue | uint64 |
| flags, ts_in_delta, sequence | Ver §0 | — |

Reconstrucción del libro:
1. El histórico trae "a synthetic snapshot of the order book at the start of each UTC day". En CME, además, "At the beginning of the weekly trading session, CME publishes a MBO order snapshot", marcado con **F_SNAPSHOT**.
2. Al recibir **R**: vacía todas las órdenes del instrumento y aplica los mensajes A que siguen al snapshot.
3. A inserta por `order_id`, M cambia precio y/o tamaño (en CME, un cambio de precio pierde la prioridad: **DESCONOCIDO** en Databento), C resta o elimina, y T/F/N no tocan el libro.
4. Publica el estado solo cuando llega un registro con **F_LAST**. Con **F_MAYBE_BAD_BOOK**, marca el libro como no fiable hasta el próximo snapshot.
5. En trades, el `order_id` pertenece al agresor: "If there is a defined aggressor for the trade, its corresponding order ID…". La secuencia exacta T→F→C en GLBX: **DESCONOCIDO** (no lo verifiqué).

### Lo que MBP-10 NO dice
- No identifica órdenes individuales (no hay `order_id`): no hay cola, prioridad ni tamaño de cada orden.
- Si un nivel baja, no distingue si fue cancelación o ejecución. La pista es un registro T en ese precio, pero la atribución sigue siendo inferida. MBO sí lo distingue con C frente a F.
- Nada fuera de los 10 niveles. Cualquier cosa que entre o salga del nivel 10 parece una "aparición" o "desaparición" falsa.
- No muestra el libro implícito combinado (eso es CMBP-1).
- `bid_ct` cuenta órdenes, no participantes, y no sirve para detectar icebergs.

### Simbología
| stype | Uso |
|---|---|
| raw_symbol | Contrato concreto, p. ej. `NQH7` (formato exacto del año: verificar con definition) |
| instrument_id | ID numérico. **Puede cambiar entre días: mapear por fecha.** |
| parent | Familia: `NQ.FUT`, `MNQ.FUT` (incluye spreads; "These spreads can have negative prices") |
| continuous | `[ROOT].[ROLL_RULE].[RANK]`: `NQ.c.0`, `NQ.v.0`, `NQ.n.0` |

- c: "offset from the closest expiration or front month".
- v: "rank the expirations by the previous day's trading volume".
- n: "rank the expirations by the open interest at the previous day's close".
- **Sin ajuste:** "The continuous contract prices returned are the original, unadjusted prices". Habrá saltos en el roll y hay que guardar `instrument_id` por fila.
- La hora exacta del cambio de contrato con c después del vencimiento: **DESCONOCIDO** (la doc solo dice que rueda después de expirar).

### statistics (open interest y settlement de CME)
"Cleared volume and open interest statistics will normally publish on the following UTC date". El settlement se publica después de la ventana de liquidación y "The final message is always the most accurate".

---

## 2. Clase de dato → indicadores posibles → indicadores imposibles

| Clase de dato | Indicadores posibles | Indicadores imposibles (con esa clase sola) |
|---|---|---|
| ohlcv-1m | Velas, rangos, ATR, VWAP aproximado (precio típico × volumen), perfil de volumen aproximado por barra, niveles OHLC de la sesión (la sesión hay que construirla en ET, no en UTC) | Delta y CVD, footprint, VWAP exacto, absorción, spread o liquidez, orden intrabarra de high y low |
| trades | Delta y CVD exactos (A = venta, B = compra, N aparte), footprint bid×ask, VWAP exacto, perfil de volumen exacto, tamaño de trades grandes, velocidad (trades/s) | Liquidez en reposo, spread, si el agresor "rompió" el nivel, icebergs, spoofing |
| tbbo | Todo lo de trades más spread en el momento del trade, ¿trade en bid/ask o dentro del spread?, slippage teórico | Profundidad más allá del nivel 1, cambios del libro sin trades |
| bbo-1s / bbo-1m | Spread muestreado, mid muestreado, último trade por intervalo | Delta (solo trae el último trade), cualquier evento dentro del segundo o minuto |
| mbp-1 | Spread y mid tick a tick, imbalance del nivel 1 (bid_sz frente a ask_sz), duración del BBO, refill o desaparición del mejor nivel | Profundidad, colas por orden, cancelación frente a ejecución sin cruzarlo con trades |
| mbp-10 | Heatmap de 10 niveles, imbalance acumulado, "muros" visibles, retirada o adición de liquidez por nivel, absorción inferida (trades contra un nivel que no baja) | Cola o prioridad, qué orden se canceló, icebergs confirmados, libro implícito, intención de los participantes |
| mbo | Libro completo por orden, cola FIFO, cancelación frente a fill exacta, vida de cada orden, conteo de añadidos y cancelaciones (detección estadística de spoofing o flashing), reconstrucción de MBP-N | Identidad del participante, icebergs (la parte oculta no está en el feed: **DESCONOCIDO** si CME marca algo), posición neta de nadie |
| statistics | Open interest diario, settlement, volumen compensado | Intradía de open interest, quién abrió o cerró |
| COT (CFTC) | Posicionamiento agregado semanal por categoría (dealer, asset manager, leveraged…) | Nada intradía, ni flujo de un día concreto ni señales de timing |
| Opciones (OI + greeks) | GEX y DEX **estimados bajo un supuesto**, strikes con mucho open interest, max pain, skew de IV | Posición real de los dealers (el open interest no dice quién es largo o corto) |

---

## 3. Licencias (Databento / CME)

URL: https://databento.com/legal/exchange-data-policy y https://databento.com/legal/exchange-data-policy/cme-non-professional

- Personal y en tiempo real: "Real-time CME data may not be used on behalf or to the benefit of any other individual."
- "You may not use real-time CME data to manage or advise on others' assets in any capacity."
- Software: "Real-time CME data may only be used with software that can route orders and execute trades through your broker." → una app local que solo visualiza el live **podría no cumplir**. Hay que confirmarlo con Databento.
- No profesional: "You must satisfy each of CME's non-professional conditions" (8 preguntas; la cuenta debe estar a nombre de una persona física, no de una LLC). "CME imposes a two-device limit for non-professional subscribers."
- Histórico: "After 8 hours, the data is considered historical and no longer subject to these restrictions" (las restricciones de no profesional en tiempo real).
- Redistribución: "distributing any CME data via an API, whether real-time or historical, requires an Information License Agreement (ILA)". La distribución externa incluye "publishing real-time quotes on a website".
- Definición de CME de no profesional: persona física con uso "solely for private, personal and non-commercial investment use" (https://www.cmegroup.com/market-data/files/data-licensing-for-distribution-to-non-professionals.pdf).
- Datos derivados: CME puede exigir un Derived Data License Agreement (DDLA/EDDLA): https://www.cmegroup.com/market-data/files/cme-derived-data-license-agreement.pdf. Si mostrar indicadores derivados del histórico en un sitio público de estudio requiere DDLA: **DESCONOCIDO**. Hay que preguntar a CME Derived Data o a Databento.
- Aviso: CME publicó actualizaciones del License Agreement con fecha 1 de diciembre de 2026: https://www.cmegroup.com/market-data/files/market-data-license-agreement-updates-december-1-2026.pdf (no las leí en detalle: **DESCONOCIDO**).

Resumen operativo: uso personal en una app local con histórico parece compatible con la política. **No** hay que publicar en GitHub Pages datos crudos de CME (velas, trades ni libro) ni ofrecerlos por API. Para mostrar derivados en público, confirmar primero con CME o Databento.

---

## 4. Opciones NDX / QQQ

| proveedor | NDX | QQQ | OI | Greeks | coste aprox | URL |
|---|---|---|---|---|---|---|
| Databento OPRA.PILLAR | DESCONOCIDO (la doc dice "all US equity options exchanges" y pone SPXW de ejemplo) | Sí (opción sobre ETF) | Sí, en el esquema statistics: "OPRA publishes open interest each morning at approximately 6:30 AM ET" | No (hay que calcularlas) | Por uso; DESCONOCIDO | https://databento.com/docs/venues-and-datasets/opra-pillar |
| Cboe DataShop (EOD Option Quotes with Calcs) | DESCONOCIDO | DESCONOCIDO (probable) | Sí (campo EOD) | Sí, en el add-on "Calcs": snapshot de las 15:45 ET | DESCONOCIDO (pago por archivo o suscripción) | https://datashop.cboe.com/option-quotes-end-of-day-with-calcs |
| Massive (antes Polygon) | Sí, como `I:NDX` (con greeks solo si se usa el prefijo) | Sí | Sí, en el snapshot de la cadena | Sí; las históricas no están en los planes Basic ni Starter | Plan "Options"; precio DESCONOCIDO | https://massive.com/knowledge-base/article/does-massive-support-options-data-for-index-contracts |
| ORATS Data API | Probable (WHAM cubre NDX); la cadena completa de NDX: DESCONOCIDO | Sí | Sí | Sí | 199 a 899 USD/mes (dato de búsqueda, sin verificar en la página) | https://orats.com/data-api |
| Tradier (greeks de ORATS) | DESCONOCIDO | Sí | Sí (`open_interest`) | Sí, "updated once per hour" | Cuenta de bróker; ORATS en Tradier ~99 USD/mes (sin verificar) | https://documentation.tradier.com/brokerage-api/markets/get-options-chains |

Los precios indicativos (mid o último) salen del NBBO de OPRA o de cada vendor. Ninguno ofrece un precio "oficial" intradía de NDX fuera del propio feed.

**El OI no revela la posición de los dealers.** SpotGamma reconoce que el modelo básico de GEX fija el signo por convención ("dealers short calls / long puts"), porque el OI público no dice quién está a cada lado. Además, el OI se publica una vez por la noche y queda estático durante la sesión. Fuentes: https://spotgamma.com/gamma-exposure-gex/ y https://spotgamma.com/spx-gamma-model-positioning-adjustments/ (contenido del propio vendor; no hay crítica independiente). En el sitio, todo GEX debe etiquetarse como "estimación bajo supuesto".

**VIX y VXN (Cboe):**
- VIX: "a leading measure of market expectations of near-term volatility conveyed by S&P 500 Index (SPX) option prices"; Cboe lo etiqueta "VIX Index (1 month)" (https://www.cboe.com/tradable_products/vix/).
- VXN: la misma metodología aplicada a opciones del Nasdaq-100 (NDX), con un horizonte de 30 días. La metodología oficial está en https://cdn.cboe.com/resources/indices/Volatility_Index_Methodology_Cboe_Volatility_Index.pdf. No pude extraer el texto literal del PDF: **DESCONOCIDO** en la cita exacta.
- Serie histórica de cierre del VXN: FRED `VXNCLS` (https://fred.stlouisfed.org/series/VXNCLS).

---

## 5. CFTC Commitments of Traders

**CAMBIO IMPORTANTE (verificado hoy):** el esquema "datos del martes, publicación el viernes" **ya no aplica a partir de esta semana**.

- Página oficial del calendario: "The Futures Only reports and Futures and Options Combined reports are now released on Wednesday and Friday. The Wednesday report will include data from the previous Monday and the Friday report will include data from the previous Wednesday." Hora: **3:30 p.m. ET**. Los festivos federales pueden retrasar la publicación uno o dos días. https://www.cftc.gov/MarketReports/CommitmentsofTraders/ReleaseSchedule/index.htm
- Comunicado 9316-26: "Data from Monday will be published on Wednesday, and data from Wednesday will be published on Friday… latency will decrease from three days to two days." https://www.cftc.gov/PressRoom/PressReleases/9316-26
- Fechas de publicación en diciembre de 2026: 4, 11, 16, 18, 23 y 30. Las del 4 y el 11 todavía llevaban datos del martes (1 y 8 de diciembre, según la API). Desde el **miércoles 16 de diciembre** rige el nuevo esquema.
- Que el informe TFF (Traders in Financial Futures) siga el mismo calendario: **probable, pero DESCONOCIDO**. La cita nombra los informes Futures Only y Combined.

Códigos verificados en la API pública de la CFTC (dataset TFF `gpe5-46if`, último report_date 2026-12-08):

| Mercado | cftc_contract_market_code |
|---|---|
| NASDAQ MINI – CHICAGO MERCANTILE EXCHANGE (E-mini NQ) | **209742** |
| MICRO E-MINI NASDAQ-100 INDEX – CME (MNQ) | **209747** |
| NASDAQ-100 Consolidated – CME | **20974+** |

Endpoint: `https://publicreporting.cftc.gov/resource/gpe5-46if.json?cftc_contract_market_code=209742`

Antes, el importador asumía martes y viernes. Ahora debe leer `report_date_as_yyyy_mm_dd` de la API y no suponer el día de la semana.
