<p align="center">
  <a href="https://maikolv.github.io/nq-academy/"><img src="assets/banner.svg" alt="NQ Academy: lee el flujo, opera con reglas" width="100%"></a>
</p>

<p align="center">
  <a href="https://maikolv.github.io/nq-academy/"><b>Abrir la terminal →</b></a>
  &nbsp;·&nbsp;
  <a href="docs/DATA_SOURCES.md">Fuentes de datos</a>
  &nbsp;·&nbsp;
  <a href="#desarrollo">Desarrollo</a>
</p>

<p align="center">
  <a href="https://github.com/Maikolv/nq-academy/actions/workflows/test.yml"><img src="https://github.com/Maikolv/nq-academy/actions/workflows/test.yml/badge.svg" alt="Pruebas"></a>
  <a href="https://github.com/Maikolv/nq-academy/actions/workflows/update.yml"><img src="https://github.com/Maikolv/nq-academy/actions/workflows/update.yml/badge.svg" alt="Actualizar datos"></a>
  <img src="https://img.shields.io/badge/sin%20dependencias-Node%2020-ff9e1b?labelColor=000000" alt="Sin dependencias, Node 20">
  <img src="https://img.shields.io/badge/idioma-español-ff9e1b?labelColor=000000" alt="Idioma: español">
</p>

# NQ Academy

Una terminal de estudio para pasar de cero a leer el flujo de órdenes en los futuros del Nasdaq (NQ y MNQ). Enseña teoría de subasta, order flow, gamma y gestión del riesgo, y reúne en una sola pantalla las herramientas que se usan antes y durante la sesión.

Es una sola página estática, sin cuentas y sin servidor. Tu progreso, tu diario y tus ajustes se guardan solo en tu navegador.

![Lección del día](docs/img/hoy.png)

## Qué incluye

| Tecla | Vista | Para qué sirve |
| --- | --- | --- |
| F0 | **Hoy** | Lección diaria de cinco minutos: un concepto, las preguntas de ese concepto (una por pantalla) y explicarlo en voz alta. Lleva racha, avisa del repaso que toca y muestra las lecciones que vienen. |
| F1 | **Ruta** | Los cinco pisos del temario y tu avance en cada uno. |
| F2 | **Lecciones** | 44 lecciones (incluye VIX, volatilidad implícita, flujo de opciones filtrado, sentimiento macro, dark pools y barras de rango) con la idea en simple, el error típico, una regla para recordarla y una pregunta al instante. Se pueden escuchar y explicar por micrófono. |
| F3 | **Exámenes** | Preguntas que se fabrican en cada intento con números y escenarios nuevos; cada respuesta incorrecta explica la trampa. Repaso espaciado: lo que fallas vuelve a 1, 3 y 7 días. |
| F4 | **TP/SL** | Calculadora de stop, objetivos en R y contratos por riesgo; promedio de entradas según la hora, las noticias y los festivos. |
| F5 | **Directo** | Cómo leer un directo de Bookmap en 60 segundos y comprobador de reglas del playbook. |
| F6 | **Biblioteca** | Apuntes de 64 videos y de 30 clases, lección por lección. |
| F7 | **Glosario** | Los términos del temario, en una frase cada uno. |
| F8 | **Panel** | Reloj de sesión con festivos de CME, último cierre, pivotes, gamma copiada del directo, calendario, titulares de la Reserva Federal, directos, alertas del bot y estado de cada fuente. |
| F10 | **Práctica** | Estación de paper trading sin dinero, con dos modos: **en vivo**, con precio, libro de órdenes, CVD y delta llegando al instante, y repetición minuto a minuto de sesiones reales con volumen, VWAP y niveles. Para NQ, MNQ, ES y MES; el gráfico se arrastra y se acerca para repasar sesiones anteriores. Órdenes a mercado, límite y stop; entrada, stop loss y take profit marcados sobre el gráfico; deslizamiento, comisiones y métricas en R. Condiciones marcadas antes de cada entrada, resultados por setup, hora, dirección y condición, y un aviso de si tu porcentaje de aciertos se distingue ya de la suerte. |
| F9 | **Diario** | Checklist previa a la sesión y registro de operaciones con resultado en R y estadísticas por setup. Copia completa de todo tu avance (y su restauración) para pasarlo a otro navegador. |

En F5 hay un **monitor en vivo** que incrusta lado a lado los directos del canal (heatmap y gamma) junto al comprobador de reglas. Al entrar, la página muestra un versículo para empezar con calma, y la marca lleva runas tradicionales de abundancia como adorno.

El modo en vivo puede alimentarse también desde tu equipo con el [puente local](docs/PUENTE_LOCAL.md), pensado para una fuente de CME que tengas autorizada.

En la práctica hay un cuestionario, **Mi estrategia**, donde escribes tus reglas (meta y pérdida máxima diarias, riesgo por operación, objetivo en R, aciertos esperados, horario): la página calcula contratos, stop y objetivo, los aplica a la práctica y avisa con números si la meta no cuadra con esas reglas.

Cada calculadora tiene un botón **Calcular con el mercado** que rellena los campos con el último precio disponible, la volatilidad reciente y las condiciones de la sesión, y enseña la fórmula que usó.

| Panel | Lección con escucha y micrófono |
| --- | --- |
| ![Panel de datos y herramientas](docs/img/panel.png) | ![Lección con columna de preguntas](docs/img/leccion.png) |

| Práctica sin dinero |
| --- |
| ![Simulador de práctica sobre una sesión real](docs/img/practica.png) |

| Diario | En pantalla estrecha |
| --- | --- |
| ![Diario de operaciones](docs/img/diario.png) | <img src="docs/img/movil.png" alt="Vista en pantalla estrecha" width="320"> |

## Qué datos son reales y cuáles no

La página dice en cada cuadro de dónde sale el dato y de cuándo es.

| Dato | Fuente | Frecuencia |
| --- | --- | --- |
| Cierre diario de NQ y QQQ | Serie diaria pública | Cada día hábil, después de las 18:00 de Nueva York |
| Calendario de alto impacto en dólares | Calendario semanal público | Varias veces al día |
| Titulares de política monetaria | RSS oficiales de la Reserva Federal | Cada hora |
| Directos y videos nuevos | YouTube Data API v3 y RSS | Cada 30 minutos en sesión |
| Alertas | Bot propio de Telegram, solo chats autorizados | Cada 30 minutos en sesión |
| Sesión para practicar | Velas de un minuto de la última sesión regular | Cada día hábil, tras el cierre |
| Festivos y cierres anticipados | Tabla de CME Group, revisada a mano | Antes de cada festivo |

El modo en vivo de la práctica usa un perpetuo del Nasdaq-100 que cotiza las 24 horas en un mercado abierto; va a pocos puntos del futuro, pero no es el NQ de CME. **No hay precio oficial de NQ en vivo, gamma automática ni libro de órdenes**: ninguna fuente gratuita permite publicarlos. El panel lo indica y deja escribir a mano el precio y los niveles de gamma del directo.

## Cómo funciona

```
src/        contenido y motor de la página (JavaScript sin dependencias)
data/       JSON que la página lee al cargar
scripts/    build.mjs arma index.html; update.mjs trae los datos; update.test.mjs los prueba
assets/     logo, banner e iconos
docs/       fuentes de datos, secretos y capturas
```

- **GitHub Pages** sirve `index.html` desde la rama `main`.
- **Actualizar datos** (GitHub Actions) ejecuta `scripts/update.mjs` y guarda solo `data/`. La página lee esos JSON al cargar, así que no se recompila en cada actualización.
- **Pruebas** (GitHub Actions) ejecuta la batería en cada cambio de código.
- Las claves de YouTube y Telegram viven como secretos del repositorio y solo las lee el actualizador; nunca llegan a la página. Los pasos están en [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

## Desarrollo

Hace falta Node 20 o superior. No hay nada que instalar.

```sh
node --test scripts/update.test.mjs   # pruebas, sin red ni credenciales
node scripts/update.mjs               # trae los datos (sin secretos conserva los archivos)
node scripts/build.mjs                # arma index.html
```

Después de cambiar algo en `src/`, ejecuta el build y sube también `index.html`: la versión publicada es ese archivo.

La página se puede instalar como aplicación y abre sin conexión: `sw.js` guarda la página y los datos la primera vez que se visita con internet, y con red siempre sirve lo último publicado.

La [lista de pruebas manuales](docs/PRUEBAS_MANUALES.md) cubre el sonido, el micrófono, las copias del diario, los directos y los gestos en un teléfono.

## Identidad

<img src="assets/logo.svg" alt="Logo de NQ Academy" width="72" align="left">

El logo es una escalera de órdenes (ventas arriba en rojo, compras abajo en verde) y la flecha ámbar del flujo que la atraviesa, dentro de una tecla de terminal.

<br clear="left">

| Uso | Valor |
| --- | --- |
| Fondo | `#000000` |
| Ámbar de marca | `#ff9e1b` |
| Compra / sube | `#35e06f` |
| Venta / baja | `#ff4b45` |
| Texto | `#e9e6da` |
| Tipografía | IBM Plex Mono para datos y títulos, IBM Plex Sans para lectura |
| Lema | Lee el flujo. Opera con reglas. |

La vista previa social del repositorio está configurada con [`assets/og.png`](assets/og.png).

## Licencia

El código original de NQ Academy se publica con la [licencia MIT](LICENSE). Incluye el motor y la interfaz del sitio, los scripts de compilación y actualización, las pruebas y el software del puente local.

El alcance de MIT se limita al software original, incluso cuando aparece en archivos que también contienen otros materiales, como `index.html`. Las lecciones, los apuntes, el logotipo y demás elementos de marca, los datos y el material de terceros quedan fuera de esta licencia y conservan los derechos y términos que les correspondan. Los términos de las fuentes se documentan en [Fuentes de datos](docs/DATA_SOURCES.md).

## Aviso

Material educativo. No es asesoría de inversión ni emite señales de compra o venta. Operar futuros puede hacerte perder más de lo que depositas: practica en simulador antes de arriesgar dinero.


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
