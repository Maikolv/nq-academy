# Plan por fases del observatorio NQ Academy

## Estado vigente · 21-dic-2026, después del cierre

Esta sección sustituye el estado operativo de las notas anteriores. Trabajo local, **sin push**, sin compras, sin reiniciar el puente ni manejar Quantower/TradeSea. [Evidencia y pasos de activación](GUIA_NIVELES_Y_CORTES.md).

- Fase 5: lunes **INCOMPLETA en NQ/MNQ/ES/MES**. Respectivamente 12/12/12/13 huecos >60 s; cobertura real 6:16:07.412 / 6:15:07.170 / 6:13:54.349 / 6:13:17.687. No confundir casi 390 minutos entre extremos con cobertura continua. Informe privado `fase5-2026-12-21.txt`; 49 huecos por contrato, varios simultáneos.
- Fases 6/8: EN_ESPERA, cero días COMPLETA. No se prepararon umbrales ni ejecutó laboratorio real. Fase 6 exige día completo, contraste manual y «SÍ»; Fase 8, tres días completos y 30 cierres con neto conocido.
- Corrección A `ffd5503`: historial/libro fuera del ciclo emisor, cola conservada al reintentar, identificación/deduplicación de lotes y métricas de transporte/escritura. Build +332/332. Evidencia de recargas/descarte de cola; disparador inicial de los cortes **sin causa concluyente**. El registro antiguo no permite afirmar por intervalo si faltó HTTP o se retrasó el escritor. No cambió el umbral 60 s.
- B1 `75eb070`: los siete fallos corregidos, lectura opcional mediante importación diferida y cálculo en worker sobre archivos locales, sin bloquear el arranque del grabador. Build +337/337. B2 `f96f589`: niveles por sesión/contrato, permisos mínimos y dibujos solo `NQA `, build +343/343. B3 `c6d9cd7`: preferencias locales de activación/Londres sin perfil ni Supabase; build +345/345. Todas esas puertas tuvieron cero fallos y cero omisiones.
- Extensión 1.1.0: carga desempaquetada y service worker verificados en Chrome159 con perfil temporal; dibujo verificado con API simulada para cuatro raíces y panel a360/768/1920 sin desbordes. **La API/iframe de la pestaña personal y el dibujo real siguen pendientes**. Solo `activeChart`, formas y las lecturas `symbol`/`getProperties` autorizadas; jamás guardar, cambiar símbolo o enviar/modificar/cancelar órdenes. Ventanas incompletas llevan «parcial» visible, conforme a la respuesta del usuario. No se mezclan vencimientos ni se deducen del calendario.
- Puente vivo leído ~16:41: Node12612, inicio21-dic08:03, aviso por contrato activo. No contiene `transporte` y el endpoint nuevo devuelve404: aún no carga estas tandas. Compilación de ambos DLL a TEMP correcta; **sin instalación**. Activación por el usuario fuera de08:15–15:10: instalar, cerrar sesión/entrar, reabrir su espacio con los cuatro indicadores sin Run y recargar extensión. Guía enlazada arriba.
- **Decisión 22-dic-2026 (usuario): fase 3 Databento DESCARTADA de la operativa por presupuesto** (1,099.86 USD cotizados frente a tope de 10 USD). Prevalece sobre toda mención posterior de «cotizar el 22» o «esperar AUTORIZO»: no cotizar ni comprar. La automatización de cotización del 22-dic 15:10 debe eliminarse.
- Fase 3: cotización metadata15:49:46: trades4.96 +mbp-10 1094.90 = **1099.86 USD**, excede tope10. Saldo portal no verificado; cotización vencida. Cero compras/descargas de pago. La instrucción vigente prohíbe compras; tarea22-dic15:10 solo cotiza. Fase7 continúa bloqueada.
- Pendientes reales: nueva instalación/arranque por el usuario, observación de una sesión completa, audibilidad física, dibujo en TradeSea habitual, perfil/SL tras aviso del usuario. No se considera comprobada una única llamada real de guardado ni se manipulan órdenes para probarlo.

Actualización real21-dic01:57 México: publicado b7dd7bb (incluye62c54f4 y10e8378), build+331/331,0 omisiones. [CI Windows/Linux50734524891](https://github.com/Maikolv/nq-academy/actions/runs/50734524891) y [Pages50734523522](https://github.com/Maikolv/nq-academy/actions/runs/50734523522) success. Chrome público propio:48 mediciones, web/extensión, cuatro raíces y ambos objetivos a360/768/1920, confirmación de código antes de ALERTA sintética,0 errores/desbordes. Siete archivos servidos idénticos a los blobs del commit; la copia Windows usa CRLF en un fuente y no indica diferencia funcional. Evidencia privada: verificacion-publica-vencimiento-2026-12-20.json.

Reloj observado01:56: stripchart−0,0099446/−0,0104243/−0,0103092s y latencias81–301ms. El desfase grande ya no se reproduce; NO se acredita sincronización persistente: query/status sigue «sin sincronizar», Local CMOS Clock, sin última sincronización correcta. El agente no ejecutó servicios/config/resync ni atribuye quién cambió la hora. Node sigue2176/inicio20-dic15:22:49, sin por_contrato ni identidad en GET; nuevo inicio de sesión y perfil habitual siguen pendientes del usuario. Una latencia baja no certifica que todas las compuertas estén verdes (se requiere tick reciente, sesión y demás reglas).

## Cierre previo al lunes ·20-dic23:16 México

Prevalece sobre los diagnósticos históricos: el usuario instaló el indicador a22:46; el JSONL real consultado a23:15 contiene códigos explícitos coherentes en operaciones y libros de los cuatro instrumentos. No se publican registros ni precios: permanecen en datos-locales. No se reinstaló ni se manejó Quantower/Tradesea.

- `62c54f4`: el puente publica vencimiento recibido y sello por raíz en /estado; solo operación/libro válidos lo actualizan, nunca velas históricas. Identidad desconocida o distinta bloquea avisos, sin impedir grabación. Build+329/329,0 omisiones.
- `10e8378`: web/extensión proponen el código recibido y requieren clic explícito antes de habilitar avisos; el cambio observado muestra ROLLOVER_PENDIENTE, bloquea la selección antigua y carga solo parámetros del nuevo vencimiento al confirmarlo. Corregido Accept:application/json en la fuente: antes el servidor devolvía texto y se perdía telemetría. Sin red al abrir ni calendario para inventar códigos. Seis archivos; build+331/331,0 fallos/omisiones. Chrome real aislado: cuatro raíces, web/extensión, confirmación/rollover, LONG/SHORT y anchos360/768/1440/1920, sin errores ni desbordes. No acredita el perfil habitual.
- Despliegue real aún pendiente: a23:15 seguía Node2176, inicio20-dic15:22:49; /estado sin vencimiento ni supervision.por_contrato porque ese proceso conserva código previo. La nueva publicación no reinicia Node. El usuario cerrará/iniciará sesión fuera de08:15–15:10 y abrirá su espacio; después se verifican inicio/PID nuevos, cuatro supervisores, identidad y ticks crecientes. La grabación actual sigue recibiendo; no se reinició nada.
- Reloj a23:15: Local CMOS Clock, sin sincronizar, stripchart−7,714/−7,713/−7,715s. Latencias recientes7,8–7,9s. El usuario corregirá como Administrador; acceso denegado anterior no sincronizó. ROJO bloquea alertas como BLOQUEADO_POR_FEED; no corta JSONL. Umbral5s intacto.
- Comprobaciones locales ACTIVE, México: lunes21 08:00 (nuevo proceso/identidades),08:20 (cuatro ticks, existente),15:12 (fase5/postcierre/registro después15:10); martes22 15:10 solo cotización Databento. Requieren equipo/Codex disponibles; ninguna tarea compra ni maneja plataformas. Sin avisos nuevos08:30–15:00; retrasos de las comprobaciones matinales se difieren fuera del intervalo.

Acciones humanas, campos que bloquean avisos y comandos completos de reloj en [guía del lunes](GUIA_LUNES_2026-12-21.md). Falta confirmar reloj, nuevo proceso, recarga y parámetros del perfil habitual, audibilidad real y primer día completo de los cuatro. Fase6 solo propuesta tras COMPLETA, contraste manual y SÍ antes de aplicar; Fase8 tres días COMPLETA y30 cierres únicos con neto conocido. Rollover: referencia habitual CME15-mar-2027 y vencimiento19-mar; el panel cambia únicamente al recibir y confirmar el nuevo código, nunca por fecha.

## Publicación y preparación del lunes · cierre20-dic22:33 México

`bd0e097` publicado sobre `3352fe3` después de fetch (8/0) y build+327/327, cero omisiones. CI Windows/Linux50725895280 y Pages50725893092 correctos. Chrome público propio:24 mediciones de tarjetas LONG/SHORT de los cuatro,360/768/1920, campos y aviso presentes, HTML idéntico al build y cero errores/desbordes. Evidencia privada en datos-locales.

`c38688d` corrige únicamente el vencimiento del emisor: Name puede ser un alias; se aceptan códigos explícitos coherentes de Name/Id/Description, sin deducir fechas, en trade/libro/historial. Arnés sin red ni Quantower, compilación a TEMP sin instalar y build+327/327; CI Windows/Linux50728634842 y Pages50728632736 correctos. La regresión textual se actualizó sin retirar las verificaciones de solo lectura/semaforo. Seis archivos en esa tanda. **No instalado** en la plataforma: el usuario sigue los pasos de la [guía del lunes](GUIA_LUNES_2026-12-21.md) fuera de08:15–15:10.

Usuario confirma apertura sin Run; ticks de los cuatro recientes y crecientes después de reabrir. A22:32 seguía Node2176, inicio15:22:49, un vigilante16200, aviso global sin por_contrato. Corrección de precisión: los escritores se importan bajo demanda y GET no identifica su versión; no se acredita cuál cargó sin escribir. Un nuevo arranque de sesión manual carga código actual; el agente no reinició ni manejó plataformas. Conservar esta distinción sobre las notas históricas de «escritor antiguo».

Reloj diagnosticado sin modificar: Local CMOS Clock, sin sincronizar; NTP−7,70s frente a medianas recv−time7,879–7,903s. Desfase dominante, resto estimado176–200ms, sin garantía de latencia pura de proveedor. Umbral5s intacto; sincronización manual pendiente. La causa inicial de la pausa21:11 no es concluyente; recuperación21:48:44 tras nuevo proceso de Quantower21:45:54. Detalle y eventos Windows en la guía.

Preparación real pendiente del usuario: instalación de DLL si quiere resolver vencimientos, reloj, carga del supervisor por contrato y audibilidad, recarga del perfil habitual, objetivos/códigos/costes propios y prueba SL. La grabación no exige Chrome ni que las alertas estén habilitadas. Windows/Quantower/Codex disponibles08:15–15:10; comprobación08:20 ACTIVE, revisión15:01 y Postcierre15:05. Fases6/8 siguen esperando sus días y autorizaciones; nada de órdenes ni compras. La publicación está hecha antes del plazo; no se certifica una sesión completa futura.

## Cierre local LONG/SHORT · 20-dic-2026, 21:25 México

Prevalece sobre las notas históricas: dirección LONG/SHORT según el objetivo elegido por el usuario (entrada, SL, TP1/TP2, BE neto y 1–3 contratos dentro de DLL $200). Arriba significa LONG ↑; abajo SHORT ↓; sin objetivo no se autoriza un aviso. La dirección no se obtiene del precio, delta, CVD, MTF ni playbook. Los tres estados de cada regla y todas las compuertas permanecen; ESTIMADO_OHLC nunca acredita ALERTA. Sin vencimiento real recibido: «símbolo (sin vencimiento)» y bloqueo, sin fallback provisional.

Tandas locales: `5556c7d` corrige EOD vacío y la importación del formateador de la extensión (build +322/322); `0bb6094` normaliza la auditoría local (323/323); `2f94e39` conserva lado, ID y niveles del diario (324/324); `9a64565` añade etiquetas de listas y métricas LONG/SHORT/SIN_DIRECCION (327/327). Cero omisiones. Chrome con perfiles temporales propios comprobó las dos direcciones de NQ/MNQ/ES/MES, campos netos, contraste AA, cero errores y ausencia de desbordes a360/768/1440/1920. Se probó el módulo de extensión en aislamiento; el perfil habitual no se tocó. Máximo seis archivos por tanda; sin push.

El snapshot y JSONL nuevos conservan LONG/SHORT; registros sin lado mantienen null. El transporte del snapshot admite el escritor anterior sin repetir llamadas; el proceso vivo todavía usa su escritor y supervisión anteriores. Los campos nuevos y normalización se cargarán en su próximo arranque natural: no se reinició el puente ni la tarea. Ningún dato de mercado ni log de alertas se copia al perfil; el diario contiene declaraciones manuales del usuario.

Evidencia real de cierre: dos GET a21:24:57/21:24:59 México, HTTP200 y mismo inicio20-dic15:22:49. 252 velas en cada raíz, pero últimos ticks alrededor21:11:30 y sin avance en los dos GET (unos13,5min de antigüedad); vencimientos no emitidos y latencia registrada7,7–7,9s. No se certifica recepción actual ni preparación completa para el lunes. No se atribuye causa sin evidencia ni se toca Quantower/Tradesea. Detalle privado: `C:\datos-locales\verificacion-long-short-2026-12-20.json`.

Pendientes reales: perfil habitual y ↻ de la extensión fuera de la ventana protegida; objetivos/riesgo/costes propios; identificación del vencimiento en la fuente; recepción reciente de los cuatro; reloj y audibilidad del aviso por contrato. El lunes deben permanecer equipo sin suspensión/cierre de sesión, conexión y gráficos con indicador guardado desde08:15; Windows/puente hasta15:10 o fin del postcierre. Solo se ha confirmado por el usuario la persistencia del indicador MNQ al reabrir; no se inventa una prueba equivalente de los otros tres. No es necesario pulsar Run para un indicador persistente.

Fase6 sigue esperando un día COMPLETA de los cuatro, contraste manual y SÍ antes de aplicar. Fase8 conserva tres sesiones regulares COMPLETA revalidadas y30 operaciones cerradas únicas con neto conocido; solo se probaron fixtures, no se ejecutó el laboratorio real. Fases3/7 no se activan ni contratan; la decisión de excluir gamma sigue pendiente, sin datos ni proveedor autorizado.

## Cierre verificado del 20-dic: publicación y límites actuales

Comprobación posterior a apertura EJECUTADA20-dic17:05–17:09 México: dos GET separados17s acreditan ticks recientes y crecientes y velas mayores de cero en NQ/MNQ/ES/MES, grabación activa y mismo inicio15:22:49. Extensión real en perfil propio aislado bajo datos-locales: precio y distancia a VWAP disponibles en los cuatro, cero errores de consola; a17:09 volumen relativo pendiente de21 velas, sin reobservación posterior acreditada. No certifica el perfil personal ni el estado del botón Run. Velas cero no persistió: no se modificó Envio.cs, instaló DLL ni reinició el puente. El aviso independiente sigue sin cargar. Diagnóstico NTP17:15, tres muestras en lectura: reloj adelantado aproximadamente7,66s, que explica gran parte de la latencia indicada cercana8s; reloj y umbrales intactos. Corrección de hora pendiente del usuario. Una carpeta temporal propia quedó pendiente de limpieza tras EPERM y rechazo de revisión automática; sin procesos asociados encontrados. La grabación completa del lunes aún no está certificada. Detalles y evidencia privada en el cierre operativo.

Prevalece este bloque sobre las notas históricas que dicen «sin publicar», «extensión bloqueada» o atribuyen una causa desconocida al arranque. `a045d3a` integrado sin conflictos y con los seis JSON del bot intactos, mediante `ec39943` y fusión `a3ece66`; build y 312/312 pruebas por tanda. `a3ece66` publicado, CI Windows/Linux 50688652228 y Pages 50688650068 correctos. Chrome real: página pública idéntica al build, nueve mediciones a360/768/1920 sin desbordes ni errores; extensión nueva cargada en perfil temporal propio, tarjetas canónicas y cuatro contratos verificados. El perfil habitual requiere recarga manual; no se tocó.

`/estado` a16:21 México: grabación activa; proceso iniciado15:22:49 conserva aviso global, todavía no el de `65f00dd` por contrato. No se reinició nada. Windows registra cierre de sesión00:59:23 (LocalSessionManager23), suspensión Application API (Kernel-Power42), reanudación15:21:44, nuevo inicio de sesión15:21:45 (LocalSessionManager21) y tarea ejecutada15:21:46 con disparador Logon. Así se explica la terminación de los procesos de la sesión anterior y el nuevo arranque15:22:49; no consta qué aplicación solicitó aquel cierre. El historial operativo de la tarea está deshabilitado; Defender se actualizó después. Ticks/velas de mercado abierto y métricas reales quedan pendientes de comprobar después17:00. No se certifican días completos, calibración ni perfil real. Detalles, acciones del usuario y enlaces de evidencia en [CIERRE_2026-12-20.md](CIERRE_2026-12-20.md); resumen sin datos personales en [RESUMEN_MENTOR.md](RESUMEN_MENTOR.md).

Actualización 20-dic · aviso de cortes: supervisión independiente de NQ, MNQ, ES y MES, solo sonido y sin ventanas. Cada operación/libro recupera únicamente su contrato; una vela histórica no cuenta como recepción. Más de 120 s de silencio en RTH activa un único sonido por corte y contrato (incluidos contratos ausentes); nuevos cortes tras recuperación y sesiones posteriores vuelven a avisar. `/estado` informa relojes, cortes y resultado del sonido por contrato; la degradación del feed es individual y la bandera global queda reservada para caída de los cuatro. Pruebas con reloj y sonido simulados, copias temporales y puerto efímero. Sin push, reinicio del puente/tarea ni interacción con Quantower: la instancia en ejecución mantiene el aviso anterior hasta su próximo arranque natural. Audibilidad real y grabación completa de los cuatro siguen sin certificar.

Actualizado: 2026-12-19. Prevalece el cierre del 19-dic al final del documento. Databento22-dic vuelve a ser solo cotización y espera AUTORIZO importe; fase 6 solo propuesta, sin aplicar hasta «SÍ». No se envían órdenes.

Copia de trabajo duradera en este equipo (rama `observatorio`). Acceso directo «NQ Academy» en el escritorio.

## Fases

| Fase | Qué incluye | Estado | Quién | Costo | Falta |
|---|---|---|---|---|---|
| **0** | Retirar de GitHub Pages las velas de CME | ✅ Hecha y publicada (`b6eee7e`) | Claude | $0 | — |
| **0b** | Práctica pública con sesiones simuladas (no son el mercado) | ✅ Hecha y publicada (`0d6c079`) | Claude | $0 | — |
| **1** | Prueba en vivo local: puente + complemento con MNQ/NQ separados | ✅ Hecha el 16-dic con MNQ real: 662 velas de historial, operaciones y libro en vivo, 0 rechazados, 0 sin hora; la página mostró «puente local activo» | Claude | $0 | — |
| **1b** | Indicadores NQA en Quantower (9) | ✅ En NQ 5m, MNQ 5m, NQ 1H, ES 5m y MES 5m | Claude | $0 | Big Trades solo en vivo |
| **1c** | Sesiones automáticas en Tradesea (Asia, Londres, NY con máximo y mínimo) | ✅ Guardado y comprobado el 16-dic (recarga y pestaña nueva) | Claude | $0 | — |
| **2** | Publicar el observatorio (F4, catálogo, documentos, MNQ separado) | ✅ Publicada el 16-dic | Claude | $0 | Depende de la fase 1 |
| **3** | Calidad local y Databento | DESCARTADA POR PRESUPUESTO (decisión del usuario, 22-dic-2026): cotización MNQ.c.0 sesión NY 21-dic = trades 4.96 + mbp-10 1,094.90 = 1,099.86 USD, frente a tope de 10 USD | Usuario | Ninguna autorización vigente | No cotizar, comprar ni descargar Databento, ni pedir AUTORIZO, salvo que el usuario reabra la fase. Gamma del panel (fases 3+7) sigue apagada |
| **4** | Contrato v2 en el puente y el complemento | ✅ Hecha: contrato, hora de llegada, secuencia del puente, motivos de rechazo, conteos en `/estado`, hora en el libro y procedencia por columna en el footprint de F4 | Claude | $0 | Solo su prueba en vivo, que es la fase 1 |
| **5** | Repetición evento a evento sin mirar al futuro | 🟢 Software hecho: reloj virtual, pausa, velocidad ×0.5 a ×32 y `bridge\\repetir.ps1` (puerto 8766). Nuevos archivos por día local; los del 16 y 17-dic conservan nombre UTC. | Claude / Codex | $0 | Un día completo 8:30–15:00 UTC−6. Dejar Quantower desde 8:15 con el indicador MNQ guardado; no necesita Run. Windows/puente hasta terminar el informe posterior al cierre. |
| **6** | Profundidad e icebergs | 🟡 Software disponible; calibración real pendiente. Tras primer día regular COMPLETA revalidado genera fase6-propuesta-AAAA-MM-DD.md con conteos por hora, muestra de 30 min y candidato numérico | Codex automático / tú | $0 adicional | Contraste manual y profundidad L2 suficiente. NO aplica nada hasta «SÍ» |
| **7** | COT y macro | COT de CFTC + calendario macro disponibles; gamma sin datos/proveedor autorizado y exclusión definitiva pendiente. Lecciones intactas | Codex | $0 | Ninguna contratación de gamma |
| **8** | Laboratorio estadístico local | 🟢 Software y tarea silenciosa preparados: 3 días regulares COMPLETA revalidados + 30 operaciones cerradas únicas, neto conocido y TP/SL propios. Revalida antes de ejecutar y escribe resultados-plantillas.md solo en datos-locales | Automático | $0 | Tres días reales y snapshot del diario. Para crear la copia, tú pulsas Guardar diario local; no se copia el perfil automáticamente al abrir |
| **9** | Escáner canónico de las listas propias: alertas, riesgo y trazabilidad local, sin ejecución | Software local en T2–T4; pruebas sintéticas en verde; faltan datos reales/validación instalada | Codex / usuario | $0 | Elegir objetivo, vencimiento y riesgo propios; publicación pendiente de OK |
| **10** | Volumen profesional, glosario por tipos con sección Indicadores, guía PDF de indicadores y guardado automático del avance | ✅ Hecha el 16-dic: lección de volumen, glosario en 7 tipos (89 términos), PDF local con Quantower y Tradesea numerados, extensión con logo NQ; el avance de lecciones se guarda solo y hay botón «Guardar progreso» | Claude | $0 | — |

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

Pruebas: `node scripts/build.mjs` seguido de `node scripts/run-tests.mjs`. El runner descubre recursivamente `*.test.mjs` en `scripts/` y `bridge/`, exige al menos 183 casos y rechaza cualquier fallo o cancelación. Ambos workflows usan el mismo comando, sin expansión de comodines; Pruebas añade Windows y Linux con Node 24. Las omisiones se informan explícitamente; configurar CI no equivale a haberla ejecutado.

## Tradesea (gráfico MNQ 5m) — 16 de diciembre

El indicador nativo «Trading Sessions» de Tradesea marca solo las sesiones: Asia 18:00–03:00, Londres 03:00–09:30 y Nueva York 09:30–16:00 (hora de Nueva York), con etiquetas «H» y «L» en cada caja, proyección del máximo y mínimo, y máximo y mínimo del día anterior. Comprobado el 16 de diciembre tras recargar y tras cerrar y abrir una pestaña nueva.

Por qué fallaba: cambiar los ajustes de un indicador ya puesto no se guardaba en el diseño. Lo que sí quedó: guardar los ajustes como predeterminados («Defaults → Save as default»), quitar el indicador, volver a añadirlo desde «Indicators» y pulsar «Save» en el diseño. Si alguna vez vuelve a Tokio/Londres, basta con quitarlo y añadirlo otra vez.


Hallazgos de la prueba en vivo (16-dic): el reloj de este equipo va 3,4 s adelantado, así que la latencia medida (3,6 s) es casi toda desfase de reloj; la real ronda 0,2 s. El libro llega con 1 nivel por lado (el Level 2 es la fase 6). Las grabaciones quedan en `C:\datos-locales\eventos` y nunca se publican. En Strategies Manager hay otra estrategia, «Futuros Lab PAPER (A/B)», que no pertenece a este proyecto: no usar «START ALL».

Los pasos de la fase 1, como prompt para un agente y con la regla de no operar: [PROMPT_FASE_1.md](PROMPT_FASE_1.md).

### Escáner en Chrome: cómo instalarlo
1. Abre `chrome://extensions` y activa «Modo de desarrollador» (arriba a la derecha).
2. Pulsa «Cargar descomprimida» y elige la carpeta `extension` del repositorio.
3. Fija el icono y púlsalo: se abre el panel lateral. Necesita el puente abierto (acceso directo «NQ Academy») y el complemento en marcha en Quantower.
El puente solo acepta esta extensión (su clave fija el id); cualquier otra recibe 403.

## Datos sin pulsar Run (17-dic)

El indicador `NQA · Puente a la terminal (solo lectura)` (`bridge/quantower/PuenteInd.cs`) envía lo mismo que la estrategia, pero un indicador guardado en el gráfico arranca solo al abrir Quantower. Pasos, una sola vez: reiniciar Quantower, añadir el indicador al gráfico de MNQ y guardar el espacio de trabajo. Si la estrategia también está en Run no se envía doble: comparten turno. `bridge/siempre.ps1` mantiene abierto el puente con grabación; la tarea programada «NQ Academy - Puente» lo arranca al iniciar sesión en Windows (creada el 17-dic).

## Añadidos del 17-dic

- Historial de avisos (`nq2.avisos`): entrada, SL, TP y resultado se guardan con las reglas en el perfil; al abrir se muestran los de hoy.
- Resumen de sesión automático a las 15:05 de este equipo si hubo datos; en la repetición la hora sale de la sesión grabada.
- La página guarda el perfil con una sola llamada (`save_progress_si` en Supabase: escribe solo si nadie guardó antes; si no, devuelve lo que hay y la página combina y reintenta).
- `docs/notebooklm/`: un resumen de estudio por unidad para NotebookLM. Se regenera con `node scripts/notebooklm.mjs`.

## Puente estable y aviso de corte (18-dic)
- **Causa de los cierres:** la tarea «NQ Academy - Puente» abría una ventana de Terminal vacía; al cerrarla, Windows cerraba el puente (resultado `0xC000013A`). Reproducido el 18-dic cerrando esa ventana. Ahora la tarea arranca con `conhost.exe --headless`, sin ventana.
- **Registro:** `C:\datos-locales\puente-registro.log` anota cada arranque y cada cierre con su hora. Apagar o cerrar sesión en Windows sigue cerrando el puente: vuelve solo al iniciar sesión.
- **Aviso de corte:** de lunes a viernes, de 8:25 a 15:00, si pasan 2 minutos sin datos suena un aviso, sin ventana emergente. Una vez por corte; detalle en `C:\datos-locales\puente.log`.
- **Fase 5:** `node bridge/revisar-dia.mjs C:\datos-locales\eventos\eventos-AAAA-MM-DD.jsonl [--simbolo MNQ]` dice si el día quedó completo y lista los cortes.
- **Sin intervención:** desde las 15:01 (lunes a viernes) el puente revisa solo el día y deja el resultado en `C:\datos-locales\fase5-AAAA-MM-DD.txt`. Al arrancar también recupera el último día hábil cerrado sin informe válido; sigue con los anteriores hasta la primera grabación disponible. Si no hay grabación, el informe dice `INCOMPLETA` y que no se pueden medir duración ni cortes. Un error de ejecución o de escritura se muestra como `ERROR` y se reintenta después de un minuto.
- **Confirmación tras iniciar sesión:** `http://127.0.0.1:8765/estado` muestra el inicio del proceso, la grabación activa, la revisión de las 15:01 y el aviso solo sonoro. Windows y el puente deben seguir encendidos hasta que se genere el informe.
- **Resultados reales de supervisión:** `/estado` distingue la configuración de la última revisión terminada (hora, día y resultado), la revisión en curso y el último corte (detección, recuperación y resultado del comando de sonido), desde ese arranque. Que el comando termine correctamente no comprueba que se oyó. Demo y repetición no revisan, no avisan y no escriben en la carpeta de grabaciones.
- **Un solo vigilante:** `bridge/siempre.ps1` mantiene un mutex con nombre `Global\NqAcademy-Puente-Vigilante` durante toda su vida. Si la tarea se para y deja un PowerShell huérfano, otro vigilante sale sin arrancar otro puente. La parada real y su orden están documentados al comienzo del script: identificar los PID, detener primero el PowerShell vigilante, después sus cmd/node y por último retirar el conhost residual, con la tarea temporalmente deshabilitada.
- **Día de los archivos:** las nuevas grabaciones y sus informes usan la fecha local del equipo; las horas `recv`/`time` siguen en milisegundos UTC. Los archivos anteriores no se renombran. En UTC−6, los archivos antiguos de la sesión 8:30–15:00 ya usan el mismo día.
- **Activación controlada:** el reinicio se autoriza fuera de mercado, siguiendo la parada real. Nunca entre 8:15 y 15:01 de lunes a viernes. Comprobar un vigilante y `/estado` con «Última revisión (este arranque)» y «Último corte».
- **Festivos próximos:** 25-dic y 1-ene sin alarma ni revisión de una sesión inexistente; el 24-dic se captura 8:30–12:15 UTC−6 y se revisa desde 12:16. Calendario en `bridge/calendario.mjs` cubre hasta 31-dic-2027; las fechas 2027 se confirmaron contra la tabla oficial de CME (véase CALENDARIO_CME_2027.md); [horario CME](https://www.cmegroup.com/trading-hours).
- **Recuperación inicial:** los informes atrasados del 16, 17 y 18-dic pueden aparecer como INCOMPLETA; describen días antiguos fallidos, no un fallo nuevo. Los nombres UTC antiguos no se cambian.
- **Aviso visual autorizado:** además del sonido, un icono discreto en la bandeja de Windows muestra advertencia si hay corte o el puente no responde. No hay ventanas ni globos. El usuario puede tener que fijarlo fuera de los iconos ocultos; ver su icono no prueba por sí solo que llegue mercado.

## Analizador de escenarios y riesgo (19-dic)

Vista independiente en `herramientas/riesgo.html` y especificación en `docs/MOTOR_CONFLUENCIA_Y_RIESGO.md`. La política vigente permite alertas algorítmicas deterministas de las listas del usuario; ver MOTOR_CONFLUENCIA_Y_RIESGO.md. La UI neutral anterior queda pendiente de sustituir en T4. Los comparadores MTF quedan en laboratorio. El modo `--comparar-ciclos` del laboratorio queda apagado por defecto, sin ejecución real hasta tres días completos y treinta operaciones. A1/A2 en vivo, icebergs y gamma siguen desactivados; ninguna publicación aplica umbrales ni concede autorizaciones de las fases.

## Tandas locales (19-dic, sin publicar)

T1a `f33e5bb`: runner multiplataforma, puerto 0 directo para pruebas HTTP y entorno de subprocesos independiente de `NODE_TEST_CONTEXT`. Build correcto; 185/185 casos sin omisiones. T1b añade pruebas de paridad de las copias generadas de reglas/cobertura y transporte del perfil. No se reinicia el puente real ni se toca `Envio.cs`. Cualquier push requiere autorización explícita tras presentar diff y resultados. El modelo secundario MTF existente todavía no sustituye el CLC solicitado.

19-dic, código en disco aún sin activar en el puente vivo: `calendario.mjs` fija RTH 09:30–16:00 NY, IB hasta 10:30 y revisión cierre+1 min (15:01 México invierno, 14:01 verano). Archivos nuevos por America/Mexico_City; originales 16/17 mantienen nombre UTC. Horarios 2027 provisionales no certifican COMPLETA. A10 conserva sonido más icono discreto, sin ventanas.

CLC y riesgo se documentan en `CONTRATO_CLC.md`: nueve playbooks, OHLC estimado no apto para gatillos, gamma/icebergs bloqueados por fases. El panel de F10, extensión y herramienta comparte motor generado; faltar contexto, RVOL por franja o reacción real produce ESPERAR. No hay calibración real ni cambio de modo BE: SIN_BE sigue inicial. La extensión requiere ↻ solo cuando se termine la integración y se indique al usuario.

A1: backoff del vigilante 10/20/40/80/160/300 s tras fallos rápidos; vuelve a 10 s después de 60 s estable. Mutex y PARADA REAL se conservan. A5: tras revisar y como máximo una vez por minuto, comprueba tres días COMPLETA regulares con archivo presente, snapshot local `diario-snapshot.json` con 30 operaciones cerradas únicas y neto conocido, y reglas propias por contrato. Revalida las tres grabaciones antes del laboratorio; evita solapamientos y repeticiones, publica informe de forma atómica y nunca aplica umbrales. En 08:15–15:01 México se difiere. Sin snapshot/reglas/días, `/estado` y el registro muestran el motivo. Un candado abandonado se diagnostica por PID antes de retirarlo, sin matar procesos a ciegas. No se ejecutó con CME real.

Exportación del diario: `POST /diario-snapshot`, solo orígenes autorizados y puente en modo grabación, escribe atómicamente junto a eventos, en producción `C:\datos-locales\diario-snapshot.json`. Botón **Guardar diario local** en F10, herramienta y extensión; al confirmar, los guardados normales del perfil actualizan la copia en esa ventana, sin otro RPC. **Pausar copia local**, Desconectar o cerrar/recargar detienen la conexión. No se conecta al abrir, no copia notas/código de perfil, no inventa netos ni TP/SL. Contenido idéntico conserva mtime. Error conserva snapshot anterior. Código ensayado con fixtures temporales/puerto 0; el puente vivo NO se reinició y todavía no tiene la nueva ruta. No se creó el snapshot real ni se ejecutó laboratorio con grabaciones reales.

A7b: registrar una revisión en repetición exige clic explícito y no duplica su ID; no certifica una sesión de mercado. Metas 20/30 y porcentaje de repeticiones dentro del plan se muestran separados. Limpieza de Chrome espera el cierre del perfil temporal propio y reintenta bloqueos Windows; la prueba nativa confirma el handle abierto antes de ensayar el borrado.

19-dic, recuperación tras suspensión: la tarea debe conservar **Settings.Priority=4**, CPU/E/S/memoria normales, sin ventanas. El valor predeterminado 7 retrasó el propio motor PowerShell antes de leer el script en un equipo con poca RAM; ajustar CPU dentro del archivo no puede resolver esa fase previa. Copia de la tarea anterior en datos-locales. siempre.ps1 anota antes del mutex, diferencia duplicado de abandono y consulta TCP con API .NET sin CIM. La prueba del script completo fuerza muerte abrupta y arranque nuevo en temporales/puerto 0; no simula una suspensión real del equipo. La disponibilidad se confirma por HTTP, no por «En ejecución» ni por resultado 267009.

Continuación: CI-WIN corregido en c753a76 y validado por CI Windows/Linux, con 247/247 casos locales. El informe externo admite otra unidad sin aceptar destinos dentro del repo. Biblioteca muestra «Podcasts aún no cargados» porque audio/ no existe; no se publica audio supuesto. NotebookLM tiene seis fuentes: cinco unidades/51 lecciones intactas y unidad-5-recursos.md con glosario, TP/SL, Biblioteca y simulador extraídos de la página. Se regenera con node scripts/notebooklm.mjs y se enlaza desde Biblioteca. No se copió URL privada del cuaderno ni se cargó la fuente en la cuenta del usuario. Puente sin reiniciar durante estas tandas.

## Cierre autorizado · 19-dic-2026 (estado vigente)

- Podcasts: siete M4A reales copiados de Downloads, originales conservados, nombres piso-0 a piso-4, recursos y general. Título/unidad, audio controls preload=none y MIME audio/mp4. Total 95.509.676 bytes, mayor 19.426.023: ninguno supera 25 MB. Prueba de correspondencia exacta disco/lista y lectura de metadatos de los siete en navegador; audición humana pendiente.
- NotebookLM: seis fuentes del generador, incluida unidad-5-recursos.md. El usuario declara 21 recursos en su cuaderno; no se verificó esa cuenta ni se publicó su URL.
- Build: node scripts/build.mjs. Batería: node scripts/run-tests.mjs, 263/263 locales sin omisiones al cerrar. Prueba aislada: 52 medidas (11 vistas + herramienta + panel × 360/768/1440/1920), siete audios, cuatro contratos separados, cero desbordes/errores de consola. No acredita la extensión instalada o el perfil autenticado.
- Preparación: node bridge/listo.mjs --dia 2026-12-21 => LISTO; un vigilante, tarea Priority=4, HTTP200, escritura en eventos, sonido + testigo pasivo sin ventanas. Puente real conserva inicio 19-dic17:20:08; no se reinició. El audio local nuevo se cargará en su próximo arranque natural; la página publicada sirve los podcasts.
- Prueba E2E real HTTP en puerto 0 y temporales: grabación sintética, revisión 15:01 y recuperación de informe atrasado. No equivale a sesión CME real ni suspensión real.
- Tarea independiente NQ Academy - Postcierre: conhost --headless, Priority=4, 15:05 diario y al iniciar sesión, StartWhenAvailable, IgnoreNew; difiere 08:15–15:01 México. Primera ejecución real resultado0, espera datos. Genera propuesta fase6 sin aplicar y ejecuta fase8 solo con sus requisitos; no necesita reiniciar puente. Registro local postcierre.log y postcierre-ultimo.json.
- Fase5: informes listan primer/último evento, duración entre ellos, tiempo cubierto y cada hueco >60 s incluyendo extremos. Archivo ausente dice qué falta; no atribuye sin evidencia suspensión, caída o cierre de Quantower. Archivos nuevos por America/Mexico_City; originales16/17 sin renombrar.
- Calendario oficial NQ/MNQ confirmado para todo2027: prueba de los261 laborables y nueve fechas antes pendientes; 23-dic tiene RTH normal, no cierre anticipado. Fuentes en CALENDARIO_CME_2027.md; CME puede cambiar horarios.
- Fase3: automatización local Codex 24e5dd38-c25f-40cb-8646-77f8d93f8d43, ejecución única22-dic15:10 México; requiere equipo/Codex disponibles y acceso al portal para confirmar saldo. descargarAutorizado de bridge/databento-autorizado.mjs usa bridge/databento.mjs, cotiza ambos esquemas antes de gastar, recotiza antes de cada compra, limita total10USD incluidas reservas, registra ledger en ~/nq-databento-gastos.json. Crédito solo se acredita con lectura reciente del portal: ledger no demuestra saldo. Sin confirmación se detiene y avisa fuera de mercado. Hoy no se cotizó ni descargó nada real. MBO queda explícitamente fuera de la autorización; MBP-10 no lo sustituye.
- Histórico superado de confluencia: la UI neutral anterior se sustituye por el contrato canónico aprobado de alertas algorítmicas de las listas. Fase7 opción(a), COT+macro sin gamma operativo; lecciones conservadas.
- Guía exacta local C:\datos-locales\guia-indicador-y-sl.md. node scripts/verificar-sl.mjs solicita código oculto, hace una lectura load_progress y muestra SL/fecha declarada por lista/contrato; no demuestra por sí solo el número de escrituras previas de la UI. Perfil real espera el cambio del usuario y su aviso.
- Lunes21: Windows iniciado sin suspensión, Quantower MNQ con indicador guardado y Lucid Connected desde08:15 hasta15:10 México o hasta finalizar postcierre si tarda más. Chrome/Codex no son necesarios para grabar ni para postcierre Windows. No tocar la plataforma durante sesión. El22, Codex debe estar disponible para su encargo Databento.

## Contrato vigente del escáner · 19-dic-2026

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


## Continuación T2b–T5 · estado local

T2b 196759f (278 pruebas), T2c e139bb6 (280), T3a d910d65 (284), T3b ebb6b21 (289), T3c 055d1e9 (291), T4a dcddecb (292), T4b 6b541df (293), T4c 6945392 (294), T4c2 7209231 (295), T4c3 d9a07eb (298), T4d 0ce1069 (300) y T4e 2d62b28 (303), con build y batería completa por tanda <=6 archivos. Sin push. Fase5-config.json local exige NQ/MNQ/ES/MES separados; su lector es el proceso hijo del informe, sin reiniciar el puente.

Databento vigente: únicamente cotizar el22 y esperar AUTORIZO importe nuevo. La aprobación debe corresponder al total cotizado recientemente; un saldo o techo histórico no autoriza una descarga. Fases3/7 de datos siguen sin activarse; COT/macro existente no supone permiso de gamma. Fase6 espera primer día completo de los cuatro, contraste manual y SÍ antes de aplicar. Fase8 espera tres días completos y30 operaciones cerradas con neto conocido; auditoría cruza IDs/contratos declarados y nunca fabrica ejecuciones.

Fuentes nuevas: Quantower requiere vencimiento concreto para alertar; aliases no lo acreditan. Rithmic real queda bloqueado por entorno sin transporte autorizado. Hyperliquid se distingue como perpetuo no CME. Historial de alertas no viaja al perfil ni a backups del perfil; auditoría JSONL solo en datos-locales. El diario propio puede guardar traza opcional y costos declarados. Cuaderno privado: acción del usuario pendiente, sin solicitar URL.

T5 verificó64 mediciones aisladas (incluye tarjetas, SVG/JSON/tema y bloqueo),7 audios y cero errores de consola; extensión instalada/perfil y nuevo despliegue quedan bloqueados por entorno. Evidencia en C:/datos-locales/verificacion-t5-2026-12-20-055752.json. El proceso vivo no carga las rutas nuevas del servidor hasta su próximo arranque natural: no se autoriza reiniciarlo en esta continuación. Lunes21: equipo sin suspensión y Quantower con indicador guardado/Lucid Connected desde08:15; Windows y puente hasta15:10 o fin del postcierre. Sin necesidad de pulsar Run con el indicador persistente. Los cuatro deben recibir ticks; esto aún no se ha comprobado en mercado.


Cierre T5: origen/main0327e52 del bot integrado sin revertir cambios, en tandas7b7ff96 y8f780a5; build+304/304 en ambas. Sin push. Verificación independiente64 mediciones Chrome: correcta, puerta T5b build+304/304 verificada, sin fallos ni omisiones. Puente conserva inicio19-dic23:20:08.310UTC y supervisión activa. La comprobación08:20México del21 está activa para los cuatro contratos por separado. Cmd reproducible: node scripts/verificar-superficies.mjs --aislado; salud real: node scripts/verificar-superficies.mjs --real. Recargar ↻ extensión fuera08:15–15:01 después de revisar; rutas nuevas verificadas tras otro arranque observado, sin ordenar reinicios. CI publicada Windows/Linux correcta en96e3627; código local nuevo aún sin CI remota porque no se publicó.


Actualización de salud 20-dic21:43:23UTC: se observa otro arranque del puente,20-dic21:22:49.820UTC (15:22:49 México). No se ordenó un reinicio en esta continuación; no se atribuye causa sin evidencia. Un vigilante PID16200, un Node PID2176; tarea Running y prioridad4. Registro reciente31 líneas sin coincidencias de error/exception/fatal. HTTP200, supervisión activa y rutas motor-alertas/fuente-datos/panel-clc HTTP200: el bloqueo previo por rutas ya no aplica. Feed vacío en este arranque: no certifica recepción ni sesión real. Puerta final de código: build y304/304,0 fallos,0 omisiones; log temporal nqa-t5b-final-tests.txt. Sin push.
