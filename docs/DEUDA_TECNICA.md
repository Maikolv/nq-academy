# Deuda técnica y pruebas faltantes

Lista viva del revisor. Codex la vacía poco a poco; al cerrar un punto, bórralo y deja el commit que lo resolvió en el mensaje.
Severidad: **alta** = puede perder una grabación o engañar al usuario · **media** = falla en un caso real poco frecuente · **baja** = limpieza.

Revisión integrada el 18-dic: los cambios pendientes de `/estado` y sonido ya se publicaron en `20d2d42`. El duplicado se retiró a las 22:39 y quedó un vigilante. Se integran A1 (mutex y parada real), A5 (recuperación de informes), A2 (últimos resultados), A3 (HTTP en vivo/demo/repetición) y A4 (fecha local coherente en grabación y revisión), ampliando las pruebas existentes: siguen siendo 144. No se reinicia la instancia real: la activación del código nuevo queda para el próximo arranque. El mutex no puede proteger retroactivamente al PowerShell antiguo que ya corre.

## Abiertos

| # | Fecha | Severidad | Dónde | Qué pasa | Qué haría falta |
|---|---|---|---|---|---|
| A6 | 2026-12-17 | media | `bridge/quantower/Envio.cs` | El vigilante de 60 s solo tiene pruebas de texto (regex) y un arnés manual que no quedó en el repo. | Dejar el arnés como prueba ejecutable. |
| A7 | 2026-12-18 | baja | `bridge/puente.mjs` `/estado` | «Inicio» sigue en UTC, ahora etiquetado explícitamente; el resto habla de hora local. | Mostrar también la hora local. |
| A8 | 2026-12-18 | baja | `C:\datos-locales\puente.log` | Los acentos salen rotos («pÃ¡gina») porque `cmd` escribe en otra codificación. | `chcp 65001` antes de lanzar node, o que el puente escriba su propio registro. |
| A9 | 2026-12-18 | baja | `bridge/revisar-dia.mjs` | Guarda todos los eventos del día en memoria antes de medir. Aguanta un día normal; no está medido con un día de mucho libro. | Medir cortes mientras se lee, sin acumular. |
| A10 | 2026-12-18 | decisión del usuario | `bridge/puente.mjs` `avisar` | El aviso es solo sonido: con el equipo en silencio o con auriculares desconectados el corte pasa inadvertido. Ahora se registra el resultado del comando, pero no se puede demostrar su audibilidad con esa prueba. | Consultar si acepta el riesgo o quiere otra señal que no tape la pantalla; nunca ventanas emergentes. |

## Sin comprobar en real
- La revisión de las 15:01 nunca se ha disparado en un cierre de mercado.
- El aviso de corte nunca ha sonado por un corte real.
- El puente no ha grabado todavía una sesión entera con la tarea nueva (solo 2 horas sin mercado).
