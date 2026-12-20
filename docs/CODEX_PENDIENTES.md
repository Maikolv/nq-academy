# Encargo para Codex: lo que falta en NQ Academy

Trabajas en `Maikolv/nq-academy`, rama `main`. Es una página estática en español (GitHub Pages) para estudiar order flow del Nasdaq. Lee primero `README.md`, `docs/DATA_SOURCES.md`, `docs/PUENTE_LOCAL.md` y `docs/PRUEBAS_MANUALES.md`.

Antes de empezar: `git pull`, y revisa `git log` de los últimos días. Otra sesión (Claude) trabaja en la misma rama; no rehagas lo que ya esté subido.

## Lo que ya está hecho (no lo rehagas)

Cifras y fuentes de las lecciones nuevas, versículos cotejados, cola de la lección diaria por identificador, documentación del permiso de red local, alertas de Telegram por reenvío, lista de pruebas manuales, licencia MIT, importador de velas de NinjaTrader, repaso espaciado, copia completa, servicio sin conexión (`sw.js`), apuntes de clases con carga diferida, costes en «Mi estrategia», validación del porcentaje de aciertos y condiciones por operación en la práctica.

Tradeify respondió que no permite una aplicación propia sobre Rithmic R | Protocol API. `bridge/rithmic.mjs` se queda como está: no escribas código de conexión a Rithmic.

## Reglas que no se rompen

1. **Sin secretos en el repositorio.** Usuarios, contraseñas, claves y tokens van en variables de entorno del equipo del usuario o en secretos de GitHub Actions. Nunca en código, pruebas, registros ni mensajes de commit.
2. **Alertas algorítmicas de las listas del usuario**, con dirección objetivo arriba/abajo, datos reales y contrato de MOTOR_CONFLUENCIA_Y_RIESGO.md. No ejecuta órdenes ni promete acierto; el programador no añade recomendaciones discrecionales.
3. **Solo fuentes gratuitas** o que el usuario ya tenga contratadas y autorizadas. Los datos de CME no se publican: ni en `data/`, ni en Pages, ni en capturas.
4. **No cambies el texto de las lecciones existentes** salvo para corregir un dato, con su fuente.
5. **Diseño:** sin espacios en blanco en ningún formato (teléfono, tableta y PC); los flujos por pasos van como diapositivas, una por pantalla; sin desbordes horizontales de 360 a 1920 px.
6. **Flujo de trabajo:** la página se compila con `node scripts/build.mjs` a partir de `src/`. El build escribe dos salidas: `index.html` (pública, pide `data/academy.json` al abrir la biblioteca) y `../index.html` (copia privada con los apuntes dentro). Después de cada cambio: `node --test scripts/update.test.mjs` (hoy pasan 75), compila, haz commit de `index.html` junto con `src/`, y comprueba que la página publicada es idéntica byte a byte al `index.html` local.
7. Cada función nueva con lógica lleva una prueba en `scripts/update.test.mjs`.
8. Si una tarea necesita algo que solo el usuario puede dar (un programa instalado, un permiso, una decisión), **detente en esa tarea, dilo y sigue con las demás**. No inventes datos ni simules que funciona.

## Tareas, por orden de valor

### 1. Datos en vivo desde Quantower hacia el puente local

`bridge/puente.mjs` ya recibe eventos (`trade`, `book`, `bar`; formato en `docs/PUENTE_LOCAL.md`) y la práctica (F10) los dibuja. Falta quien se los entregue en vivo.

- **Pregunta primero al usuario:** si tiene Quantower instalado con su conexión Rithmic de Tradeify, y si los términos de esa conexión permiten procesar los datos en su propio equipo. Sin las dos cosas, deja solo la documentación.
- Si las tiene: escribe un complemento o estrategia de Quantower Algo que lea operaciones, mejor compra y venta y velas de 1 minuto de NQ y ES, y los envíe a `POST http://127.0.0.1:8765/push` como líneas JSON. Solo lectura: nada de órdenes, cuentas ni posiciones.
- Al arrancar envía al menos 120 velas de historial por símbolo. Reconexión con espera creciente si el puente no responde.
- Guarda el código en `bridge/quantower/` con instrucciones de instalación paso a paso en `docs/PUENTE_LOCAL.md`. Pruebas con eventos grabados o simulados; nunca subas datos reales.
- Pide al usuario que lo pruebe y anota el resultado exacto en `docs/PUENTE_LOCAL.md`.

### 2. Revisión visual de espacios vacíos en PC

Cuatro vistas se comprobaron solo con mediciones, no a la vista: F2 Lecciones, F4 TP/SL, F5 Directo y F10 Práctica.

- Abre cada una a 1366, 1440 y 1920 px de ancho y captura la página entera.
- Busca: columnas que quedan cortas junto a otra larga, tarjetas solas en una fila, bloques que no llegan al borde derecho y huecos bajo tarjetas cortas.
- Corrige con los recursos que ya existen en `src/shell.html` (`.grid.fill`, `.p-grid`, `#app.cols`, columna lateral pegajosa). No añadas contenido de relleno.
- Repite las once vistas a 375 y 768 px para confirmar que nada se rompió. Describe en el commit qué hueco había y dónde.

### 3. Condiciones de la práctica editables

En F10, «¿Qué se cumple ahora?» tiene seis condiciones fijas (`SIM_CONDS` en `src/sim.js`). El usuario debe poder poner las suyas.

- Añade en «Realismo y límites» un editor de la lista: añadir, renombrar y quitar, con un máximo de 10 y un texto de 60 caracteres. Se guarda en `nq2.conds`.
- Cada condición conserva un identificador estable: renombrarla no rompe las operaciones ya guardadas. Una condición quitada sigue apareciendo en la tabla si hay operaciones que la tienen, marcada como «retirada».
- Escapa el texto al pintarlo. Prueba: renombrar no cambia los resultados de `simByCond`.

### 4. Reintentar la carga de los apuntes de clases

En F6, si `data/academy.json` falla, el aviso pide recargar la página. Añade un botón «Reintentar» que vuelva a pedirlo sin recargar y sin entrar en bucle si vuelve a fallar.

### 5. Enlaces que bloquean las consultas automáticas

Abre en un navegador real y confirma que cargan y que hablan de lo que dice el texto del enlace:

- `https://www.cmegroup.com/clearing/trading-practices/block-trades.html`
- `https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.html`
- `https://www.cmegroup.com/trading-hours.html`
- `https://www.sec.gov/files/rules/final/2024/34-99679.pdf`

Sustituye el que haya cambiado de dirección por su equivalente oficial.

### 6. Aviso «SIN CONEXIÓN»

La cabecera muestra `#net` cuando el navegador se declara sin red. No se vio aparecer en las pruebas. Compruébalo con el modo sin conexión de las herramientas de desarrollo, en Chrome y en Edge: debe aparecer al cortar la red, desaparecer al volver, y la página debe seguir abriendo las vistas desde la copia guardada. Anota el resultado en `docs/PRUEBAS_MANUALES.md`.

### 7. Estadísticas del diario real

F9 muestra resultados por setup. Añádele lo mismo que ya tiene la práctica, reutilizando `simGroups`, `simWinCI` y `simEdge` de `src/sim.js`: resultados por hora si la operación la tiene, por dirección, y la frase que dice si el porcentaje de aciertos se distingue ya de la suerte. No dupliques las funciones.

## Tareas con autorización expresa del usuario (1 de diciembre de 2026)

El usuario te autoriza a hacer estas cuatro cosas en su nombre, en su equipo y con sus sesiones ya iniciadas. La autorización cubre solo lo descrito aquí. No escribas contraseñas, no leas ni copies códigos de inicio de sesión, no cambies ajustes de cuenta y no aceptes permisos distintos de los que se nombran. Si algo pide iniciar sesión, pídeselo al usuario.

### 8. Pruebas de teléfono

Haz cada paso de `docs/PRUEBAS_MANUALES.md` lo más cerca posible de un teléfono real y anota en ese archivo, por cada prueba: fecha, navegador y versión, cómo se probó y el resultado observado.

- **Si hay un teléfono Android conectado por USB con depuración activada** (compruébalo con `adb devices`), úsalo con la depuración remota de Chrome: es la prueba que vale. Si no lo hay, pregunta al usuario una vez si puede conectarlo; si no puede, sigue con la emulación.
- **Emulación** (modo dispositivo de Chrome a 375 × 812 con entrada táctil):
  - Arrastre táctil del gráfico de F10 en las dos direcciones, mover el stop y cerrar una operación.
  - Voz: escuchar una lección en F2, detenerla y cambiar la velocidad.
  - Micrófono: en «Explícalo con tus palabras», concede el permiso de micrófono solo a `maikolv.github.io` y comprueba que la transcripción llega. Si el equipo no tiene micrófono, prueba el camino de escribir la explicación y dilo.
  - Instalar la aplicación desde la barra de direcciones de Chrome o Edge y abrirla en su propia ventana.
  - Sin conexión: con la aplicación instalada, corta la red (modo sin conexión de las herramientas de desarrollo o desactivando el adaptador) y comprueba que abre, que aparece «SIN CONEXIÓN · datos guardados» y que se puede leer una lección, hacer un examen y usar el diario.
- En cada línea del registro escribe **«teléfono real»** o **«emulado en PC»**. Una prueba emulada no sustituye a la del teléfono: no la des por equivalente. Lo que solo se haya emulado sigue apareciendo como pendiente del usuario en tu resumen.
- Si una prueba falla, corrige la página, añade una prueba automática si la lógica lo permite y repite.

### 9. Copia completa entre dos equipos

- Si el usuario tiene un segundo equipo o un teléfono a mano, hazlo entre ambos. Si no, usa dos perfiles distintos del navegador (o Chrome y Edge), que no comparten datos: indícalo en el registro.
- En el primero, en un perfil de prueba: completa una lección diaria, haz un examen fallando a propósito una pregunta, guarda una operación en el diario y abre y cierra una operación simulada con dos condiciones marcadas. Pulsa **F9 → Copia completa · todo tu avance**.
- En el segundo: **F9 → Restaurar copia**, elige el archivo y acepta el aviso. Comprueba, apartado por apartado, que el avance, la racha, el repaso pendiente, el diario, la práctica con sus condiciones y «Mi estrategia» coinciden con el primero.
- Repite cancelando el aviso y comprueba que no cambia nada.
- No uses los datos reales del usuario para esta prueba ni los sobrescribas: haz antes una copia completa de su perfil habitual y guárdala fuera del repositorio.

### 10. Reenviar mensajes al bot de Telegram

- Usa la sesión de Telegram que el usuario ya tiene abierta (Telegram Web o Desktop). Si no hay sesión, pídele que la inicie él; no introduzcas números de teléfono ni códigos.
- **Pregunta primero al usuario qué mensajes quiere reenviar y de qué chat.** Reenvía solo esos, y solo a su bot **NQ Academy · Alertas propias**. No reenvíes desde chats que bloquean reenvíos, ni contenido de pago o privado de terceros, ni nada a otro destinatario.
- No abras ni cites mensajes del chat «Telegram» (códigos de inicio de sesión) ni conversaciones que no sean las indicadas.
- Después ejecuta **Actions → Actualizar datos** en GitHub y comprueba `data/alerts.json`: cuántos mensajes aceptó y cuántos descartó por formato. Si los descarta todos, explica al usuario qué campos faltan según `docs/DATA_SOURCES.md` y propón el ajuste del analizador, con su prueba. No toques el token ni lo muestres.

### 11. Imagen de vista previa social en GitHub

- Con la sesión de GitHub del usuario ya iniciada en el navegador: **Settings → General → Social preview → Edit → Upload an image…** y sube `assets/og.png` de este repositorio.
- No cambies ningún otro ajuste del repositorio. Si GitHub pide confirmar la contraseña o un segundo factor, pídeselo al usuario.
- Comprueba el resultado con la etiqueta `og:image` de `https://github.com/Maikolv/nq-academy` y quita del README la sección de instrucciones que ya no hace falta, dejando una línea que diga que está configurada.

## Lo que no se puede hacer y debe seguir dicho con claridad

- No hay GEX automático gratuito: el panel lo pide a mano desde el directo. No lo simules.
- El modo en vivo sin puente usa un perpetuo de Hyperliquid, no el NQ ni el ES de CME. El texto de la página ya lo dice; no lo quites.
- La página no da ni garantiza una estrategia ganadora. Mide lo que el usuario practica.

## Entrega

Un commit por tarea, mensaje en español, pruebas en verde, página publicada idéntica a la local, y un resumen final con: qué quedó hecho, qué quedó bloqueado y por qué, qué se probó en teléfono real y qué solo emulado, y qué tiene que hacer el usuario.


## Cambio de nombre (5 de diciembre de 2026)

El proyecto se llama ahora **NQ Academy** y el repositorio es `Maikolv/nq-academy`. Actualiza tu remoto: `git remote set-url origin https://github.com/Maikolv/nq-academy.git`. La página pública es `https://maikolv.github.io/nq-academy/`.
