## Contrato vigente del escáner · 19-dic-2026

### Aplicación solicitada20-dic · implementación por tandas locales

Regla6 autorizada: programar entradas deterministas exclusivamente de las listas y datos reales del usuario. No es criterio discrecional ni contiene transporte de órdenes. El aviso obligatorio, la taxonomía canónica, el objetivo arriba/abajo y el rechazo de ESTIMADO_OHLC se mantienen en web, extensión y motor. Los valores calculados no cambian contratos, SL o TP de una cuenta.

Política personal: dll_diaria=200 por defecto, editable; dll_restante=max(0,dll_diaria+min(0,pnl_diario_cerrado)). Riesgo por contrato=SL_pts×valor_punto+comisión_RT+slippage_ticks×valor_tick. Riesgo_op_max=min(presupuesto explícito, DLL restante, riesgo restante de índices). Cantidad=min(3,límite_del_perfil,max(0,floor(riesgo_op_max/riesgo_por_contrato))). Si falta presupuesto se pide elegir65/100/200; no se supone uno. Resultado0 conserva0 y NO_OPERABLE_CON_ESTE_SL. Se muestra tabla1/2/3 con SL máximo al tick, riesgo y porcentaje del DLL; equivalencia micro solo matemática y con costes del micro declarados. BE neto conserva redondeo al tick y advertencia por feed AMARILLO. Las protecciones adicionales deben mostrarse, nunca disfrazarse de otra fórmula.

El ranking ordenará únicamente candidatas válidas: estado ALERTA antes que PREPARAR; grado A+/A/B; porcentaje de reglas cumplidas sin ausencia crítica; R:R neto; distancia al nivel; contradicción entre índices y desempate estable por identidad. Precio alejado más de ttl_ticks invalida la candidatura. Parámetros iniciales visibles previstos: PREPARAR8ticks, ttl_ticks12, permanencia3s o cierre confirmado, cooldown180s y TTL60s. La ventana RTH y sus festivos proceden del calendario existente.

Actualización20-dic posterior: LONG ↑ exclusivamente de objetivo=arriba y SHORT ↓ de objetivo=abajo. La tarjeta, aviso e historial usan estado canónico separado del lado. Sin objetivo: SIN DIRECCIÓN, sin aviso. Sin vencimiento real recibido: símbolo (sin vencimiento) y SIN_DATOS_CONTRATO; queda cancelado el fallback provisional. PDH/PDL, POC y naked POC permanecen aislados por vencimiento. Gamma no disponible y su exclusión definitiva sigue pendiente de decisión del usuario; icebergs sin calibrar hasta Fase6; A10 solo sonido sin ventanas. Código del emisor y plataformas intactos. Evidencia local de las tandas y pendientes operativos en PLAN_POR_FASES.md y DEUDA_TECNICA.md; no certifica un día completo ni recepción actual.

El usuario sustituye la prohibición anterior de señales por un motor determinista que indica entradas exclusivamente a partir de SUS listas y datos reales. No es asesoramiento discrecional ni tiene API de órdenes. Texto visible obligatorio: «Alerta algorítmica de tus reglas · solo lectura · no ejecuta órdenes · sin garantía de acierto».

1. Salida canónica: ALERTA: LARGO/CORTO, PREPARAR: LARGO/CORTO, ESPERAR, NO_OPERABLE_RR_MENOR_1_5, NO_OPERABLE_CON_ESTE_SL, BLOQUEADO_POR_FEED, BLOQUEADO_POR_REGLA_DIARIA, BLOQUEADO_POR_PROTECCION, SIN_DATOS_CONTRATO. ALERTA_INVALIDADA es evento de ciclo de vida. Incluir entrada exacta, SL, TP1/TP2, BE neto, contratos, grado A+/A/B, lista, motivo, reglas_ok/faltantes/sin_dato.
2. Dirección de la lista: objetivo=arriba/abajo (confirmado). Precedencia objetivo de lista > sesgo MTF > playbook; nunca dirección sin lista. Si falta objetivo, solicitarlo al guardar. No convertir automáticamente una dirección antigua en autorización nueva.
3. Cada regla: CUMPLE/NO_CUMPLE/SIN_DATO. Cinta/libro/gamma/RVOL no disponibles son SIN_DATO, no incumplimiento ni permiso para emitir. ESTIMADO_OHLC nunca produce ALERTA.
4. Confirmación por cierre de vela o permanencia configurable; dedup contrato|lista|nivel redondeado|lado, cooldown180s por defecto, TTL e invalidación por SL efectivo/TP1 antes de reacción.
5. Semáforo ligado a /estado: VERDE normal, AMARILLO PRECAUCION_LATENCIA, ROJO BLOQUEADO_POR_FEED. Aviso salida_anticipada_flujo si desaparece el sostén confirmado de la lista; no modifica órdenes.
6. Vencimiento concreto obligatorio; no mezclar MNQZ6/MNQH7 ni PDH/PDL/POC/naked POC. Aviso de ventana de rollover no afirma migración de volumen sin observarla.
7. Exposición agregada NQ+ES con riesgo_max_simultaneo_indices_usd y aviso de alertas del mismo lado; parámetros separados para NQ/MNQ/ES/MES.
8. Contratos=min(limite_perfil,floor(riesgo_max/riesgo_por_contrato)); cero=>NO_OPERABLE_CON_ESTE_SL. BE neto: ceil(((comision_rt+slippage_usd)/valor_punto)/0.25-1e-9)*0.25. NQ20/MNQ2/ES50/MES5 USD/pt; tick0.25.
9. Log solo local C:\datos-locales\alertas-escaner.jsonl: id_alerta, contrato_vencimiento, lista, objetivo, nivel, SL/TP1/TP2, BE neto, latencia y reglas; Fase8 audita con el diario. Nunca CME/logs en repo o Supabase.
10. FuenteDatos: QUANTOWER_LOCAL/RITHMIC_TEST/REPLAY_LOCAL/HYPERLIQUID_PUBLICO. Slots gamma/GEX disponible=false hasta fases3/7 autorizadas y con datos reales; no comprar/inventar.

Decisiones confirmadas: Fase5 valida NQ/MNQ/ES/MES por separado. A10 solo sonido sin ventanas (sustituye icono discreto anterior). El cuaderno hoy público lo pasa a privado el usuario. Clave objetivo arriba/abajo confirmada. Fases6/8 esperan días reales; fase6 no aplica hasta SÍ. Databento22-dic solo cotización y espera AUTORIZO importe, sin descarga automática.

Puerta por tanda<=6archivos: node scripts/build.mjs + node scripts/run-tests.mjs + git diff --stat; commit separado. Si falla, detener y reportar sin avanzar. No push hasta OK explícito del usuario después de presentar evidencia. No tocar Envio.cs, lecciones, Quantower/Tradesea ni órdenes. No reiniciar puente/tarea ni pedir atención08:15–15:01lun-vie. No se autoriza reinicio real en estas tandas.

---

## Histórico técnico del evaluador MTF (no sustituye el contrato vigente)

# Motor de confluencia MTF, riesgo MNQ/NQ y laboratorio offline

Versión 1 · 19-dic-2026 · **analizador de escenarios y riesgo, solo lectura**.

Ningún indicador ni bot garantiza entradas «certeras». Los pesos, umbrales y criterios siguientes son **hipótesis iniciales**. Requieren validación fuera de muestra en Fase 8 y la calidad de datos autorizada en Fase 3. No se convierten en órdenes ni recomendaciones imperativas de compra o venta.

## Separación del sistema real

- Vista estática: [Calculadora y Evaluador MTF](../herramientas/riesgo.html). Sin librerías externas; IBM Plex Mono autoalojada bajo OFL en `assets/fonts`.
- Funciones puras: `scripts/indicadores.mjs`, `scripts/confluencia.mjs`, `scripts/riesgo.mjs`.
- Comparador explícito offline: `bridge/laboratorio-ciclos.mjs`; puerta CLI en `bridge/comparar-ciclos-cli.mjs`.
- No importa `Envio.cs`, no controla procesos, no escribe en Supabase, no utiliza una API de órdenes. Ninguna ruta activa A1/A2 en vivo.
- La página no consulta localhost automáticamente. Solo al pulsar «Leer puente local» hace GET de `/estado` con `Accept: application/json`. Una denegación de permiso o falta de telemetría bloquea el cálculo. Conviene resolver el permiso antes de la sesión.
- Los snapshots JSON se leen en memoria, sin subirlos ni persistir velas. «Copiar JSON» exporta parámetros del usuario y resultados, sin velas ni secretos. Solo las plantillas de perfil se guardan localmente, en una clave fuera de la sincronización del perfil real.
- El ejemplo es sintético y no incluye L2, absorción, delta, icebergs ni gamma. Un feed manual OK es **simulación**, no prueba de mercado real.

## Entrada de datos e indicadores

`evaluarConfluencia` recibe `ahora_ms` explícito y velas agregadas en `velas: {"1m":[],"5m":[],"15m":[],"1h":[]}`. Cada vela es `{t,o,h,l,c,v}`: **t es el cierre UTC en milisegundos**, no el comienzo. Se excluyen velas futuras o `cerrada:false`. Las temporalidades deben corresponder al mismo instrumento; el módulo no agrega ni mezcla símbolos.

También acepta `niveles:{vwap,pdh,pdl}`, componentes explícitos de una hipótesis manual y `microestructura` opcional. Cada componente tiene `{disponible:true|false,estado_dir:-1|0|1,calidad:0..1}`. Ausente significa no disponible; no se inventa un cero observado. Calidad o dirección inválidas se rechazan.

Métodos iniciales:

- Estructura MTF: posición del cierre y pendiente de EMA20, con 21 velas cerradas por marco; comparación del gatillo 1m/5m con 15m/1h. Un sesgo desconocido impide confirmar confluencia.
- Ubicación: voto respecto al VWAP y ruptura de PDH/PDL. Se necesitan los tres niveles y el precio del gatillo. No define entrada ni invalidación por sí solo.
- ADX/DMI: suavizado de Wilder, 14 periodos; mínimo 28 velas. Fuerza normalizada por ADX/40, acotada a 1.
- Bollinger: 20 cierres, desviación poblacional y 2 desviaciones. `%B=(c-inferior)/(superior-inferior)`; banda plana da 0.5. Contracción <80% y expansión >125% del ancho medio reciente. Son parámetros iniciales, no predicciones.
- RSI: Wilder de 7, 14 y 21 periodos; votos >55 / <45. Serie plana 50; nunca convierte calentamiento insuficiente en dato real.
- Stoch RSI: RSI14, ventana14, suavizado K3/D3. Oscilador plano 50.
- Divergencias: dos pivotes estrictos con dos velas a cada lado, confirmadas **dos velas después**. Precio/RSI tiene peso 9; precio/delta solo se acepta como componente explícitamente disponible, sin simular CVD.
- Régimen: `movimiento_acelerado` si el rango reciente supera 3 ATR; después agotamiento RSI extremo, expansión de Bollinger, tendencia ADX>=25 o rango. Puede recibirse un régimen explícito de un snapshot; debe estar fechado y documentado por el usuario.

## Matriz exacta (base 100)

| Familia | Componente | Peso |
|---|---|---:|
| Sesgo y estructura MTF (25) | Alineación MTF | 15 |
| | VWAP/PDH/PDL | 10 |
| Tendencia y volatilidad (20) | ADX/DMI | 12 |
| | Bollinger | 8 |
| Momento y agotamiento (15) | RSI multiperíodo | 9 |
| | Stoch RSI | 6 |
| Divergencias (15) | Precio/oscilador | 9 |
| | Precio/delta acumulado, opcional | 6 |
| Microestructura y flujo (25) | Presión volumen/libro L2 | 8 |
| | Delta/absorción | 7 |
| | Icebergs, bloqueados hasta Fase 6 aprobada | 5 |
| | Gamma, bloqueado hasta Fases 3 y 7 | 5 |

La vista fuerza las aprobaciones a `false`. El módulo puro permite describir aprobaciones explícitas para ensayos unitarios; ello no cambia las fases ni habilita nada en producción.

```
peso_efectivo(i) = disponible(i) ? peso_base(i)/suma_pesos_disponibles*100 : 0
score_direccional = suma(estado_dir(i)*calidad(i)*peso_efectivo(i))
cobertura_datos = suma_pesos_disponibles   // 0..100, antes de renormalizar
```

El score queda entre -100 y +100. El redondeo a diez decimales elimina ruido binario en los límites exactos; la presentación usa dos. Por familia, la dirección es el signo de sus aportes base netos; la calidad es su valor absoluto dividido por el peso disponible de esa familia. La cancelación entre factores reduce su confirmación.

- `ESCENARIO_CONFLUENTE`: |score|>=70, cobertura>=60, al menos **3 familias** del mismo signo y calidad>=0.5, sesgo 15m/1h disponible y sin contradicción, sin veto.
- `ESCENARIO_EN_VIGILANCIA`: |score|>=45 sin confirmación suficiente (también >=70 con cobertura insuficiente).
- `ESPERAR`: |score|<45 o contradicción MTF severa. Un único indicador jamás confirma por sí solo.
- Se devuelven cobertura, pesos efectivos, familias, factores a favor/en contra y confirmaciones faltantes.

### Vetos, en orden

1. **BLOQUEADO_POR_FEED**: dato ausente, corte activo, modo degradado, latencia o tiempo sin tick por encima de los límites configurables (inicialmente 5,000 ms cada uno). Límites NaN, negativos o infinitos fallan cerrados. La telemetría se toma por símbolo; actividad de NQ no acredita MNQ. La página suma la antigüedad desde la última respuesta para no mantener un OK congelado.
2. **BLOQUEADO_POR_PROTECCION**: ventana macro, movimiento acelerado, RSI>=85 contra una hipótesis larga o <=15 contra una corta, extremo manual, día sin sesión, día de cierre anticipado o calendario fuera de cobertura. Noticias aceptan `{hora_ms,antes_min,despues_min}`; márgenes por defecto 15/15 minutos. El calendario acotado cubre 19-dic–3-ene, a ampliar con fuente oficial.

Los dos vetos fuerzan `accion:ESPERAR` y se propagan a riesgo. También ESPERAR o EN_VIGILANCIA bloquean la calculadora. Se borran cantidades/niveles anteriores del resultado; no se reutiliza un plan viejo.

## Riesgo determinista

Instrumentos: MNQ=$2/pt y $0.50/tick; NQ=$20/pt y $5/tick. Tick en ambos: 0.25. Entrada y TP deben estar en tick; SL estructural admite decimales y se aleja conservadoramente.

```
buffer = buffer_ticks*0.25  // o atr*mult_atr
SL bruto = largo ? sl_base-buffer : sl_base+buffer
SL efectivo = largo ? floor(SL bruto/0.25)*0.25 : ceil(SL bruto/0.25)*0.25
sl_pts = abs(entrada-SL efectivo)
slippage_usd = slippage_ticks*valor_tick      // total estimado, no por cada lado
riesgo_por_contrato = sl_pts*valor_punto + comision_rt + slippage_usd
dll_restante = dll_activo ? max(0,dll_limite+min(0,pnl_diario)) : Infinity
dll_restante_seguro = max(0,dll_restante-reserva_dll_usd)
eod_buffer_seguro = max(0,eod_buffer_usd-reserva_eod_usd)
riesgo_max_efectivo = min(riesgo_configurado,dll_restante_seguro,eod_buffer_seguro)
contratos = min(limite_contratos,floor(riesgo_max_efectivo/riesgo_por_contrato))
```

El conteo se calcula con presupuesto en centavos redondeado hacia abajo y riesgo por contrato hacia arriba: nunca fuerza un contrato ni excede el presupuesto por ruido decimal. Cero devuelve `NO_OPERABLE_CON_ESTE_SL`. DLL apagado se representa por `dll_activo:false,dll_restante:null` en JSON (la fórmula usa infinito). El buffer EOD **real disponible** es un dato explícito; el drawdown de la plantilla no se sustituye por ese saldo.

Geometría obligatoria: largo `SL efectivo < Entrada < TP1 <= TP2`; corto inversa. SL base en el lado incorrecto también se rechaza. Un escenario direccional opuesto a la hipótesis bloquea el cálculo. Los TP muestran puntos, ticks, bruto, costos totales, neto y `R:R neto=beneficio_neto/riesgo_total`. Comisión RT y slippage se cargan una sola vez por contrato.

```
margen_consistencia=max(0,tope_diario_consistencia-max(0,pnl_diario))
pts_max=floor(((margen_consistencia/contratos)+comision_rt)/valor_punto/0.25)*0.25
tp_max_diario = largo ? entrada+pts_max : entrada-pts_max
```

Esta fórmula del tope usa neto **tras comisión**. El slippage reduce el neto estimado y se indica expresamente, sin añadirlo dos veces. Si un TP rebasa el precio límite se muestra la alerta, aunque la pérdida diaria estimada sea admisible.

### Plantillas editables, no contratos certificados

- Tradeify25k: objetivo1,500, consistencia40% y tope operativo derivado600; EOD1,000; límites iniciales1 NQ/10 MNQ. DLL apagado inicialmente, con campo600 editable.
- LucidFlex25K: EOD1,000; interruptor DLL opcional600, inicialmente apagado. Objetivo, consistencia y límites editables; consistencia inicial sin regla.
- $600 es un **tope operativo sobre el objetivo de la plantilla**, no una afirmación de que la fórmula contractual de consistencia siempre sea ganancia diaria/objetivo. No aumenta por ganancias intradía el DLL disponible. El usuario puede cambiar su límite explícitamente.
- Referencias consultadas19-dic: [Tradeify Select](https://help.tradeify.co/en/articles/12853921-select-evaluation-accounts), [LucidFlex drawdown](https://support.lucidtrading.com/en/articles/12945815-lucidflex-drawdown), [LucidFlex personalización](https://support.lucidtrading.com/en/articles/16226050-lucidflex-customization). Las modalidades/fases de cuenta varían; el DLL600 es un valor solicitado editable.

## A1/A2: solo laboratorio, desactivados en vivo

Promediar en pérdida aumenta exposición y puede violar DLL o el piso de EOD incluso si termina en ganancia. Por eso no existe interruptor A1/A2 en la calculadora ni conexión del comparador con ejecución. Nada se activa automáticamente después de un resultado favorable.

`node bridge/laboratorio.mjs --comparar-ciclos ...` selecciona expresamente el comparador. Sin esa bandera se conserva el laboratorio anterior. **No ejecutar sobre datos reales ni sacar conclusiones de Fase 8 hasta tres días COMPLETA reales, 30 operaciones del diario y aviso del usuario.**

La puerta exige informes COMPLETA y vuelve a verificar cada grabación. Las operaciones del diario son objetos `{id,cerrada:true,pnl_neto_usd}`, 30 IDs únicos. Se necesitan snapshots de escenarios propios fechados: `{t,senal_inicio:{dir,sl,tp1,tp2},contexto_mtf,agotamiento,feed_ok,proteccion,atr,regimen}`. Se consume cada señal una sola vez; solo se usa el último snapshot con t<=evento y vigencia configurable (60s inicial). No se deriva contexto ficticio de una operación cruda sin información suficiente.

Ejemplo de invocación futura (no ejecutado durante el desarrollo):

```powershell
node bridge/laboratorio.mjs --comparar-ciclos C:\datos-locales\eventos\eventos-2026-12-21.jsonl C:\datos-locales\eventos\eventos-2026-12-22.jsonl C:\datos-locales\eventos\eventos-2026-12-23.jsonl --diario C:\datos-locales\diario-canonico.json --config-ciclos C:\datos-locales\config-ciclos.json --escenarios C:\datos-locales\escenarios-fechados.json --simbolo MNQ --salida C:\datos-locales\comparacion-ciclos.json
```

Las rutas reales de grabación e informe se limitan a `C:\datos-locales`. El modo sin requisitos devuelve `DATOS_INSUFICIENTES`, sin abrir grabaciones. Las pruebas usan exclusivamente fixtures sintéticos fuera de esa carpeta.

### Supuestos de comparación reproducibles

- Ambas estrategias reciben las mismas señales propias. Una sola posición/ciclo por estrategia; se omiten señales nuevas mientras el ciclo siga abierto.
- SL estructural original fijo: nunca se aleja para alojar adicionales. A1 y A2 requieren, cada uno, distancia>=max(mínimo_pts,ATR*mult), contexto MTF igual a la dirección, agotamiento explícito, feed válido, ninguna protección y suficiente presupuesto DLL/EOD/exposición. ATR o contexto ausente impide añadir. Máximo dos adicionales; no se añaden tras TP1.
- TP1 cierra floor(cantidad/2), mínimo un contrato; TP2 cierra el resto. Con un contrato, cierra en TP1. Un salto que cruza ambos paga TP1/TP2 a sus niveles, sin inventar mejora de precio. SL cruzado se valora al primer precio adverso observado, más los costos configurados.
- Corte programado a15:59 NY, antes de16:00. La falta de un tick que permita acreditar el cierre programado genera compuerta fallida; no se vende ni cierra una cuenta real.
- MAE/MFE en puntos respecto a la entrada inicial, para comparar sin que el promedio móvil esconda excursiones. Exposición=integral contratos*minutos. Duración p95 por rango más cercano; costos RT+slippage una vez por contrato cerrado.
- DLL se mide sobre el neto diario. El piso EOD se recalcula con cierres y se verifica también durante la sesión sobre equity marcada; es una simulación normalizada, no copia de un saldo real o de todas las modalidades de fondeo.
- PF es null si no hay pérdidas observadas: no se finge una estimación infinita favorable. Sharpe diario usa media/desviación muestral sin anualizar; vale0 si no se puede estimar. Tres días son un mínimo operativo, no una prueba estadística de solidez.
- Desgloses por régimen, franja NY y día muestran métricas medibles del subconjunto; no inventan un DLL/EOD/Sharpe diario por régimen. Los drawdowns/violaciones completos están en las dos estrategias globales.

### Veredicto y esquema

Esquema formal: [`laboratorio-ciclos.schema.json`](laboratorio-ciclos.schema.json). Se conservan los campos obligatorios del encargo en snake_case. PF y distancias sin muestra son null, documentado como no estimable; no se convierten en evidencia favorable.

Compuertas duras: >=3díasCOMPLETA y>=30ops; cero violaciones DLL/EOD de ambas estrategias; DD EOD ciclo<=1.10*única; DD intradía ciclo<=0.80*DLL activo; exposición<=límite; no más violaciones de consistencia; cierre plano antes del fin NY.

Ventajas obligatorias: expectativa ciclo>=1.10*única si única>0 (si no, ciclo>0); PF ciclo>=max(1.25,PF única); Sharpe ciclo>=única; p95 dentro del límite configurado (60min inicial); sin colapso de régimen. Hipótesis explícita de «colapso»: al menos5 operaciones por estrategia en cada régimen y expectativa ciclo>=0 y>=50% de max(0,expectativa única). Sin esa muestra o sin PF estimable: `DATOS_INSUFICIENTES`, no aprobación por ausencia de evidencia.

Con evidencia suficiente y una compuerta/ventaja fallida: `RECHAZADA_MANTENER_ENTRADA_UNICA`. Solo si pasan todas: `CANDIDATA_PARA_REVISION_OOS`. Siempre `requiere_si_del_usuario:true`. La etiqueta candidata pide revisión fuera de muestra; no autoriza operar ni aplicar umbrales.

## Verificación

Ejecutar `node scripts/build.mjs` y `node --test scripts/*.test.mjs`. Las pruebas nuevas cubren indicadores, pesos, cobertura, confirmación, vetos, fórmulas de riesgo, costos, cero contratos, veredictos, esquema, interfaz funcional y tamaños360–1920. El navegador de prueba usa perfil temporal, feed sintético interceptado y portapapeles simulado: no consulta el puente real ni lee datos de `C:\datos-locales`.
