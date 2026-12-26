# Lectura gratuita de documentos propios o autorizados

Se integra Defuddle 0.19.6 (MIT) con linkedom 0.18.12 (ISC), con versiones fijadas y archivo de bloqueo. El motor se ejecuta fuera del navegador, sobre un archivo HTML guardado. NQ Academy recibe un JSON de texto, no el HTML ejecutable ni el motor completo. No requiere IA, tarjetas, API keys ni suscripciones.

## Instalar/restaurar solo el motor opcional

Desde la raiz de NQ Academy, con Node ya disponible:

```powershell
npm ci --prefix herramientas/documentos --ignore-scripts --omit=dev --omit=optional --no-audit --no-fund
```

La instalacion local preparada contiene 19 paquetes contando las dependencias transitivas. No se instalan los paquetes de desarrollo del repositorio original ni se ejecutan scripts de instalacion. No hay altas en servicios. Las licencias de los dos componentes directos se conservan en `herramientas/documentos/licencias`; las dependencias distribuyen sus propias licencias dentro de node_modules.

## Extraer un archivo

Guardar primero un documento propio o autorizado como HTML. En la raiz del proyecto:

```powershell
node scripts/documentos-locales.mjs --input "C:\ruta\apunte.html" --out "C:\ruta\apunte-nq.json"
```

Las rutas anteriores son un ejemplo: al elegir un archivo real se entregara el comando con sus rutas exactas. `--source https://...` es opcional y guarda una referencia; no descarga esa pagina. Se usa `Defuddle.parse()` sincrono, no `parseAsync()` ni servicios de fallback. El proceso bloquea su fetch y tiene un limite de heap V8 de 128 MiB y 15 segundos por defecto; ese limite de heap no equivale al total de RAM del proceso. El HTML no ejecuta JavaScript en linkedom. La prueba real incluye un servidor HTTP local y comprueba que no recibe solicitudes.

Limites: HTML de hasta 2 MiB y texto extraido de hasta 50.000 caracteres. No sobrescribe una salida existente. Devuelve titulo, texto, nombre del archivo, URL declarada si existe, version del extractor, fecha UTC y un ID estable. Documentos escaneados, PDF y OCR siguen pendientes; no se instalo ni se anuncia una integracion de pdf-inspector todavia.

## Leerlo en NQ Academy

F6 / Biblioteca → Documentos locales → elegir el JSON → revisar texto y procedencia → Confirmar importacion. Se descarga antes una copia de la biblioteca previa. Reimportar un ID identico no duplica documentos; un ID con contenido distinto produce error.

Se guarda en `nqa.documentos.v1`, separado de la sincronizacion existente. No se envia al perfil de Supabase ni forma parte de la copia completa antigua: **Exportar biblioteca** genera la copia propia para respaldo o traslado. Limite total: 20 documentos o 512 KiB. Retirar un documento solo lo quita de este navegador; su archivo original se conserva. El texto se presenta mediante textContent, sin interpretar HTML. No se genera ni reproduce audio.

Los assets del lector se incluyen en el service worker. La copia privada generada incorpora el codigo para no depender de rutas adicionales. El trabajo pesado puede ejecutarse en el Lenovo una vez verificados Windows, recursos y acceso. No requiere cambiar el puente de mercado ni abrirlo a la red.

## Validacion y estado

Hay pruebas del contrato JSON, idempotencia, limites, URLs y una extraccion real con Defuddle instalado. La prueba de navegador verifica F6, importacion local, persistencia, procedencia y que texto con etiquetas HTML no se ejecute. La bateria completa determina el estado final; no se despliega esta rama sin completar las verificaciones y la confirmacion del cambio importante solicitada por el usuario.
