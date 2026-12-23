# Cotizador de eventos con OpenTelemetry

React (5173) -> api-cotizaciones (3001) -> api-eventos (3002). Las tres envían datos al Collector (4318).

1. `docker compose up -d`
2. `cd api-eventos && npm ci && npm run start:otel`
3. `cd api-cotizaciones && npm ci && npm run start:otel`
4. `cd front && npm ci && npm run dev`
5. Abre http://localhost:5173, cotiza, espera 5 segundos y mira http://localhost:16686

El evento Empresarial tarda 1,5 s a propósito. Métricas: http://localhost:8889/metrics
