# NQ/MNQ · calendario 2027 verificado

Consulta: **19-dic-2026**. [Tabla oficial de CME](https://www.cmegroup.com/trading-hours) y [su servicio público, productos NQ 146 y MNQ 8668, año completo](https://www.cmegroup.com/services/trading-hours-by-product?id=146,8668&pageNumber=1&pageSize=2&fromEventDate=2027-01-01&toEventDate=2027-12-31). Ambos devuelven 365 fechas y los mismos eventos. Respuesta completa conservada únicamente en `C:\datos-locales\cme-calendario-2027-fuente.json`; no contiene cotizaciones.

| Fecha | Evento | Fin de negociación CT (Chicago) | Corte de captura NY |
|---|---|---|---|
| 18-ene | MLK | 12:00 (preopen/halt) | 13:00 |
| 15-feb | Presidents Day | 12:00 (preopen/halt) | 13:00 |
| 31-may | Memorial Day | 12:00 (preopen/halt) | 13:00 |
| 18-jun | Juneteenth | 12:00 (closed) | 13:00 |
| 5-jul | Independencia observada | 12:00 (preopen/halt) | 13:00 |
| 6-sep | Labor Day | 12:00 (preopen/halt) | 13:00 |
| 25-nov | Thanksgiving | 12:00 (preopen/halt) | 13:00 |
| 26-nov | Día posterior | 12:15 (closed) | 13:15 |
| 23-dic | Víspera observada | 16:00 (closed normal Globex) | **16:00 RTH**, sesión regular |

La captura es la ventana regular **09:30–16:00 Nueva York**, no toda la sesión Globex. Por eso un cierre Globex normal a 16:00 CT (17:00 NY) no amplía el corte RTH. Los eventos `preopen` de festivos marcan el paso a preapertura/suspensión de cruce, según la leyenda oficial; no son sesión continua hasta las 17:00 CT. Las etiquetas de trade date pueden ser del día siguiente, mientras `eventDate` es la fecha efectiva del corte.

Sin sesión diurna: 1-ene, 26-mar y 24-dic. El 31-dic está abierto y conserva el corte RTH normal. Se corrige la conjetura anterior de cierre anticipado el 23-dic. La conversión a México usa America/New_York y America/Mexico_City, incluyendo DST; no desplaza los archivos históricos 16/17-dic-2026. Revisión: corte RTH + 1 minuto.

CME puede modificar horarios. Esta es evidencia de la consulta indicada, no garantía de ausencia de cambios posteriores. Antes de operar un festivo, contrastar la tabla oficial. La prueba recorre los 261 laborables de 2027; fuera de la cobertura publicada no se acredita COMPLETA.
