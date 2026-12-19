# Deuda técnica y pruebas faltantes

Lista viva del revisor. Codex la vacía poco a poco; al cerrar un punto, bórralo y deja el commit que lo resolvió en el mensaje.
Severidad: **alta** = puede perder una grabación o engañar al usuario · **media** = falla en un caso real poco frecuente · **baja** = limpieza.

Revisión integrada el 18-dic: los cambios pendientes de `/estado` y sonido ya se publicaron en `20d2d42`. El duplicado se retiró a las 22:39 y quedó un vigilante. Se integran A1 (mutex y parada real), A5 (recuperación de informes), A2 (últimos resultados), A3 (HTTP en vivo/demo/repetición) y A4 (fecha local coherente en grabación y revisión), ampliando las pruebas existentes: siguen siendo 144. No se reinicia la instancia real: la activación del código nuevo queda para el próximo arranque. El mutex no puede proteger retroactivamente al PowerShell antiguo que ya corre.

## Abiertos

| # | Fecha | Severidad | Dónde | Qué pasa | Qué haría falta |
|---|---|---|---|---|---|
| — | — | — | — | Sin deuda A6–A10 de código pendiente en esta revisión. | Quedan las comprobaciones reales indicadas abajo. |

19-dic: A6 tiene arnés ejecutable contra `Envio.cs` original, sin red ni Quantower (61 s simulados en el reloj de la instancia, constante real de 60 s intacta). A7 muestra hora local y UTC. A8 escribe nuevos mensajes UTF-8 sin alterar el registro histórico. A9 mide durante la lectura y pasa un millón de líneas con heap de 32 MB. A10: el usuario eligió añadir una señal visual discreta; se añade NotifyIcon sin ventanas ni globos. Pruebas nuevas separadas en `scripts/puente.test.mjs`; no se calibran ni ejecutan fases pendientes.

## Sin comprobar en real
- La revisión de las 15:01 nunca se ha disparado en un cierre de mercado.
- El aviso de corte nunca ha sonado por un corte real.
- El puente no ha grabado todavía una sesión entera con la tarea nueva (solo 2 horas sin mercado).
