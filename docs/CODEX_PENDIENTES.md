# Encargo para Codex: lo que falta en NQ Flow Academy

Trabajas en `Maikolv/nq-flow-academy`, rama `main`. Es una página estática en español (GitHub Pages) para estudiar order flow del Nasdaq. Lee primero `README.md`, `docs/DATA_SOURCES.md` y `docs/PUENTE_LOCAL.md`.

## Estado al 1 de diciembre de 2026

- **Hecho:** tareas 3, 4, 5, 7, 8 y 9, y la documentación de la 6. No las rehagas.
- **Bloqueada:** tarea 1. Tradeify respondió que no permite una aplicación propia sobre R | Protocol API; el punto de entrada `bridge/rithmic.mjs` queda como está.
- **A medias:** tarea 2. Existe el importador de velas exportadas de NinjaTrader (solo historial). Falta un flujo en vivo desde Quantower, que necesita la instalación y la conexión del usuario.
- **Añadido después:** repaso espaciado, copia completa, servicio sin conexión (`sw.js`), apuntes de clases con carga diferida, costes en «Mi estrategia», validación del porcentaje de aciertos y condiciones por operación en la práctica.

## Reglas que no se rompen

1. **Sin secretos en el repositorio.** Usuarios, contraseñas, claves y tokens van en variables de entorno del equipo del usuario o en secretos de GitHub Actions. Nunca en código, pruebas, registros ni mensajes de commit.
2. **Sin señales de compra o venta** y sin recomendaciones de inversión. La página enseña y calcula con los números del usuario.
3. **Solo fuentes gratuitas** o que el usuario ya tenga contratadas y autorizadas. Los datos de CME no se publican: ni en `data/`, ni en Pages.
4. **No cambies el texto de las lecciones existentes**, salvo las correcciones de la tarea 3, cada una con su fuente.
5. **Diseño:** sin espacios en blanco en escritorio (ancho completo, columnas); los flujos por pasos van como diapositivas, una por pantalla; todo debe funcionar a 1440 px y a 375 px sin desbordes horizontales.
6. **Flujo de trabajo:** la página se compila con `node scripts/build.mjs` a partir de `src/`. Después de cada cambio: `node --test scripts/update.test.mjs` (hoy pasan 75), compila, haz commit de `index.html` junto con `src/`, y comprueba que la página publicada es idéntica byte a byte al `index.html` local.
7. Cada función nueva con lógica lleva una prueba en `scripts/update.test.mjs`.
8. Si una tarea necesita algo que solo el usuario puede dar (un permiso, una credencial, una decisión), **detente en esa tarea, dilo y sigue con las demás**. No inventes datos ni simules que funciona.

## Tareas, por orden de valor

### 1. Adaptador de Rithmic para el puente local

`bridge/puente.mjs` ya recibe eventos y se los pasa a la práctica (F10). Falta el programa que lee de Rithmic y escribe esos eventos.

- **Condición previa, que debes pedir al usuario antes de escribir código de conexión:** confirmación por escrito de Tradeify de que permite una aplicación propia de solo lectura, y acceso de Rithmic a R | Protocol API (kit de desarrollo y conformidad). Sin las dos cosas, deja solo el esqueleto y la documentación.
- Crea `bridge/rithmic.mjs` (o `.py` si la biblioteca disponible lo exige; justifica la dependencia). Solo datos de mercado: nada de órdenes, cuentas ni posiciones.
- Credenciales por variables de entorno (`RITHMIC_USER`, `RITHMIC_PASSWORD`, `RITHMIC_SYSTEM`, `RITHMIC_GATEWAY`). Si faltan, sale con un mensaje claro.
- Salida: una línea JSON por evento con el formato de `docs/PUENTE_LOCAL.md` (`trade`, `book`, `bar`), para usarlo así: `node bridge/rithmic.mjs | node bridge/puente.mjs`.
- Al arrancar envía historial de velas de 1 minuto (al menos 120) para NQ y ES del contrato vigente; resuelve el contrato vigente sin escribirlo a mano.
- Reconexión con espera creciente. Pruebas con mensajes grabados o simulados, nunca contra producción.

### 2. Fuente alternativa si Tradeify no lo permite

Investiga y documenta, sin romper términos de uso, cómo alimentar el puente desde una plataforma que el usuario ya tenga conectada a datos de CME en tiempo real (por ejemplo, exportación local de NinjaTrader, Sierra Chart o Quantower). Entrega un adaptador solo si la plataforma ofrece una salida local documentada. Si ninguna sirve, déjalo escrito en `docs/PUENTE_LOCAL.md` con el motivo.

### 3. Verificar las cifras de las siete lecciones nuevas

Están en `src/content4.js` (`dexvc`, `vix`, `iv`, `miedo`, `flujo7`, `darkpool`, `rango`). Contrasta con fuentes primarias (metodología del VIX de CBOE, documentación de OPRA sobre condiciones de venta, FINRA sobre volumen fuera de bolsa, CME sobre operaciones en bloque):

- Ventana de 23 a 37 días del VIX, zonas de nivel, media histórica, frecuencia de la relación inversa con el S&P 500.
- La relación straddle ≈ 80% del movimiento esperado.
- El significado de las etiquetas de tipo de operación de la tabla de flujo.
- Las afirmaciones sobre dark pools y volumen minorista.

Corrige solo lo que una fuente contradiga, añade las fuentes a la biblioteca (F6) y ajusta las preguntas generadas que dependan de la cifra.

### 4. Versículos

`src/sesion.js` tiene 12 versículos de la Reina-Valera 1909. Dos están comprobados palabra por palabra (2 Timoteo 1:7 y Proverbios 3:5-6). Comprueba los otros diez contra una edición de dominio público y corrige el texto que no coincida.

### 5. La lección diaria no debe moverse al añadir lecciones

Hoy la lección del día sale de un contador (`n % ALL.length` en `src/diaria.js`). Si se insertan lecciones, cambia cuál toca. Guarda el orden por identificador de lección (lecciones ya hechas y siguiente pendiente) con migración del estado actual (`nq2.daily`), y prueba que insertar una lección en medio no repite ni salta ninguna.

### 6. Conexión desde la página publicada al puente

En la prueba, `https://maikolv.github.io` no pudo abrir `ws://127.0.0.1:8765` (permiso de red local del navegador). Compruébalo en Chrome y Edge actuales, documenta el resultado exacto y, si el navegador ofrece un permiso que el usuario puede conceder, explica los pasos en `docs/PUENTE_LOCAL.md` y en el mensaje de error de la práctica. No intentes saltarte el permiso.

### 7. Alertas de Telegram

`data/alerts.json` sigue vacío: el bot del usuario no puede leer mensajes de otros bots. Documenta en `docs/DATA_SOURCES.md` el procedimiento que sí funciona (reenviar los mensajes al bot o añadirlo como administrador de un canal propio donde se publiquen) y añade una prueba con un mensaje reenviado real anonimizado. No pidas ni escribas el token.

### 8. Lista de comprobación manual

Crea `docs/PRUEBAS_MANUALES.md` con pasos concretos y resultado esperado para lo que ninguna automatización puede comprobar: voz (escuchar una lección), micrófono (explicar un concepto), exportar e importar el diario, monitor de directos, y la práctica en un teléfono real (arrastrar el gráfico en las dos direcciones, mover el stop, cerrar una operación).

### 9. Decisiones que debes preguntar, no tomar

- **Licencia del repositorio:** pregunta al usuario cuál quiere. No añadas ninguna por tu cuenta.
- **Imagen de vista previa social:** se sube a mano en la configuración del repositorio en GitHub con `assets/og.png`. Deja las instrucciones; no lo hagas tú.

## Lo que no se puede hacer y debe seguir dicho con claridad

- No hay GEX automático gratuito: el panel lo pide a mano desde el directo. No lo simules.
- El modo en vivo sin puente usa un perpetuo de Hyperliquid, no el NQ ni el ES de CME. El texto de la página ya lo dice; no lo quites.

## Entrega

Un commit por tarea, mensaje en español, pruebas en verde y un resumen final con: qué quedó hecho, qué quedó bloqueado y por qué, y qué tiene que hacer el usuario.
