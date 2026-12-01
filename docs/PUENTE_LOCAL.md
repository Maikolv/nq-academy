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

Rithmic ofrece una API (R | Protocol, por WebSocket) que entrega operaciones y libro de CME. Antes de escribir el adaptador hacen falta dos cosas que solo puedes conseguir tú:

1. **Permiso por escrito de Tradeify** para conectar una aplicación propia de solo lectura con tu usuario.
2. **Acceso de Rithmic** a su API (kit de desarrollo y revisión de conformidad).

El punto de entrada `bridge/rithmic.mjs` avisa de las variables que faltan y termina con código 1. La implementación de conexión queda pendiente de ambos requisitos. Cuando estén disponibles, el adaptador usará `RITHMIC_USER`, `RITHMIC_PASSWORD`, `RITHMIC_SYSTEM` y `RITHMIC_GATEWAY` de tu equipo. El contrato principal de NQ y ES se resolverá con la referencia autorizada del proveedor. La conexión deberá cargar al menos 120 velas de un minuto por símbolo y reconectar con espera creciente. El único destino previsto es la salida estándar, una línea `trade`, `book` o `bar` por evento.

El comando de integración será `node bridge/rithmic.mjs | node bridge/puente.mjs`. Las primeras pruebas de protocolo usarán mensajes de prueba o capturas autorizadas y anonimizadas. El alcance es datos de mercado de solo lectura, sin órdenes, cuentas ni posiciones.

## Límites

- Los datos de CME tienen licencia: son para tu uso personal y no se pueden republicar. Por eso el puente no escribe nada en el repositorio ni en GitHub Pages.
- Solo aceptan conexión la página servida por el puente, la publicada (`https://maikolv.github.io`) y la copia de desarrollo (`http://localhost:4173`).
- Abre la página desde el puente (`http://127.0.0.1:8765/`). Desde la página publicada en `https`, el navegador puede pedir un permiso de «red local» o bloquear la conexión; en la prueba hecha desde GitHub Pages la conexión fue rechazada.
- La copia que sirve el puente guarda su progreso aparte del de la página publicada (son direcciones distintas para el navegador). Puedes pasar tu diario con exportar e importar en F9.
- `http://127.0.0.1:8765/estado` muestra cuántos eventos ha recibido el puente.
- Tu stop y tu objetivo se vigilan mientras la vista esté abierta y el puente envíe datos. Si el puente se cae, la página avisa y reintenta cada 3 segundos.
