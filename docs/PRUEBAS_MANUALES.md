# Pruebas manuales

Abre la [terminal de NQ Academy](https://maikolv.github.io/nq-academy/). Anota fecha, dispositivo, versión del navegador, paso y resultado observado. Usa un perfil de prueba para el diario y ejecuta las acciones de práctica únicamente en F10, en modo **Repetición de una sesión**.

| Prueba | Pasos | Resultado esperado |
| --- | --- | --- |
| Escuchar una lección | Abre F2, elige una lección y pulsa **Escuchar**. Comprueba el audio, detén la lectura y cambia la velocidad antes de volver a iniciarla. | Se oye el contenido de la lección elegida. El control permite detenerlo y el segundo intento usa la velocidad elegida. Si falta una voz en español, se usa la del sistema y se indica en pantalla. |
| Explicar por micrófono | En F2, busca **Explícalo con tus palabras**. Pulsa **Hablar**, concede permiso si quieres usar el micrófono y explica el concepto. Revisa la transcripción y pulsa **Comprobar**. | La explicación aparece en el campo de texto y el resultado indica qué términos se reconocieron. Si el permiso está bloqueado, puedes escribir y comprobar la explicación desde el mismo campo. |
| Exportar e importar diario | En F9 de un perfil de prueba, usa un registro anterior o una copia de prueba autorizada. Pulsa **Guardar copia (JSON)** y **Exportar a Excel (CSV)**. En otro perfil de prueba abre F9 y elige **Restaurar copia** con el JSON. Importa el mismo archivo de nuevo. | El JSON restaura las filas y sus notas, el CSV muestra las columnas y el segundo intento agrega cero filas nuevas. Un archivo inválido muestra un aviso y conserva las filas existentes. |
| Monitor de directos | En F5, abre **Monitor en vivo · heatmap y gamma**. Si hay dos directos verificados, selecciónalos y pulsa **Cargar directos**. Si uno pide membresía o no permite incrustación, comprueba el enlace en la tabla de YouTube. | Los dos reproductores aparecen juntos en escritorio y apilados en móvil. Si la lista está vacía o es antigua, la interfaz lo indica. Cuando no hay emisiones disponibles, anota la reproducción como pendiente. |
| Gráfico en teléfono real | Abre F10 en vertical y elige **Repetición de una sesión**. Con la repetición en pausa, arrastra dentro del gráfico a izquierda y derecha. Luego arrastra hacia arriba y abajo. Pulsa **Centrar · ir al presente** y desliza fuera del gráfico. | El primer gesto desplaza el tiempo, el segundo desplaza los precios hacia arriba o hacia abajo y el botón devuelve el gráfico al presente. Fuera del gráfico puedes desplazar la página verticalmente. |
| Stop y cierre en teléfono real | En F10 y con repetición en pausa, usa una posición simulada de prueba. Localiza la línea de stop y arrástrala a un nivel válido dejando espacio respecto al precio visible. Pulsa **Cerrar todo**. | La línea permanece en el nuevo precio al soltarla. Al cerrar se muestra «Sin posición» y aparece una sola fila con motivo «cierre manual» en **Tu práctica**. |
| Copia completa | En F9 pulsa **Copia completa · todo tu avance** y guarda el archivo. En otro navegador o perfil abre F9, pulsa **Restaurar copia**, elige ese archivo y acepta el aviso. | La página se recarga con tu avance, racha, repaso, estrategia, diario y práctica. Si cancelas el aviso, no cambia nada. |
| Instalar y abrir sin conexión | En el teléfono abre la página con internet. En Chrome (Android) usa el menú **Instalar aplicación** o **Añadir a pantalla de inicio**; en Safari (iPhone), **Compartir → Añadir a pantalla de inicio**. Activa el modo avión y abre el icono. | La aplicación abre sin barra del navegador, muestra **SIN CONEXIÓN · datos guardados** en la cabecera y permite leer lecciones, hacer exámenes y usar el diario. Los directos y el modo en vivo de F10 no cargan sin red. |

En escritorio a 1440 px y a 375 px, verifica que las vistas principales permiten llegar a todos los controles sin desplazar toda la página horizontalmente. Una tabla ancha puede desplazarse dentro de su propio contenedor. En F0 comprueba que el concepto, cada pregunta y la explicación aparecen en diapositivas separadas.

## Enlaces oficiales

Verificados en Chrome de escritorio el 1 de diciembre de 2026. Los cuatro destinos mostraron el contenido esperado en sus URL actuales.

| Fuente | Contenido comprobado |
| --- | --- |
| [CME Group · Block Trades](https://www.cmegroup.com/clearing/trading-practices/block-trades.html) | Definición de las operaciones en bloque y referencia a la regla 526. |
| [CME Group · E-mini Nasdaq-100](https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.html) | Descripción del futuro y enlace a las especificaciones del contrato. |
| [CME Group · Holiday and Trading Hours](https://www.cmegroup.com/trading-hours.html) | Horarios de Globex y calendario de festivos. |
| [SEC · Release No. 34-99679](https://www.sec.gov/files/rules/final/2024/34-99679.pdf) | Primera página del PDF oficial sobre información de ejecución de órdenes. |

## Caché sin conexión en escritorio

El 1 de diciembre de 2026 se abrió primero el sitio publicado con red y se mantuvo la caché habilitada. En ambas pruebas se restauró el ajuste de red al terminar.

| Navegador | Método y resultado observado |
| --- | --- |
| Chrome 158.0.8127.38 | Network → Offline. Apareció «SIN CONEXIÓN · datos guardados». F2 volvió a abrir después de recargar y F9 mostró el formulario del diario. Al elegir No throttling desapareció el aviso. |
| Edge 158.0.4370.45 | Red → Desconectado. Apareció el aviso, abrieron F3 y F9 y se recargó F9 con la red aún desactivada. Al elegir Sin limitación desapareció el aviso. |

## Registro de teléfono

El 1 de diciembre de 2026 Windows no detectó una interfaz Android y no había `adb` en PATH ni en la ruta habitual del SDK. Chrome de escritorio interrumpió la automatización al activar el modo dispositivo, antes de confirmar la entrada táctil.

| Prueba | Fecha y navegador | Entorno | Resultado observado |
| --- | --- | --- | --- |
| Diseño de las once vistas | 2026-12-01 · Chromium integrado en Codex | emulado en PC | A 375 px y 768 px las once rutas abrieron sin desbordar el documento. Esta comprobación midió el ancho y no incluyó gestos táctiles. |
| Voz, velocidad y detención en F2 | 2026-12-01 · Chrome 158.0.8127.38 | emulado en PC | Pendiente de comprobar el audio y los controles en el modo dispositivo. |
| Micrófono y transcripción en F2 | 2026-12-01 · Chrome 158.0.8127.38 | emulado en PC | Pendiente de probar transcripción y entrada escrita en la interfaz móvil. |
| JSON y CSV del diario; restauración | 2026-12-01 · Chrome 158.0.8127.38 | emulado en PC | Pendiente de completar el intercambio de archivos en el modo dispositivo. |
| Monitor de directos F5 | 2026-12-01 · Chromium integrado en Codex | emulado en PC | Abrió la vista a 375 px. Queda por comprobar la reproducción en dos reproductores. |
| Arrastre, stop y cierre de práctica F10 | 2026-12-01 · Chrome 158.0.8127.38 | emulado en PC | Pendiente. DevTools abrió, pero no se pudo validar la emulación táctil a 375 × 812. |
| Instalación y uso sin red en ventana propia | 2026-12-01 · Chrome 158.0.8127.38 y Edge 158.0.4370.45 | emulado en PC | Se comprobó la caché en pestañas de escritorio. Queda por instalar y verificar la apertura y el uso desde el icono. |
| Repetición de los pasos en el dispositivo | 2026-12-01 · sin navegador disponible | teléfono real | Pendiente de conectar un dispositivo. |

## Traslado de la copia completa

El 1 de diciembre de 2026, una prueba automática ejecutó los controles de exportación y restauración de F9 con dos almacenamientos aislados y datos ficticios. Al cancelar quedaron intactos los datos del destino. Al aceptar se restauraron el avance, la racha, el repaso, la estrategia, una operación del diario con hora y una práctica con dos condiciones. El estado ajeno a la página se conservó.

Quedan pendientes la copia del perfil habitual fuera del repositorio y la comprobación visual en dos dispositivos o perfiles de navegador. La prueba automática usó exclusivamente datos ficticios.


## Calendario al payout y Sesión por dentro (diciembre de 2026)

1. F9 → «Calendario al payout»: la rejilla va de lunes a viernes, el 25 de diciembre y el 1 de enero salen como «festivo» y el día de hoy lleva borde dorado.
2. Anota una operación con fecha dentro del calendario: su celda pasa a «real» y los días que faltan se recalculan.
3. Cambia «Meta diaria · payout» a 100: el tramo 3 pasa a 20 días.
4. F4 → «Niveles para la próxima sesión»: el cierre aparece resaltado y las filas van de mayor a menor precio.
5. F4 → «Sesión por dentro»: cambia de sesión y de contrato; el perfil, la subasta, el delta y el footprint cambian con ellos y nada se sale del ancho en el teléfono.
6. Escribe un zero gamma en QQQ: aparece convertido a NQ y entra en la tabla de niveles con la etiqueta «tuyo». Bórralo y desaparece.


## Resultado del día con capturas (diciembre de 2026)

1. F9 → «Resultado del día»: adjunta una captura de pantalla de la plataforma con el RP&L visible. Aparece «Leído de la imagen» y el resultado queda escrito en el campo; corrígelo si hace falta y pulsa «Guardar el día».
2. La tarjeta del día sale con su color y la lista de reglas; la miniatura de la captura se abre en grande al tocarla.
3. En «Calendario al payout» la celda de ese día toma el mismo color y los días que faltan se recalculan.
4. Guarda un día con una pérdida igual o mayor que tu límite diario: sale en rojo con ⚠ y el motivo.
5. Sin conexión: la captura se guarda, el lector avisa de que no se pudo descargar y el resultado se escribe a mano.
6. «Borrar este día» quita el resultado y sus capturas, y el calendario vuelve a la suma del diario.
