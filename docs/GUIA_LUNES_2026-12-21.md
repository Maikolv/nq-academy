# Guía del lunes21-dic-2026 · México (UTC−6)

Actualización real21-dic01:57 México: publicado b7dd7bb (incluye62c54f4 y10e8378), build+331/331,0 omisiones. [CI Windows/Linux50734524891](https://github.com/Maikolv/nq-academy/actions/runs/50734524891) y [Pages50734523522](https://github.com/Maikolv/nq-academy/actions/runs/50734523522) success. Chrome público propio:48 mediciones, web/extensión, cuatro raíces y ambos objetivos a360/768/1920, confirmación de código antes de ALERTA sintética,0 errores/desbordes. Siete archivos servidos idénticos a los blobs del commit; la copia Windows usa CRLF en un fuente y no indica diferencia funcional. Evidencia privada: verificacion-publica-vencimiento-2026-12-20.json.

Reloj observado01:56: stripchart−0,0099446/−0,0104243/−0,0103092s y latencias81–301ms. El desfase grande ya no se reproduce; NO se acredita sincronización persistente: query/status sigue «sin sincronizar», Local CMOS Clock, sin última sincronización correcta. El agente no ejecutó servicios/config/resync ni atribuye quién cambió la hora. Node sigue2176/inicio20-dic15:22:49, sin por_contrato ni identidad en GET; nuevo inicio de sesión y perfil habitual siguen pendientes del usuario. Una latencia baja no certifica que todas las compuertas estén verdes (se requiere tick reciente, sesión y demás reglas).

Mantenimiento solo fuera de08:15–15:10. El agente no reinicia puente/tarea, no cambia el reloj y no maneja Quantower/Tradesea. LONG/SHORT identifica únicamente tu objetivo; no modifica órdenes, cantidad, SL ni TP en la plataforma.

## 1. Reloj: hazlo tú como Administrador

A20-dic23:15 Windows seguía sin sincronizar (Local CMOS Clock), adelantado unos7,714s; la latencia recibida era7,8–7,9s. El error anterior0x80070005 fue acceso denegado: no acredita sincronización.

1. Inicio → escribe PowerShell → clic derecho → Ejecutar como administrador → acepta UAC. Comprueba «Administrador» en el título.
2. Pega esta secuencia. `sc.exe` es el ejecutable del servicio, evita el alias `sc` de PowerShell.

```powershell
sc.exe query w32time
# Si ya está RUNNING, esta condición no lo reinicia.
if ((Get-Service w32time).Status -ne 'Running') { Start-Service w32time }
w32tm /config /manualpeerlist:time.windows.com /syncfromflags:manual /update
w32tm /resync
w32tm /query /status
w32tm /stripchart /computer:time.windows.com /samples:3 /dataonly
```

3. Debe desaparecer «sin sincronizar», aparecer una última sincronización correcta y reducirse el desfase medido. No basta «comando enviado». Si sigue acceso denegado o falla NTP, conserva la salida; no cambies umbrales para compensarlo. Avísame tras corregirlo para leer otra vez estado/NTP.

Semáforo ROJO (latencia mayor de5s, ausencia de ticks, datos inválidos o corte) congela los avisos como `BLOQUEADO_POR_FEED`. No impide grabar JSONL. Corregir la hora no garantiza ALERTA: aún deben cumplirse sesión, lista, vencimiento, datos y riesgo. El agente ejecutó solo consultas, nunca config/resync/servicios.

## 2. Indicador ya instalado; cargar el puente nuevo

Confirmaste instalación manual a22:46. JSONL real consultado a23:15 trae NQH7, MNQH7, ESH7 y MESH7 en operaciones y libros. El agente no reinstaló ni tocó la plataforma. No hace falta repetir la instalación.

A23:15 seguía Node2176/inicio15:22:49, supervisor global, /estado sin campo de vencimiento. El código nuevo publica esa identidad y `supervision.por_contrato`; publicar no sustituye al Node vivo.

Fuera de08:15–15:10, haz tu secuencia prevista:

1. Guarda tu espacio y cierra Quantower tú mismo.
2. Windows → Inicio → usuario → Cerrar sesión (no bloquear ni suspender).
3. Vuelve a iniciar sesión: la tarea de inicio de sesión arranca un vigilante único. No uses Parar/Arrancar como sustituto, porque matar solo conhost puede dejar hijos vivos.
4. Abre tu espacio de Quantower, Lucid Trading Connected, cuatro gráficos con «NQA · Puente a la terminal (solo lectura)», puerto8765 y espacio guardado. No pulses Run, START ALL ni Futuros Lab.
5. Avísame. Comprobaré en lectura inicio/PID nuevos, supervisión de las cuatro raíces, ticks crecientes y vencimiento. Puedes consultar:

```powershell
$estadoNQA = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
$estadoNQA.inicio_local
$estadoNQA.supervision.por_contrato
$estadoNQA.feed | ConvertTo-Json -Depth 4
Get-NetTCPConnection -LocalPort 8765 -State Listen | Select-Object OwningProcess
```

El aviso es solo sonido, sin ventanas/iconos/globos. El horario se limita a la sesión regular del calendario (normalmente lun–vie08:30–15:00); corte por contrato tras120s sin operación/libro. Comprueba que el audio sea audible fuera de mercado; todavía no se ha acreditado ante un corte real. La grabación no depende del sonido ni del panel.

## 3. Extensión, confirmación de vencimiento y listas

1. Tras publicar, abre `chrome://extensions` → NQ Academy → ↻. Cierra y vuelve a abrir su panel. El agente prueba perfiles temporales propios; tu perfil habitual y su recarga siguen pendientes de tu confirmación.
2. En el panel canónico elige NQ/MNQ/ES/MES y «Leer puente · solo lectura». Si el campo está vacío, propone el código de /estado recibido hace menos de5s. Pulsa «Confirmar NQH7» (o MNQH7/ESH7/MESH7). Sin tu clic, propuesta pendiente = `SIN_DATOS_CONTRATO`; con semáforo rojo prevalece `BLOQUEADO_POR_FEED`. No hay solicitud al puente al abrir el panel, ni se deduce vencimiento del calendario. También puedes introducir tú el código exacto recibido.
3. Elige objetivo por lista: arriba = LONG ↑, abajo = SHORT ↓. Sin objetivo o lista no hay aviso. Configura tus propios niveles (entrada, SL base, TP1/TP2), colchón/front-run, presupuesto positivo dentro del DLL restante, comisión RT, slippage_ticks y límite de1–3 contratos. Cero calculados se conserva: `NO_OPERABLE_CON_ESTE_SL`; no fuerza uno. DLL inicial200USD es editable, no se amplía por ganancias. Declara también riesgo agregado de índices y diario con netos conocidos.
4. Falta de costes del instrumento, presupuesto/límite, niveles válidos o R:R netoTP1≥1,5 impide avisos operables. Costes adicionales del micro MNQ/MES son necesarios para su equivalencia numérica cuando el grande no cabe; sin ellos aparece SIN_DATO en esa equivalencia, sin heredar costes del grande. Cero declarado en costes no es lo mismo que dejarlos vacíos.
5. Confirmar un vencimiento distinto carga solo los parámetros guardados para él; si no existen, niveles y presupuesto quedan vacíos y debes declararlos. No importa valores de otro símbolo/vencimiento. Ninguno de estos campos cambia una orden, tamaño, SL o TP de Quantower/Tradesea.

Pruebas locales: `62c54f4` build+329/329, `10e8378` build+331/331 (cero fallos/omisiones). Chrome real aislado verificó web/extensión, cuatro códigos, clic, rollover, LONG/SHORT, contraste y anchos360/768/1440/1920 sin errores/desbordes. GET necesita `Accept:application/json`, ya corregido en la fuente y la consulta de propuesta. La prueba no acredita tu configuración personal.

## 4. Rollover H7 → M7

Como referencia, [CME fija para marzo2027 el vencimiento19-mar y rollover habitual15-mar](https://www.cmegroup.com/trading/equity-index/rolldates.html). H7 identifica marzo2027; M7 junio2027. Esa fecha no programa el cambio del panel ni demuestra qué contrato emite tu proveedor.

Solo al recibir un código M7 explícito cambia la identidad de /estado. El panel muestra `ROLLOVER_PENDIENTE`, conserva visible tu selección H7 y bloquea avisos hasta que confirmes el nuevo código. Al confirmar, carga parámetros M7 o los deja vacíos. PDH/PDL/POC, observaciones e historial de alertas permanecen separados por vencimiento; no se arrastran niveles ni se fusionan contratos. Historial de velas antiguo no sustituye el código activo recibido en trade/libro. Ausencia/ambigüedad = SIN_DATO, nunca una fecha inventada. Esto no ejecuta rollover de ninguna posición.

## 5. Lunes21: qué dejar abierto y comprobaciones

1. Desde08:15 hasta15:10: equipo enchufado, Windows iniciado, conexión estable, sin suspensión/hibernación/cierre de sesión; Quantower abierto y Lucid Connected, los cuatro gráficos con indicador guardado. Chrome/extensión no son necesarios para grabar. Deja Codex disponible para sus comprobaciones locales.
2. 08:00: comprobación programada del proceso nuevo, supervisión y códigos. Si sigue viejo, informa antes08:15.08:20: comprobación existente de ticks crecientes de los cuatro; si falla, informa antes08:30. Sin atención ni ventanas nuevas08:30–15:00; si esas tareas llegan tarde, difieren el aviso fuera de ese intervalo. Requieren equipo/Codex disponibles: no son una garantía si están cerrados.
3. Sesión regular08:30–15:00; revisión del puente15:01 y tarea Postcierre15:05/al iniciar sesión. A15:12 quedó programada la revisión de `fase5-2026-12-21.txt`, `postcierre-ultimo.json` y registro. Mantén Windows/puente hasta15:10 o hasta terminar informes si hay retraso.
4. El informe debe acreditar NQ, MNQ, ES y MES por separado: duración real, cortes/duración y huecos>60s. Si no existe, se investigan hechos de logs/Windows sin atribuir suspensión/caída sin evidencia. COMPLETA en los cuatro permite preparar propuesta fase6; nunca aplicar umbrales sin tu SÍ ni saltarse contraste manual. INCOMPLETA exige explicación por contrato. Fase8 sigue esperando3 días completos y30 cierres únicos con neto conocido.

Lectura manual opcional antes de la ventana protegida:

```powershell
$lecturaA = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
Start-Sleep -Seconds 10
$lecturaB = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
$ahoraNQA = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
foreach ($simboloNQA in 'NQ','MNQ','ES','MES') {
  $tickA = $lecturaA.feed.$simboloNQA.ultimo_tick_ms
  $tickB = $lecturaB.feed.$simboloNQA.ultimo_tick_ms
  [pscustomobject]@{Simbolo=$simboloNQA; Vencimiento=$lecturaB.feed.$simboloNQA.contrato_vencimiento; Avanza=($null -ne $tickA -and $null -ne $tickB -and $tickB -gt $tickA); Edad_ms=$(if($null -ne $tickB){$ahoraNQA-$tickB}else{$null}); Latencia_ms=$lecturaB.feed.$simboloNQA.latencia_ms}
}
```

## 6. SL del perfil y cotización del martes

Tras cambiar tú el SL de una lista y guardar tu perfil normalmente, ejecuta en terminal interactiva:

```powershell
Set-Location 'C:\Users\MIKE\NQ-Academy'
node scripts/verificar-sl.mjs
```

Introduce el código solo en el campo oculto de la terminal, nunca en argumentos/chat/repo. Una llamada de lectura `load_progress` muestra SL y sello declarado por la lista; no demuestra cuántos guardados reales se hicieron ni el SL de una orden. El agente espera tu aviso para esa prueba; Supabase permanece solo lectura.

Martes22-dic15:10 México: tarea ACTIVE de cotización Databento, en este chat. Solo consulta importe, sin descargar ni comprar. Para una autorización posterior tendrías que escribir `AUTORIZO XX.XX` con el total exacto cotizado vigente (menos de5min); no se interpreta permiso por silencio. Si falla la cotización no hay gasto. Ninguna clave, URL del cuaderno o registro CME se publica.

## 7. Qué no se ha demostrado todavía

Reloj corregido, proceso nuevo, supervisor por contrato en vivo y audibilidad; recarga/campos del perfil habitual; primer día completo de los cuatro. La causa inicial de la pausa21:11 sigue sin causa concluyente: Qt ausente21:34 y nuevo Starter21:45:54, datos recuperados21:48:44, sin reinicio de puente. Eventos TCP/DCOM/VSS próximos no demuestran causalidad. Detalle histórico en PLAN/DEUDA y evidencia privada.
