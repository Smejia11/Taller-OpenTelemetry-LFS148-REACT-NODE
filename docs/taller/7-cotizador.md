# Ejercicio 7: Node y React

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. El caso: cotizar un evento

<img src="../img/cotizador-1.svg" alt="Dibujo: El caso: cotizar un evento" width="560">

Eliges boda, cumpleaños o empresarial y cuántas personas van. El sistema te da el total.

Una petición cruza **tres programas**. Queremos verla completa.

## 2. Crea las carpetas

<img src="../img/cotizador-2.svg" alt="Dibujo: Crea las carpetas" width="560">

Cada pieza es un proyecto aparte, con su propio package.json.

El código terminado está en este repositorio, por si prefieres no escribirlo.

**Terminal**

```bash
mkdir cotizador && cd cotizador
mkdir -p api-eventos api-cotizaciones front/src collector

(cd api-eventos && npm init -y && npm i express@4)
(cd api-cotizaciones && npm init -y && npm i express@4)
(cd front && npm init -y && npm pkg set type=module && npm i react@19 react-dom@19 vite@8 @vitejs/plugin-react@6)
```

## 3. API de eventos

<img src="../img/cotizador-3.svg" alt="Dibujo: API de eventos" width="560">

Es el catálogo: recibe un tipo y responde el **precio por persona**.

No sabe nada de cotizaciones.

**api-eventos/index.js**

```js
const express = require('express');
const app = express();

const EVENTOS = {
  boda:       { nombre: 'Boda',        precioPersona: 120000 },
  cumpleanos: { nombre: 'Cumpleaños',  precioPersona: 60000 },
  empresa:    { nombre: 'Empresarial', precioPersona: 90000 },
};

app.get('/eventos/:tipo', async (req, res) => {
  const evento = EVENTOS[req.params.tipo];
  if (!evento) return res.status(404).json({ error: 'Evento no existe' });
  res.json(evento);
});

app.listen(3002, () => console.log('api-eventos en 3002'));
```

## 4. API de cotizaciones

<img src="../img/cotizador-4.svg" alt="Dibujo: API de cotizaciones" width="560">

Recibe el pedido, le pregunta el precio a eventos y calcula.

Desde 100 personas aplica **10 % de descuento**.

**api-cotizaciones/index.js**

```js
const express = require('express');
const app = express();
app.use(express.json());

const EVENTOS_URL = process.env.EVENTOS_URL || 'http://localhost:3002';

app.post('/api/cotizaciones', async (req, res) => {
  const { tipo, personas } = req.body;

  const r = await fetch(`${EVENTOS_URL}/eventos/${encodeURIComponent(tipo)}`);
  if (!r.ok) return res.status(r.status).json(await r.json());
  const evento = await r.json();

  const total = calcularTotal(evento, personas);
  res.json({ evento: evento.nombre, personas, total });
});

function calcularTotal(evento, personas) {
  const subtotal = evento.precioPersona * personas;
  return personas >= 100 ? subtotal * 0.9 : subtotal; // 10 % de descuento
}

app.listen(3001, () => console.log('api-cotizaciones en 3001'));
```

## 5. Front en React

<img src="../img/cotizador-5.svg" alt="Dibujo: Front en React" width="560">

Un formulario y un fetch. Crea estos cuatro archivos.

El **proxy** de Vite manda todo lo que empiece por /api al puerto 3001, así evitas problemas de CORS.

> Son cuatro archivos: las líneas ===== indican dónde empieza cada uno y no se copian.

**front/**

```jsx
// ===== front/index.html
<!doctype html>
<html lang="es">
  <head><meta charset="utf-8" /><title>Cotizador de eventos</title></head>
  <body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body>
</html>

// ===== front/vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3001' } },
});

// ===== front/src/main.jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// ===== front/src/App.jsx
import { useState } from 'react';

export default function App() {
  const [tipo, setTipo] = useState('boda');
  const [personas, setPersonas] = useState(100);
  const [resultado, setResultado] = useState(null);

  async function cotizar(e) {
    e.preventDefault();
    const r = await fetch('/api/cotizaciones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo, personas }),
    });
    setResultado(await r.json());
  }

  return (
    <form onSubmit={cotizar} style={{ fontFamily: 'sans-serif', display: 'grid', gap: 12, maxWidth: 320, margin: '40px auto' }}>
      <h1>Cotizador de eventos</h1>
      <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
        <option value="boda">Boda</option>
        <option value="cumpleanos">Cumpleaños</option>
        <option value="empresa">Empresarial</option>
      </select>
      <input type="number" min="1" value={personas} onChange={(e) => setPersonas(Number(e.target.value))} />
      <button>Cotizar</button>
      {resultado?.total && <h2>Total: ${resultado.total.toLocaleString('es-CO')}</h2>}
      {resultado?.error && <p>{resultado.error}</p>}
    </form>
  );
}
```

## 6. Pruébalo sin ojos

<img src="../img/cot-ui.png" alt="Cotizador de eventos con total de 10.800.000" width="560">

Tres terminales, una por programa. Abre el puerto **5173** y cotiza.

Funciona. Pero si un día tarda, ¿cuál de los tres tiene la culpa?

> Captura real del ejemplo funcionando.

**Tres terminales, desde cotizador/**

```bash
cd api-eventos && node index.js

cd api-cotizaciones && node index.js

cd front && npx vite
```

## 7. Enciende Collector y Jaeger

<img src="../img/cotizador-7.svg" alt="Dibujo: Enciende Collector y Jaeger" width="560">

El mismo patrón del ejercicio 6, ahora con **dos salidas**: trazas a Jaeger y métricas para Prometheus.

Lo nuevo es `cors`: el navegador también va a enviar datos y necesita permiso.

> Antes apaga los ejercicios anteriores: usan los puertos 4317 y 16686.

**collector/config.yml y docker-compose.yml**

```yaml
# ===== collector/config.yml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
        cors:
          allowed_origins: ["http://localhost:5173"]

processors:
  batch:

exporters:
  otlp:
    endpoint: jaeger:4317
    tls:
      insecure: true
  prometheus:
    endpoint: 0.0.0.0:8889

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp]
    metrics:
      receivers: [otlp]
      processors: [batch]
      exporters: [prometheus]

# ===== docker-compose.yml
services:
  jaeger:
    image: jaegertracing/all-in-one:1.57
    ports:
      - 16686:16686

  otel-collector:
    image: otel/opentelemetry-collector-contrib:0.109.0
    command: ["--config=/etc/otel/config.yml"]
    volumes:
      - ./collector/config.yml:/etc/otel/config.yml
    ports:
      - 4317:4317
      - 4318:4318
      - 8889:8889
    depends_on:
      - jaeger

# ===== terminal
# docker compose up -d
```

## 8. Ojos para las dos APIs

<img src="../img/cotizador-8.svg" alt="Dibujo: Ojos para las dos APIs" width="560">

Igual que en el ejercicio 2: **no tocas index.js**, cambias cómo arranca.

Cada API lleva su propio .env. Solo cambia el nombre.

> En api-cotizaciones escribe OTEL_SERVICE_NAME=api-cotizaciones.

**Terminal, en cada API**

```bash
# detén las APIs con Ctrl+C
cd api-eventos   # luego repite en api-cotizaciones
npm i @opentelemetry/api@1.10 @opentelemetry/auto-instrumentations-node@0.85

cat > .env <<EOF
OTEL_SERVICE_NAME=api-eventos
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_METRICS_EXPORTER=otlp
OTEL_METRIC_EXPORT_INTERVAL=5000
OTEL_LOGS_EXPORTER=none
EOF

node --env-file=.env --require @opentelemetry/auto-instrumentations-node/register index.js
```

## 9. Que la traza nazca en el navegador

<img src="../img/cotizador-9.svg" alt="Dibujo: Que la traza nazca en el navegador" width="560">

Esto es el **inject** del ejercicio 3: abres un span, metes traceparent en los headers y haces el fetch.

Las APIs hacen el extract solas.

**front/src/telemetry.js**

```js
// cd front && npm i @opentelemetry/api@1.10 @opentelemetry/core@3.2 @opentelemetry/resources@3.2 @opentelemetry/sdk-trace@3.2 @opentelemetry/exporter-trace-otlp-http@0.303

import { context, propagation, trace, SpanStatusCode } from '@opentelemetry/api';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';

propagation.setGlobalPropagator(new W3CTraceContextPropagator());
trace.setGlobalTracerProvider(new TracerProvider({
  resource: resourceFromAttributes({ 'service.name': 'front-react' }),
  spanProcessors: [
    new BatchSpanProcessor({
      exporter: new OTLPTraceExporter({ url: 'http://localhost:4318/v1/traces' }),
    }),
  ],
}));

const tracer = trace.getTracer('front');

export async function fetchConTraza(nombre, url, opciones = {}) {
  const span = tracer.startSpan(nombre);
  const headers = { ...opciones.headers };
  propagation.inject(trace.setSpan(context.active(), span), headers);
  try {
    const r = await fetch(url, { ...opciones, headers });
    span.setAttribute('http.response.status_code', r.status);
    if (!r.ok) span.setStatus({ code: SpanStatusCode.ERROR });
    return r;
  } catch (e) {
    span.recordException(e);
    span.setStatus({ code: SpanStatusCode.ERROR });
    throw e;
  } finally {
    span.end();
  }
}
```

## 10. Usa el nuevo fetch

<img src="../img/cotizador-10.svg" alt="Dibujo: Usa el nuevo fetch" width="560">

En App.jsx cambian dos líneas. Cotiza de nuevo y espera **5 segundos**: los spans salen en lotes.

**front/src/App.jsx**

```diff
 import { useState } from 'react';
+import { fetchConTraza } from './telemetry.js';
 
 
 // ...
 
     e.preventDefault();
-    const r = await fetch('/api/cotizaciones', {
+    const r = await fetchConTraza('cotizar', '/api/cotizaciones', {
       method: 'POST',
```

## 11. Agrega lo que importa del negocio

<img src="../img/cotizador-11.svg" alt="Dibujo: Agrega lo que importa del negocio" width="560">

Un **span** con los datos de la cotización y un **contador** por tipo de evento.

No guardes nombres ni correos de clientes en los atributos.

**api-cotizaciones/index.js**

```diff
 const express = require('express');
+const { trace, metrics } = require('@opentelemetry/api');
+
+const tracer = trace.getTracer('cotizaciones');
+const contador = metrics.getMeter('cotizaciones').createCounter('cotizaciones_creadas');
+
 const app = express();
 app.use(express.json());
 
 // ...
 
   const evento = await r.json();
 
-  const total = calcularTotal(evento, personas);
+  const total = tracer.startActiveSpan('calcular-total', (span) => {
+    const valor = calcularTotal(evento, personas);
+    span.setAttributes({ 'evento.tipo': tipo, 'evento.personas': personas, 'cotizacion.total': valor });
+    span.end();
+    return valor;
+  });
+  contador.add(1, { tipo });
   res.json({ evento: evento.nombre, personas, total });
 });
```

**curl -s localhost:8889/metrics | grep cotizaciones_creadas**

```text
cotizaciones_creadas_total{job="api-cotizaciones",tipo="boda"} 2
cotizaciones_creadas_total{job="api-cotizaciones",tipo="empresa"} 1
```

## 12. Mira la petición completa

<img src="../img/cot-traza.png" alt="Traza en Jaeger que empieza en front-react y pasa por las dos APIs" width="560">

Jaeger, puerto 16686, servicio **front-react**. Del clic al precio, todo en una sola traza.

Verás también spans `middleware`: son los pasos internos de Express.

> Captura real del ejemplo.

## 13. Encuentra al culpable

<img src="../img/cot-lenta.png" alt="Traza lenta de 1,5 segundos en Jaeger" width="560">

Haz lento el evento empresarial, reinicia api-eventos y cotiza **Empresarial**.

Los tres tardan 1,5 s, pero la barra más profunda delata a api-eventos. Los demás solo esperan.

**api-eventos/index.js**

```diff
   const evento = EVENTOS[req.params.tipo];
+  if (req.params.tipo === 'empresa') await new Promise((ok) => setTimeout(ok, 1500));
   if (!evento) return res.status(404).json({ error: 'Evento no existe' });
```

**Tiempos reales de una prueba**

```text
front-react       cotizar                 1513 ms
api-cotizaciones  POST /api/cotizaciones  1506 ms
api-eventos       GET /eventos/:tipo      1502 ms
api-cotizaciones  calcular-total          0,02 ms
```

## 14. El Collector como pod

<img src="../img/cotizador-14.svg" alt="Dibujo: El Collector como pod" width="560">

El config.yml pasa a un **ConfigMap**, el contenedor a un **Deployment**, y un **Service** le da nombre.

Aquí usa debug para que lo pruebes sin instalar Jaeger en el clúster.

**k8s/collector.yml**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: otel-collector
data:
  config.yml: |
    receivers:
      otlp:
        protocols:
          http:
            endpoint: 0.0.0.0:4318
    processors:
      batch:
    exporters:
      debug:
        verbosity: detailed
    service:
      pipelines:
        traces:
          receivers: [otlp]
          processors: [batch]
          exporters: [debug]
        metrics:
          receivers: [otlp]
          processors: [batch]
          exporters: [debug]
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: otel-collector
spec:
  replicas: 1
  selector:
    matchLabels: { app: otel-collector }
  template:
    metadata:
      labels: { app: otel-collector }
    spec:
      containers:
        - name: collector
          image: otel/opentelemetry-collector-contrib:0.109.0
          args: ["--config=/etc/otel/config.yml"]
          ports:
            - containerPort: 4318
          volumeMounts:
            - name: config
              mountPath: /etc/otel
      volumes:
        - name: config
          configMap:
            name: otel-collector
---
apiVersion: v1
kind: Service
metadata:
  name: otel-collector
spec:
  selector: { app: otel-collector }
  ports:
    - port: 4318
```

## 15. Las APIs como pods

<img src="../img/cotizador-15.svg" alt="Dibujo: Las APIs como pods" width="560">

Cambia una sola idea: **localhost** pasa a ser el nombre del Service.

api-eventos es igual con el puerto 3002 y sin EVENTOS_URL. Está en la carpeta k8s, junto con los demás manifiestos.

> Cambia TU_REGISTRO por tu registro de imágenes. Los manifiestos se validaron contra el esquema de Kubernetes, pero no se desplegaron en un clúster.

**k8s/api-cotizaciones.yml**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-cotizaciones
spec:
  replicas: 1
  selector:
    matchLabels: { app: api-cotizaciones }
  template:
    metadata:
      labels: { app: api-cotizaciones }
    spec:
      containers:
        - name: api
          image: TU_REGISTRO/api-cotizaciones:1.0
          command: ["node", "--require", "@opentelemetry/auto-instrumentations-node/register", "index.js"]
          ports:
            - containerPort: 3001
          env:
            - name: EVENTOS_URL
              value: http://api-eventos:3002
            - name: OTEL_SERVICE_NAME
              value: api-cotizaciones
            - name: OTEL_EXPORTER_OTLP_ENDPOINT
              value: http://otel-collector:4318
            - name: OTEL_LOGS_EXPORTER
              value: none
---
apiVersion: v1
kind: Service
metadata:
  name: api-cotizaciones
spec:
  selector: { app: api-cotizaciones }
  ports:
    - port: 3001
```

**Para desplegar y mirar**

```text
kubectl apply -f k8s/
kubectl port-forward svc/api-cotizaciones 3001
kubectl logs deploy/otel-collector -f
```

---

[Anterior](6-collector.md) · [Índice](../README.md)
