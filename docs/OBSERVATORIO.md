# Observatorio NQ/MNQ: auditoría, revisión crítica y estado

Fecha: 2026-12-15. Commit de referencia auditado: `ea385d8` (rama local `main`, 3 commits por delante de `origin/main`; `origin/main` va por delante con commits automáticos de datos y `e26a7b6`). El trabajo nuevo está en la rama local `observatorio`, sin publicar.

Documentos que acompañan a este: [DATOS_Y_PERMISOS.md](DATOS_Y_PERMISOS.md) (esquemas de Databento, licencias, opciones y COT), [PLATAFORMAS.md](PLATAFORMAS.md) (matrices Bookmap y Quantower, especificaciones CME) y [REPOSITORIOS.md](REPOSITORIOS.md) (los 16 repositorios). Las tres investigaciones se hicieron el 2026-12-15 con las fuentes que citan. cmegroup.com no respondió ese día: las especificaciones de NQ/MNQ salen de fuentes secundarias y deben confirmarse.

## 1. Auditoría del código

| Archivo | Qué funciona | Qué se pierde o falla |
|---|---|---|
| `bridge/databento.mjs` | Cotiza antes de comprar, exige «AUTORIZO» por teclado, tope de 125 USD con registro de gastos, solo RTH, reintentos. Descarga `ohlcv-1m`, `trades`, `mbp-10` y `mbo` de `GLBX.MDP3` en CSV con `pretty_px`. | Pide `NQ.v.0` (continuo por volumen): el contrato cambia con el roll y la fila no guarda `instrument_id` ni el símbolo crudo. No se ejecutó ninguna descarga en esta auditoría. |
| `bridge/flujo.mjs` | Resume por minuto: celdas compra/venta agresiva, operaciones sin lado aparte, la mayor operación, 10 niveles al cierre del minuto y 3 órdenes grandes (MBO). Lado A/B coincide con Databento (A = vendedor agresor). | Celdas por **punto entero** (`Math.floor(price)`): se pierden 4 ticks por punto. Minuto por `ts_recv`, no por `ts_event`. Ignora `sequence` y `flags` (F_SNAPSHOT, F_LAST, F_MAYBE_BAD_BOOK). El libro MBO arranca vacío a las 9:30: sin el snapshot del inicio del día UTC, las órdenes previas no existen y el libro es **incompleto**. El libro se fotografía una vez por minuto: no hay secuencia intraminuto, vida de orden, cola ni iceberg. |
| `bridge/puente.mjs` | Eventos v1 `trade`/`book`/`bar`, WebSocket solo local, `POST /push` rechaza orígenes de navegador, demo. | `MNQ` se fusiona con `NQ` (mezcla volúmenes de contratos distintos). Un trade sin `time` recibe `Date.now()` (timestamp inventado). Los trades con lado `N` se descartan sin contarlos. Sin vencimiento, secuencia ni hora de recepción. Profundidad recortada a 20. |
| `bridge/rithmic.mjs` | Stub deshabilitado; sale con error. | El mensaje cita «Tradeify»; la cuenta actual es Lucid. No se activa: un cliente R|Protocol propio requiere conformidad de Rithmic. |
| `bridge/quantower/*` | Complemento de solo lectura (sin cuentas ni órdenes), compilado e instalado el 2026-12-14 por decisión del usuario. | Envía v1: hereda la fusión MNQ→NQ y no manda vencimiento ni secuencia. **Sin probar con mercado abierto.** Ver riesgo de licencia en §3, fila 9. |
| `src/flujo.js` | Perfil, subasta, delta y footprint; usa el flujo real por minuto cuando existe. | La procedencia es por tramo/pantalla: el footprint es «real» solo si todos los minutos lo son; un tramo mixto se muestra entero como estimado. VWAP con precio típico de barras, no de transacciones. |
| `data/gamma.json` | Declara `unavailable` y explica por qué. | Correcto: no hay cadena de opciones autorizada. |
| `data/replay.json` | Velas de 1 minuto de NQ=F y ES=F para practicar. | **Se publican en GitHub Pages velas de CME obtenidas de Yahoo Finance.** Ver §3, fila 1. |

Pruebas en el commit auditado: `node --test scripts/update.test.mjs` → 98 pasan, 0 fallan.

## 2. Qué se añadió (rama `observatorio`)

- `src/motor.js`: contrato v2 compatible con v1 (`obsV2`), símbolo y vencimiento (`obsSymbol`), roll (`obsFrontMonth`), sesiones CME (`obsSession`), integridad de secuencia (`obsSequence`), reloj virtual sin mirar al futuro (`obsAvailable`), latencia y caducidad, libro (mid, spread en ticks, profundidad N, imbalance con pesos, microprice), operaciones (delta sin UNKNOWN, % sin lado, CVD con reinicio declarado, footprint por tick, grandes con umbral NQ/MNQ), VWAP de transacciones frente a VWAP de barras, perfil con desempate determinista, volatilidad realizada con escala declarada, riesgo en ticks/puntos/dólares/R, QT01–QT03, footprint con procedencia por columna, ficha de valor (`obsVal`) y demo sintética determinista.
- `data/catalogo.json`: 328 identificadores individuales con definición, fórmula, unidad, insumo, estado alcanzable hoy, qué lo desbloquea, límite, fase y equivalente en Bookmap/Quantower.
- `src/observatorio.js`: en F4, nueve tarjetas con su ficha (fuente, hora, método, límite) y el catálogo filtrable por familia, estado y texto. Todo en DEMO marcado SIMULADO; REPLAY y LIVE bloqueados.
- `scripts/observatorio.test.mjs`: fórmulas, secuencia, snapshots, UNKNOWN, huecos, roll, horarios, NQ/MNQ, derechos, datos vencidos y no look-ahead, más la validación del catálogo.

### Contrato v2

```json
{ "schemaVersion": 2, "sourceId": "databento-hist", "feedMode": "REPLAY", "rights": "DECLARADO_POR_USUARIO", "exchange": "CME",
  "originalSymbol": "NQH7", "canonicalSymbol": "NQ", "contractMonth": "2027-03", "tickSize": 0.25, "pointValue": 20,
  "bookMode": "MBP", "depth": 10, "aggregation": null, "sourceTimestamp": 1797300000000, "receivedTimestamp": 1797300000004,
  "sequence": 123, "snapshotId": null, "type": "trade", "payload": { "priceTicks": 102001, "size": 3, "side": "B" },
  "reasons": {} }
```

Un v1 se convierte con `obsV2`: lo que v1 no trae queda `null` y su motivo va en `reasons` (`SIN_TIMESTAMP_DE_FUENTE`, `SIN_SECUENCIA`, `SIN_VENCIMIENTO`, `LADO_NO_INFORMADO`). Un precio fuera de la rejilla del tick se rechaza. El puente v1 sigue igual: el v2 no lo rompe porque todavía no lo sustituye.

## 3. Revisión crítica

| Afirmación del proyecto | Evidencia | Veredicto | Impacto | Corrección | Fuente |
|---|---|---|---|---|---|
| 1. Las velas de práctica se pueden publicar (ya retiradas de Pages) | `data/replay.json` dice «Yahoo Finance · NQ=F y ES=F». Distribuir datos de CME, en tiempo real o históricos, requiere licencia; publicar cotizaciones en un sitio cuenta como distribución. | NO COMPROBADO (riesgo alto) | Legal | Dejar de publicar velas de CME en Pages; servirlas solo desde el puente local o confirmar por escrito con CME/Yahoo. | databento.com/legal/exchange-data-policy; cmegroup.com (licencias) |
| 2. El footprint real tiene resolución de tick | `flujo.mjs` agrupaba por `Math.floor(price)`; corregido en la rama | CORREGIDO | Alto: 4 ticks en una celda | Guardar `priceTicks` enteros. | `bridge/flujo.mjs` |
| 3. El libro MBO reconstruido es el libro real | Empieza vacío a las 9:30; el snapshot de Databento llega al inicio del día UTC | PARCIAL | Alto: tamaños y «órdenes grandes» incompletos | Pedir desde el snapshot de 00:00 UTC o marcar el libro `INCOMPLETO_SIN_SNAPSHOT`. | DATOS_Y_PERMISOS.md §1 mbo |
| 4. MNQ y NQ se pueden mezclar | `puente.mjs` y el complemento convierten MNQ en NQ | INCORRECTO para volumen y delta | Medio | Mantener `canonicalSymbol` separado; solo el precio se comparte. | `bridge/puente.mjs` |
| 5. Cada evento tiene hora fiable | v1 rellena `Date.now()` si falta `time` | INCORRECTO | Medio | `null` + motivo (hecho en v2). | `bridge/puente.mjs` |
| 6. Los trades sin lado no afectan | Se descartan sin contarlos | PARCIAL | Bajo-medio | Contarlos y mostrar el % (hecho en el motor). | `bridge/puente.mjs`, `obsTrades` |
| 7. Delta Flow, Delta Rotation y COT High/Low son replicables | Quantower define Delta Flow = Delta × (High − Low) y COT High/Low = delta desde el nuevo máximo/mínimo; Delta Rotation solo con una frase | PARCIAL | Medio | QT01 y QT03 siguen la definición publicada; QT02 es regla propia, etiquetada así. | help.quantower.com (PLATAFORMAS.md §2) |
| 8. Existe gamma observada | `gamma.json` = `unavailable`; el OI no revela inventario de dealers | CONFIRMADO que no existe | — | Mantener O* como NO_DISPONIBLE; GEX solo como escenario. | DATOS_Y_PERMISOS.md §4 |
| 9. El complemento de Quantower puede exportar datos a otra app | Bookmap: datos de futuros en su API «solely for display»; el uso non-display de datos CME requiere licencia directa. Quantower: EULA no encontrado. | NO COMPROBADO (riesgo) | Alto si hay revisión de la cuenta | El usuario decidió seguir. Mantener cálculos solo en su equipo y no publicarlos. | PLATAFORMAS.md §1 y §2 |
| 10. Con Lucid hay profundidad | Lucid vende Market Depth CME a 13 USD/mes; el DOM mostró solo el nivel 1 | INCORRECTO hoy | Alto para B* y DOM Surface | B* en vivo queda BLOQUEADO_POR_DERECHOS hasta el add-on. | Soporte de Lucid, 2026-12-14 |
| 11. Smart-money-concepts aporta estructura | `swing_highs_lows` usa barras futuras y repinta | PARCIAL | Medio | Solo portado con confirmación diferida (como `obsPivots`). | REPOSITORIOS.md |
| 12. Repos cripto sirven de feed | CCXT, Hummingbot, Freqtrade y Flowsurface: ningún feed CME | INCORRECTO | — | NO APLICA como fuente; GPL en Flowsurface/Freqtrade. | REPOSITORIOS.md |
| 13. COT: datos del martes publicados el viernes | El agente de datos encontró un calendario nuevo desde el 16-dic-2026 | NO COMPROBADO del todo | Bajo | El importador debe leer `report_date` y publicar con `availableAt`. | DATOS_Y_PERMISOS.md §5 |

## 4. Las diez correcciones de mayor impacto

| # | Corrección | Archivos | Complejidad | Depende de | Aceptación |
|---|---|---|---|---|---|
| 1 | **APLICADO 2026-12-15 (b6eee7e, publicado).** Dejar de publicar velas de CME en Pages | `scripts/update.mjs`, `data/replay.json`, `src/sim.js` | Media | Decisión del usuario | Pages no sirve velas de NQ/ES; la práctica funciona desde el puente local |
| 2 | **APLICADO en la rama.** Footprint a resolución de tick | `bridge/flujo.mjs`, `src/flujo.js`, pruebas | Baja | — | Una celda por 0.25; prueba con dos ticks del mismo punto |
| 3 | Snapshot MBO o marca de libro incompleto | `bridge/databento.mjs`, `bridge/flujo.mjs` | Media | Coste de pedir desde 00:00 UTC | El libro usa F_SNAPSHOT/R; sin snapshot dice INCOMPLETO |
| 4 | **PARCIAL en la rama:** el minuto ya usa `ts_event`; falta guardar `sequence`, `flags`, `instrument_id` | `bridge/flujo.mjs`, `bridge/databento.mjs` | Baja | — | Prueba con filas desordenadas y un hueco de secuencia |
| 5 | No fusionar MNQ con NQ | `bridge/puente.mjs`, `bridge/quantower/Envio.cs` | Baja | Recompilar el complemento | Delta de MNQ y NQ por separado |
| 6 | Puente acepta v2 y deja de inventar hora | `bridge/puente.mjs` | Media | `src/motor.js` | Un v1 sin `time` queda `null`; un v2 pasa sin pérdida |
| 7 | Procedencia por celda en el footprint de F4/F10 | `src/flujo.js` | Baja | `obsFootprintMixed` | Tramo mixto muestra cada columna con su estado |
| 8 | Complemento con v2 y verificación de agresor | `bridge/quantower/*` | Media | Prueba con mercado abierto | % sin lado visible; vencimiento correcto |
| 9 | Replay evento a evento con reloj virtual | `src/sim.js`, `bridge/puente.mjs` | Alta | Archivos privados autorizados | Ningún valor usa eventos con `receivedTimestamp` > reloj |
| 10 | Confirmar con CME/Databento el uso de derivados en un sitio público | `docs/` | Baja | Respuesta del proveedor | Respuesta por escrito archivada |

## 5. Tres listas

**Implementable ahora con demo y datos existentes**
- Todas las fórmulas del motor sobre la demo sintética (en F4, marcadas SIMULADO).
- Perfil, VWAP de barras, rango, IB, tipo de día y volatilidad realizada sobre velas de 1 minuto (AGREGADO), y delta/footprint estimados (ESTIMADO_DE_BARRAS).
- Riesgo y R con multiplicadores NQ y MNQ separados.
- Delta, CVD y footprint por tick en repetición, con archivos de trades de Databento ya comprados (DERIVADO_DE_EVENTOS), tras la corrección 2.

**Requiere un feed o permiso concreto**
- Profundidad en vivo (B*, DOM Surface, Pulling/Stacking, heatmap): Market Depth CME en Lucid.
- Vida de orden, cola, iceberg y cancelaciones exactas (M*): MBO evento a evento con snapshot y secuencia; en Bookmap, Global Premium + Rithmic sin agregar.
- Opciones, IV, Greeks, OI y escenarios de gamma (O*): una cadena NDX/QQQ con licencia (Massive, ORATS, Tradier o Cboe DataShop).
- Sorpresa macro frente al consenso: fuente con licencia para el consenso.
- COT: importador de la API de la CFTC con hora de publicación.
- Mostrar derivados de CME en el sitio público: confirmación de CME o Databento.

**No debe anunciarse como capacidad real todavía**
- Detección de icebergs, spoofing, stops o intención detrás de una pared.
- Gamma o GEX «observado».
- Footprint «real» en vivo con Quantower: el complemento no se ha probado con el mercado abierto.
- Predicciones de TimesFM o Kronos, o cualquier score como probabilidad.
- Equivalencia con los indicadores de Bookmap o Quantower: solo se puede afirmar con el mismo proveedor, contrato, sesión y parámetros.

## 6. Solicitud al proveedor

Para Databento (soporte) y, si lo indican, CME Derived Data:

> Hello. I am a non-professional individual subscriber. I use CME GLBX.MDP3 historical data (trades, MBP-10, MBO) only on my own computer for personal study. Please confirm in writing: (1) whether I may display indicators derived from that historical data (for example, per-minute delta or a volume profile, never the raw prices) on a public, free, non-commercial educational website; (2) whether that requires a CME Derived Data License; (3) whether a local study app that does not route orders may use real-time CME data under the non-professional policy. Thank you.

Para Lucid (soporte), sobre la profundidad:

> Hello. Before buying Market Depth (CME only, $13/month): does it deliver the full 10-level CME book through Rithmic in Quantower, and does it renew monthly until cancelled? Thank you.

## 7. Protocolo de comparación entre plataformas

Comparar Bookmap, Quantower y este motor solo cuando coincidan: proveedor, símbolo, vencimiento, periodo, sesión, secuencia, granularidad, profundidad, filtro, paso de precio, reinicio del CVD y ancla. Diferencias esperadas aunque todo coincida: el VWAP de transacciones frente al de barras; TPO (tiempo) frente a perfil de volumen; operaciones ejecutadas frente a liquidez pasiva; MBP agregado frente a MBO. Una imagen parecida no valida los datos: se compara el valor numérico en la misma marca de tiempo.

## 8. Evaluación estadística

Antes de experimentar se fija el objetivo, el horizonte, la hora de disponibilidad, la población, los costes y una línea base (persistencia o regla simple). Particiones cronológicas con ventanas móviles, embargo cuando las etiquetas se solapan, un holdout que no se reoptimiza y registro de intentos. Probabilidades: Brier y calibración. Cuantiles: cobertura y pinball. Alertas: precisión, recall, tasa base y falsos positivos. Estrategias simuladas: spread, comisión, slippage, latencia, fills parciales, incertidumbre y drawdown. Si el modelo no supera la línea base y los costes fuera de muestra: «sin ventaja demostrada».
