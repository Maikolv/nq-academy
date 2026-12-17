# Fuentes gratuitas y configuración

Evaluación: 30 de noviembre de 2026. No se crearon cuentas, claves ni suscripciones. Las altas y los secretos los configura el propietario. Este proyecto no genera recomendaciones ni señales nuevas a partir de los datos.

## Resumen

| Fuente | Resultado | Secretos de Actions | Archivos públicos |
| --- | --- | --- | --- |
| YouTube Data API v3 | Integrada para @ForexTrading-2023; reemplaza el scraping de directos y el RSS de ese canal | `YOUTUBE_API_KEY` | `data/streams.json`, entradas Forex Trading en `data/feed.json` |
| Telegram Bot API | Integrada, solo mensajes que lleguen al bot desde chats autorizados | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ALLOWED_CHAT_IDS` | `data/alerts.json` |
| Finnhub | Titulares útiles, pero el plan personal no autoriza redistribuirlos públicamente | Ninguno necesario; `FINNHUB_API_KEY` no se usa | Ninguno |
| Alpha Vantage | `NEWS_SENTIMENT` aparece como Premium; la licencia estándar es de uso personal | Ninguno necesario; `ALPHAVANTAGE_API_KEY` no se usa | Ninguno |
| Reserva Federal, RSS oficiales | Sustituto gratuito integrado para noticias macroeconómicas | Ninguno; no requiere cuenta | `data/news.json` |
| CBOE, cadenas QQQ/NDX retrasadas | No se extraen: prohibición expresa de automatización | Ninguno | `data/gamma.json`: no disponible, niveles `null` |
| Precio NQ/QQQ diario y calendario económico | Se conservan las fuentes existentes | Ninguno | `data/market.json`, `data/calendar.json` |

Los otros cinco RSS educativos de YouTube se mantienen. F8 (`#panel`) muestra los JSON de alertas y titulares, con sus fuentes y fechas. Los datos no generan señales ni recomendaciones. Las calculadoras del panel solo hacen cuentas con entradas manuales. No se modifica el texto de las lecciones ni los exámenes.

## F8: calendario CME, fechas y niveles

### Festivos: mantenimiento manual, sin descarga automatizada

`data/holidays.json` transcribe hechos del [calendario oficial de CME Group](https://www.cmegroup.com/trading-hours.html#trading-holiday-hours), tabla **CME Globex → Equities**, consultada el **30 de noviembre de 2026**. La cobertura verificada es **2026-09-01 a 2027-01-03**, no todo 2026 ni todo 2027. Se incluyen Labor Day, Thanksgiving, el viernes posterior, Navidad y Año Nuevo. Los horarios de floor, ClearPort, renta fija o acciones al contado no sustituyen los de Equities en Globex. No se descargan tablas de cotizaciones de CME.

| Fecha | Excepción NQ/MNQ, hora Chicago (CT) | Reapertura CT |
| --- | --- | --- |
| 2026-09-07 | Cierre anticipado 12:00 (CDT) | Mismo día, 17:00 |
| 2026-11-26 | Cierre anticipado 12:00 (CST) | Mismo día, 17:00 |
| 2026-11-27 | Cierre anticipado 12:15 (CST) | Domingo 2026-11-29, 17:00 |
| 2026-12-24 | Cierre anticipado 12:15 (CST); 25 cerrado | Domingo 2026-12-27, 17:00 |
| 2027-01-01 | Cerrado tras el cierre normal de 2026-12-31, 16:00 (CST) | Domingo 2027-01-03, 17:00 |

Cada intervalo tiene `closeAt` y `reopenAt` con offset explícito; el panel convierte a Nueva York. Durante el intervalo se muestra **cierre anticipado** en su día de inicio o **cerrado por festivo** después, hasta la reapertura exacta. Antes de un cierre anticipado se muestra la hora prevista. El contador usa instantes absolutos para respetar los cambios de horario de verano. La franja 9:30–16:00 NY es una referencia horaria, no una afirmación de que el mercado de acciones esté abierto en un festivo.

Fuera de `coverageStart`/`coverageEnd`, el reloj muestra **horario sin verificar** en vez de aplicar días laborables como si no hubiese festivos. El propietario debe revisar la tabla oficial, ampliar los intervalos y la cobertura y actualizar `reviewedAt` antes del **4 de enero de 2027**. CME advierte que los horarios pueden cambiar y suelen finalizarse unas dos semanas antes de cada festivo: hay que volver a comprobar Navidad y Año Nuevo cuando se acerquen. Las pruebas comprueban los límites de los intervalos de 2026/2027, incluida la reapertura del domingo; no verifican cambios posteriores del exchange.

### Estado de las fuentes

Cada fila usa la fecha que existe en su JSON. No se usa la hora de compilación como si fuese una descarga correcta.

| Fuente | Fecha empleada | Se marca `viejo` después de |
| --- | --- | --- |
| Mercado | `market.date`, fecha de la vela (UTC 00:00 para medir antigüedad) | 4 días |
| Calendario USD | `calendar.updatedAt`; compatibilidad con `date` anterior | 8 días |
| Noticias | `news.updatedAt`, descarga correcta; cada titular muestra además su publicación | 1 día |
| Directos | `streams.updatedAt`, verificación API | 2 horas |
| Alertas | `alerts.updatedAt`, última consulta correcta del bot | 1 día |

Sin fecha válida se muestra `falta`; una fecha futura se marca inválida. Una lista vacía recibida correctamente sigue teniendo fecha de consulta y no implica fallo. En alertas esa fecha no acredita una operación nueva: cada fila conserva la hora del mensaje. En directos, pasadas dos horas el estado también pasa a **sin verificar**. Los pies de los widgets muestran fuente y fecha; los widgets sin datos muestran **sin dato** y la fecha de revisión de disponibilidad, diferenciadas.

### Máximo y mínimo de la semana anterior

Se reutiliza la descarga diaria de NQ existente, sin llamadas adicionales. `market.previousWeek` contiene `referenceDate` (día NY de la consulta), `start`/`end` (lunes a domingo de la semana civil anterior), `datesUsed` (fechas exactas disponibles), `high` y `low`. El lunes se toma la semana que acaba de terminar, aunque la última vela sea del viernes. Los extremos no se calculan desde las fechas comunes con QQQ: una sesión NQ de festivo sigue contando aunque QQQ no tenga vela. La razón NQ/QQQ sí exige la misma fecha. No se rellenan festivos ni se inventan velas; sin datos los extremos son `null` y el widget indica que faltan. Los precios se redondean al tick de NQ, 0.25. Estos extremos pertenecen a la serie diaria continua del proveedor y no son señales ni niveles GEX.

### Comprobación autenticada de directos

El **30 de noviembre de 2026**, la [ejecución manual 46530058870](https://github.com/Maikolv/nq-academy/actions/runs/46530058870) terminó correctamente usando el secreto ya existente: 64 videos consultados, 10 en vivo; `streams.updatedAt = 2026-11-30T22:44:45.465Z`. No se creó una clave durante esta revisión. Es una comprobación de ese momento, no una garantía de que esas emisiones continúen en vivo. Si necesitas sustituir la clave, sigue los pasos de la sección 1 y guarda solo el secreto `YOUTUBE_API_KEY`; nunca la pegues en el chat, los JSON o el HTML.

## Guardar secretos en GitHub

Para cada nombre indicado abajo:

1. Abre [Maikolv/nq-academy](https://github.com/Maikolv/nq-academy).
2. Entra en **Settings → Secrets and variables → Actions**.
3. En **Repository secrets**, pulsa **New repository secret**.
4. Introduce el nombre exacto en **Name** y pega el valor en **Secret**.
5. Pulsa **Add secret**. Para reemplazarlo después, usa **Update**.

No lo guardes como variable pública, archivo `.env`, código, JSON ni comentario. El workflow solo entrega estos secretos al paso `node scripts/update.mjs` mediante `env:`; el script los lee de `process.env`. El navegador del sitio solo descarga los JSON resultantes.

## 1. YouTube Data API v3

### Lo que debes hacer tú en el navegador

1. Abre [Google Cloud Console](https://console.cloud.google.com/). Inicia sesión con TU cuenta de Google. Si necesitas una cuenta, pulsa **Crear cuenta** y completa tú sus datos y contraseña.
2. En el selector de proyectos de la barra superior, pulsa **Nuevo proyecto**, escribe un nombre como `nq-academy` y pulsa **Crear**. Selecciona ese proyecto.
3. Abre **APIs y servicios → Biblioteca**, busca **YouTube Data API v3**, abre el resultado oficial y pulsa **Habilitar**.
4. Abre **APIs y servicios → Credenciales → Crear credenciales → Clave de API**. No necesitas OAuth para consultar estos videos públicos.
5. Copia tu clave y abre **Editar clave de API**. En **Restricciones de API**, selecciona **Restringir clave → YouTube Data API v3 → Guardar**.
6. Para los runners compartidos de GitHub Actions, deja **Restricciones de aplicaciones: Ninguna**. Una restricción por referente HTTP corresponde a navegadores; una IP fija no corresponde al runner compartido. La clave queda protegida por el secreto y la restricción a esta API.
7. Guarda la clave como **`YOUTUBE_API_KEY`** en los secretos del repositorio siguiendo los pasos anteriores. No actives facturación ni solicites ampliaciones de cuota para esta integración.
8. Consulta **APIs y servicios → YouTube Data API v3 → Cuotas y límites del sistema** para comprobar la cuota efectiva de TU proyecto. Usa un proyecto dedicado y evita compartir esta cuota con otras aplicaciones.

Estos pasos se basan en la [guía oficial de inicio](https://developers.google.com/youtube/data/getting-started).

### Comportamiento y cuota

En cada actualización sin caché se resuelve el handle con `channels.list`, se consultan los últimos 50 uploads con `playlistItems.list`, se ejecutan dos `search.list` (`live` y `upcoming`) y se verifican los IDs con `videos.list` en lotes de hasta 50. También se revisan hasta 24 directos anteriores. Un ID privado/eliminado que ya no devuelve la API se elimina de la nueva instantánea. No se consultan videos exclusivos mediante credenciales ajenas ni se reproduce contenido restringido.

El límite local es dos búsquedas y hasta seis llamadas a otros endpoints por ejecución. Si hay más de 50 emisiones en cualquiera de los dos estados, se conserva la instantánea anterior; no se siguen páginas sin límite. La caché de 25 minutos evita actualizaciones repetidas inmediatas. Los últimos 50 uploads no constituyen una descarga de todo el historial.

La [calculadora de cuota oficial consultada](https://developers.google.com/youtube/data/determine_quota_cost) indica **100 búsquedas diarias en un bucket propio** y **10.000 unidades diarias para los demás endpoints**; las páginas antiguas que contaban 100 unidades por búsqueda pueden describir otro esquema. Verifica lo que muestre tu consola. El workflow tiene 20 ejecuciones programadas por día hábil: hasta 40 búsquedas y 120 unidades de los demás métodos, antes de la caché. Los fines de semana hay dos ejecuciones. Las ejecuciones manuales también consumen cuota: no las repitas masivamente. Ante 403/429 o errores de API, no hay reintentos ni rotación de claves; se preserva el último archivo.

`live` proviene del estado público del video, comprobando también su finalización. `upcoming` se muestra como programado. La API pública no acredita de forma fiable si el acceso requiere membresía: se almacena `members: null` y la tabla indica **consultar en YouTube**. Después de dos horas sin una consulta reciente, la tabla muestra **sin verificar**, aunque conserve el último `live` recibido. Una lista vacía válida no reactiva enlaces de ejemplo como si estuviesen vivos.

La [política de datos de YouTube](https://developers.google.com/youtube/terms/developer-policies) exige refrescar o eliminar datos almacenados dentro de sus plazos, incluido el de 30 días aplicable a estos metadatos. Cada éxito reemplaza las entradas Forex con datos verificados. Conservar el último archivo ante fallos no autoriza un archivo histórico indefinido: si la API permanece inaccesible, el propietario debe retirar los metadatos caducados de la publicación y gestionar las copias/historial del repositorio conforme a esa política.

## 2. Telegram: mensajes recibidos por TU bot

### Alta y token, hechos por ti

1. Abre [Telegram Web](https://web.telegram.org/) e inicia sesión con tu cuenta. Si no tienes cuenta, regístrala tú en la aplicación oficial con tu número y vuelve a Telegram Web; no hace falta inventar un registro web que Telegram no ofrezca.
2. Abre el enlace oficial [@BotFather](https://t.me/BotFather) y comprueba que sea el bot oficial verificado. Pulsa **Start**.
3. Envía `/newbot`, elige un nombre y después un usuario único que termine en `bot`.
4. BotFather te entregará el token de TU bot. Guárdalo como **`TELEGRAM_BOT_TOKEN`** en GitHub. No lo envíes en este chat ni a otro bot.
5. Abre el enlace de tu nuevo bot, pulsa **Start** y envíale un mensaje de prueba con el formato de abajo.
6. Para obtener tu chat autorizado, abre **en tu propio navegador** la dirección `https://api.telegram.org/bot<TU_TOKEN>/getUpdates`, reemplazando tú el marcador por tu token. No compartas esa URL ni una captura. Busca `result[].message.chat.id`. Una consulta sin `offset` permite inspeccionar los updates sin confirmarlos. Si el resultado está vacío, envía otro mensaje y recarga.
7. Guarda ese número como **`TELEGRAM_ALLOWED_CHAT_IDS`**. Para varios chats, separa sus IDs con comas. Los IDs de grupos/canales pueden ser negativos y deben conservar su signo. Este secreto adicional evita publicar mensajes de cualquier desconocido que encuentre el bot.
8. Para un grupo propio, añade el bot. Con el modo de privacidad predeterminado, envía `/alert@TuBot NQ price=26977.25 side=bid volume=120`. Si necesitas que vea todos los mensajes humanos del grupo, usa `/setprivacy` en BotFather, selecciona tu bot, pulsa **Disable** y vuelve a añadirlo al grupo, como indica [Telegram](https://core.telegram.org/bots/features#privacy-mode). Autoriza únicamente un grupo creado para alertas públicas.
9. Para un canal propio, añade el bot con los permisos mínimos que Telegram solicite y autoriza el `chat.id` del `channel_post` que aparezca en `getUpdates`.

La [guía oficial de bots](https://core.telegram.org/bots) documenta BotFather y el token. No se envían mensajes ni se cambia la configuración de Telegram desde el actualizador.

### Formato aceptado

```text
NQ price=26977.25 side=bid volume=120 time=2026-11-30T09:31:00-05:00
NQ precio:26977.25 lado:ask volumen:45
```

También se acepta el formato de los bots de alertas de Bookmap, por ejemplo `TTW SWEEP Instrument: NQZ6.CME Side: BID Volume: 130 Price: 27080`, para NQ, MNQ, ES y MES, con `Volume` o `Delta`; se guardan además el instrumento y el tipo de alerta. Un bot no puede leer los mensajes de otro bot: esas alertas solo llegan si se reenvían al bot propio o a un grupo autorizado donde esté. Debe aparecer `NQ` y los campos explícitos `price/precio`, `side/lado` y `volume/volumen`. Lados admitidos: `bid`, `ask`, `buy`, `sell`; se conserva lo declarado sin traducirlo a una recomendación ni inferir agresor. El precio usa punto decimal; se admite coma de miles al estilo `26,977.25`. El volumen es un entero no negativo en las unidades del emisor. Una hora opcional debe ser ISO 8601 con zona; si falta, se utiliza la hora de recepción del mensaje que proporciona Telegram, nunca una hora de mercado inventada. Se convierte a UTC. Un mensaje de otro formato se ignora; no se adivinan campos.

`data/alerts.json` contiene `alerts: [{ id, price, side, volume, time }]`, hasta 500 registros, más metadatos y `nextUpdateId`. El ID es el del update, no el de la persona. No se guarda texto original, nombre, teléfono, ID de chat ni token. El JSON y su historial Git son públicos: usa exclusivamente alertas propias o que tengas permiso de publicar, sin información personal. Los ejemplos anteriores son ejemplos de formato, no observaciones de mercado.

**Por qué puede haber mensajes recibidos y cero alertas:** `/start`, saludos y texto sin todos los campos no son observaciones válidas. Un símbolo de contrato como `NQZ6` sin `NQ` separado tampoco se transforma automáticamente: no se adivina el instrumento ni la unidad del volumen. Primero se valida el chat autorizado; después, el formato. El log informa por separado `alertas válidas`, `mensajes descartados por formato`, `por chat no autorizado` y `updates sin mensaje`, sin texto original, IDs de chat ni tokens. Un mensaje no autorizado cuenta únicamente como no autorizado, aunque también tenga formato incorrecto. Los mismos contadores agregados quedan en `lastPoll`; una consulta correcta vacía actualiza `updatedAt` sin borrar alertas ni mover el cursor. Un fallo conserva el archivo anterior, incluida su fecha. Telegram no sustituye una fuente de libro de órdenes ni prueba que el dato enviado sea verdadero.

### Límites de recepción y persistencia

- El bot ve mensajes que recibe; no puede leer tus conversaciones personales ni obtener historial arbitrario. Los bots no ven mensajes de otros bots según la [FAQ oficial](https://core.telegram.org/bots/faq). Si la alerta procede de otro bot, puedes reenviarla o copiarla tú al bot propio si tienes permiso; esto no importa automáticamente alertas ajenas. Publicar un mensaje mediante `sendMessage` de TU bot tampoco crea por sí mismo un update entrante para ese mismo bot.
- Se consulta `getWebhookInfo` y luego una sola página de `getUpdates` de hasta 100 updates por ejecución. No hay long polling ni más consumidores concurrentes. Con webhook activo, se conserva el archivo y no se borra ni reemplaza ese webhook: usa un bot dedicado.
- El cursor se guarda junto a las alertas. Solo la ejecución siguiente usa ese cursor para confirmar lo ya guardado en Git. Si falla la descarga, el JSON o el push, los updates nuevos pueden recibirse de nuevo y se deduplican por ID. El workflow serializa las ejecuciones con `concurrency`.
- Tras más de siete días sin updates procesados se omite el cursor para admitir la aleatorización de IDs de Telegram. No consumas manualmente la cola con otro programa después de configurar Actions.
- Telegram conserva updates entrantes **como máximo 24 horas** según su [Bot API](https://core.telegram.org/bots/api#getupdates). Se añadieron ejecuciones a las 00:35 y 06:35 UTC todos los días, también fines de semana. Actions puede retrasarse o deshabilitar programaciones por inactividad; no hay garantía de recepción inmediata ni de recuperar un backlog mayor que la capacidad de 100 updates por ejecución.

### Reenviar al bot o publicar en un canal propio

**Chat privado.** En Telegram, abre el mensaje que tienes permiso de compartir, pulsa **Reenviar**, elige tu bot **NQ Academy · Alertas propias** y pulsa **Enviar**. El mensaje llega al bot desde el chat privado que autorizaste, aunque el original proceda de un bot. Si el origen bloquea reenvíos, respeta esa restricción. Solo publica contenido que puedas compartir. El texto o pie de foto debe contener los campos de la sección de formato. Si los nombres de campos del emisor son distintos, puedes escribir un mensaje propio en el formato admitido cuando tengas permiso de reutilizar los datos.

**Canal propio.** Abre la información del canal, entra en **Administradores → Añadir administrador** y elige tu bot con los permisos mínimos que Telegram permita. Añade el ID negativo de ese canal a `TELEGRAM_ALLOWED_CHAT_IDS` en GitHub Actions. Publica o reenvía al canal en nombre del canal, desde tu cuenta. El actualizador acepta los `channel_post` nuevos del canal autorizado. Añadir el bot a un canal ajeno o a un grupo donde otro bot emite mensajes no activa la importación directa bot a bot.

En ambos casos, espera a **Actions → Actualizar datos** o ejecútalo una vez manualmente. Si el mensaje se recibió bien, el log lo cuenta como válido o como descartado por formato. Si lo cuenta como no autorizado, revisa el chat de destino. Un reenvío sin hora explícita utiliza la hora de recepción del nuevo mensaje. La identidad y la fecha del remitente original no se publican. [Documentación de Telegram sobre mensajes recibidos](https://core.telegram.org/bots/faq#what-messages-will-my-bot-get).

La prueba automatizada reproduce un mensaje de control reenviado de verdad al bot. Sustituye los identificadores y las fechas. El resultado esperado es un descarte por formato, porque el mensaje de control carece de datos de mercado.

## 3. Noticias: evaluación y sustituto gratuito

### Finnhub

Sus titulares generales aportarían información de mercado. Sin embargo, sus [términos de redistribución](https://finnhub.io/terms-of-service) exigen autorización escrita para compartir datos o resultados derivados con terceros. Un repositorio público y GitHub Pages comparten esos datos. No se integra Finnhub, no se añade `FINNHUB_API_KEY` al workflow y se consumen **cero llamadas**.

No necesitas cuenta para esta solución. Si deseas evaluar Finnhub solo para uso privado: abre [Finnhub](https://finnhub.io/), pulsa **Get free API key / Register**, completa tú el formulario y contraseña, verifica el correo si lo pide e inicia sesión; copia tu API key desde el **Dashboard**. El nombre previsto para una futura integración expresamente autorizada sería `FINNHUB_API_KEY`. No guardes ni actives ese secreto para esta versión: tener la clave no concede derechos de publicación.

### Alpha Vantage

La [documentación actual](https://www.alphavantage.co/documentation/#news-sentiment) identifica **Market News & Sentiment** como **Premium**. Su cuota estándar gratuita es de [25 llamadas diarias](https://www.alphavantage.co/support/), pero eso no convierte un endpoint Premium en gratuito. Además, la [licencia estándar](https://www.alphavantage.co/terms_of_service/) limita el uso a actividades personales e individuales salvo acuerdo escrito. No se integra, no se añade `ALPHAVANTAGE_API_KEY` al workflow y se consumen **cero llamadas**.

Si quieres evaluar sus funciones gratuitas para uso privado: abre [Get Free API Key](https://www.alphavantage.co/support/#api-key), completa tú los campos solicitados, usa tu correo legítimo, acepta los términos si estás de acuerdo y pulsa **Get Free API Key**. Copia la clave que te entregue el servicio y sigue cualquier verificación por correo. El nombre previsto para una futura integración autorizada sería `ALPHAVANTAGE_API_KEY`; esta versión no lo necesita. No solicites un plan de pago para completar esta tarea.

### Sustituto integrado: Reserva Federal

Se utilizan los RSS oficiales de política monetaria y discursos/testimonios del Board. No necesitas crear cuenta, obtener clave ni guardar secreto. Son titulares con fecha UTC, atribución y enlace al comunicado, sin copiar artículos completos ni imágenes. El Board permite distribuir su información de dominio público con atribución, salvo materiales expresamente exceptuados, según su [aviso de derechos](https://www.federalreserve.gov/disclaimer.htm). Los enlaces se obtienen de su [directorio oficial de RSS](https://www.federalreserve.gov/feeds/feeds.htm).

Se hacen dos peticiones por actualización, con caché de una hora y hasta 40 titulares deduplicados. Si cualquiera de los RSS falla o devuelve una estructura inválida, se conserva todo `data/news.json`. No se saltan bloqueos ni se extraen páginas de prensa comercial. La cobertura es más limitada que Finnhub: decisiones y comunicaciones monetarias útiles como contexto del Nasdaq, sin garantizar titulares generales de empresas o del mercado. El calendario económico gratuito existente se mantiene por separado.

## 4. Gamma: no hay una cadena CBOE libre para este proceso

El [dashboard oficial QQQ de CBOE](https://www.cboe.com/data/quotes/qqq/options) prohíbe expresamente descargar sus tablas retrasadas mediante programas, consultas o software de extracción automática. La [política de datos de CBOE](https://cdn.cboe.com/resources/membership/Market_Data_Policies.pdf) también diferencia consulta, datos retrasados y redistribución. Que una tabla se vea gratis no implica permiso para automatizarla ni republicar derivados de ella.

Por eso no se llaman endpoints internos de cadenas QQQ/NDX, no se hace scraping y no se calcula un GEX con esos datos. No necesitas cuenta, clave ni secreto. `data/gamma.json` declara `status: unavailable`, `estimated: true` y niveles `null`; la marca indica la naturaleza del producto solicitado, no que exista una estimación calculada. No hay niveles ficticios presentados como observados.

El sustituto gratuito es la calculadora educativa de opciones ya existente, con datos hipotéticos introducidos por el usuario. No aporta zero gamma observado, interés abierto actual ni un mapa intradía. No se ha verificado una fuente gratuita que conceda conjuntamente cadenas completas, automatización y publicación de los derivados necesarios para este sitio. Un proveedor de pago con licencia de datos/derivados sería otra vía, fuera del alcance gratuito.

### Supuestos que requeriría una estimación diaria autorizada

Si en el futuro se obtiene una cadena con derechos adecuados, una aproximación debe declarar fecha de cadena y de interés abierto, subyacente, vencimientos incluidos, IV por contrato, tasas, dividendos y multiplicadores. Con gamma Black–Scholes, el cálculo típico por movimiento del 1 % es:

```text
GEX_call(S) = +gamma_call(S) × OI_call × multiplicador × S² × 0.01
GEX_put(S)  = -gamma_put(S)  × OI_put  × multiplicador × S² × 0.01
```

Calls positivas y puts negativas son una convención de inventario supuesto; el interés abierto no revela qué parte pertenece a dealers ni su signo real. Para contratos estándar, el multiplicador de QQQ es 100 acciones y el de NDX es 100 dólares por punto; se debe verificar cada contrato y excluir o tratar por separado los ajustados. Para zero gamma habría que recalcular gamma en una malla de precios, manteniendo explícito el supuesto sobre IV, sumar y localizar cambios de signo; puede haber ninguno o varios. El nodo call y el nodo put serían los strikes con mayor suma de magnitud por tipo, no los de mayor volumen intradía. QQQ tiene ejercicio americano y dividendos: Black–Scholes europeo sería una aproximación. No deben mezclarse contratos ajustados o vencidos sin tratarlos correctamente; los 0DTE requieren tiempos de expiración precisos.

Para cadenas **QQQ**, convertir solo las coordenadas de precio con `ratio = cierre_NQ / cierre_QQQ` de la misma fecha: `nivel_NQ_aprox = strike_QQQ × ratio`. No transforma la exposición monetaria en una exposición real de futuros. Para cadenas **NDX**, la razón correcta sería `NQ/NDX`, no `NQ/QQQ`; esa serie NDX adicional no está integrada. La base del futuro y el movimiento intradía hacen variar las razones. Todo resultado se rotularía **estimación diaria con OI retrasado**, nunca GEX en vivo ni State/flujo de hoy. Estas fórmulas son documentación de un modelo posible; no se ejecutan ni producen señales.

Referencias de contrato: [ficha NDX/NDXP de Nasdaq](https://www.nasdaq.com/NDX_NDXP_Factsheet) y [opciones sobre ETP de CBOE](https://www.cboe.com/exchange-traded-stock).

## 5. Precio NQ: cierre diario y opciones de pago

Se mantiene el endpoint diario existente de Yahoo para `NQ=F` y QQQ, sin clave ni cuenta nueva. El actualizador excluye la vela del día hasta después de las 18:00 de Nueva York y alinea las fechas de ambos instrumentos antes de calcular la razón. Se registra `priceType: daily_close` y `realtime: false`. La vela diaria del proveedor sigue moviéndose con la sesión nocturna, así que el cierre se toma del último precio de la sesión ya terminada (velas de un minuto, 18:00 a 17:00 de Nueva York), el campo `closeBasis` dice cuál se usó, y un cierre ya publicado no se reescribe. El máximo y el mínimo son los de la vela diaria salvo que la sesión siguiente ya los haya alcanzado; en ese caso se usan los de las velas de un minuto, que pueden diferir unos puntos. Dos ejecuciones caen dentro de la pausa de 17:00–18:00, cuando la vela diaria está limpia. Se trata del cierre de la serie diaria del proveedor, **no necesariamente del settlement oficial de CME**, ni de un contrato de vencimiento fijo. Si falla cualquiera de las dos series, falta historial o hay datos inválidos, conserva `data/market.json`. No se amplía a datos intradía ni se atribuye una licencia de tiempo real a esa fuente existente.

Opciones de pago, solo informativas; no se contrataron ni se crean secretos para ellas:

- **API del bróker**, por ejemplo [Interactive Brokers](https://www.interactivebrokers.com/docs/tws-api/doc/md/market-data-limitations): normalmente requiere cuenta habilitada, permisos y suscripción de datos CME apropiada para API. [Nivel 1](https://www.interactivebrokers.com/support/faq/content/receive-real-time-data-tws-1491287373) puede bastar para cotizaciones; profundidad requiere otra cobertura. Se necesita un servicio autenticado propio, no credenciales del bróker en Pages. El precio y los derechos dependen de profesional/no profesional y del uso. La redistribución pública debe comprobarse aparte.
- **[Databento CME Globex MDP 3.0](https://databento.com/pricing/)**: API de mercado y servicio Live bajo plan y licencia. Precios consultados el 12 de diciembre de 2026: por consumo (solo histórico); **Standard, 199 USD al mes**, con datos en vivo y la licencia personal de CME incluida (hasta 2 dispositivos), 12 meses de L1 y 1 mes de L2/L3; Plus 1 750 y Unlimited 4 500 USD al mes, con contrato anual y licencias aparte. La licencia personal no permite mostrar los datos a otras personas: serviría solo para el puente local. `bridge/databento.mjs` trae historial por consumo, siempre con autorización escrita del importe; no hay adaptador en vivo. Los créditos promocionales históricos no equivalen a un feed NQ en vivo gratuito permanente. Databento [retiró el alta de planes Live CME por consumo en 2025](https://www.databento.tech/blog/introducing-new-cme-pricing-plans); no se promete esa tarifa antigua. Para publicarlo habría que contratar derechos de distribución y un backend, fuera de este trabajo.

### Revisión de precio en vivo, gamma y libro para F8 (2026-11-30)

No se verificó una fuente gratuita que autorice a este sitio a descargar automáticamente y publicar NQ en vivo, cadenas completas para GEX o profundidad de CME. Los [términos de datos de CME](https://www.cmegroup.com/trading/market-data-explanation-disclaimer.html) restringen la extracción, publicación y derivados sin autorización; que sus [cotizaciones retrasadas](https://www.cmegroup.com/market-data/browse-data/delayed-quotes.html) sean visibles no concede una licencia de redistribución. Para GEX se mantiene la prohibición expresa de extracción de CBOE indicada arriba. No se llaman esos endpoints.

TradingView puede ofrecer widgets oficiales bajo sus propias condiciones, pero eso no concede una API de datos ni permiso para extraer cotizaciones de sus endpoints: consulta sus [políticas](https://www.tradingview.com/policies/). F8 ofrece únicamente un enlace externo a NQ; se retira el iframe previo de un CFD, que no acreditaba precio negociado de futuros NQ. **Precio en vivo, GEX y libro siguen diciendo que faltan**; no se estiman zero gamma, nodos, delta, CVD ni heatmaps con cierres diarios o alertas.

Las vías comerciales posibles son suscripciones API de bróker y Databento con los esquemas de cotización/profundidad apropiados, y cadenas de opciones contratadas a CBOE DataShop u otro proveedor autorizado para una futura estimación GEX. En todos los casos hay que comprobar por separado derechos de publicación pública y de resultados derivados; una licencia de pantalla personal no basta. Un feed en vivo requeriría también un backend y otra frecuencia de actualización: GitHub Pages y Actions no proporcionan streaming. No se contrataron servicios, no se crearon cuentas y no se añadieron secretos para estas opciones.

## 6. Sesión para practicar (F10)

**Desde el 2026-12-15 estas velas no se publican en la página:** son datos de CME y redistribuirlas requiere licencia. `data/replay.json` queda fuera del repositorio (`.gitignore`) y solo existe en tu equipo; el puente local lo sirve. El actualizador de GitHub ya no las descarga.

El simulador repite sesiones regulares de NQ y de ES ya cerradas (9:30 a 16:00 de Nueva York) en velas de un minuto con volumen. Guarda hasta las diez más recientes, incluidas las medias sesiones de festivo. El actualizador la toma del mismo endpoint público de Yahoo que el cierre diario (`NQ=F`, `interval=1m`), sin clave ni cuenta, y la guarda en `data/replay.json` con su fecha. Solo acepta sesiones con al menos 180 velas válidas, nunca la del día en curso antes de las 16:15, y una sesión ya guardada no se reescribe; si la descarga falla conserva el archivo. Cada vela se guarda como texto `minuto,apertura,máximo,mínimo,cierre,volumen`. Son datos históricos del proveedor, no un feed en vivo ni datos oficiales de CME, y su licencia tiene la misma reserva que el cierre diario: no hay permiso expreso de redistribución.

Las órdenes de la práctica son simuladas en el navegador. A mercado entran al cierre de la vela visible; las límite y stop se ejecutan cuando una vela posterior toca o rompe su precio; la salida ocurre cuando una vela posterior toca el stop o el objetivo (si toca ambos, se asume el stop). Se aplican el deslizamiento y la comisión que el usuario configure (por defecto, un tick y 1.50 $ por contrato). No hay cola de órdenes ni movimiento dentro del minuto, así que el resultado sigue siendo más favorable que el de una cuenta real. El VWAP y los niveles del gráfico se calculan con esas mismas velas.

### Puente local

El modo en vivo también puede recibir datos de un programa en el equipo del usuario (`bridge/puente.mjs`, solo `127.0.0.1`, sin credenciales). Formato de eventos, modo demo y requisitos para Rithmic en [PUENTE_LOCAL.md](PUENTE_LOCAL.md).

### Modo en vivo de la práctica

El modo en vivo recibe en el navegador del usuario la transmisión pública de Hyperliquid (`wss://api.hyperliquid.xyz/ws`, sin clave ni cuenta): cada operación, el libro de órdenes y la vela del minuto llegan al instante, y con ellos se calculan el precio, el VWAP, el CVD, el delta del minuto y el desequilibrio del libro. Si la transmisión se corta, se consulta la API (`https://api.hyperliquid.xyz/info`) cada 2 segundos hasta reconectar. Datos: velas de un minuto y precio medio de `xyz:XYZ100` (perpetuo sobre el Nasdaq-100, para NQ y MNQ) o de `xyz:SP500` (perpetuo sobre el S&P 500, para ES y MES), más el otro índice y `xyz:VIX` como contexto. El micro y el mini de cada índice comparten gráfico; solo cambia el valor del punto (MNQ 2 $, NQ 20 $, MES 5 $, ES 50 $). El repositorio no guarda ni republica esos precios: cada navegador los pide directamente. **No es el futuro NQ de CME**: es otro mercado, con su propia liquidez y financiación, que suele ir a pocos puntos del futuro; sirve para practicar la ejecución a velocidad real, no para leer precios oficiales. El stop y el objetivo solo se vigilan mientras la vista está abierta; al volver se repasan las velas ocurridas entretanto. Si la API deja de responder, el modo en vivo lo avisa y la repetición sigue funcionando.

## 7. Voz y micrófono

Escuchar las lecciones usa `speechSynthesis` y explicarlas hablando usa `SpeechRecognition`, ambas del navegador. No hay clave, servicio propio ni coste, y este sitio no recibe audio ni texto. El reconocimiento de voz de Chrome y Edge envía el audio al servicio del propio navegador para transcribirlo; quien no quiera eso puede escribir la explicación. La comprobación compara palabras clave con la respuesta de referencia: no entiende el sentido. Las voces disponibles dependen del equipo.

## Ejecución y comprobaciones

En un clon del repositorio con Node 20 o superior:

```sh
node --test scripts/update.test.mjs
node scripts/update.mjs
node scripts/build.mjs
```

Para activar en GitHub: incorpora los cambios, configura los tres secretos y abre **Actions → Actualizar datos → Run workflow**, elige la rama que contiene los cambios y pulsa **Run workflow**. Revisa los logs y el commit generado. Después deja que se ejecute el cron. El workflow guarda solo `data/`: la página lee esos JSON al cargar, así que no se recompila en cada actualización. Tras cambiar `src/`, ejecuta `node scripts/build.mjs` y sube `index.html`; conserva el comportamiento previo de publicación del repositorio. `build.mjs` también genera su copia privada existente en `../index.html`.

Las peticiones tienen timeout de 20 segundos, comprueban HTTP/estructura y no siguen redirecciones. No se registran URLs con claves, respuestas de error ni excepciones que puedan contener secretos. El reemplazo de cada JSON usa un archivo temporal y rename. Las fuentes fallan de forma independiente; los logs indican qué archivo se conservó.

Los tests utilizan respuestas simuladas y directorios temporales: no consumen cuotas, no envían mensajes y comprueban conservación, errores 200/429, lotes, caché, cursor, filtrado de chats, fechas de mercado y estados de la tabla. La recepción autenticada real de YouTube/Telegram solo puede verificarse después de que el propietario configure sus propias credenciales. El éxito local no demuestra por sí solo que Actions o el despliegue de Pages hayan corrido.


## Añadido el 4 y 5 de diciembre de 2026

- **Diario (F9) · Calendario al payout.** Tres tramos seguidos (recuperar, pasar la evaluación, ganar el payout) repartidos en días hábiles de CME, en una rejilla de lunes a viernes. Los días con operaciones anotadas muestran el resultado real y el resto la meta. Se guarda en `nq2.payout`. Es una cuenta de metas con los números del usuario, no una previsión.
- **Terminal (F4) · Niveles para la próxima sesión.** Escalera ordenada con los niveles del día, los previos, la semana anterior, pivotes clásicos y números redondos, con su distancia al cierre. Sale de `data/market.json` (cierre diario de Yahoo).
- **Terminal (F4) · Sesión por dentro.** Perfil de volumen (POC y área de valor del 70 %), lectura de subasta (balance inicial, extensión, tipo de día, VWAP), delta estimado cada 30 minutos y footprint estimado. Todo se calcula en el navegador con las velas de 1 minuto de `data/replay.json`. No hay cinta: el lado comprador/vendedor es una estimación por la posición del cierre de cada vela y así se rotula.
- **Terminal (F4) · Niveles de gamma propios.** El usuario escribe zero gamma, call wall y put wall de su propia fuente; se convierten a NQ y entran en la escalera. Se guardan en `nq2.gamma`, solo en el navegador. No se descarga ni se publica ninguna cadena de opciones.
- **Lecciones.** Dos nuevas («Balance inicial y tipos de día», «Flujo estimado sin cinta»): 46 en total.


## Añadido el 5 de diciembre de 2026 (tarde)

- **Nombre.** El proyecto pasa a llamarse **NQ Academy** (antes NQ Flow Academy): repositorio `Maikolv/nq-academy` y página en `https://maikolv.github.io/nq-academy/`. Las copias de seguridad guardadas con el nombre anterior se siguen aceptando.
- **Diario (F9) · Resultado del día.** Se anota el resultado del día, las operaciones, los contratos y si hubo stop; se guarda en `nq2.days` (viaja con el código de avance). Ese resultado manda sobre la suma de operaciones del diario al calcular el calendario.
- **Capturas.** Las imágenes adjuntas se reducen y se guardan solo en el navegador (IndexedDB `nq-academy`); no se suben a ningún servidor ni se sincronizan. El texto se lee en el propio navegador con Tesseract.js 5.1.1 (Apache-2.0), que se descarga de jsDelivr la primera vez que se adjunta una imagen. Lo leído (RP&L, UP&L, saldo) se propone y el usuario lo confirma.
- **Calendario al payout con colores.** Verde: el día llegó al mínimo; amarillo: positivo pero corto; rojo: pérdida. ⚠ marca un día que rompió una regla (pérdida diaria máxima, máximo de operaciones, más de 3 contratos, operación sin stop). Lo que falta se reparte otra vez entre los días que quedan. No da señales ni dice si operar.


## Daily Bulletin y liquidaciones de CME (descartado el 16-dic-2026)

Las «CME Data Terms of Use» (cmegroup.com/trading/market-data-explanation-disclaimer.html) solo permiten ver los datos en la web para uso personal. Prohíben, sin permiso escrito, descargarlos o recorrerlos con programas, crear obras derivadas (por ejemplo niveles de gamma), publicarlos y usarlos con herramientas de IA. Por eso no se usa como fuente de gamma, ni siquiera en local.
