# ATAS X: qué se usa, qué no y por qué

Revisado el 26 de diciembre de 2026 sobre ATAS X 8.0.16.707, plan Ultra, conexión Rithmic. Catálogo leído de la propia aplicación: 305 indicadores y 27 módulos.

**Regla fija:** nada de esto envía, cambia ni cancela órdenes. Cada orden la revisa y confirma la persona, con el modo de un clic apagado.

## Indicador por setup

| Setup de la página | Pregunta | En ATAS |
|---|---|---|
| Absorción en un nivel | ¿Alguien aguanta los golpes? | Absorption, clusters de 1 minuto |
| Stop run y reclaim | ¿Carrera de stops y vuelta? | NQA · Stop Runs, Speed of Tape |
| Ruptura y retesteo | ¿Hubo volumen de verdad? | Relative Volume, Stacked Imbalance |
| Vuelta al VWAP o al valor | ¿Dónde está el valor? | VWAP/TWAP, Volume Profile & TPO |
| Rango de apertura | ¿Qué rango dejó la primera hora? | Initial Balance |

## Opciones y GEX

- **Options Chain** (Key Levels, GEX Profile, OI Profile, Expected Move): usa las opciones de la conexión propia. Comprobado: la conexión lista los vencimientos del NQ y entrega 836 opciones del más cercano. Con el mercado cerrado se vieron el Max Pain y el perfil; las cotizaciones en vivo faltan por comprobar.
- **Options X-Ray** (12 indicadores): opciones del SPX. Solo ES, MES, SPY y US 500. Comprobado el mapa de gamma en ES.
- Los niveles del ES no se copian al NQ.
- El GEX es un modelo de la cobertura de los creadores de mercado, no su libro real.

## Descartado

| Qué | Motivo |
|---|---|
| Unos 104 indicadores clásicos (RSI, MACD, medias…) | Se calculan con el mismo precio; no aportan un dato nuevo |
| MBO: icebergs, stops y barridas exactos | Complemento de pago desde el 7 de diciembre de 2026 |
| Liquidaciones, ratio largo/corto, interés abierto cripto | No aplican a los futuros del Nasdaq |
| Following Manager, panel de trading | Copian o envían órdenes |
| Replay | Desconecta los datos en vivo mientras está abierto |

## Piezas propias

En `bridge/atas/`: zonas y niveles automáticos (mismas horas y cierres que la extensión de Chrome), Delta Flow, rotación y COT High/Low, Stop Runs, microprice y el puente de lectura a la terminal. Se compilan con `bridge/atas/instalar.ps1`.

## Alarmas, panel y atajos

- **Alarmas:** en «NQA · Zonas», opción «Alarmas en niveles y sesiones». Actívala en un solo gráfico para no oírlas dos veces. Suenan en Asia, Londres y Nueva York (16:55 a 15:00, hora de México) y avisan 5 minutos antes de cada apertura; `Ctrl+M` las silencia. Reglas en `bridge/atas/Avisos.cs`; prueba en `scripts/atas-avisos-prueba.cs`.
- **Panel:** módulo `NqaPanel` (botón + de las pestañas, módulos personalizados). Las reglas y los días de precaución se escriben en sus ajustes y no salen del equipo.
- **Atajos:** ATAS trae teclas de una letra que envían órdenes (W compra y S vende a mercado; Espacio activa operar desde el gráfico). Bórralas en Menú → Configuración → Teclas de acceso rápido → Trading y Charting.

- **Orden preparada:** el panel calcula, para el nivel de abajo (largo) y el de arriba (corto), entrada, stop, objetivo, contratos y lo que se pierde o gana con costos. Solo NQ y MNQ, solo con precio en vivo. Valores de partida: stop 20 puntos, objetivo 2R, 100 USD por operación, 3 contratos como máximo y 200 USD al día; se cambian en los ajustes del panel. La pérdida del día se escribe a mano en «Lo que ya perdí hoy». No envía nada: la persona la copia. Cálculo en `bridge/atas/Orden.cs`.

## Límites conocidos

- El puente necesita el contrato con vencimiento explícito (hoy MNQH7, NQH7, ESH7, MESH7): hay que cambiarlo en el cambio de contrato de marzo.
- Un solo programa por acceso de Rithmic: ATAS, Quantower o R|Trader Pro.
- En un equipo con 6 GB de memoria conviene un perfil ligero por tarea.

Fuentes: [Options Chain vs Options X-Ray](https://help.atas.net/en/articles/17662471-options-chain-vs-options-x-ray-which-to-use), [Options GEX Profile](https://help.atas.net/en/articles/17336227-options-gex-profile), [indicadores de opciones](https://help.atas.net/en/articles/17336216-how-to-use-option-analytics-indicators-in-atas), [MBO](https://help.atas.net/en/articles/17219190-mbo-indicators-icebergs-stops-sweeps).
