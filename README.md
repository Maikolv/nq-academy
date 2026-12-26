<p align="center">
  <a href="https://maikolv.github.io/nq-academy/"><img src="assets/banner.svg" alt="NQ Academy: lee el flujo, opera con reglas" width="100%"></a>
</p>

<h1 align="center">NQ Academy</h1>

<p align="center">
  <b>Terminal de estudio para los futuros del Nasdaq (NQ y MNQ).</b><br>
  Lecciones, exámenes que cambian, calculadoras, práctica sin dinero y un diario que vigila tus propias reglas.
</p>

<p align="center">
  <a href="https://maikolv.github.io/nq-academy/"><img src="https://img.shields.io/badge/ABRIR%20LA%20TERMINAL-%E2%86%92-ff9e1b?style=for-the-badge&labelColor=000000" alt="Abrir la terminal"></a>
</p>

<p align="center">
  <a href="https://github.com/Maikolv/nq-academy/actions/workflows/test.yml"><img src="https://github.com/Maikolv/nq-academy/actions/workflows/test.yml/badge.svg" alt="Pruebas"></a>
  <a href="https://github.com/Maikolv/nq-academy/actions/workflows/update.yml"><img src="https://github.com/Maikolv/nq-academy/actions/workflows/update.yml/badge.svg" alt="Actualizar datos"></a>
  <img src="https://img.shields.io/badge/lecciones-67-ff9e1b?labelColor=000000" alt="67 lecciones">
  <img src="https://img.shields.io/badge/instalable-tel%C3%A9fono%20y%20PC-35e06f?labelColor=000000" alt="Instalable en teléfono y PC">
  <img src="https://img.shields.io/badge/sin%20dependencias-Node%2020-ff9e1b?labelColor=000000" alt="Sin dependencias, Node 20">
  <img src="https://img.shields.io/badge/idioma-espa%C3%B1ol-ff9e1b?labelColor=000000" alt="Idioma: español">
  <a href="LICENSE"><img src="https://img.shields.io/badge/c%C3%B3digo-MIT-e9e6da?labelColor=000000" alt="Código con licencia MIT"></a>
</p>

<p align="center">
  <a href="#qué-incluye">Qué incluye</a> ·
  <a href="#instálala-con-su-logotipo">Instalar</a> ·
  <a href="#qué-datos-son-reales-y-cuáles-no">Datos</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> ·
  <a href="#desarrollo">Desarrollo</a> ·
  <a href="docs/DATA_SOURCES.md">Fuentes</a>
</p>

<p align="center">
  <a href="https://maikolv.github.io/nq-academy/#hoy"><img src="docs/img/hoy.png" alt="Lección del día en NQ Academy" width="100%"></a>
</p>

> [!NOTE]
> Es una sola página estática, sin cuentas y sin servidor propio. Tu progreso, tu diario y tus ajustes se guardan en tu navegador; si quieres llevarlos a otro equipo, lo haces con un código personal o con una copia en archivo.

## Por qué existe

Para pasar de cero a leer una sesión del Nasdaq con método: teoría de subasta, order flow, gamma y gestión del riesgo, con las herramientas de antes y de durante la sesión en la misma pantalla. Empezó con order flow y está pensada para ir sumando otras metodologías de futuros.

<table>
<tr>
<td width="33%" valign="top"><h3>Aprender</h3>67 lecciones en cinco pisos, una lección diaria de cinco minutos con racha, y exámenes que se fabrican en cada intento. Lo que fallas vuelve a 1, 3 y 7 días.</td>
<td width="33%" valign="top"><h3>Preparar</h3>Niveles de la próxima sesión, perfil de volumen, tipo de día, calculadora de stop y objetivos en R, y un panel con reloj de sesión, festivos de CME y calendario de noticias.</td>
<td width="33%" valign="top"><h3>Cumplir</h3>Práctica sin dinero, diario en R y un calendario al payout que se pinta de verde, amarillo o rojo y avisa cuando un día rompió una de tus reglas.</td>
</tr>
</table>

## Qué incluye

| Tecla | Vista | Para qué sirve |
| :---: | --- | --- |
| `F0` | **Hoy** | Lección diaria de cinco minutos: un concepto, sus preguntas (una por pantalla) y explicarlo en voz alta. Lleva racha y avisa del repaso que toca. |
| `F1` | **Ruta** | Los cinco pisos del temario y tu avance en cada uno. |
| `F2` | **Lecciones** | 67 lecciones con la idea en simple, el error típico, una regla para recordarla y su examen: solo se completa al aprobarlo con 80 %. Se pueden escuchar y explicar por micrófono. |
| `F3` | **Exámenes** | Preguntas con números y escenarios nuevos en cada intento; cada respuesta incorrecta explica la trampa. |
| `F4` | **Terminal · TP/SL** | Stop, objetivos en R y contratos por riesgo. Escalera de niveles para la próxima sesión, perfil de volumen, lectura de subasta, delta y footprint estimados, y tus niveles de gamma. |
| `F5` | **Directo** | Cómo leer un directo de Bookmap en 60 segundos, monitor de directos lado a lado y comprobador de reglas del playbook. |
| `F6` | **Biblioteca** | Apuntes de 64 videos y de 30 clases, lección por lección. |
| `F7` | **Glosario** | 382 términos, siglas y jerga del trading, por tipo y con buscador que ignora acentos. |
| `F8` | **Panel** | Reloj de sesión con festivos de CME, último cierre, pivotes, calendario, titulares de la Reserva Federal, directos, alertas y estado de cada fuente. |
| `F9` | **Diario** | Checklist previa, registro de operaciones en R, resultado del día con capturas, calendario al payout y copia completa de tu avance. |
| `F10` | **Práctica** | Paper trading sin dinero: en vivo o repitiendo sesiones reales minuto a minuto, con órdenes a mercado, límite y stop, costes y métricas en R. |

### La terminal (F4)

<img src="docs/img/terminal.png" alt="Escalera de niveles para la próxima sesión" width="100%">

- **Niveles para la próxima sesión.** Cierre, máximo y mínimo del día y previos, semana anterior, pivotes clásicos, números redondos y los niveles del perfil, ordenados de mayor a menor con su distancia al cierre, lo que vale esa distancia con 1 MNQ y qué parte del rango diario medio representa. Lo que queda más lejos de un rango medio sale atenuado.
- **Sesión por dentro.** Perfil de volumen con POC y área de valor del 70 %, balance inicial, extensión y tipo de día, VWAP, delta cada 30 minutos y footprint. Se calcula en tu navegador con velas de un minuto; el lado comprador o vendedor es una **estimación** y así se rotula.
- **Calculadora.** Stop por invalidación más margen, objetivos en R, contratos según el riesgo que escribes y promedio de entradas según la hora, las noticias y los festivos. El botón **Calcular con el mercado** rellena los campos y enseña la fórmula que usó.

### El diario (F9)

| Calendario al payout | En el teléfono |
| --- | --- |
| <img src="docs/img/diario.png" alt="Diario con calendario al payout"> | <img src="docs/img/movil.png" alt="Calendario en pantalla estrecha" width="300"> |

- **Trades malos y los 7 pecados capitales.** Los días en pérdida o con una regla rota aparecen solos en el Diario; marcas qué pecado hubo y el recuento sale en el recordatorio del inicio.
- **Resultado del día con capturas.** Adjuntas la captura de tu plataforma; la página lee en ella el resultado y el saldo, te lo propone y tú lo confirmas. La imagen no sale de tu navegador.
- **Colores y reglas.** Verde si el día llegó a tu mínimo, amarillo si fue positivo pero corto, rojo si cerró en pérdida. Una marca ⚠ señala el día que rompió una regla: pérdida diaria máxima, máximo de operaciones, máximo de contratos, operación sin stop, entrada con el precio choppy u operación de más de 87.5 puntos sin que las condiciones de mercado lo permitan.
- **Plan que se rehace solo.** Tres tramos (recuperar, pasar la evaluación, ganar el payout) repartidos en días hábiles de CME. Con cada resultado guardado, lo que falta se reparte otra vez entre los días que quedan.
- **Mi estrategia.** Escribes tus reglas (meta y pérdida máxima diarias, riesgo por operación, objetivo en R, aciertos esperados) y la página calcula contratos, stop y objetivo, y avisa con números si la meta no cuadra con esas reglas.

### Panel y práctica

| Panel (F8) | Práctica sin dinero (F10) |
| --- | --- |
| <img src="docs/img/panel.png" alt="Panel de datos y herramientas"> | <img src="docs/img/practica.png" alt="Simulador de práctica sobre una sesión real"> |

<details>
<summary><b>Más detalles de la práctica</b></summary>

<br>

- Dos modos: **en vivo**, con precio, libro y delta llegando al instante, y **repetición** minuto a minuto de sesiones reales con volumen, VWAP y niveles.
- NQ, MNQ, ES y MES. El gráfico se arrastra y se acerca; entrada, stop y objetivo se marcan sobre él.
- Deslizamiento, comisiones y métricas en R. Resultados por setup, hora, dirección y condición.
- Un aviso dice si tu porcentaje de aciertos se distingue ya de la suerte.
- El modo en vivo puede alimentarse desde tu equipo con el [puente local](docs/PUENTE_LOCAL.md), pensado para una fuente de CME que tengas autorizada.

</details>

## Instálala con su logotipo

<img src="assets/icon-512.png" alt="Icono de NQ Academy" width="88" align="left">

La página es instalable: el acceso directo lleva el logotipo de NQ Academy, abre a pantalla completa y funciona sin conexión con lo último que se guardó.

<br clear="left">

| Dónde | Cómo |
| --- | --- |
| **Android** (Chrome) | Menú ⋮ → *Añadir a pantalla de inicio* o *Instalar aplicación*. |
| **iPhone y iPad** (Safari) | Botón compartir → *Añadir a pantalla de inicio*. |
| **PC** (Chrome o Edge) | Icono de instalar en la barra de direcciones, o menú → *Guardar y compartir* → *Instalar página como aplicación* / *Crear acceso directo*. |

Al mantener pulsado el icono instalado aparecen cuatro atajos: lección de hoy, terminal, diario y práctica. Los iconos se generan con `node scripts/icons.mjs` a partir de las mismas formas del logotipo.

## Qué datos son reales y cuáles no

La página dice en cada cuadro de dónde sale el dato y de cuándo es.

| Dato | Fuente | Frecuencia |
| --- | --- | --- |
| Cierre diario de NQ y QQQ | Serie diaria pública | Cada día hábil, tras el cierre |
| Velas de un minuto para practicar y para el perfil | Últimas sesiones regulares de NQ y ES | Cada día hábil, tras el cierre |
| Calendario de alto impacto en dólares | Calendario semanal público | Varias veces al día |
| Titulares de política monetaria | RSS oficiales de la Reserva Federal | Cada hora |
| Directos y videos nuevos | YouTube Data API v3 y RSS | Cada 15 minutos en sesión |
| Alertas | Bot propio de Telegram, solo chats autorizados | En sesión |
| Festivos y cierres anticipados | Tabla de CME Group, revisada a mano | Antes de cada festivo |

> [!IMPORTANT]
> **No hay precio oficial de NQ en vivo, cinta, libro de órdenes ni gamma automática.** Ninguna fuente gratuita permite publicarlos. El delta y el footprint son estimaciones a partir de velas, los niveles de gamma los escribes tú, y el modo en vivo de la práctica usa un perpetuo del Nasdaq-100 que va a pocos puntos del futuro pero no es el NQ de CME.

## Cómo funciona

```mermaid
flowchart LR
  A[Fuentes públicas<br>cierres, calendario, RSS, YouTube] -->|GitHub Actions<br>scripts/update.mjs| B[(data/*.json)]
  S[src/*.js + shell.html] -->|scripts/build.mjs| I[index.html]
  B --> P[GitHub Pages]
  I --> P
  P --> N[Tu navegador]
  N <-->|sw.js| O[(Copia sin conexión)]
  N <-->|código personal, opcional| D[(Supabase)]
```

```
src/        contenido y motor de la página (JavaScript sin dependencias)
data/       JSON que la página lee al cargar
scripts/    build.mjs arma index.html · update.mjs trae los datos · icons.mjs dibuja los iconos · update.test.mjs prueba todo
assets/     logotipo, banner e iconos
bridge/     puente local para una fuente propia
docs/       fuentes de datos, pruebas manuales y capturas
```

- **GitHub Pages** sirve `index.html` desde la rama `main`.
- **Actualizar datos** ejecuta `scripts/update.mjs` y guarda solo `data/`. La página lee esos JSON al cargar, así que no se recompila en cada actualización.
- **Pruebas** ejecuta la batería en cada cambio de código.
- Las claves de YouTube y Telegram viven como secretos del repositorio y solo las lee el actualizador; nunca llegan a la página. Los pasos están en [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

<details>
<summary><b>Dónde se guarda cada cosa</b></summary>

<br>

| Qué | Dónde |
| --- | --- |
| Progreso, diario, estrategia, calendario y resultados del día | `localStorage` de tu navegador (claves `nq.*` y `nq2.*`) |
| Capturas adjuntas al diario | IndexedDB de tu navegador; no se suben ni se sincronizan |
| Avance entre equipos | Supabase, bajo un código personal que creas tú |
| Lectura del texto de las capturas | En tu navegador, con Tesseract.js 5.1.1 (Apache-2.0), que se descarga de jsDelivr la primera vez |

</details>

## Desarrollo

Hace falta Node 20 o superior. No hay nada que instalar.

```sh
node --test scripts/update.test.mjs   # pruebas, sin red ni credenciales
node scripts/update.mjs               # trae los datos (sin secretos conserva los archivos)
node scripts/icons.mjs                # vuelve a dibujar los iconos
node scripts/build.mjs                # arma index.html
```

Después de cambiar algo en `src/`, ejecuta el build y sube también `index.html`: la versión publicada es ese archivo.

La [lista de pruebas manuales](docs/PRUEBAS_MANUALES.md) cubre el sonido, el micrófono, las copias del diario, los directos y los gestos en un teléfono.

## Identidad

<img src="assets/logo.svg" alt="Logotipo de NQ Academy" width="72" align="left">

El logotipo es una escalera de órdenes (ventas arriba en rojo, compras abajo en verde) y la flecha ámbar del flujo que la atraviesa, dentro de una tecla de terminal.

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

Al entrar, la página muestra un versículo para empezar con calma. La vista previa social del repositorio usa [`assets/og.png`](assets/og.png).

<details>
<summary><b>Historial de cambios recientes</b></summary>

<br>

- **5 de diciembre de 2026.** El proyecto pasa a llamarse **NQ Academy** (antes NQ Flow Academy); las copias guardadas con el nombre anterior se siguen aceptando. Resultado del día con capturas, calendario con colores y reglas, iconos para accesos directos en teléfono y PC, columna «Del rango medio» en la escalera de niveles, botón «Usar mis reglas» en la calculadora, checklist que cuenta el resultado del día guardado y página pública más ligera (las velas de práctica se piden al abrir).
- **4 de diciembre de 2026.** Calendario al payout en tres tramos, escalera de niveles para la próxima sesión, «Sesión por dentro» (perfil, subasta, delta y footprint estimados), niveles de gamma propios y dos lecciones nuevas.
- **1 a 3 de diciembre de 2026.** Avance en cualquier equipo con código personal, página instalable y sin conexión, repaso espaciado, tamaño rápido en F4 y actualización de datos repetida durante la sesión.

</details>

## Licencia

El código original de NQ Academy se publica con la [licencia MIT](LICENSE). Incluye el motor y la interfaz del sitio, los scripts de compilación y actualización, las pruebas y el software del puente local.

El alcance de MIT se limita al software original, incluso cuando aparece en archivos que también contienen otros materiales, como `index.html`. Las lecciones, los apuntes, el logotipo y demás elementos de marca, los datos y el material de terceros quedan fuera de esta licencia y conservan los derechos y términos que les correspondan. Los términos de las fuentes se documentan en [Fuentes de datos](docs/DATA_SOURCES.md).

## Aviso

> [!WARNING]
> Material educativo. No es asesoría de inversión ni emite señales de compra o venta. Operar futuros puede hacerte perder más de lo que depositas: practica en simulador antes de arriesgar dinero.
