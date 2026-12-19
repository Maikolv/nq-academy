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

## Continuación tras corregir CI-WIN

- c753a76: build + 247/247 locales; Pruebas Windows/Linux 50553742781 y Pages 50553741619 correctos. Se continuó después de ese resultado.
- No existe audio/ ni hay archivos de podcast para publicar: Biblioteca muestra «Podcasts aún no cargados». No se generó audio ni se descargaron archivos; reproducción real y duración del podcast de NotebookLM siguen sin comprobar. No hubo archivos mayores de 25 MB que subir.
- Generador ampliado a seis fuentes: unidad-5-recursos.md reproduce el glosario completo y texto público de TP/SL, Biblioteca y simulador, con puntos clave, reglas, cifras y autoevaluación. Las cinco unidades y 51 lecciones previas no cambian. La nueva fuente se enlaza en Biblioteca; no se accedió al cuaderno privado ni se copió su URL. Su carga en NotebookLM sigue pendiente del usuario.
- Puente sin reinicios durante esta continuación; no se operó Quantower ni Tradesea. Las comprobaciones reales de sesión/corte/suspensión indicadas arriba siguen pendientes.
