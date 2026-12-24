# Niveles de sesión y corrección de cortes · 21-dic-2026

Código local, sin push. No se ha reiniciado el puente, instalado DLL ni manejado Quantower o TradeSea. Las cantidades, SL y TP del panel son cálculos de las reglas del usuario: estas tandas no incorporan ninguna ejecución ni modificación de órdenes.

## Revisión de Claude · extensión 1.2.1

**La extensión ya no borra las líneas manuales NQA.** Esta revisión sustituye la limpieza de prefijos de 1.1.0: solo reconoce como automáticas las etiquetas que empiezan exactamente por `NQA auto · `. Las líneas `NQA Asia · …` y `NQA NY · …`, incluido el temporizador manual de la página, quedan intactas. Una línea antigua de 1.1.0 que use el prefijo ambiguo también se conserva: no se puede distinguir con seguridad de una manual.

404 (`PUENTE_ANTERIOR`), `SIN_PUENTE`, `ERROR`, `CALCULANDO` y datos inválidos no borran líneas de inmediato ni renuevan su vigencia. Las propias se conservan hasta 45 segundos desde la última respuesta válida; después solo caducan las del prefijo automático. Al cargar sin datos hay la misma espera inicial. Desactivar explícitamente el dibujo (`PAUSADO`) retira solo las automáticas. Las manuales sobreviven a errores, caducidad, pausa, transiciones y cambios de contrato.

Los estilos son por nivel, sin alterar el fondo claro, el tema, indicadores o diseño del usuario. Etiqueta con `textcolor` igual al color de línea, tamaño11, alineada a la derecha y «parcial» visible. Todos los dibujos conservan `disableSave`; no se llama a guardar ni a métodos de órdenes.

| Nivel | Color | Grosor | Tipo de línea |
| --- | --- | --- | --- |
| Pivote | #d500f9 | 3 | Continua (0) |
| VWAP | #0033cc | 3 | Punteada (1) |
| PDH, PDL, PDC | #ff9e1b | 2 | Continua (0) |
| POC | #8e24aa | 1 | Punteada (1) |
| R1, S1 | #616161 | 1 | Discontinua (2) |
| Asia High | #26a69a | 2 | Continua (0) |
| Asia Low | #ef5350 | 2 | Continua (0) |
| Sesión completa High/Low | #455a64 | 1 | Continua (0) |
| Londres High/Low | #5e35b1 | 1 | Continua (0) |

Pivote/R1/S1 se redondean al tick más cercano de0.25, calculando R1/S1 desde el pivote matemático sin redondear. VWAP conserva su precisión. Las pruebas dirigidas (`node --test scripts/niveles-extension.test.mjs scripts/niveles-sesion.test.mjs`) pasaron14/14, cero omisiones: incluyen Chrome temporal con API simulada, cuatro contratos, manuales NQA intactas ante404/errores/caducidad y colores Pivote/VWAP. La apariencia real en el gráfico habitual y la activación por el usuario siguen pendientes; no se recargó su extensión ni se instaló/reinició nada.

## Qué se comprobó

| Tanda | Commit | Validación real |
| --- | --- | --- |
| A: consultas del proveedor y reintentos | ffd5503 | build; 332/332, cero fallos u omisiones |
| B1: lector local de niveles | 75eb070 | build; 337/337, cero fallos u omisiones |
| B2: extensión y dibujos | f96f589 | build; 343/343, cero fallos u omisiones |
| B3: preferencias locales | c6d9cd7 | build; 345/345, cero fallos u omisiones |

Comandos de cada puerta: `node scripts/build.mjs` y `node scripts/run-tests.mjs`. B1 dejó de importar el lector opcional al arrancar el grabador: los siete fallos de las copias aisladas quedaron resueltos. La prueba HTTP solicita el lector con sus dependencias, puerto 0 y grabación temporal; sin `--grabar`, su estado correcto es INACTIVO.

Chrome 159.0.8154.110 cargó realmente la extensión desempaquetada 1.1.0 y su service worker mediante `Extensions.loadUnpacked`, con depuración por pipe y perfil temporal propio. El panel y las preferencias existen. El código de dibujo se ejecutó en Chrome con una API de gráfico simulada; las cuatro raíces, las etiquetas parciales y la preservación de dibujos ajenos pasaron. El panel pasó 360/768/1920 px sin errores ni desbordes. La red del panel estaba simulada; no acredita el gráfico de la cuenta habitual. Evidencia privada: `verificacion-extension-mv3-2026-12-21.json` en datos-locales. Las banderas antiguas `--load-extension` no cargaron esta versión de Chrome; el método por pipe sí.

## Lunes incompleto y alcance de la corrección

El informe real de 08:30–15:00 identifica los cuatro contratos por separado. Entre primer y último evento transcurrieron casi 6 h 30 min; eso no equivale a 6 h 30 min grabadas sin cortes.

| Raíz | Tiempo cubierto sin huecos >60 s | Huecos >60 s | Suma de huecos | Mayor hueco |
| --- | --- | --- | --- | --- |
| NQ | 6:16:07.412 | 12 | 13:52.588 | 91.089 s |
| MNQ | 6:15:07.170 | 12 | 14:52.830 | 100.823 s |
| ES | 6:13:54.349 | 12 | 16:05.651 | 143.920 s |
| MES | 6:13:17.687 | 13 | 16:42.313 | 101.376 s |

Son 49 huecos por contrato; algunos coinciden, no son 49 incidentes independientes. En 43 recuperaciones la secuencia salta 722, en cinco 723 y en una 1443. El primer libro recuperado tiene 0–2 ms entre evento y recepción; la primera operación posterior ronda 2 s. El código anterior consultaba historial/libro de forma síncrona en el ciclo de envío y vaciaba `cola` al reconectar. La secuencia incluye las barras de historial, que no sustituyen los ticks perdidos. Esto respalda recargas de historial con descarte de cola como mecanismo de pérdida y bloqueo del emisor; **el disparador inicial sigue sin causa concluyente**.

El proceso antiguo no tenía métricas de peticiones/escritura que permitan demostrar si durante cada hueco no hubo HTTP o si se retrasó la escritura. Los canales de Windows consultados no mostraron suspensión/reinicio en el intervalo; el historial operativo de la tarea estaba deshabilitado. Los informes WER y los ajustes de reloj observados no prueban la causa de estos huecos. No se activó ningún registro ni se cambió el reloj.

Ahora historial y libro se consultan en trabajadores separados del envío; se conservan lotes no confirmados e identidad de reintento. El puente deduplica por emisor y secuencia, detecta cuerpos incompatibles y publica métricas HTTP, cola del escritor y retardo del bucle. El arnés ejecuta el Envio.cs original contra proveedor bloqueado y ráfagas/reintentos de los cuatro contratos, sin red ni Quantower. La deduplicación es acotada y por arranque; no promete exactamente una entrega entre reinicios ni conservación ilimitada ante una caída prolongada. El umbral de 60 s no cambió.

Última lectura 21-dic ~16:41: Node PID 12612, padre 15012, inicio 08:03; supervisión por contrato activa, resultado del día INCOMPLETA. No tiene `transporte` y `/niveles-sesion` devuelve 404: **el proceso vivo aún no carga estas tandas**. Que el aviso por contrato esté activo no significa que la corrección nueva del emisor ya lo esté. Sonido: comando completado; audibilidad física sin comprobar.

## Cómo se calculan y dibujan los niveles

Solo lectura de JSONL locales. El cálculo corre en un worker con memoria acotada, snapshot del tamaño de los archivos y caché por cambio de sesión; no carga el día entero ni escanea cada 15 s en el grabador. Solo acepta operaciones/libros con vencimiento explícito de su propia raíz. Precios y volumen salen de operaciones grabadas; la cobertura se comprueba por recepción. VWAP es precio por volumen; POC es el precio de mayor volumen, con empate al menor. No son niveles oficiales certificados cuando falta grabación.

Desde la 1.2.0 los niveles se calculan primero con las velas de 1 minuto de la propia plataforma, sin depender de que Quantower haya grabado; la grabación del puente queda como respaldo. VWAP y POC salen de velas, así que son aproximados frente al cálculo por operación. Las líneas `NQA Autor · DD-mes · …` de otro día se retiran solas; las del día y las del usuario no se tocan. Exige Chrome abierto en TradeSea y el equipo despierto.

- 17:00 México: `NQA auto · Asia ·` con PDH/PDL/PDC/VWAP/POC de NY previa, High/Low de sesión completa previa, Pivote/R1/S1.
- 02:00: sustituye solo Asia automática por `NQA auto · NY ·`, base NY previa más Asia High/Low.
- 08:15: si se habilita, añade `NQA auto · Londres · High/Low` de 02:00–08:15 conservando los identificadores de NY automática.
- NY usa el calendario de sesión existente; sesión completa es 17:00 del día anterior a 16:00. Pivote clásico NY = (PDH+PDL+PDC)/3; R1 = 2P−PDL; S1 = 2P−PDH.

Los niveles de ventanas incompletas llevan **«parcial» visible**, según autorización del usuario. Sin operaciones no se inventa un nivel. Una grabación que acaba a las 15:10 puede dejar parcial la ventana completa que termina a las 16:00. Viernes/festivos se resuelven con el calendario validado. No se mezclan NQ/MNQ, ES/MES ni H7/M7. Un alias se resuelve exclusivamente con el vencimiento recibido por telemetría; nunca por calendario. No se atribuye una fecha fija de rollover: cuando llegue M7, se trata como contrato distinto y no hereda niveles H7.

El service worker hace exclusivamente GET al endpoint fijo del puente; el contenido y MAIN no hacen fetch. Permisos de host: loopback y `https://app.tradesea.ai/*`; emisor y ejecución limitados a `/trade`, marco principal. Busca la API visible en el marco principal o iframes accesibles del mismo origen. Un iframe de otro origen no accesible queda pendiente, sin ampliar permisos.

Únicos métodos de gráfico: `activeChart`, `symbol`, `getAllShapes`, `getShapeById().getProperties`, `createShape(horizontal_line)` y `removeEntity`. Las dos lecturas adicionales fueron autorizadas expresamente. Solo retira formas cuyo texto actual empiece exactamente por `NQA auto · `; preserva textos manuales `NQA ` y textos ajenos o ilegibles. Usa `disableSave`, sin llamadas a guardar ni botones de órdenes. No cambia símbolo, cantidades, SL/TP, indicadores, tema o diseño. El autosalvado interno de terceros no fue comprobado en la cuenta habitual.

Actualización silenciosa cada 15 s; al cambiar de símbolo solo usa niveles del visible. Sin respuesta válida durante 45 s retira sus líneas caducadas. Preferencias en el panel: «Niveles de sesión en TradeSea», activación general y Londres opcional (apagado de inicio). Guarda solo dos booleanos locales, sin Supabase ni datos de mercado. No hay ventanas, globos, clics automáticos, sonidos ni atención solicitada por estos dibujos.

## Pasos del usuario para activar, fuera de 08:15–15:10 México

1. Cierra Quantower tú mismo. En PowerShell, dentro del repo, compila primero:

   ```powershell
   Set-Location C:\Users\MIKE\NQ-Academy
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\bridge\quantower\instalar.ps1
   ```

   Ya se comprobó «Compilado bien» para ambos DLL en TEMP y «No se instaló nada». Solo si compila, instala tú:

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\bridge\quantower\instalar.ps1 -Instalar
   ```

2. Guarda tus trabajos y usa **Cerrar sesión de Windows y volver a entrar**, no bloquear ni suspender. Carga el puente local actualizado sin que el agente mate procesos. Abre Quantower, Lucid Trading Connected y el espacio guardado con un indicador de lectura por NQ/MNQ/ES/MES, puerto 8765. No pulses Run, START ALL ni Futuros Lab para este flujo.
3. Comprueba inicio nuevo y métricas nuevas; repite la lectura para confirmar eventos crecientes, no solo conexión:

   ```powershell
   $estadoNQA = Invoke-RestMethod http://127.0.0.1:8765/estado -Headers @{Accept='application/json'}
   $estadoNQA | ConvertTo-Json -Depth 8
   Get-NetTCPConnection -LocalPort 8765 -State Listen | Select-Object OwningProcess
   Invoke-RestMethod http://127.0.0.1:8765/niveles-sesion -Headers @{Accept='application/json'} | ConvertTo-Json -Depth 8
   ```

   Debe haber `transporte`, `grabacion` sin error y `supervision.por_contrato` con las cuatro raíces. Comprueba ticks recientes que avanzan y sus códigos recibidos NQH7/MNQH7/ESH7/MESH7. El lector puede responder CALCULANDO al principio y después CALCULADO/SIN_SESION; no debe seguir en 404. Una respuesta vacía por falta de ventana grabada no habilita niveles inventados.
4. En `chrome://extensions`, localiza NQ Academy y pulsa **↻**; comprueba versión **1.2.1**. Si Chrome pide los permisos nuevos, revísalos: scripting y acceso a app.tradesea.ai, además del puente local. No hace falta recargar TradeSea ni pulsar Save: la extensión intenta incorporarse a la pestaña `/trade` ya abierta.
5. En el panel lateral abre «Niveles de sesión en TradeSea». Mantén activado el dibujo y elige si quieres Londres. En tu pestaña normal, comprueba etiquetas `NQA auto · `, «parcial» cuando corresponda, colores Pivote/VWAP y conservación de tus dibujos, incluidas las líneas manuales `NQA Asia · …` y `NQA NY · …`. Cambia tú de símbolo para revisar cada contrato; la extensión no lo cambia. Si no aparecen, puedes leer `globalThis.__nqaNiveles?.estado()` en la consola del marco principal y comunicar el resultado. `GRAFICO_NO_ACCESIBLE` requiere diagnosticar dónde expone la plataforma su API, sin probar órdenes ni ampliar acceso a ciegas.
6. Para probar sin tu perfil habitual: abre un perfil temporal propio de Chrome, visita `chrome://extensions`, activa modo desarrollador y «Cargar descomprimida» sobre `C:\Users\MIKE\NQ-Academy\extension`. No inicies sesión de trading para una prueba de carga. La comprobación aislada de esta tanda ya acreditó carga; el gráfico real sigue siendo una comprobación humana pendiente.
7. Martes: equipo con corriente y sin suspensión, Quantower con los cuatro gráficos/indicadores y conexión abierta de 08:15 a 15:10. Conserva Chrome/extensión si quieres los dibujos; grabar depende del puente y los indicadores, no de tener la web visible. Solo el informe posterior podrá acreditar un día COMPLETA. No se garantizan cero cortes por estas pruebas aisladas.

## Fases y compras

Fase 5 sigue INCOMPLETA, cero días completos acreditados. Fase 6 espera un día COMPLETA, contraste manual y «SÍ» antes de umbrales. Fase 8 espera tres días COMPLETA y 30 cierres con neto conocido. No se ejecutaron esas fases. Fase 7 no se desbloquea.

Fase 3: cotización metadata de MNQ.c.0, 21-dic 08:30–15:00, obtenida a las 15:49:46 México: trades **4.96 USD**, mbp-10 **1094.90 USD**, total **1099.86 USD**, superior al tope de **10 USD**. Cotización vencida; saldo del portal sin verificar. **Cero compras, descargas de pago o cargos nuevos ejecutados por estas tandas**. La instrucción vigente prohíbe compras; no se pide autorizar ese total fuera del tope ni se descarga parcialmente. Evidencia privada en `fase3-cotizacion-2026-12-21.json`. La tarea del 22-dic 15:10 continúa siendo solo cotización, sin permiso de compra.
