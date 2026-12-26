# Lectura gratuita de documentos propios o autorizados

Se integran Defuddle 0.19.6 (MIT) con linkedom 0.18.12 (ISC) y pdf-inspector 1.21.0 (MIT), con versiones fijadas. Los motores se ejecutan fuera del navegador sobre archivos locales. NQ Academy recibe un JSON de texto, no HTML ejecutable ni los motores completos. No requiere IA, tarjetas, API keys ni suscripciones.

## Instalar/restaurar solo el motor opcional

Desde la raiz de NQ Academy, con Node ya disponible:

```powershell
npm ci --prefix herramientas/documentos --ignore-scripts --omit=dev --omit=optional --no-audit --no-fund
```

La instalacion local preparada contiene 19 paquetes contando las dependencias transitivas. No se instalan los paquetes de desarrollo del repositorio original ni se ejecutan scripts de instalacion. No hay altas en servicios. Las licencias de los dos componentes directos se conservan en `herramientas/documentos/licencias`; las dependencias distribuyen sus propias licencias dentro de node_modules.

Para PDF, en este Dell se reutiliza Python 3.14 ya instalado y se crea un entorno pequeno; no se instala Rust ni se descargan modelos. Restauracion en este equipo:

```powershell
uv venv herramientas/documentos-pdf/.venv --python "C:\Users\MIKE\AppData\Local\Python\pythoncore-3.14-64\python.exe" --no-python-downloads
uv pip install --python herramientas/documentos-pdf/.venv/Scripts/python.exe --only-binary :all: --no-deps -r herramientas/documentos-pdf/requirements.txt
```

En el Lenovo se ajustara el interprete despues de recibir su diagnostico; un entorno virtual de otro equipo no se considera portable. La licencia del SDK PDF esta en `herramientas/documentos-pdf/LICENSE-sdk.txt`.

## Extraer un archivo

Guardar primero un documento propio o autorizado como HTML. En la raiz del proyecto:

```powershell
node scripts/documentos-locales.mjs --input "C:\ruta\apunte.html" --out "C:\ruta\apunte-nq.json"
node scripts/documentos-locales.mjs --input "C:\ruta\documento.pdf" --out "C:\ruta\documento-nq.json"
```

Las rutas anteriores son un ejemplo: al elegir un archivo real se entregara el comando con sus rutas exactas. `--source https://...` es opcional y guarda una referencia; no descarga esa pagina. Se usa `Defuddle.parse()` sincrono, no `parseAsync()` ni servicios de fallback. El proceso bloquea su fetch y tiene un limite de heap V8 de 128 MiB y 15 segundos por defecto; ese limite de heap no equivale al total de RAM del proceso. El HTML no ejecuta JavaScript en linkedom. La prueba real incluye un servidor HTTP local y comprueba que no recibe solicitudes.

Limites: HTML de hasta 2 MiB; PDF de hasta 8 MiB y 20 paginas; texto extraido de hasta 50.000 caracteres. No sobrescribe una salida existente. Devuelve titulo, texto, nombre del archivo, URL declarada si existe, version del extractor, fecha UTC y un ID estable. El lector PDF usa solo detect_pdf y extract_text nativos: no invoca OCR, servicios hospedados, modelos ni consultas remotas. Los PDF escaneados sin texto se rechazan con una explicacion; OCR sigue pendiente.

## Leerlo en NQ Academy

F6 / Biblioteca → Documentos locales → elegir el JSON → revisar texto y procedencia → Confirmar importacion. Se descarga antes una copia de la biblioteca previa. Reimportar un ID identico no duplica documentos; un ID con contenido distinto produce error.

Se guarda en `nqa.documentos.v1`, separado de la sincronizacion existente. No se envia al perfil de Supabase ni forma parte de la copia completa antigua: **Exportar biblioteca** genera la copia propia para respaldo o traslado. Limite total: 20 documentos o 512 KiB. Retirar un documento solo lo quita de este navegador; su archivo original se conserva. El texto se presenta mediante textContent, sin interpretar HTML. No se genera ni reproduce audio.

Los assets del lector se incluyen en el service worker. La copia privada generada incorpora el codigo para no depender de rutas adicionales. El trabajo pesado puede ejecutarse en el Lenovo una vez verificados Windows, recursos y acceso. No requiere cambiar el puente de mercado ni abrirlo a la red.

## Validacion y estado

Hay pruebas del contrato JSON, idempotencia, limites, URLs y extracciones reales con Defuddle y con un PDF original de prueba. Tambien se comprueba que un PDF roto no produzca un informe falso. La prueba de navegador verifica F6, importacion local, persistencia, procedencia y que texto con etiquetas HTML no se ejecute. Los registros distinguen pruebas de modulos y resultado de la bateria completa; no se afirma que toda la bateria pase cuando agota su plazo.
