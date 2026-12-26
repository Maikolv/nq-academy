# Integracion gratuita y nodo Windows: primer bloque

## Regla de coste

No comprar licencias, datos ni equipos; no crear suscripciones, activar pruebas que facturen, registrar tarjetas ni usar APIs de pago. No habilitar automaticamente recursos de nube. Una opcion sin precio o sin condiciones verificadas se mantiene bloqueada. El primer bloque usa el navegador, Node ya instalado y comandos incluidos en Windows.

La clasificacion de 149 repositorios no significa instalar 149 aplicaciones. Se incorporan capacidades utiles; los asistentes alternativos, bibliografias y motores redundantes quedan como referencias. Ningun servicio de pago es requisito del nuevo importador. No se copio codigo de trade-journal: la funcion CSV se escribio para los datos y el diario existentes.

## Cambio funcional preparado

En F9/Diario aparece **Importar operaciones desde CSV**. El archivo se lee en el navegador, tiene vista previa y se guarda solo al confirmar. Limites: 2 MiB, 5000 registros, 64 columnas; fechas reales, simbolos NQ/MNQ/ES/MES, direccion y riesgo validos.

Encabezados obligatorios: `fecha,contrato,direccion,entrada,stop,salida,contratos,plan`. Fecha AAAA-MM-DD; direccion `long` o `short`; plan `si` o `no`; numeros con punto decimal y sin separador de miles. Opcionales: `setup,nota,hora_ny,id,costos_totales_usd,contrato_vencimiento`. Se ignoran resultados calculados del CSV: se recalculan sobre los precios declarados. La hora se conserva como texto NY declarado; no se inventan instantes de ejecucion.

El CSV exportado por la pagina incorpora IDs, costos, vencimiento y version del formato. Los archivos antiguos siguen admitidos. Notas protegidas para Excel se recuperan de forma reversible en el nuevo formato; nunca se evaluan formulas.

Reimportar un ID con iguales datos no duplica; datos distintos con el mismo ID bloquean toda la importacion. Distintas operaciones iguales se conservan cuando tienen IDs distintos. Sin ID, se omiten coincidencias exactas y la vista previa avisa de esa ambiguedad. Si hay errores, se corrige el archivo completo antes de guardar: no hay descarte silencioso.

Antes de guardar se descarga un JSON del diario anterior. No se reemplazan operaciones ni capturas existentes. Si cambia el diario durante la confirmacion, se exige revisar otra vez. Un error de almacenamiento se muestra y no se anuncia exito. Los costos vacios siguen desconocidos.

Este importador exige desconectar la sincronizacion existente antes de guardar, escribe localmente y no programa subidas. La sincronizacion anterior de la aplicacion sigue siendo una funcion separada; esta tanda no la activa ni la configura. Las pruebas usan datos sinteticos, nunca el perfil real.

## Criterios de aceptacion

- Exportacion/importacion conserva precios, notas, costos declarados y vencimiento.
- Reimportacion sin duplicados; conflictos bloqueados y filas invalidas visibles.
- Sin compras, dependencias nuevas, solicitudes de red ni ejecucion de ordenes en el modulo.
- Copia previa y confirmacion; vista previa y cancelacion sin escritura.
- Compilacion y bateria existente, mas pruebas del parser y del flujo de confirmacion.

## Lenovo: paso 1, solo diagnostico

Ejecutar en **el Lenovo**, no en la laptop, `scripts/nodo/01-diagnostico.ps1`. No necesita administrador. Devuelve JSON con el marcador `NQ-NODO-1`, modelo, Windows, RAM, unidades y red local. No recoge contrasenas, claves, numero de serie ni cuentas de nube; no instala ni configura nada. La disponibilidad de herramientas solo significa que existe un comando en PATH, no confirma su version o su funcionamiento.

Si el archivo se transfiere con una memoria o se guarda desde el chat en Descargas, abrir PowerShell y ejecutar lo siguiente; el cambio de politica se limita a ese proceso:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Downloads\01-diagnostico-lenovo.ps1"
```

Esperar la verificacion del resultado antes del siguiente cambio importante. No hace falta exponer ningun puerto del modem Telmex para dos equipos dentro de casa.

## Pasos siguientes, sujetos a verificacion

1. Confirmar discos, edicion de Windows y red real del Lenovo. Elegir una carpeta nueva dedicada, sin compartir todo el disco ni carpetas de cuentas.
2. Preparar acceso SMB con usuario y contrasena, permisos sobre esa carpeta y acceso limitado a la red local de confianza. Probar lectura y escritura con un archivo de prueba antes de mover datos. No activar SMB1 ni acceso invitado.
3. Reservar la IP en DHCP del modem una vez identificada su interfaz; no inventar una IP fija que pueda colisionar. Comprobar primero el acceso por nombre del equipo.
4. Montar `Z:` en la laptop una vez validado el recurso. No usar `Z:` si ya esta ocupado. No guardar contrasenas en scripts.
5. Verificar acceso remoto: Windows Pro/Enterprise/Education ya disponible permite actuar como host RDP; Home no. Si el Lenovo es Home, evaluar una alternativa gratuita local sin comprar Pro ni activar un plan de Parsec. Todavia no se eligio ni instalo una alternativa.
6. Ajustar suspension solo tras comprobar acceso y ventilacion; conservar el estado anterior para deshacer el cambio. Ejecutar calculos y procesos en el Lenovo, con sus archivos de trabajo locales.

Compartir el disco no convierte la memoria del Lenovo en RAM de la laptop. Las bases SQLite activas y archivos que requieran bloqueo local deben trabajar en el disco del Lenovo, dentro del proceso que corre alli; compartir exportaciones, copias consistentes y archivos cerrados. Evitar abrir la misma base o libro simultaneamente desde ambos equipos. Los programas Excel/Power BI solo se usaran si sus licencias y funciones necesarias ya estan disponibles sin compra.

Referencias verificadas: [SMB en Windows](https://learn.microsoft.com/en-us/windows-server/storage/file-server/file-server-smb-overview), [carpetas en red local](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/file-sharing-over-a-network-in-windows), [ediciones que admiten host RDP](https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remotepc/remote-desktop-allow-access).

## Alcance de esta tanda

El cambio se prepara en una rama/worktree aislados. No se publica, mezcla ni sustituye la pagina en uso antes de la verificacion solicitada. No se configura el Lenovo sin sus datos y la confirmacion del paso correspondiente. Los adaptadores de documentos, OCR, modelos locales, laboratorio historico y servicios de apoyo se incorporaran en tandas posteriores segun necesidad, licencia y recursos medidos; siguen pendientes, no se anuncian como integrados.

## Validacion inicial del primer bloque

- Compilacion correcta. El importador se genera como `assets/diario-import.js`; la pagina principal sigue bajo el limite existente de 900.000 caracteres. El service worker incluye el nuevo asset; la copia privada lo lleva incorporado.
- 13 pruebas nuevas del parser y del flujo de confirmacion aprobadas.
- 3 pruebas de regresion seleccionadas aprobadas: copia completa, exportar/cancelar/restaurar el diario y limite de pagina/calculadora.
- Script PowerShell con sintaxis validada y ejecucion de solo lectura comprobada en la laptop: 8 GiB instalados y aproximadamente 5,9 GiB utilizables. Falta ejecutarlo en el Lenovo.
- Primera bateria completa: 380 casos, 375 aprobados, 4 fallidos y 1 cancelado. Dos fallos relacionados con este cambio (carga del modulo en el entorno de pruebas y limite de pagina) se corrigieron y sus regresiones seleccionadas pasaron. No se ha repetido la bateria completa despues de esas correcciones.
- Quedan sin resolver/confirmar las incidencias de arranque/CDP de Chrome y el plazo de la prueba E2E del puente. Una prueba nueva de CSV en Chrome tambien agoto su tiempo y fue cancelada. No se da por aprobada la validacion en navegador ni la bateria completa. Durante la comprobacion posterior quedaban aproximadamente 220 MiB de RAM libre en la laptop; no se cerraron aplicaciones del usuario.

El primer modulo esta preparado para revisar, **todavia no listo para desplegar** hasta completar esas verificaciones. La lista de los 149 proyectos en `integraciones-gratuitas.json` distingue lo preparado, lo pospuesto y lo bloqueado por coste/licencia; no ejecuta instalaciones.

## Segundo bloque preparado: documentos y ahorro de espacio

Se anadio el lector local de Defuddle y la biblioteca privada en F6. El motor opcional instalado ocupa aproximadamente 6,37 MiB logicos (19 paquetes con versiones bloqueadas), frente a incorporar aplicaciones completas. Detalles y comandos en `DOCUMENTOS_LOCALES.md`.

La prueba aislada del importador CSV en Chrome paso. La de documentos en F6 tambien paso tras configurar explicitamente la descarga de respaldos en el perfil de prueba: importa, conserva el texto sin ejecutar HTML, descarga copia y evita duplicados. Las pruebas del contrato y la extraccion real local tambien pasaron. La bateria completa mas reciente agoto el plazo de 540 segundos; no se afirma que este verde. El estado final y los registros se entregan por separado.

Se midieron 7,552 GiB logicos en archivos de dependencias de seis copias de desarrollo. La limpieza requiere la confirmacion expresa del usuario y solo retirara archivos normales dentro de node_modules; conserva fuentes, Git, datos, carpetas y todos los enlaces. El espacio recuperable puede ser menor por enlaces duros y compresion. No se borran repositorios ni datos de nube para conseguir ese ahorro.

El diagnostico se copio a una USB ya disponible y se verifico la copia: `NQ-Lenovo/01-diagnostico-lenovo.ps1`. El usuario esta trasladandola al Lenovo. Se espera la verificacion de que ve el archivo antes de continuar alli. La rama principal tiene otros cambios de ATAS en curso; esta tanda permanece aislada y no los toca.
