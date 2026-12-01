# Terminal NQ Order Flow

Guía de estudio de futuros del Nasdaq: subasta, order flow, GEX y vanna, con exámenes que se generan en cada intento y calculadora de TP/SL.

- `src/` contenido y motor. `node scripts/build.mjs` arma `index.html`.
- `scripts/update.mjs` trae videos/directos de Forex Trading con YouTube Data API v3, conserva los demás RSS educativos, recibe alertas de un bot propio de Telegram y obtiene titulares macro de la Reserva Federal. Mantiene los datos diarios NQ/QQQ y el calendario económico existentes.
- [Configuración, secretos, límites y evaluación de licencias](docs/DATA_SOURCES.md): pasos que debe hacer el propietario en el navegador. Finnhub, Alpha Vantage y las cadenas CBOE no se automatizan para esta publicación gratuita.
- `node --test scripts/update.test.mjs` verifica las integraciones sin red ni credenciales. Actions actualiza solo los datos (la página los lee al cargar; tras cambiar `src/` hay que ejecutar el build y subir `index.html`), con ejecuciones adicionales los fines de semana para la cola de Telegram.

Material educativo. No es asesoría de inversión.
