# Integracion local gratuita y nodo Windows

## Estado entregado

La copia local incorpora importacion CSV del diario, lectura de HTML con Defuddle y lectura de PDF de texto con pdf-inspector. La biblioteca F6 revisa, conserva y exporta los resultados localmente. No se contrataron servicios, registraron tarjetas ni activaron pruebas facturables. No se instala Docker ni WSL.

## Funciones

- F9: importador original del CSV de NQ Academy, con vista previa, validacion, IDs estables, conflictos bloqueados, respaldo previo y confirmacion. Costos vacios siguen desconocidos. La restauracion conserva costos e identidad CSV y mantiene las mejoras recientes de esperanza neta.
- HTML: Defuddle 0.19.6 MIT y linkedom 0.18.12 ISC, con versiones fijadas. Parseo sincrono sobre archivos guardados, sin fallback remoto ni ejecucion de scripts. El motor de 19 paquetes ocupa unos 6,37 MiB logicos; no se incorpora al frontend.
- PDF: pdf-inspector 1.21.0 MIT, un paquete nativo en un entorno Python separado. Solo detect_pdf y extract_text; sin OCR, PDFium, ONNX, modelos ni servicios hospedados. Los PDF sin texto se rechazan explicitamente.

Los motores se ejecutan bajo demanda, sin nuevos arranques automaticos. Limites: HTML 2 MiB; PDF 8 MiB/20 paginas; texto 50.000 caracteres; biblioteca 20 documentos/512 KiB. La procedencia y version del extractor se conservan. El texto no se interpreta como HTML. Ver [DOCUMENTOS_LOCALES.md](DOCUMENTOS_LOCALES.md).

Los documentos usan nqa.documentos.v1, separado de la sincronizacion. Exportar biblioteca crea su respaldo propio; la copia completa antigua no incluye esa biblioteca nueva. El importador CSV requiere desconectar la sincronizacion antes de guardar esta operacion local. No activa ni reconfigura automaticamente los perfiles anteriores.

## Pruebas

La compilacion fue correcta. Los assets se incluyen en el servicio sin conexion; la copia privada generada los incorpora. El snapshot **9b32416** aprobo **395/395 pruebas**, sin fallidas, canceladas ni omitidas, en Windows/Node 24. Incluye motores reales instalados y Chrome con perfiles temporales y datos originales de prueba: respaldo descargado, restauracion de costos e ID, persistencia, duplicados y HTML presentado como texto.

Despues de reutilizar los motores en el repositorio principal, sus **20 pruebas de componentes** tambien pasaron sin omisiones. Las primeras corridas bajo carga no equivalen a la validacion final. Cambios ajenos posteriores en la rama principal tienen su propio alcance de pruebas; el snapshot ensayado queda identificado para evitar confundir versiones.

## Otros repositorios

[integraciones-gratuitas.json](integraciones-gratuitas.json) registra los 149 proyectos: funciones concretas, laboratorios, herramientas, infraestructura, referencias y fuera de alcance. Una utilidad potencial no implica instalar aplicaciones duplicadas. Conexiones que requieran compras, cuentas financiadas o datos de pago quedan bloqueadas. Modelos, OCR y servicios pesados esperan recursos medidos del Lenovo y una necesidad concreta; no se anuncian como instalados.

El puente de mercado se conserva local. Los informes documentales no se envian a /push. No se incorporan herramientas de ordenes ni se habilita LIVE por instalar un SDK.

## Lenovo pendiente de diagnostico

La USB contiene NQ-Lenovo/1-Ejecutar-diagnostico.cmd. Ejecutarlo en el Lenovo crea resultado-lenovo.json en esa USB. No requiere internet, carpeta compartida ni administrador, y no cambia red, energia o cuentas. El lanzador impide guardar por error un diagnostico del Dell como si fuera del Lenovo.

La edicion, espacio y red del Lenovo aun no se han verificado. Ese resultado debe volver a la laptop antes de configurar SMB o acceso remoto. Los procesos pesados y las bases activas deben trabajar en el disco local del Lenovo; SMB sirve para intercambio, exportaciones y copias consistentes. Compartir teclado y raton no suma RAM. Solo se usaran licencias ya disponibles u opciones gratuitas; no se compra Windows Pro ni se activa un plan de Parsec.
