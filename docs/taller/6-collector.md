# Ejercicio 6: Collector

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. Un solo punto de salida

<img src="../img/collector-1.svg" alt="Dibujo: Un solo punto de salida" width="560">

La app ya produce las tres señales, pero todo cae en la consola.

Ahora las mandará al **Collector**, y él decide a dónde van.

> Jaeger y Prometheus son el objetivo final. En este ejercicio el Collector solo imprime lo que recibe.

## 2. Entrada: receivers

<img src="../img/collector-2.svg" alt="Dibujo: Entrada: receivers" width="560">

Abre `otel-collector-config.yml`. Hoy está vacío, y así el Collector ni arranca.

Primera pieza: la **puerta de entrada** OTLP.

**collector/initial/otel-collector-config.yml**

```diff
+receivers:
+  otlp:
+    protocols:
+      grpc:
+        endpoint: 0.0.0.0:4317
+      http:
+        endpoint: 0.0.0.0:4318
```

**Con el archivo inicial vacío**

```text
Error: empty configuration file
```

## 3. Medio: processors

<img src="../img/collector-3.svg" alt="Dibujo: Medio: processors" width="560">

**batch** agrupa para enviar menos veces. **attributes** pega una etiqueta a cada dato.

**otel-collector-config.yml**

```diff
+processors:
+  batch:
+  attributes/example:
+    actions:
+      - key: example_field
+        action: insert
+        value: Hello from the OpenTelemetry Collector
```

## 4. Salida: exporters

<img src="../img/collector-4.svg" alt="Dibujo: Salida: exporters" width="560">

**debug** imprime todo en el log del Collector. Es la mejor forma de comprobar que llega algo.

**otel-collector-config.yml**

```diff
+exporters:
+  debug:
+    verbosity: detailed
```

## 5. Conecta: pipelines

<img src="../img/collector-5.svg" alt="Dibujo: Conecta: pipelines" width="560">

Lo anterior solo son piezas en la mesa. **service.pipelines** las une, una fila por señal.

Si olvidas nombrar una pieza aquí, no hace nada.

**otel-collector-config.yml**

```diff
+service:
+  pipelines:
+    traces:
+      receivers: [otlp]
+      processors: [batch]
+      exporters: [debug]
+    metrics:
+      receivers: [otlp]
+      processors: [batch]
+      exporters: [debug]
+    logs:
+      receivers: [otlp]
+      processors: [batch, attributes/example]
+      exporters: [debug]
```

## 6. Cambia los exporters de la app

<img src="../img/collector-6.svg" alt="Dibujo: Cambia los exporters de la app" width="560">

Tres archivos, el mismo cambio: de **Console** a **OTLP**. Todo lo demás queda igual.

insecure=True significa sin TLS: bien en local, no en producción.

**src/trace_utils.py, metric_utils.py y logging_utils.py**

```diff
# trace_utils.py
+from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
-    exporter = ConsoleSpanExporter()
+    exporter = OTLPSpanExporter(insecure=True)

# metric_utils.py
+from opentelemetry.exporter.otlp.proto.grpc.metric_exporter import OTLPMetricExporter
-    exporter = ConsoleMetricExporter()
+    exporter = OTLPMetricExporter(insecure=True)

# logging_utils.py
+from opentelemetry.exporter.otlp.proto.grpc._log_exporter import OTLPLogExporter
-logger_provider.add_log_record_processor(SimpleLogRecordProcessor(exporter=ConsoleLogExporter()))
+logger_provider.add_log_record_processor(SimpleLogRecordProcessor(exporter=OTLPLogExporter(insecure=True)))
```

## 7. Pruébalo

<img src="../img/collector-7.svg" alt="Dibujo: Pruébalo" width="560">

La consola de la app queda callada y habla el Collector.

Busca **example_field**: esa etiqueta no está en tu código, la puso él.

> Si el puerto 6000 o 4317 está ocupado, apaga los ejercicios anteriores.

**Terminal**

```diff
cd $EXERCISES/collector/initial
docker compose up -d
cd src && python app.py

# en otra terminal
curl localhost:5000/ ; curl localhost:5000/users
+cd $EXERCISES/collector/initial
+docker compose logs otelcol | grep -B 8 example_field
```

**Debes ver algo así**

```text
Body: Str(Found user id: 607, name: Holly James, …)
Attributes:
   -> code.function: Str(get_user)
   -> example_field: Str(Hello from the OpenTelemetry Collector)
Trace ID:
Span ID:
```

## 8. Faltan dos spans: arréglalo

<img src="../img/collector-8.svg" alt="Dibujo: Faltan dos spans: arréglalo" width="560">

El código del curso trae los decoradores **al revés**, también en la solución. Solo llega do_stuff; index y users se pierden.

Además, inject llena headers pero nadie los envía.

**collector/initial/src/app.py**

```diff
-@tracer.start_as_current_span("users")
 @app.route("/users", methods=["GET"])
+@tracer.start_as_current_span("users")
 def get_user():

 def do_stuff():
-    response = requests.get(url)
+    response = requests.get(url, headers=headers)

-@tracer.start_as_current_span("index")
 @app.route("/")
+@tracer.start_as_current_span("index")
 def index():
```

**Salida del Collector ya corregido**

```text
Name: do_stuff   Trace ID: 1743b937…   Parent ID: 58a04223411045ba
Name: index      Trace ID: 1743b937…   ID:        58a04223411045ba
Name: users      Trace ID: 37522962…
```

## 9. Lo que ya sabes hacer

<img src="../img/collector-9.svg" alt="Dibujo: Lo que ya sabes hacer" width="560">

El patrón se repite siempre: **provider, procesador, exporter**.

Y el Collector separa tu código de las herramientas: mañana cambias Jaeger por otra sin tocar la app.

**Limpieza**

```bash
cd $EXERCISES/collector/initial
docker compose down
```

---

[Anterior](5-logs.md) · [Índice](../README.md) · [Siguiente](7-cotizador.md)
