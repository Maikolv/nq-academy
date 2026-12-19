# Verificación reproducible y límites

Desde PowerShell, `cd C:\Users\MIKE\NQ-Academy`:

- `node scripts/build.mjs` y `node scripts/run-tests.mjs`: puerta completa de cada tanda.
- `node scripts/verificar-superficies.mjs --aislado`: abre Chrome/Edge headless con perfil temporal propio; servidor y CDP en puerto 0. Recorre las once vistas a 360/768/1920 y el panel como página normal. Nunca lee replay local ignorado/CME ni abre el puente en 8765/8766. WebSocket y telemetría del puente están simulados. Comprueba JS y desbordes; no acredita el panel instalado ni Supabase autenticado.
- `node scripts/verificar-superficies.mjs --real --salida C:\datos-locales\verificacion-superficies.json`: GET de la página pública y salud de puentes 8765/8766. No inicia ni reinicia ninguno, ni ejecuta la repetición. Un 8766 cerrado se registra como bloqueado por entorno.
- Opcional `node scripts/verificar-superficies.mjs --real --cdp http://127.0.0.1:PUERTO`: solo si el usuario ya abrió Chrome con depuración local y sus pestañas pública/local/panel. PUERTO es el puerto de depuración, nunca 8765/8766. Mide únicamente la vista y tamaño actuales, sin navegar ni cambiar el perfil. La etiqueta de perfil de la interfaz no prueba una llamada Supabase; esa comprobación sigue esperando el aviso tras editar SL.

La página pública continuará con la versión publicada hasta autorizar push. El puente vivo conserva módulos que cargó al arrancar; no se reinicia para probar esta tanda. Que el servidor responda no acredita la sesión completa ni las nuevas rutas en memoria. Las mediciones aisladas no se presentan como evidencia de las tres superficies reales.

Extensión real: cuando se comunique que las tandas y pruebas han terminado, abre `chrome://extensions`, busca NQ Academy y pulsa ↻ **una vez**, luego abre de nuevo el panel lateral. No pulses botones de Quantower. Confirma cuaderno, contrato elegido, reglas ✓/✗, BE por lista, estado sin datos por contrato y Sin cobertura. Autorizar red local del sitio, si Chrome lo solicita, es una acción del usuario fuera de mercado; no se simula.

Quantower: el usuario ya comprobó el indicador guardado en MNQ tras cerrar/abrir sin Run. Para los demás gráficos, uno por turno: elegir NQ → clic derecho en zona vacía del gráfico → Indicators → Add indicator → Custom / NqAcademy → NQA · Puente a la terminal (solo lectura) → puerto 8765, On tick → cerrar ajustes y guardar workspace. Repetir ES y MES cuando confirme cada paso. No usar START ALL ni la estrategia ajena. La estrategia puente y el indicador comparten turno; no hace falta pulsar Run. Tras guardar, el usuario puede cerrar y abrir Quantower fuera de mercado y comprobar el indicador en los cuatro gráficos; verificar `/estado` separadamente, sin inferir datos nuevos durante el cierre semanal.

Lunes 21: equipo enchufado, tapa abierta y sesión Windows iniciada; Quantower MNQ + indicador y conexión Lucid Connected desde 08:15 hasta 15:05 México o hasta terminar el informe. Chrome/Codex no son necesarios para grabar. No se anticipa la fase 5/6: esperar «revisa el lunes». No se compran datos ni se aplican umbrales.
