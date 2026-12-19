# Plan por fases del observatorio NQ Academy

Actualizado: 2026-12-16. Cada fase se aplica solo cuando escribas **«Aplica la fase N»**. Ninguna fase compra datos, conecta cuentas ni envía órdenes. Si una fase tiene costo, lo decides tú antes de empezar.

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
| **3** | Calidad de datos (secuencia, horas, latencia, libro) | 🟡 Iniciada: `bridge/calidad.mjs` sobre datos reales grabados: 0 saltos, 0 horas que retroceden, 0 libros cruzados. Falta la parte de Databento (flags, snapshot MBO) | Claude | Databento: cotizar; solo con tu «AUTORIZO», tope 125 USD | Tu clave y tu «AUTORIZO» para Databento |
| **4** | Contrato v2 en el puente y el complemento | ✅ Hecha: contrato, hora de llegada, secuencia del puente, motivos de rechazo, conteos en `/estado`, hora en el libro y procedencia por columna en el footprint de F4 | Claude | $0 | Solo su prueba en vivo, que es la fase 1 |
| **5** | Repetición evento a evento sin mirar al futuro | 🟢 Software hecho: reloj virtual, pausa, velocidad ×0.5 a ×32 y `bridge\\repetir.ps1` (puerto 8766). Nuevos archivos por día local; los del 16 y 17-dic conservan nombre UTC. | Claude / Codex | $0 | Un día completo 8:30–15:00 UTC−6. Dejar Quantower desde 8:15 con el indicador MNQ guardado; no necesita Run. Windows/puente hasta terminar el informe posterior al cierre. |
| **6** | Profundidad en vivo (Level 2): icebergs, retiradas, heatmap | ✅ Hecha el 16-dic: **también en la página pública** (práctica En vivo, con el libro del perpetuo de Hyperliquid, no de CME); llegan 10 niveles por lado de MNQ (Rithmic Market Depth, CME Only). En Práctica → En vivo: mapa de calor de 4 minutos, retiradas de liquidez, posibles icebergs y operaciones grandes; tres medidas nuevas para tus reglas (página y extensión) | Claude | Add-on de Lucid (lo compraste tú) | Ajustar los umbrales con una sesión de Nueva York |
| **7** | Opciones (option flow), COT y macro con fuente autorizada | 🟡 COT de la CFTC y calendario macro con aviso de noticias ya publicados. Gamma: **descartado el Daily Bulletin de CME** (16-dic): sus condiciones de datos prohíben descargarlo con programas, calcular derivados y publicarlos | **Tú** eliges proveedor de opciones con licencia | COT y macro $0; opciones según proveedor | Solo el gamma: hace falta una fuente de pago con licencia, o dejarlo fuera |
| **8** | Laboratorio estadístico fuera del sitio | 🟢 Hecho el software (17-dic): `bridge/laboratorio.mjs` recorre una grabación evento a evento, sin mirar al futuro; por cada vez que una lista se cumple anota hora, entrada, SL, TP y el máximo a favor y en contra a 1, 5 y 15 minutos, y cuenta por día los movimientos de más de 30 puntos en 5 minutos sin ninguna lista cumplida, con la regla que los describiría. En vivo, `src/cobertura.js` da el mismo diagnóstico en la página y en la extensión («Sin cobertura», «Proponer regla», «Resumen de sesión») y el aviso muestra el resultado en curso. Comparaciones ≥ y ≤. Las reglas con su SL, TP y objetivo se sincronizan con el perfil, lista por lista (gana el cambio más reciente). El informe se guarda en `C:\datos-locales\resultados-plantillas.md`, nunca en el repositorio | Claude / Codex | $0 | Automático autorizado el 19-dic: espera 3 días COMPLETA regulares, 30 operaciones cerradas únicas con neto conocido y TP/SL propios por contrato; código local pendiente de cargar en el próximo inicio autorizado |
| **9** | Escáner de tus reglas: en la práctica (#sim) y como panel lateral de Chrome (carpeta `extension/`) | ✅ Hecho el 16-dic: lee el puente local, marca ✓/✗ cada regla que tú escribes y cuenta por lista. No decide entradas ni tiene órdenes | Claude | $0 | — |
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
- **Festivos próximos:** 25-dic y 1-ene sin alarma ni revisión de una sesión inexistente; el 24-dic se captura 8:30–12:15 UTC−6 y se revisa desde 12:16. Lista acotada en `bridge/calendario.mjs`, a actualizar para fechas posteriores al 3-ene; [horario CME](https://www.cmegroup.com/trading-hours).
- **Recuperación inicial:** los informes atrasados del 16, 17 y 18-dic pueden aparecer como INCOMPLETA; describen días antiguos fallidos, no un fallo nuevo. Los nombres UTC antiguos no se cambian.
- **Aviso visual autorizado:** además del sonido, un icono discreto en la bandeja de Windows muestra advertencia si hay corte o el puente no responde. No hay ventanas ni globos. El usuario puede tener que fijarlo fuera de los iconos ocultos; ver su icono no prueba por sí solo que llegue mercado.

## Analizador de escenarios y riesgo (19-dic)

Vista independiente en `herramientas/riesgo.html` y especificación en `docs/MOTOR_CONFLUENCIA_Y_RIESGO.md`. Indicadores y módulos puros MTF/riesgo, con pesos hipotéticos y compuerta de feed. El modo `--comparar-ciclos` del laboratorio queda apagado por defecto, sin ejecución real hasta tres días completos y treinta operaciones. A1/A2 en vivo, icebergs y gamma siguen desactivados; ninguna publicación aplica umbrales ni concede autorizaciones de las fases.

## Tandas locales (19-dic, sin publicar)

T1a `f33e5bb`: runner multiplataforma, puerto 0 directo para pruebas HTTP y entorno de subprocesos independiente de `NODE_TEST_CONTEXT`. Build correcto; 185/185 casos sin omisiones. T1b añade pruebas de paridad de las copias generadas de reglas/cobertura y transporte del perfil. No se reinicia el puente real ni se toca `Envio.cs`. Cualquier push requiere autorización explícita tras presentar diff y resultados. El modelo secundario MTF existente todavía no sustituye el CLC solicitado.

19-dic, código en disco aún sin activar en el puente vivo: `calendario.mjs` fija RTH 09:30–16:00 NY, IB hasta 10:30 y revisión cierre+1 min (15:01 México invierno, 14:01 verano). Archivos nuevos por America/Mexico_City; originales 16/17 mantienen nombre UTC. Horarios 2027 provisionales no certifican COMPLETA. A10 conserva sonido más icono discreto, sin ventanas.

CLC y riesgo se documentan en `CONTRATO_CLC.md`: nueve playbooks, OHLC estimado no apto para gatillos, gamma/icebergs bloqueados por fases. El panel de F10, extensión y herramienta comparte motor generado; faltar contexto, RVOL por franja o reacción real produce ESPERAR. No hay calibración real ni cambio de modo BE: SIN_BE sigue inicial. La extensión requiere ↻ solo cuando se termine la integración y se indique al usuario.

A1: backoff del vigilante 10/20/40/80/160/300 s tras fallos rápidos; vuelve a 10 s después de 60 s estable. Mutex y PARADA REAL se conservan. A5: tras revisar y como máximo una vez por minuto, comprueba tres días COMPLETA regulares con archivo presente, snapshot local `diario-snapshot.json` con 30 operaciones cerradas únicas y neto conocido, y reglas propias por contrato. Revalida las tres grabaciones antes del laboratorio; evita solapamientos y repeticiones, publica informe de forma atómica y nunca aplica umbrales. En 08:15–15:01 México se difiere. Sin snapshot/reglas/días, `/estado` y el registro muestran el motivo. Un candado abandonado se diagnostica por PID antes de retirarlo, sin matar procesos a ciegas. No se ejecutó con CME real.

Exportación del diario: `POST /diario-snapshot`, solo orígenes autorizados y puente en modo grabación, escribe atómicamente junto a eventos, en producción `C:\datos-locales\diario-snapshot.json`. Botón **Guardar diario local** en F10, herramienta y extensión; al confirmar, los guardados normales del perfil actualizan la copia en esa ventana, sin otro RPC. **Pausar copia local**, Desconectar o cerrar/recargar detienen la conexión. No se conecta al abrir, no copia notas/código de perfil, no inventa netos ni TP/SL. Contenido idéntico conserva mtime. Error conserva snapshot anterior. Código ensayado con fixtures temporales/puerto 0; el puente vivo NO se reinició y todavía no tiene la nueva ruta. No se creó el snapshot real ni se ejecutó laboratorio con grabaciones reales.

A7b: registrar una revisión en repetición exige clic explícito y no duplica su ID; no certifica una sesión de mercado. Metas 20/30 y porcentaje de repeticiones dentro del plan se muestran separados. Limpieza de Chrome espera el cierre del perfil temporal propio y reintenta bloqueos Windows; la prueba nativa confirma el handle abierto antes de ensayar el borrado.

19-dic, recuperación tras suspensión: la tarea debe conservar **Settings.Priority=4**, CPU/E/S/memoria normales, sin ventanas. El valor predeterminado 7 retrasó el propio motor PowerShell antes de leer el script en un equipo con poca RAM; ajustar CPU dentro del archivo no puede resolver esa fase previa. Copia de la tarea anterior en datos-locales. siempre.ps1 anota antes del mutex, diferencia duplicado de abandono y consulta TCP con API .NET sin CIM. La prueba del script completo fuerza muerte abrupta y arranque nuevo en temporales/puerto 0; no simula una suspensión real del equipo. La disponibilidad se confirma por HTTP, no por «En ejecución» ni por resultado 267009.

Continuación: CI-WIN corregido en c753a76 y validado por CI Windows/Linux, con 247/247 casos locales. El informe externo admite otra unidad sin aceptar destinos dentro del repo. Biblioteca muestra «Podcasts aún no cargados» porque audio/ no existe; no se publica audio supuesto. NotebookLM tiene seis fuentes: cinco unidades/51 lecciones intactas y unidad-5-recursos.md con glosario, TP/SL, Biblioteca y simulador extraídos de la página. Se regenera con node scripts/notebooklm.mjs y se enlaza desde Biblioteca. No se copió URL privada del cuaderno ni se cargó la fuente en la cuenta del usuario. Puente sin reiniciar durante estas tandas.
