# Puente local de datos

El modo en vivo de la práctica (F10) puede recibir los datos de una fuente que tengas en tu propio equipo, en lugar del perpetuo de Hyperliquid. El puente es un programa pequeño, sin dependencias, que escucha solo en `127.0.0.1`: nada sale de tu máquina y no maneja usuarios, contraseñas ni claves.

## Probar que funciona

1. Clona el repositorio y, con Node 18 o superior:

   ```
   node bridge/puente.mjs --demo
   ```

2. Abre **http://127.0.0.1:8765/#sim**: el propio puente sirve la página desde tu copia del repositorio. Ve a **F10 PRÁCTICA → Realismo y límites → Fuente del modo en vivo → Puente local en este equipo**.
3. Elige el modo **En vivo**. Debe aparecer la etiqueta «puente · demo».

El modo demo repite una sesión guardada con operaciones y libro inventados. Sirve para comprobar la conexión; **no es el mercado**.

## Conectar una fuente real

El puente no se conecta a ningún proveedor por sí mismo. Tu programa le entrega los eventos, una línea JSON por evento, de una de estas dos formas:

```
tu_programa | node bridge/puente.mjs
```

```
POST http://127.0.0.1:8765/push
```

| Evento | Ejemplo |
|---|---|
| Operación | `{"type":"trade","symbol":"NQ","price":27100.25,"size":3,"side":"B","time":1796000000000}` |
| Libro | `{"type":"book","symbol":"NQ","bids":[[27100,12],[27099.75,30]],"asks":[[27100.25,9]]}` |
| Vela de 1 minuto (historial) | `{"type":"bar","symbol":"NQ","t":1796000000000,"o":27090,"h":27105,"l":27088,"c":27100,"v":812}` |

- `symbol`: `NQ` o `ES` (`MNQ` y `MES` se tratan como el mini: mismo precio).
- `side`: `B` si la operación fue una compra agresiva, `A` si fue una venta agresiva.
- `time` y `t`: milisegundos desde 1970.
- La página necesita al menos cinco velas para dibujar: envía historial al arrancar o espera cinco minutos de operaciones.

## Rithmic y Tradeify

Tradeify respondió el 30 de noviembre de 2026 que no concede permiso ni aprobación técnica para que una aplicación propia se conecte directamente a R | Protocol API con una cuenta de Tradeify. Con esa cuenta, el adaptador permanece deshabilitado. Tradeify admite Quantower, Tradesea, Sierra Chart y R|Trader mediante su conexión Rithmic. La conexión incluye el último precio y la mejor compra y venta (nivel 1). [Plataformas admitidas](https://help.tradeify.co/en/articles/10468221-supported-platforms), [alcance de los datos](https://help.tradeify.co/en/articles/10468302-level-2-l2-and-eurex-data-availability-by-broker).

Rithmic ofrece una API (R | Protocol, por WebSocket) que entrega operaciones y libro de CME. Antes de escribir el adaptador hacen falta dos cosas que solo puedes conseguir tú:

1. **Permiso por escrito de Tradeify** para conectar una aplicación propia de solo lectura con tu usuario.
2. **Acceso de Rithmic** a su API (kit de desarrollo y revisión de conformidad).

El punto de entrada `bridge/rithmic.mjs` avisa de las variables que faltan y termina con código 1. La implementación de conexión queda pendiente de ambos requisitos. Cuando estén disponibles, el adaptador usará `RITHMIC_USER`, `RITHMIC_PASSWORD`, `RITHMIC_SYSTEM` y `RITHMIC_GATEWAY` de tu equipo. El contrato principal de NQ y ES se resolverá con la referencia autorizada del proveedor. La conexión deberá cargar al menos 120 velas de un minuto por símbolo y reconectar con espera creciente. El único destino previsto es la salida estándar, una línea `trade`, `book` o `bar` por evento.

El comando de integración será `node bridge/rithmic.mjs | node bridge/puente.mjs`. Las primeras pruebas de protocolo usarán mensajes de prueba o capturas autorizadas y anonimizadas. El alcance es datos de mercado de solo lectura, sin órdenes, cuentas ni posiciones.

## Complemento de Quantower (en vivo, solo lectura)

`bridge/quantower` lee las operaciones y hasta 10 niveles del libro de NQ o ES en tu Quantower y los envía a `http://127.0.0.1:8765/push`. No usa cuentas ni órdenes, y los datos no salen del equipo. **Instálalo solo cuando tu proveedor confirme por escrito que puedes usar sus datos en una aplicación local.**

```powershell
powershell -ExecutionPolicy Bypass -File bridge/quantower/instalar.ps1            # solo compila, para comprobar
powershell -ExecutionPolicy Bypass -File bridge/quantower/instalar.ps1 -Instalar  # compila y lo copia a Quantower
```

Después: abre el puente, abre **Strategy Runner** en Quantower, elige «NQ Academy - Puente (solo lectura)», selecciona NQ y pulsa **Run**. Si el puente se cierra, el complemento se reconecta y reenvía el historial. Las operaciones sin lado conocido no se envían. Si tu conexión solo incluye nivel 1, el libro puede salir vacío o con un solo nivel.

Comprobado: compila contra la versión 1.146.18 y envía, se corta y se reconecta con datos simulados. Falta probarlo dentro de Quantower con el mercado abierto.

## Panel en vivo

En F10, con **En vivo · tiempo real**, aparece el panel: noticias con tu pausa, posición frente al valor y al VWAP que se están formando, gamma que copiaste en F4, niveles más cercanos con su distancia en puntos y dólares, flujo agresivo en cada nivel, footprint desde que conectaste y cuánto stop cabe en tu pérdida diaria. No avisa de entradas.

**Sin permiso para usar los datos de Quantower:** deja la fuente en **Perpetuo en Hyperliquid** y escribe en **NQ ahora en tu plataforma** el precio que ves. El panel desplaza velas, niveles y footprint a esa escala, solo durante ese día. Un precio con más de un 2 % de diferencia se ignora. El volumen y el footprint siguen siendo los del perpetuo, no los de CME.

El puente toma el mercado, el calendario y las sesiones nuevas de la página publicada (cada 5 minutos como mucho); sin internet usa la copia de esta carpeta. Si el calendario tiene más de 36 horas, el panel lo dice en lugar de afirmar que no hay noticias.

## Alternativas locales si Tradeify no autoriza Rithmic

Usa tu conexión existente solo si la licencia permite procesar sus datos en una aplicación local. Conserva los archivos exportados fuera del repositorio. Para una cuenta Tradeify Rithmic, el candidato es Quantower. Su exportación histórica está documentada y se pidió confirmación sobre su uso con esa conexión y sobre la disponibilidad de un flujo local de nivel 1. NinjaTrader queda como alternativa para quien ya disponga de una conexión compatible y autorizada. [Configuración oficial de Quantower para Tradeify](https://help.tradeify.co/en/articles/12294317-quantower-setup-guide).

- **NinjaTrader Desktop:** `Tools → Historical Data → Export`. Selecciona el contrato vigente, `Minute`, `Last` y el intervalo. Exporta a una carpeta privada. NinjaTrader guarda la hora de fin de vela en UTC. El adaptador incluido la convierte al inicio del minuto. La exportación es una instantánea histórica. Para un futuro adaptador en vivo, NinjaScript documenta los eventos de [operaciones y cotizaciones](https://docs.ninjatrader.com/ninjascript/onmarketdata) y [profundidad](https://docs.ninjatrader.com/ninjascript/onmarketdepth). Su disponibilidad depende de tu conexión y de los permisos del proveedor. [Exportación oficial](https://static.ninjatrader.com/support/helpGuides/nt8/exporting.htm).
- **Sierra Chart:** su servidor DTC rechaza los datos de CME tanto históricos como en vivo, incluso en el propio equipo. No se usa para alimentar el puente. [Restricciones DTC](https://www.sierrachart.com/index.php?page=doc%2FDTCServer.php#Restrictions).
- **Quantower:** History Exporter guarda archivos CSV históricos. Quantower Algo documenta acceso a [historial](https://help.quantower.com/quantower/quantower-algo/downloading-history) y [libro](https://help.quantower.com/quantower/quantower-algo/level2-data). Un complemento de flujo requiere una conexión autorizada y una prueba en la instalación del usuario. [History Exporter](https://help.quantower.com/quantower/miscellaneous-panels/history-exporter).

Estado al 1 de diciembre de 2026. El usuario confirmó que tiene Quantower instalado. Queda por verificar que la conexión Rithmic al servidor Tradeify está activa y que los términos permiten que un complemento de Quantower Algo envíe los datos a otra aplicación en el mismo equipo.

Una vez confirmados ambos requisitos, el alcance previsto es NQ y ES, operaciones y mejor compra y venta disponibles en nivel 1, más al menos 120 velas de un minuto por símbolo al iniciar. El único destino previsto es `http://127.0.0.1:8765/push`. El programa reintentará con espera creciente y las primeras pruebas usarán eventos de prueba.

```sh
node bridge/ninjatrader.mjs NQ "C:/datos-locales/nq.Last.txt" ES "C:/datos-locales/es.Last.txt" | node bridge/puente.mjs
```

Abre `http://127.0.0.1:8765/#sim` y selecciona el puente. El adaptador escribe hasta 720 velas por símbolo y el puente queda escuchando. El gráfico puede mostrar el historial cargado. El archivo no aporta operaciones nuevas, delta ni profundidad y, por tanto, no permite practicar con un mercado que se esté moviendo. Se verificó la conversión con filas de prueba, sin conectarse a una plataforma con datos de mercado.

## Historial de Databento para repetir sesiones

`bridge/databento.mjs` trae velas de un minuto de NQ de las fechas que elijas y las deja en un archivo de tu equipo, con el formato que usa F10 en el modo **Repetición**. Sirve para practicar y probar tus reglas sobre más sesiones de las diez que guarda la página.

**Ninguna compra se hace sola.** Con dos fechas solo consulta el costo. Con un archivo de destino muestra el costo y espera a que escribas `AUTORIZO` y el importe exacto. No existe una opción para saltarse ese paso, y se niega si no hay un teclado delante. El crédito gratis también cuenta como gasto.

**Tope de 125 USD.** El programa suma lo que compras con él en `nq-databento-gastos.json`, en tu carpeta de usuario, y se niega a pasar de 125 USD en total. No ve lo que compres desde la web de Databento: pon allí también un límite mensual en **Billing → Usage-based access → Manage**, porque sin él la cuenta queda sin límite.

1. Crea tú la cuenta y la clave en [Databento](https://databento.com/pricing). En PowerShell, guarda la clave solo para esa ventana (no la pegues en el chat ni en un archivo):

   ```powershell
   $env:DATABENTO_API_KEY = Read-Host "Clave de Databento"
   ```

   Si no la guardas, el programa te la pide y no la muestra en pantalla.

2. Consulta el costo, sin comprar:

   ```powershell
   node bridge/databento.mjs 2026-11-02 2026-11-30
   ```

3. Si te parece bien, pide la descarga a una carpeta que ya exista fuera del repositorio y escribe la autorización:

   ```powershell
   node bridge/databento.mjs 2026-11-02 2026-11-30 C:/datos-locales/nq.json
   ```

4. Abre esas sesiones en `http://127.0.0.1:8765/#sim`:

   ```powershell
   node bridge/puente.mjs --sesiones C:/datos-locales/nq.json
   ```

Solo pide y paga NQ en velas de un minuto, de 9:30 a 16:00 de Nueva York, día por día; un año son unas 250 consultas y puede tardar varios minutos. Con estas velas, el perfil, el delta y el footprint son estimados. El precio es el original de cada contrato, así que entre una sesión y otra puede haber un salto por el cambio de vencimiento. Junto al archivo queda una copia `.csv` de lo descargado, para no pagarlo dos veces.

## Flujo real: operaciones y libro de Databento

El mismo programa trae el flujo real de una franja del día. F10 lo muestra en la repetición (delta, footprint y libro del minuto) y F4 lo usa en «Sesión por dentro» en lugar de la estimación.

| `--tipo` | Qué añade | Costo de NQ, un mes completo de 24 horas |
| --- | --- | --- |
| `trades` | Delta, footprint y operación más grande | 17.44 USD (668.8 MB) |
| `mbo` | Lo anterior, libro de 10 niveles, número de órdenes y órdenes más grandes | unos 108 USD (64.2 GB a 1.80) |
| `mbp-10` | Delta, footprint y libro de 10 niveles exacto desde el primer segundo | unos 166 USD (357.3 GB a 0.50) |

Cifras de la calculadora de Databento del 12 de noviembre al 11 de diciembre de 2026, con todos los vencimientos. Las de MBO y MBP-10 salen de multiplicar su tamaño por la tarifa. El programa pide solo el contrato con más volumen y la franja que elijas, así que cuesta mucho menos.

Para gastar menos: usa `trades` de forma habitual y `mbo` solo en momentos concretos. No compres `trades` y `mbo` de la misma franja, porque `mbo` ya trae las operaciones. `mbp-10` solo compensa si necesitas el libro exacto desde el primer minuto.

```powershell
node bridge/databento.mjs 2026-12-11 2026-12-11 --tipo trades --horas 09:30-10:30
node bridge/databento.mjs 2026-12-11 2026-12-11 C:/datos-locales --tipo trades --horas 09:30-10:30
```

La primera línea solo consulta. La segunda muestra el costo y espera tu `AUTORIZO`. Descarga por trozos de media hora y guarda cada uno: si se corta, al repetir el comando solo se pide y se paga lo que falta. El resultado es `flujo-AAAA-MM-DD.json`, y el puente lo encuentra solo si está en la misma carpeta que tu archivo de `--sesiones`. Reinicia el puente para ver días nuevos.

- Con `mbo` el libro se reconstruye desde el inicio de la franja. Faltan las órdenes anteriores que nadie modificó; Databento solo da la foto completa a medianoche UTC y pedir desde entonces saldría bastante más caro.
- Las operaciones sin lado conocido no entran en el delta.
- El libro es una foto al cerrar cada minuto, no su movimiento dentro del minuto.
- Los tres tipos se probaron con respuestas simuladas según la documentación de Databento, todavía no con una descarga real.

## Abrir el puente desde la página publicada

Prueba del 30 de noviembre de 2026 en Windows. El puente escuchaba en `127.0.0.1:8765` y tenía seis velas de prueba por símbolo. Se seleccionó el puente en F10 y luego el modo **En vivo**.

| Navegador | Resultado desde GitHub Pages |
| --- | --- |
| Chrome 158.0.8127.38 | F10 informó que no encontró el puente. En la pestaña de prueba no se observó un aviso de permiso. En el mismo Chrome, la copia abierta en `http://127.0.0.1:8765/#sim` sí recibió las velas y mostró «Flujo que envía tu puente local». |
| Edge 158.0.4370.45 | Edge mostró «maikolv.github.io desea acceder a otras aplicaciones y servicios en este dispositivo», con **Bloquear** y **Permitir**. Mientras estaba pendiente, F10 informó que no encontró el puente. Se cerró el aviso sin conceder acceso. La reconexión tras concederlo queda por comprobar. |

1. Inicia el puente y abre [F10 en GitHub Pages](https://maikolv.github.io/nq-academy/#sim).
2. Abre **Realismo y límites → Fuente del modo en vivo → Puente local en este equipo**. Comprueba la dirección `ws://127.0.0.1:8765` y elige **En vivo**.
3. Si el navegador te muestra el aviso de aplicaciones del dispositivo o red local y quieres conectar, pulsa **Permitir** para este sitio. Vuelve a elegir **En vivo**. Si el aviso ya fue bloqueado, abre el icono a la izquierda de la dirección, entra en **Configuración del sitio** o **Permisos de este sitio** y busca **Aplicaciones en el dispositivo** o **Acceso a la red local**. El nombre depende de la versión. Recarga y vuelve a conectar.
4. Si el permiso no aparece o la conexión sigue fallando, abre `http://127.0.0.1:8765/#sim` desde el mismo equipo. Puedes comprobar el servidor en `http://127.0.0.1:8765/estado`.

El navegador decide el permiso. Los menús y su disponibilidad dependen de la versión y la configuración. [Guía de Chrome para loopback](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access), [guía de Microsoft Edge](https://learn.microsoft.com/en-us/deployedge/ms-edge-local-network-access).

## Límites

### Grabación por fecha local y recuperación (19-dic-2026)

Las nuevas grabaciones `eventos-AAAA-MM-DD.jsonl` usan el **día local del equipo de captura** (UTC−6). `recv` y `time` siguen siendo milisegundos UTC. Los archivos del **16 y 17-dic conservan el nombre UTC original**, sin moverlos ni renombrarlos. Para la sesión diurna 8:30–15:00 UTC−6, ambas fechas coinciden. `bridge/repetir.ps1 -Dia` selecciona el nombre literal; su opción `-Desde` sigue expresada en hora de Nueva York.

Al iniciar, el puente recupera informes ausentes o inválidos de los últimos días cerrados hasta la primera grabación disponible. Los del 16, 17 y 18-dic se esperan INCOMPLETA por cortes anteriores: no confundirlos con un fallo actual. La revisión lee línea a línea y conserva solo conteos y huecos. Distingue duración entre primer/último evento de tiempo cubierto sin huecos >60 s.

El 25-dic y el 1-ene no se esperan datos diurnos ni se generan informes de una sesión inexistente. El 24-dic la ventana termina a las 12:15 UTC−6 y la revisión comienza desde 12:16. Calendario acotado en `bridge/calendario.mjs`, según [CME](https://www.cmegroup.com/trading-hours); verificar/ampliar antes de fechas fuera de cobertura.

`/estado` conserva texto legible y, con `Accept: application/json`, devuelve telemetría sin precios ni credenciales: inicio local/UTC, recepción y latencia por símbolo y último corte/revisión. La señal visual aprobada es un icono de bandeja, sin ventanas ni globos; el sonido no cambia el volumen del equipo. El registro nuevo usa UTF-8; se conservan sin reescribir los bytes históricos antiguos.

- Los datos de CME tienen licencia: son para tu uso personal y no se pueden republicar. Por eso el puente no escribe nada en el repositorio ni en GitHub Pages.
- Solo aceptan conexión la página servida por el puente, la publicada (`https://maikolv.github.io`) y la copia de desarrollo (`http://localhost:4173`).
- Abre la página desde el puente (`http://127.0.0.1:8765/`). Desde la página publicada en `https`, el navegador puede pedir un permiso de «red local» o bloquear la conexión; en la prueba hecha desde GitHub Pages la conexión fue rechazada.
- La copia que sirve el puente guarda su progreso aparte del de la página publicada (son direcciones distintas para el navegador). Puedes pasar tu diario con exportar e importar en F9.
- `http://127.0.0.1:8765/estado` muestra cuántos eventos ha recibido el puente.
- Tu stop y tu objetivo se vigilan mientras la vista esté abierta y el puente envíe datos. Si el puente se cae, la página avisa y reintenta cada 3 segundos.

## Apertura automática antes de cada sesión

`bridge/abrir-sesion.mjs` abre la academia, Tradesea y ATAS (con su panel) unos 20 minutos antes de Asia (18:00 de Nueva York) y de Nueva York (09:30). Se instala con `bridge/instalar-abrir-sesion.ps1`, que crea la tarea «NQ Academy - Abrir sesion».

- Sigue el calendario de CME y el cambio de hora de Estados Unidos: en festivos y fines de semana no abre nada.
- Mira qué está abierto y no lo duplica. Tras una apertura correcta no vuelve a abrir lo que cierres en esa sesión.
- Si algo falla (puente, conexión de ATAS o panel) suena tres veces, sin ventanas. El detalle queda en `C:\datos-locales\sesion.log`.
- Las reglas del panel y la ruta de ATAS se leen de `C:\datos-locales\sesion.json` (`{"panel":{"Reglas":"…","Dias":"…"},"atas":"…"}`), fuera del repositorio.
- No cierra programas, no toca el candado y no tiene funciones de órdenes.
- Límites: el equipo debe estar encendido, con la sesión de Windows iniciada y sin suspender. Las pestañas solo se detectan en Chrome.

Prueba manual: `node bridge/abrir-sesion.mjs --forzar`.

## Avisos por Telegram

`bridge/avisos-telegram.mjs` escucha el puente y escribe a tu bot durante Nueva York (09:00 a cierre) y Asia (17:50 a 24:00), hora de Nueva York. Se instala con `bridge/instalar-avisos-telegram.ps1` (tarea «NQ Academy - Avisos Telegram»). Necesita las variables de usuario `FUTUROSLAB_TELEGRAM_TOKEN` y `FUTUROSLAB_TELEGRAM_CHAT`; nunca las muestra ni las guarda.

- **Posible entrada del MNQ:** stop run y reclaim, absorción en un nivel, o ruptura y retesteo. Usa velas de un minuto, delta y los niveles locales. Máximo 8 por sesión y ninguna cerca de una noticia.
- **Otros avisos:** apertura con niveles, noticia en 10 minutos, tres minutos sin datos, apertura automática incompleta y disco casi lleno.
- **Voz:** con `"voz": true` en `C:\\datos-locales\\sesion.json`, cada aviso se lee por la salida de audio de Windows. Para usar un Echo, emparéjalo por Bluetooth. Probar: `node bridge/avisos-telegram.mjs --voz`.
- **Solo avisa de una entrada si pasa todo esto:** dato de menos de 5 s, sin cortes en 5 min, calendario cargado y sin noticia cerca, nivel completo y régimen adecuado. Stop, objetivo, ratio y riesgo son referencia: aparecen en el texto y no bloquean. Lo descartado queda en el registro y se resume al terminar la sesión.
- **Régimen:** NO OPERAR (rango de 5 min mayor que 2 veces su mediana), TENDENCIA (dos cierres de 5 min fuera del rango, del mismo lado del VWAP y con delta a favor; solo ruptura y retesteo), RANGO (tres cruces del VWAP en una hora dentro de PDH/PDL; solo absorción o barrida) o SIN CLASIFICAR (nada).
- **Pausa:** tras dos pérdidas seguidas en una cuenta, según el diario de ATAS (solo lectura), no hay más avisos de entrada hasta las 18:00 de Nueva York. Si no puede leer el diario, lo dice al abrir.
- **Sesiones:** Asia, Londres y Nueva York, encadenadas sin huecos; la voz solo suena de 8:00 a 23:00 de México. Queda fijado el tablero de la sesión en curso y, 15 minutos, cada posible entrada. Los análisis programados se mandan con `node bridge/avisos-telegram.mjs --enviar`, con el texto por la entrada estándar.
- **Ventanas de ATAS:** `bridge/atas/Widgets.cs` muestra «Lectura y presión» y «Noticias, mercado y opciones». Leen `widgets.txt`, que escribe el vigilante: mismas cifras que en Telegram. La lectura conjunta cuenta señales a favor y en contra; no está validada.  Hay dos más que leen la cinta del NQ en el propio ATAS: «Big Trades» (10 contratos o más) y «Velocidad de la cinta».
- **En observación:** las lecturas que solo fallan por el tipo de mercado llegan aparte, con el motivo y sin stop ni contratos. En las sesiones grabadas del 21, 23 y 24 de diciembre hubo 4 lecturas y ninguna pasó los filtros.
- **Claves del respaldo:** los secretos `AVISOS_TELEGRAM_TOKEN` y `AVISOS_TELEGRAM_CHAT` de GitHub deben ser los del bot del tablero; los pone la persona.
- **Equipo apagado:** `scripts/avisos-nube.mjs` corre en GitHub Actions. Si el tablero lleva 12 minutos sin editarse, mantiene otro con datos retrasados de Yahoo, el calendario y los niveles aproximados. Nunca propone entradas.
- **Tablero:** `bridge/tablero.mjs` mantiene un mensaje fijado que se edita cada minuto: presión compradora y vendedora, niveles, orden preparada, calls y puts, y noticias. Los niveles vienen del panel de ATAS (`panel.json`) y, si no está, del puente. Las opciones vienen del indicador «NQA · Calls y puts» (`opciones.json`). Todo queda en `C:\datos-locales`.
- **Paper:** cada lectura, avisada o descartada, se simula con 1 MNQ en `C:\datos-locales\paper.jsonl` (entrada y stop con deslizamiento, objetivo rebasado un tick, costo incluido). Resumen: `node bridge/paper.mjs`. No se conecta a ninguna cuenta y no cuenta para la fase 8.
- **Ajustes:** en `C:\datos-locales\sesion.json`, bloque `avisos`: `MinR` (1.5) y `DeslizTicks` (1 por lado).
- **Límites:** los umbrales son de partida y no están validados. No mira el gamma ni el libro. Solo avisa: no tiene ninguna función de órdenes.
- **Comprobar:** `node bridge/avisos-telegram.mjs --prueba`. Registro en `C:\datos-locales\telegram.log`.

**Hasta dónde da el día.** Con `"avisos": { "Metas": [ ... ] }` (importes en dólares) en `C:\datos-locales\sesion.json`, el tablero calcula los puntos que pide cada meta con los contratos que caben en el riesgo, cuánto falta para un día normal (mediana de 20 días) y qué condiciones faltan para la meta mayor. Sin `Metas` no aparece. No está validado y no es una entrada.
