# Ejercicio 4: Métricas

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. Tres formas de medir

<img src="../img/metricas-1.svg" alt="Dibujo: Tres formas de medir" width="560">

**Contador**: solo sube. **Gauge**: sube y baja. **Histograma**: reparte en cajones.

Escoge por la pregunta que quieres responder.

## 2. Prepara el terreno

<img src="../img/metricas-2.svg" alt="Dibujo: Prepara el terreno" width="560">

Copia el Resource del ejercicio anterior: sirve igual.

Fuera de Codespaces instala dos paquetes que **faltan en requirements.txt**.

> Si sale «port is already allocated» en 6000, apaga el echo del ejercicio 3 con docker compose down.

**Terminal 1**

```diff
cd $EXERCISES/manual-instrumentation-metrics/initial
docker compose up -d
cd src
+cp ../../../manual-instrumentation-traces/initial/src/resource_utils.py .

# solo si NO usas Codespaces
+pip install psutil opentelemetry-exporter-prometheus==0.47b0
```

## 3. Arma la tubería

<img src="../img/metricas-3.svg" alt="Dibujo: Arma la tubería" width="560">

Es la misma idea que en trazas. Cambia la pieza del medio: un **reader** que lee cada 5 segundos.

**src/metric_utils.py**

```python
from opentelemetry import metrics
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import (
    ConsoleMetricExporter,
    PeriodicExportingMetricReader,
)
from resource_utils import create_resource

def create_meter(name: str, version: str) -> metrics.Meter:
    console_reader = PeriodicExportingMetricReader(
        ConsoleMetricExporter(), export_interval_millis=5000
    )
    provider = MeterProvider(
        metric_readers=[console_reader],
        resource=create_resource(name, version),
    )
    metrics.set_meter_provider(provider)
    return metrics.get_meter(name, version)

def create_request_instruments(meter: metrics.Meter) -> dict:
    return {
        "traffic_volume": meter.create_counter(
            name="traffic_volume",
            unit="request",
            description="total volume of requests to an endpoint",
        ),
        "request_latency": meter.create_histogram(
            name="http.server.request.duration",
            unit="s",
            description="latency for a request to be served",
        ),
    }
```

## 4. Mide cada petición

<img src="../img/metricas-4.svg" alt="Dibujo: Mide cada petición" width="560">

Antes de responder: **+1** y arranca el cronómetro. Después: **anota el tiempo**.

Pon debug en False: con True Flask arranca dos procesos y chocarán por un puerto más adelante.

**src/app.py**

```diff
-from flask import Flask, make_response
+from flask import Flask, Response, make_response, request
+from metric_utils import create_meter, create_request_instruments

+@app.before_request
+def before_request():
+    workload_instruments["traffic_volume"].add(
+        1, attributes={"http.route": request.path}
+    )
+    request.environ["request_start"] = time.time_ns()

+@app.after_request
+def after_request(response: Response) -> Response:
+    workload_instruments["request_latency"].record(
+        amount=(time.time_ns() - request.environ["request_start"]) / 1_000_000_000,
+        attributes={
+            "http.request.method": request.method,
+            "http.route": request.path,
+            "http.response.status_code": response.status_code,
+        },
+    )
+    return response

 if __name__ == "__main__":
+    meter = create_meter("app.py", "0.1")
+    workload_instruments = create_request_instruments(meter)
     db = ChaosClient(client=FakerClient())
-    app.run(host="0.0.0.0", debug=True)
+    app.run(host="0.0.0.0", debug=False)
```

## 5. Lee la salida

<img src="../img/metricas-5.svg" alt="Dibujo: Lee la salida" width="560">

Haz curl a `/` y a `/users`, y espera 5 segundos.

No hay una línea por petición: hay un **total por ruta**.

**Debes ver algo así**

```text
"name": "traffic_volume",
"unit": "request",
"data_points": [
  { "attributes": { "http.route": "/" },      "value": 1 },
  { "attributes": { "http.route": "/users" }, "value": 1 }
]
```

## 6. Abre una puerta a Prometheus

<img src="../img/metricas-6.svg" alt="Dibujo: Abre una puerta a Prometheus" width="560">

Antes tú **empujabas** a la consola. Prometheus **viene a buscar** los datos a tu puerto 8000.

**src/metric_utils.py**

```diff
+from opentelemetry.exporter.prometheus import PrometheusMetricReader
+from prometheus_client import start_http_server

 def create_meter(name: str, version: str) -> metrics.Meter:
+    start_http_server(port=8000, addr="localhost")
     console_reader = PeriodicExportingMetricReader(
         ConsoleMetricExporter(), export_interval_millis=5000
     )
     provider = MeterProvider(
-        metric_readers=[console_reader],
+        metric_readers=[console_reader, PrometheusMetricReader()],
```

**Debes ver algo así**

```text
$ curl -s localhost:8000/metrics | grep traffic
traffic_volume_request_total{http_route="/"} 1.0
traffic_volume_request_total{http_route="/users"} 1.0
```

## 7. Mide la máquina

<img src="../img/metricas-7.svg" alt="Dibujo: Mide la máquina" width="560">

CPU y memoria no tienen un momento para anotarlas. Das una **función** y OpenTelemetry la llama cuando va a leer.

> Ojo: aunque se llamen process.*, estas dos miden toda la máquina, no solo tu app.

**src/metric_utils.py**

```diff
+import psutil

+def create_resource_instruments(meter: metrics.Meter) -> dict:
+    return {
+        "cpu": meter.create_observable_gauge(
+            name="process.cpu.utilization",
+            callbacks=[lambda x: [metrics.Observation(psutil.cpu_percent(interval=1) / 100)]],
+            unit="1",
+        ),
+        "memory": meter.create_observable_up_down_counter(
+            name="process.memory.usage",
+            callbacks=[lambda x: [metrics.Observation(psutil.virtual_memory().used)]],
+            unit="By",
+        ),
+    }

 # y en app.py, importa la función y debajo de workload_instruments:
+    rc_instruments = create_resource_instruments(meter)
```

## 8. Filtra con Views

<img src="../img/metricas-8.svg" alt="Dibujo: Filtra con Views" width="560">

Una **View** cambia lo que sale sin tocar los instrumentos: renombra, descarta o cambia cajones.

En la solución, traffic_volume pasa a llamarse «test» y la CPU se descarta.

**src/metric_utils.py**

```diff
+from opentelemetry.metrics import Counter, Histogram, ObservableGauge
+from opentelemetry.sdk.metrics.view import (
+    DropAggregation, ExplicitBucketHistogramAggregation, View,
+)

+def create_views() -> list[View]:
+    return [
+        View(instrument_type=Counter, instrument_name="traffic_volume", name="test"),
+        View(instrument_type=ObservableGauge, instrument_name="process.cpu.utilization",
+             aggregation=DropAggregation()),
+        View(instrument_type=Histogram, instrument_name="*",
+             aggregation=ExplicitBucketHistogramAggregation((1, 21, 50, 100, 1000))),
+    ]

     provider = MeterProvider(
+        views=create_views(),
```

## 9. Una trampa en los cajones

<img src="../img/metricas-9.svg" alt="Dibujo: Una trampa en los cajones" width="560">

El tiempo se mide en **segundos**, pero los cortes 1, 21, 50… parecen milisegundos.

Una petición de 0,105 s y una de 0,0007 s caen juntas. El histograma no distingue nada.

**src/metric_utils.py**

```diff
-             aggregation=ExplicitBucketHistogramAggregation((1, 21, 50, 100, 1000))),
+             aggregation=ExplicitBucketHistogramAggregation((0.01, 0.1, 0.25, 0.5, 1))),
```

**Medido con la solución del curso**

```text
http_route="/"       sum 0.104973071
http_route="/users"  sum 0.000713026
le="1"  →  las dos en el mismo cajón
```

---

[Anterior](3-trazas.md) · [Índice](../README.md) · [Siguiente](5-logs.md)
