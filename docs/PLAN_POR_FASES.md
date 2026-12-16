# Plan por fases del observatorio NQ Academy

Fecha: 2026-12-15. Cada fase se aplica solo cuando escribas **«Aplica la fase N»**. Ninguna fase compra datos, conecta cuentas ni envía órdenes. Si una fase tiene costo, lo decides tú antes de empezar.

## Fases

| Fase | Qué incluye | Quién | Costo | Cuándo aplicarla | Listo cuando |
|---|---|---|---|---|---|
| **0 · Hecha** | Retirar de GitHub Pages las velas de CME (Yahoo NQ=F/ES=F) | Claude | $0 | Ya publicada (`b6eee7e`) | `data/replay.json` da 404 en Pages ✅ |
| **1 · Prueba en vivo local** | Puente nuevo + complemento de Quantower con MNQ/NQ separados; comprobar contrato, % sin lado y velas | **Tú**, con el mercado abierto; yo reviso `/estado` | $0 | Una mañana de sesión, antes o después de operar, nunca durante tu operación | `/estado` muestra velas del contrato que elegiste y F10 deja de decir «no de CME» |
| **2 · Publicar el observatorio** | Tarjetas de F4 (demo), catálogo de 328, documentación, MNQ separado, flujo a resolución de tick | Claude | $0 | Después de la fase 1, si salió bien | Pages coincide byte a byte; pruebas en verde |
| **3 · Permisos por escrito** | Enviar las preguntas a Databento/CME (datos derivados) y a Lucid (profundidad y complemento) | **Tú** | $0 | En paralelo, cuando quieras | Respuestas guardadas en `docs/` |
| **4 · Calidad de datos de Databento** | Guardar `sequence`, `flags` e `instrument_id`; libro MBO desde el snapshot de las 00:00 UTC o marcado incompleto | Claude | Cotizar primero; compra solo con tu «AUTORIZO» y dentro del tope de 125 USD | Cuando vayas a comprar otro día de flujo | Prueba con huecos de secuencia y libro con snapshot |
| **5 · Contrato v2 en el puente** | El puente y el complemento envían v2 (hora de origen y de llegada, secuencia, motivos); footprint de F4/F10 con procedencia por columna | Claude (recompila el complemento) | $0 | Después de la fase 1 | Un evento sin hora queda `null`; cada columna dice si es real o estimada |
| **6 · Repetición evento a evento** | Reloj virtual con tus archivos privados: delta, CVD y libro sin mirar al futuro | Claude | $0 con lo ya comprado | Después de la fase 4 | Ningún cálculo usa un evento posterior al reloj |
| **7 · Profundidad en vivo** | Market Depth CME en Lucid → heatmap, imbalance multinivel, pulling/stacking | **Tú** compras ($13/mes); Claude activa | $13/mes | Solo si decides comprarlo | El DOM muestra 10 niveles; B13–B28 dejan de estar bloqueados |
| **8 · Opciones, COT y macro** | Cadena NDX/QQQ con licencia (GEX solo como escenario), importador del COT de la CFTC con hora de publicación | **Tú** eliges proveedor; Claude integra | Según proveedor | Cuando el resto esté estable | O* con fuente y derecho de uso; COT con su `availableAt` |
| **9 · Laboratorio estadístico** | Modelos (TimesFM, Kronos) fuera del sitio, con línea base, holdout cronológico y costos | Claude | $0 (local) | Al final | Informe con Brier/cobertura; si no gana a la línea base: «sin ventaja demostrada» |

## Cambios hechos hasta hoy

| Commit | Cambio | Dónde está aplicado |
|---|---|---|
| `7473e91` | Complemento de Quantower de solo lectura | Rama local · instalado en Quantower |
| `a9fad11` | Panel en vivo: niveles, footprint, noticias y riesgo | Rama local |
| `ea385d8` | Panel en vivo: perpetuo ajustado al precio de NQ | Rama local |
| `b6eee7e` | Velas de CME fuera de GitHub Pages | **Publicado** |
| `9c0ec11` | Observatorio: motor v2, catálogo de 328, tarjetas en F4, revisión crítica y documentos | Rama local `observatorio` |
| `82106dc` | Flujo de Databento a resolución de tick y minuto por `ts_event` | Rama local `observatorio` |
| `185bd7a` | MNQ y MES separados de NQ y ES; el complemento envía el contrato | Rama local · **recompilado e instalado en Quantower** |

Pruebas: 114 pasan, 0 fallan (`node --test scripts/update.test.mjs scripts/observatorio.test.mjs`).
