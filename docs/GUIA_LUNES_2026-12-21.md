# Guía del lunes 21-dic-2026 · México, UTC−6

Fuera de 08:15–15:10 se hacen instalación, sincronización, recargas y mantenimiento. El agente no reinició procesos, no manejó Quantower/Tradesea ni cambió el reloj. Todo lo siguiente lo ejecuta el usuario. LONG/SHORT describe únicamente el objetivo elegido: no es recomendación ni modifica una orden, cantidad, SL o TP de la plataforma.

## 1. Publicación comprobada

- Fetch inicial: observatorio `bd0e097`, origin/main `3352fe3`, ocho commits delante y cero detrás. Publicado `bd0e097` tras build +327/327, cero fallos/omisiones. [CI Windows/Linux](https://github.com/Maikolv/nq-academy/actions/runs/50725895280) y [Pages](https://github.com/Maikolv/nq-academy/actions/runs/50725893092) correctos.
- Chrome real con perfil temporal propio: HTML público idéntico al build; 24 mediciones (NQ/MNQ/ES/MES, LONG y SHORT, 360/768/1920), campos entrada/SL/TP1/TP2/BE/contratos y aviso fijo presentes, cero errores de consola y sin desbordes. Datos sintéticos, sin conectar el perfil habitual ni importar CME al navegador de prueba. Evidencia privada: `C:\datos-locales\verificacion-publicacion-noche-2026-12-20.json`.
- Corrección de vencimiento `c38688d`: seis archivos, +69/−15; compilación a TEMP sin instalar, arnés sin red/Quantower y build +327/327, cero fallos/omisiones. [CI Windows/Linux](https://github.com/Maikolv/nq-academy/actions/runs/50728634842) y [Pages](https://github.com/Maikolv/nq-academy/actions/runs/50728632736) correctos. El HTML de esta corrección no cambia respecto a la publicación comprobada.

## 2. Reloj: acción manual en PowerShell como Administrador

Diagnóstico 20-dic22:04: `w32tm /query /status` devolvió Local CMOS Clock, indicador sin sincronizar y sin última sincronización correcta. Tres muestras de stripchart: −7,7037704 / −7,7036680 / −7,7014680 s. Windows va adelantado. En el JSONL, medianas recv−time: NQ7892, MNQ7879, ES7903 y MES7881 ms; descontando7703 ms quedan189/176/200/178 ms. El reloj explica la mayor parte de la latencia indicada; el resto incluye transporte y agrupación, no demuestra por sí solo latencia pura del proveedor.

```powershell
w32tm /resync
w32tm /query /status
w32tm /stripchart /computer:time.windows.com /samples:3 /dataonly
```

No dar por corregida la hora solo porque el comando termine: comprobar su salida y el desfase. Si falla o permanece Local CMOS Clock/desfase alto, conservar el error para revisarlo; el agente no ha cambiado servicios, pares NTP, umbral ni reloj. El umbral del escáner sigue en5 s; la grabación JSONL no depende de que el semáforo esté verde.

## 3. Compilar e instalar tú el complemento, con Quantower cerrado

Primero guarda el espacio con los cuatro gráficos y cierra Quantower tú mismo, fuera de 08:15–15:10. No uses START ALL ni Futuros Lab. En PowerShell:

```powershell
Set-Location 'C:\Users\MIKE\NQ-Academy'
# Solo compila a TEMP; debe terminar con «No se instalo nada».
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\bridge\quantower\instalar.ps1
# Solo si la compilación termina correctamente, esta segunda orden instala.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\bridge\quantower\instalar.ps1 -Instalar
```

La ruta predeterminada es `C:\Quantower`. Se generan `NqAcademy.Puente.dll` y `NqAcademy.Indicadores.dll`. El agente solo ejecutó la primera orden; no copió DLL a la plataforma.

Causa corregida: se enviaba solo Symbol.Name, que en los registros reales era la raíz, por ejemplo MNQ. Ahora se buscan códigos explícitos y coherentes en Name/Id/Description, sin deducir mes/año de una fecha o del precio. La [API oficial Symbol](https://api.quantower.com/docs/TradingPlatform.BusinessLayer.Symbol.html) distingue esas tres propiedades. Se aplica al trade, libro e historial; un cambio de contrato no conserva a la fuerza el código anterior. Si faltan códigos, son contradictorios o pertenecen a otro instrumento, continúa la raíz y el bloqueo de alertas; no se inventa un vencimiento.

Abre Quantower tú mismo, conexión Lucid Trading Connected y espacio guardado. En cada gráfico debe estar «NQA · Puente a la terminal (solo lectura)», puerto8765. No hace falta Run. No se ha demostrado aún qué código emitirá cada uno con los DLL nuevos: falta esta instalación manual y leer el resultado real. Si el proveedor solo entrega un alias, elige tú un contrato concreto desde el selector del gráfico y guarda el espacio; no escribas un código deducido del calendario.

Para leer solo identidades recién recibidas, sin mostrar precios:

```powershell
$diaNQA = Get-Date -Format 'yyyy-MM-dd'
Get-Content -LiteralPath "C:\datos-locales\eventos\eventos-$diaNQA.jsonl" -Tail 2000 |
  ConvertFrom-Json |
  Where-Object { $_.type -eq 'trade' } |
  Select-Object symbol,contract -Unique
```

Sin instalar, JSONL sigue grabando como hasta ahora. Vencimiento vacío produce `SIN_DATOS_CONTRATO` y «NQ/MNQ/ES/MES (sin vencimiento)»; con un vencimiento ya introducido y latencia roja puede mostrarse `BLOQUEADO_POR_FEED`. Ninguno autoriza ALERTA. Copia al panel exactamente el código realmente emitido, sin sustituir formatos de año a mano.

## 4. Cargar el aviso por contrato: opción de cerrar sesión de Windows

El proceso comprobado sigue siendo Node PID2176, iniciado20-dic15:22:49, vigilante PID16200. `/estado` no contiene por_contrato: mantiene aviso global. Publicar o recargar Chrome no sustituye ese supervisor. Los escritores de alertas/diario se importan bajo demanda y GET no informa su versión; no se ha realizado una escritura real para certificar cuál cargó. Se corrige la afirmación histórica de que necesariamente fueran los escritores antiguos.

Si quieres cargar todo el código del puente esta noche, usa esta opción manual, fuera de la ventana protegida:

1. Guarda tu espacio y termina la instalación anterior con Quantower cerrado.
2. En Windows, Inicio → icono de usuario → Cerrar sesión. No es bloquear ni suspender.
3. Vuelve a iniciar sesión. «NQ Academy - Puente» tiene disparador de inicio de sesión, habilitado y prioridad4; inicia un vigilante único que carga el código actual. No pulses Parar/Arrancar la tarea como sustituto: parar conhost por sí solo puede dejar PowerShell/Node huérfanos.
4. Abre Quantower y tu espacio, sin Run. Consulta:

```powershell
$estadoNQA = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
$estadoNQA.inicio_local
$estadoNQA.supervision.por_contrato
Get-NetTCPConnection -LocalPort 8765 -State Listen | Select-Object OwningProcess
```

Debe haber una hora de inicio nueva, un PID nuevo y cuatro entradas de supervisión NQ/MNQ/ES/MES. Después verifica ticks crecientes. Sin esa acción, el lunes seguirá el proceso previo mientras continúe vivo; no se actualiza automáticamente a una hora dada. El agente no ejecutó esta secuencia. Sonido real/audibilidad siguen sin acreditarse. El aviso vigente solo funciona dentro de RTH: que no avisase el domingo de noche no demuestra que funcionaría ante un corte en RTH.

## 5. Extensión, listas y sesión del lunes

1. En `chrome://extensions`, localiza NQ Academy y pulsa ↻; vuelve a abrir su panel. No basta refrescar una página para recargar los módulos de una extensión desempaquetada.
2. Para NQ, MNQ, ES y MES, elige objetivo por lista: arriba=LONG ↑, abajo=SHORT ↓. Sin objetivo no hay aviso. En el panel canónico selecciona símbolo/lista, vencimiento realmente emitido, entrada, SL y TP propios, presupuesto explícito (65/100/200 o tu valor dentro del DLL), límite de hasta3 contratos y costes reales. Cero contratos calculados no se fuerza a uno. DLL200 es el valor inicial editable; las ganancias no amplían el DLL restante. No copies valores de NQ a MNQ ni de ES a MES.
3. Declara comisión RT y slippage_ticks de cada instrumento. Para equivalencia NQ→MNQ o ES→MES, completa además los costes propios del micro; no se heredan del grande. Todo son cálculos de tus datos: no modifica tamaño, SL o TP en Quantower/Tradesea.
4. Lunes21: equipo conectado a corriente, Windows y Quantower abiertos de08:15 a15:10 México, Lucid Connected y los cuatro gráficos con indicador y espacio guardados. En corriente ya se observó suspensión/hibernación «Nunca»; en batería estaban en30min/3h. No cerrar sesión ni suspender. Chrome/panel sirven para ver datos, no son necesarios para grabar. Deja Codex disponible para la comprobación existente08:20 (ACTIVE, cuatro contratos); no se crearon avisos nuevos.
5. El calendario del21 está validado: sesión08:30–15:00, revisión desde15:01; Postcierre está Ready para15:05 y también al iniciar sesión. Mantén Windows/puente hasta15:10 o fin del informe. Fase5 valida los cuatro por separado, sin huecos >60 s. No reiniciar durante la ventana protegida.

Comprobación manual de ticks, solo GET:

```powershell
$lecturaA = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
Start-Sleep -Seconds 6
$lecturaB = Invoke-RestMethod 'http://127.0.0.1:8765/estado' -Headers @{Accept='application/json'}
$ahoraNQA = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
foreach ($simboloNQA in 'NQ','MNQ','ES','MES') {
  $tickA = $lecturaA.feed.$simboloNQA.ultimo_tick_ms
  $tickB = $lecturaB.feed.$simboloNQA.ultimo_tick_ms
  [pscustomobject]@{Simbolo=$simboloNQA; Avanza=($null -ne $tickA -and $null -ne $tickB -and $tickB -gt $tickA); Edad_ms=$(if($null -ne $tickB){$ahoraNQA-$tickB}else{$null}); Latencia_ms=$lecturaB.feed.$simboloNQA.latencia_ms}
}
```

La recepción de los cuatro tras abrir Quantower está comprobada y el usuario confirmó que no pulsó Run; todavía no acredita una sesión completa futura.

## 6. Comprobar tu SL en Supabase, solo lectura

Tras cambiar tú el SL y guardar el perfil normalmente:

```powershell
Set-Location 'C:\Users\MIKE\NQ-Academy'
node scripts/verificar-sl.mjs
```

Introduce el código de perfil únicamente en el campo oculto de esa terminal, nunca en argumentos, repo o chat. El script hace una sola llamada `load_progress`, sin guardar ni modificar Supabase; imprime símbolo, lista, SL en puntos y el sello de cambio declarado. No inventa hora de recepción del servidor. Esa lectura no demuestra por sí sola cuántas llamadas de guardado se hicieron: la prueba del guardado real sigue pendiente de tu aviso. Tampoco confirma un SL de una orden de la plataforma; verifica la configuración de tu lista.

## 7. Pausa de las21:11: hechos y límites

Último evento21:11:31.292; primer evento posterior encontrado21:48:44.956. El puente mantuvo PID2176/inicio15:22:49 y los registros no indican un reinicio en ese intervalo. A21:34 no había proceso de Quantower/TradingPlatform; el Starter.exe actual PID27744 empezó21:45:54. El usuario reabrió y confirmó que no pulsó Run; después hubo ticks recientes/crecientes en los cuatro.

Aplicación/Sistema21:00–21:25: TCP4231 a21:01:32 (agotamiento de puertos efímeros), DCOM10010 de GameBar a21:11:28, y VSS/instantáneas a21:12–21:16. No hay evento de suspensión, cierre de sesión o crash de aplicación en los canales consultados. La consulta posterior mostraba20 conexiones TIME_WAIT y un rango dinámico TCP de16384 puertos: no demuestra agotamiento actual. Estos eventos no prueban una relación causal con el corte. El historial de Task Scheduler está deshabilitado y no se activó.

La indisponibilidad del origen/emisor es compatible con la ausencia posterior de Quantower y su recuperación al abrirlo; **el motivo inicial de la pausa/cierre queda sin causa concluyente**. No se atribuye a Windows, al puente ni a una acción del usuario sin evidencia.

Fase6 sigue esperando día completo, contraste manual y SÍ; Fase8 tres días completos y30 cierres únicos con neto conocido. Databento solo cotiza22-dic15:10 hasta AUTORIZO importe reciente. Ninguna orden, compra, descarga con cargo, dato de CME, clave ni URL del cuaderno se publica con esta guía.
