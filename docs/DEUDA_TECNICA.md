# Deuda técnica y pruebas faltantes

Lista viva del revisor. Codex la vacía poco a poco; al cerrar un punto, bórralo y deja el commit que lo resolvió en el mensaje.
Severidad: **alta** = puede perder una grabación o engañar al usuario · **media** = falla en un caso real poco frecuente · **baja** = limpieza.

Revisión integrada el 18-dic: los cambios pendientes de `/estado` y sonido ya se publicaron en `20d2d42`. El duplicado se retiró a las 22:39 y quedó un vigilante. Se integran A1 (mutex y parada real), A5 (recuperación de informes), A2 (últimos resultados), A3 (HTTP en vivo/demo/repetición) y A4 (fecha local coherente en grabación y revisión), ampliando las pruebas existentes: siguen siendo 144. No se reinicia la instancia real: la activación del código nuevo queda para el próximo arranque. El mutex no puede proteger retroactivamente al PowerShell antiguo que ya corre.

## Abiertos

| # | Fecha | Severidad | Dónde | Qué pasa | Qué haría falta |
|---|---|---|---|---|---|
| — | — | — | — | Sin deuda CI-WIN de código pendiente. | [CI Windows/Linux correcto](https://github.com/Maikolv/nq-academy/actions/runs/50553742781) para c753a76. |

19-dic: A6 tiene arnés ejecutable contra `Envio.cs` original, sin red ni Quantower (61 s simulados en el reloj de la instancia, constante real de 60 s intacta). A7 muestra hora local y UTC. A8 escribe nuevos mensajes UTF-8 sin alterar el registro histórico. A9 mide durante la lectura y pasa un millón de líneas con heap de 32 MB. A10: el usuario eligió añadir una señal visual discreta; se añade NotifyIcon sin ventanas ni globos. Pruebas nuevas separadas en `scripts/puente.test.mjs`; no se calibran ni ejecutan fases pendientes.

## Sin comprobar en real
- La revisión de las 15:01 nunca se ha disparado en un cierre de mercado.
- El aviso de corte nunca ha sonado por un corte real.
- El puente no ha grabado todavía una sesión entera con la tarea nueva (solo 2 horas sin mercado).

## Incidente tras suspensión · 19-dic

- Windows registra suspensión 11:08:15 y reanudación 16:48:47. No hay prueba de quién terminó el vigilante antiguo y sus hijos; no dejaron cierre. Un resultado de tarea 267009 significa que sigue ejecutándose, no que el puerto responda.
- El PowerShell nuevo PID 26492 nació 16:48:56; eventos 40961/40962 sitúan su motor en 16:53:44–16:59:43 y el script 4104 en 16:59:44. El mutex ya estaba adquirido cuando registró 17:03:48; no era un candado retenido para siempre. Testigo registrado 17:08:08, Node 17:14:53, HTTP desde 17:15:14. RAM libre observada 505676 KB de 6174988 KB.
- La tarea heredaba prioridad 7 (BelowNormal, E/S y memoria bajas), documentada por [Microsoft](https://learn.microsoft.com/es-es/windows/win32/taskschd/tasksettings-priority). Prioridad CPU normal en el vigilante vivo permitió avanzar, pero solo Settings.Priority=4 corrige también el arranque del motor y prioridades heredadas. Configuración persistida en 4; copia previa únicamente en datos-locales. No se cambiaron programas ajenos ni políticas de energía.
- siempre.ps1 registra antes del mutex mediante .NET, diagnostica recuperación/duplicado y consulta escuchas TCP sin autoload CIM. Prueba Windows ejecuta el vigilante completo con mutex propio, carpetas temporales y servidor sintético en puerto 0; mata al dueño sin finally y verifica nuevo arranque, HTTP y exclusión de duplicados. No provoca suspensión real ni toca Quantower.

## Publicación del 19-dic tarde y parada de la secuencia

- a46eaca: recuperación cargada, tarea Priority=4, un vigilante/un Node/un testigo; HTTP inicio 17:20:08. Build y 246/246 locales, sin omisiones. No está comprobada la recuperación de una suspensión real posterior ni la causa de muerte del vigilante anterior.
- origin/main cbd1360 integrado en fe25685 sin revertir sus seis fuentes; reconstrucción be63ef8 enviada a main. [Pages desplegado](https://github.com/Maikolv/nq-academy/actions/runs/50553230907); HTTP público 200 con enlace herramientas/riesgo.html y campo «Enlace a tu cuaderno».
- [Pruebas 50553233682](https://github.com/Maikolv/nq-academy/actions/runs/50553233682): Linux correcto, Windows falló en «Auto laboratorio: revisión y proceso hijo reales sobre tres sesiones sintéticas en tmp». La protección confundía unidades distintas; no se escribieron datos CME en el repo. CI-WIN se corrige reconociendo rutas relativas a un padre y rutas absolutas entre unidades; pruebas portables C:↔D:, hijos, raíz y nombres que empiezan por dos puntos. Se conserva la prohibición de guardar dentro del repo. La continuación de podcasts/sexta fuente exige validar esta corrección primero.

## Histórico: continuación tras corregir CI-WIN (superado por cierre actual)

- c753a76: build + 247/247 locales; Pruebas Windows/Linux 50553742781 y Pages 50553741619 correctos. Se continuó después de ese resultado.
- No existe audio/ ni hay archivos de podcast para publicar: Biblioteca muestra «Podcasts aún no cargados». No se generó audio ni se descargaron archivos; reproducción real y duración del podcast de NotebookLM siguen sin comprobar. No hubo archivos mayores de 25 MB que subir.
- Generador ampliado a seis fuentes: unidad-5-recursos.md reproduce el glosario completo y texto público de TP/SL, Biblioteca y simulador, con puntos clave, reglas, cifras y autoevaluación. Las cinco unidades y 51 lecciones previas no cambian. La nueva fuente se enlaza en Biblioteca; no se accedió al cuaderno privado ni se copió su URL. Su carga en NotebookLM sigue pendiente del usuario.
- Puente sin reinicios durante esta continuación; no se operó Quantower ni Tradesea. Las comprobaciones reales de sesión/corte/suspensión indicadas arriba siguen pendientes.

## Cierre actual · 19-dic-2026

- Siete podcasts reales publicados desde audio/ (8f724bd/52b694e), 95.509.676 bytes en total, ninguno >25MB, originales conservados. Correspondencia disco/lista y metadatos probados; no se escuchó su contenido. Seis fuentes NotebookLM;21 recursos en el cuaderno según el usuario, cuenta no verificada.
- 7d812c7: 52 mediciones de superficies/anchuras, cuatro contratos separados y siete audios sin errores/desbordes; aislamiento no certifica extensión instalada/perfil real. Negro/ámbar/IBM locales conservados.
- 2472b42: guía local y verificar-sl.mjs, un load_progress, código oculto no persistido, solo lectura. SL real y número de escrituras de su UI pendientes del aviso del usuario.
- b1ce446: listo.mjs y E2E sintético completo puerto0/temporales; LISTO en equipo real. 2dd1548: calendario oficial2027, 261 laborables cubiertos y nueve fechas resueltas. Archivo de respuesta CME solo en datos-locales.
- dae60f6/12429eb: diagnóstico neutral en panel compartido y herramienta, sin puntuación/alertas direccionales; experimentos MTF solo laboratorio. 0ab4df8: fase7 COT+macro, controles/niveles gamma operativos retirados, lecciones intactas.
- c4f94be: propuesta fase6 automática, conteos por hora y muestra30min; recuento manual queda PENDIENTE, nunca se fabrica. Sin L2 suficiente no se declara calibración. Tarea Postcierre independiente15:05/logon, oculta, prioridad4, resultado0; espera datos, no reinicia puente. Fase8 conserva guardas3días+30operaciones+TP/SL propios. Snapshot real aún debe confirmarlo el usuario en Guardar diario local.
- 85daef9: Databento limitado al22-dic15:10, MNQ.c.0 sesión21-dic14:30–21UTC trades+mbp10, <=10USD TOTAL de crédito real confirmado. Automatización activa, id24e5dd38-c25f-40cb-8646-77f8d93f8d43. Si el portal/clave/saldo no están disponibles se detiene sin compra. MBO no autorizado ni validado; esa parte de fase3 no se puede dar por concluida con MBP10. Sin compra/cotización real hoy.
- Build +263/263 locales sin omisiones. No se reinició puente: inicio real19-dic17:20:08. Ruta audio nueva en disco pendiente de próximo arranque natural del puente; no afecta grabación actual.

Permanecen sin comprobar en real: sesión completa de mercado, corte audible/visible, recuperación tras suspensión real, extensión instalada, sincronización SL real y saldo Databento del22. Ningún ensayo sintético los sustituye.

## Corrección de podcasts y puntuación · 19-dic-2026

- Corregidos los dos fallos de d956589: audio con `src` directo y `preload="none"`, sin `<source>` hijo; Biblioteca conserva conectados los nodos de `#nblm-podcasts` y sus contenedores durante sus redibujados. No se corta la reproducción por `render()`, carga de market/feed ni actualización de notas de Biblioteca.
- Prueba de regresión en Chrome real, perfil temporal y service worker activo: carga nueva de Biblioteca con market/feed/academy retenidos, clic en Play nativo, avance de `currentTime` antes de liberar datos, identidad del audio y reproducción conservadas tras `render()` y `biblioteca()` forzados y tras liberar datos; cero eventos pause. Chrome de prueba silenciado, sin usar el perfil del usuario. Antes del arreglo la prueba reprodujo la falta de src y, después de corregir src, el reemplazo del audio al redibujar.
- Verificador de superficies adaptado al src directo; inventario de siete archivos/reproductores conservado. En el párrafo de niveles únicamente se añade el punto después de «guardada».
- Sin cambios en sw.js, puente, Quantower, Tradesea, órdenes, lecciones o umbrales. Comprobación MNQ programada aparte para el lunes21 a08:20 México, solo lectura y aviso de fallo antes08:30; requiere equipo/Codex disponibles.

## Continuidad del podcast entre vistas · 19-dic-2026

- La prueba de Chrome confirmó que salir de Biblioteca a Inicio todavía cortaba el audio en 2f3e434. Corregido conservando el contenedor de Biblioteca conectado y oculto cuando se muestra otra vista; al volver se reutilizan los mismos reproductores y posición. El resto de las vistas mantiene su limpieza habitual y el contenedor visible conserva `id="app"` y sus estilos.
- Regresión con service worker activo y clic en Play nativo: ida/vuelta desde Biblioteca a Inicio, Glosario y Diario, avance continuo de `currentTime`, identidad del audio, siete reproductores sin duplicados y cero eventos pause. La comprobación de primer Play y redibujados de Biblioteca se conserva. No se guarda/restaura la reproducción ni se vuelve a llamar a play para disimular un corte.
- Sin cambios en puente, tarea de Windows, Quantower, Tradesea ni órdenes.

## Puerta T1a · concurrencia y cierre de pruebas

- El equipo tiene 8 CPU y 5,89 GiB RAM (0,59 GiB libres observados); el runner dejaba arrancar varios archivos con Chrome/csc/PowerShell a la vez. Se ejecuta un archivo cada vez en Windows y Linux con el mismo comando. No se omiten casos ni se amplían los límites de las aserciones nativas del emisor o mutex.
- Runner con plazo total acotado: un handle que no termina da FALLIDA y se detienen únicamente su proceso hijo de pruebas y descendientes (árbol propio en Windows, grupo propio en Linux). Regresión ejecutable con un intervalo deliberadamente abierto, sin red ni datos reales.
- Chrome de prueba tiene plazo/cancelación y limpieza en finally aunque su cuerpo no termine; recibe la señal de cancelación de node:test. Regresión cancela un cuerpo bloqueado y verifica borrado de su perfil propio.
- La fixture del vigilante publica sus metadatos JSON mediante temporal + rename; la prueba retrasa intencionalmente la escritura parcial del temporal para comprobar que el lector nunca ve JSON incompleto. No se modifica Envio.cs ni el puente real.

## Contrato nuevo · T1 y T2a

- 653dd56 cerró los cuatro fallos anteriores y el bloqueo del runner. T1a 0b1e944 añadió espera de close, borrado asíncrono acotado y regresión con bloqueo Windows real: build +267/267. Se sustituyó la política vieja en PLAN, MOTOR_CONFLUENCIA_Y_RIESGO, CODEX_PENDIENTES, REPOSITORIOS, PROMPT_FASE_1 y contexto local.
- T1b d86b66f: aviso solo sonoro por defecto, banner del contrato, prueba del vigilante sin flag SinTestigo y build+267/267. Se retiró solo el testigo propio29684, conservando vigilante7420/Node28532 e inicio17:20:08, HTTP200. Sin reiniciar puente ni tocar Quantower.
- Runner, paridad, tema/enlace y calendario2027 ya estaban hechos y verificados; no se rehacen ni se degradan las fechas oficiales a pendientes. CI público Windows/Linux continúa verde en96e3627; tandas nuevas son locales, sin push.
- T2a añade evaluación pura de listas con CUMPLE/NO_CUMPLE/SIN_DATO, objetivo explícito, estados canónicos, costos/BE/R:R, semáforo y confirmación temporal. Datos estimados, vencimiento ambiguo, reglas sin datos o límites impiden alertas. El MTF anterior queda como compatibilidad del laboratorio; no manda la dirección de las listas. Grados describen condiciones obligatorias/opcionales, no probabilidad de acierto. Integración en UI y despachador corresponde a tandas siguientes; no se ejecutó sobre CME real.

- T2b: ciclo serializado con permanencia configurable (3s iniciales), tolerancia al nivel configurable (8ticks iniciales), dedup por vencimiento/lista/nivel/lado, cooldown180s y TTL60s; las cifras son parámetros de confirmación, no calibración de icebergs. No usa cierres antiguos para confirmar. Playbooks vinculados a una lista pasan por el CLC existente y sus fases; no se ignoran ni cambian el objetivo.
- SL/TP1 antes de reacción, edición o TTL producen ALERTA_INVALIDADA; una falta de datos no equivale a sostén desaparecido. La salida_anticipada_flujo exige desaparición explícita del sostén previamente observado. Se registra antes de sonido y no hay sonido de simulaciones/replay; errores de auditoría bloquean emisión. Backend canónico e integración UI quedan para las siguientes tandas.
- Corrección T2b: la respuesta de deduplicación conserva el aviso de pérdida del sostén correspondiente a esa alerta, con estado ESPERAR e id original. La regresión comprueba respuesta, registro y sonido únicos; no se convierte en otra alerta ni se interpreta una falta de datos como desaparición.
- T2b 196759f pasó build +278/278. T2c añade auditoría canónica con vencimiento/lista, validación y lista cerrada de campos; cliente exclusivamente loopback con confirmación explícita, sin perfiles/snapshots ni red Supabase. El formato anterior se conserva como compatibilidad. El servidor admite módulos públicos del nuevo motor tras su próximo inicio natural: no se reinicia el proceso vivo y la UI local nueva puede quedar bloqueada por esas rutas hasta entonces.
- T2c e139bb6 pasó build+280/280; T3a d910d65 pasó build+284/284. Vencimientos, día y fuente tienen almacenes separados; rollover requiere fecha declarada/verificada y no afirma migración sin volumen observado. Exposición suma riesgos de alertas activas, no posiciones de una cuenta, y exige presupuesto agregado explícito. Editar una alerta activa la invalida.
- T3b incorpora FuenteDatos con conexión explícita Quantower, transporte de lectura inyectado Rithmic Test, reloj de replay sin futuro e Hyperliquid público marcado PERPETUO_NO_CME. Constructor sin red, cuatro contratos separados, alias sin vencimiento no habilita alertas; book/cinta caducos se vuelven sin dato. Gamma/icebergs quedan indisponibles y RVOL necesita veinte minutos completos anteriores. Rithmic real queda bloqueado por entorno hasta contar con transporte autorizado; no se contactó ningún proveedor en las pruebas.
- Cada conexión tiene una generación: mensajes, cierre y respuestas HTTP tardíos de una conexión anterior no cambian la nueva. Regresión específica con sockets de prueba, sin conectar al puente real.
- T3b ebb6b21 pasó build+289/289. T3c prepara fase5-config.json local con NQ/MNQ/ES/MES: el proceso hijo de revisión lee la configuración en disco y certifica cada contrato por separado; el supervisor vivo no necesita reinicio. La cabecera COMPLETA exige los cuatro y cada sección conserva duración/cortes propios. Fase 6 revalida los contratos requeridos antes de proponer; se acepta el lado vendedor A del contrato v2, sin cambiar umbrales. E2E del cierre usa cuatro flujos sintéticos y puerto0. Los datos reales y la sesión completa siguen pendientes del lunes.
- T3c 055d1e9 pasó build+291/291 y quedó fase5-config.json local con los cuatro contratos. T4a dcddecb pasó292/292; T4b 6b541df pasó293/293, Chrome real en temporales: tarjeta ALERTA canónica, cuatro contratos dentro del presupuesto, BE, SVG, JSON sin snapshot y bloqueo tras corte. Historial de ventana en memoria, auditoría real en JSONL local. Fuentes se conectan solo por clic; ningún ensayo accedió al puerto real ni al perfil personal.
- T4c añade objetivo explícito arriba/abajo al guardar/editar listas, conservado al cambiar SL y al sincronizar por sello de lista. No migra dir antiguo; plantillas quedan sin permiso direccional hasta elección del usuario. Se pueden marcar condiciones opcionales/gatillo y sus flags sobreviven a la normalización. Comentarios del escáner/F10 actualizados; lecciones intactas.
- T4c 6945392 pasó294/294 y T4c2 7209231 pasó295/295. El checklist legado ya no pinta tarjetas de entrada que eviten las compuertas canónicas. RPC de página/extensión excluye nq2.avisos/alertas/eventos; cambios solo del historial no provocan save_progress. No se hizo ninguna llamada al perfil real.
- T4c3 detiene nuevas escrituras de historial legado en store/Chrome y lo excluye del backup que puede viajar al perfil. Guarda configuración de listas/SL/objetivo; los cálculos históricos siguen en memoria y las nuevas alertas reales se auditan solo por el canal JSONL local. No borra ni inspecciona copias antiguas del usuario.
- T4c3 d9a07eb pasó298/298; T4d 0ce1069 pasó300/300. Diario admite costos totales declarados, ES/MES, vencimiento, ID de alerta, BE y horas NY opcionales; snapshot conserva traza, objetivos y flags. No infiere costos ni ejecuciones. Aviso de muro exige nivel dentro de profundidad visible reciente; estar fuera no es desaparecer.
- T4e añade `node bridge/laboratorio.mjs --auditar-alertas <log.jsonl> --diario <diario-snapshot.json> <tres_grabaciones.jsonl> --salida <informe_privado.md>`. Exige tres días regulares completos (cuatro contratos por defecto), calendario cerrado y 30 operaciones cerradas únicas con neto conocido. Cruza solo IDs/contratos declarados; win rate, expectancy neta, PF finito, MAE/MFE de ticks en período declarado y grupos BE, sin inventar fills. Sin ticks/horarios informa SIN_DATO; huecos >60s marcan PARCIAL. El laboratorio automático también revalida los cuatro si existe configuración local. No se ejecuta sobre grabaciones reales hasta el aviso/evidencia requeridos.
- T4e 2d62b28 pasó303/303. T5a refuerza Databento: crédito/techo históricos no autorizan descargar; exige texto AUTORIZO con total exacto, cotización y aprobación recientes y ordenadas. Cotización sola no reserva gasto ni descarga; se conserva recotización y límite histórico10USD de crédito. Ninguna API real, saldo ni clave consultados durante las pruebas.
