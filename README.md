# Cotizador de eventos con OpenTelemetry

Un front en React y dos APIs de Node. Eliges un evento y cuántas personas van, y toda la petición queda en **una sola traza**.

![Arquitectura: el front llama a api-cotizaciones, que llama a api-eventos; los tres envían telemetría al Collector](docs/img/diagrama-arquitectura.svg)

## Taller paso a paso

En [`docs/`](docs/README.md) está el taller completo con dibujos: los seis ejercicios del curso LFS148 y [este proyecto construido desde cero](docs/taller/7-cotizador.md).

## Cómo correrlo

1. `docker compose up -d`
2. `cd api-eventos && npm ci && npm run start:otel`
3. `cd api-cotizaciones && npm ci && npm run start:otel`
4. `cd front && npm ci && npm run dev`
5. Abre http://localhost:5173, cotiza, espera 5 segundos y mira http://localhost:16686

El evento Empresarial tarda 1,5 s a propósito. Métricas: http://localhost:8889/metrics

## Cómo se une la traza

El front crea un `trace_id` y lo envía en el header `traceparent`. Cada API lo reutiliza, y Jaeger agrupa los spans por ese número.

![El mismo trace_id pasa del front a las dos APIs y Jaeger los une](docs/img/diagrama-traza.svg)

Así se ve en Jaeger:

![Traza en Jaeger que empieza en front-react y pasa por las dos APIs](docs/img/cot-traza.png)
