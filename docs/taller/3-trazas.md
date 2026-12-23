# Ejercicio 3: Trazas

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. Arranca la app sin ojos

<img src="../img/trazas-1.svg" alt="Dibujo: Arranca la app sin ojos" width="560">

Dos rutas. `/` llama a un servicio echo; `/users` devuelve una persona inventada.

Responde bien, pero no sabes nada de lo que pasó adentro.

**Terminal 1**

```bash
cd $EXERCISES/manual-instrumentation-traces/initial
docker compose up -d
cd src
python app.py
```

**Terminal 2**

```text
$ curl localhost:5000/
Hello, World! It's currently Wed, 23 Dec 2026 19:54:24
```

## 2. Ponle nombre a la app

<img src="../img/trazas-2.svg" alt="Dibujo: Ponle nombre a la app" width="560">

El **Resource** es la cédula: dice qué servicio envía los datos.

Crea este archivo nuevo dentro de `src`. Es la versión corta del que trae la solución.

**src/resource_utils.py**

```python
import socket
from opentelemetry.sdk.resources import Resource
from opentelemetry.semconv.resource import ResourceAttributes

def create_resource(name: str, version: str) -> Resource:
    return Resource.create({
        ResourceAttributes.SERVICE_NAME: name,
        ResourceAttributes.SERVICE_VERSION: version,
        ResourceAttributes.HOST_NAME: socket.gethostname(),
    })
```

## 3. Arma la tubería

<img src="../img/trazas-3.svg" alt="Dibujo: Arma la tubería" width="560">

Tres piezas en fila: el **provider** crea, el **processor** agrupa y el **exporter** entrega.

Por ahora la entrega es a la consola.

**src/trace_utils.py**

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter
from resource_utils import create_resource

def create_tracing_pipeline() -> BatchSpanProcessor:
    return BatchSpanProcessor(ConsoleSpanExporter())

def create_tracer(name: str, version: str) -> trace.Tracer:
    provider = TracerProvider(resource=create_resource(name, version))
    provider.add_span_processor(create_tracing_pipeline())
    trace.set_tracer_provider(provider)
    return trace.get_tracer(name, version)
```

## 4. Crea tus primeros spans

<img src="../img/trazas-4.svg" alt="Dibujo: Crea tus primeros spans" width="560">

Un decorador por función. Cuidado con el orden: **@app.route va arriba**, @tracer debajo.

Al revés, Flask guarda la función sin span y no ves nada.

**src/app.py**

```diff
+from trace_utils import create_tracer

 app = Flask(__name__)
+tracer = create_tracer("app.py", "0.1")

 @app.route("/users", methods=["GET"])
+@tracer.start_as_current_span("users")
 def get_user():
     ...

+@tracer.start_as_current_span("do_stuff")
 def do_stuff():
     ...

 @app.route("/")
+@tracer.start_as_current_span("index")
 def index():
     ...
```

**Debes ver algo así**

```text
"name": "do_stuff",
  "trace_id":  "0x0d0c51e3f68f96572a3a54506d13e548",
  "span_id":   "0x697126d138296ca0",
  "parent_id": "0x70d2dbd9b60372d8"

"name": "index",
  "trace_id":  "0x0d0c51e3f68f96572a3a54506d13e548",
  "span_id":   "0x70d2dbd9b60372d8",
  "parent_id": null
```

## 5. Lee el parentesco

<img src="../img/trazas-5.svg" alt="Dibujo: Lee el parentesco" width="560">

Mismo **trace_id**: es la misma petición.

El parent_id de do_stuff es el span_id de index: index es el padre.

## 6. Agrega detalles

<img src="../img/trazas-6.svg" alt="Dibujo: Agrega detalles" width="560">

Los **atributos** son etiquetas para buscar después.

Usamos los nombres estándar (semantic conventions) para que toda herramienta los entienda.

**src/app.py**

```diff
-from flask import Flask, make_response
+from flask import Flask, make_response, request
+from opentelemetry.semconv.trace import SpanAttributes
+from opentelemetry.trace import get_current_span

 def index():
+    span = get_current_span()
+    span.set_attributes({
+        SpanAttributes.HTTP_REQUEST_METHOD: request.method,
+        SpanAttributes.URL_PATH: request.path,
+        SpanAttributes.HTTP_RESPONSE_STATUS_CODE: 200,
+    })
     do_stuff()
```

**Debes ver algo así**

```text
"attributes": {
    "http.request.method": "GET",
    "url.path": "/",
    "http.response.status_code": 200
}
```

## 7. Pasa el testigo: inject

<img src="../img/trazas-7.svg" alt="Dibujo: Pasa el testigo: inject" width="560">

Al llamar a otro servicio, le mandas tu trace_id en el encabezado **traceparent**.

Es como el testigo en una carrera de relevos.

**src/app.py**

```diff
+import json
+from opentelemetry.propagate import inject

 def do_stuff():
+    headers = {}
+    inject(headers)
     time.sleep(0.1)
     url = "http://localhost:6000/"
-    response = requests.get(url)
+    response = requests.get(url, headers=headers)
+    print(json.dumps(response.json()["request"]["headers"], indent=2))
     return response
```

**Debes ver algo así**

```text
"traceparent": "00-0d0c51e3f68f96572a3a54506d13e548-697126d138296ca0-01"
```

## 8. Recibe el testigo: extract

<img src="../img/trazas-8.svg" alt="Dibujo: Recibe el testigo: extract" width="560">

Ahora al revés: si te llaman con un traceparent, **continúas esa traza** en vez de empezar otra.

El attach lo activa al entrar; el detach lo limpia al salir.

**src/app.py**

```diff
-from opentelemetry.propagate import inject
+from opentelemetry import context
+from opentelemetry.propagate import extract, inject

+@app.before_request
+def attach_context_with_trace_header():
+    ctx = extract(request.headers)
+    request.environ["previous_ctx_token"] = context.attach(ctx)

+@app.teardown_request
+def restore_context_on_teardown(err):
+    token = request.environ.get("previous_ctx_token", None)
+    if token:
+        context.detach(token)
```

**Prueba: el trace_id es el que tú mandaste**

```text
$ curl localhost:5000/ -H "traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01"

"name": "index",
  "trace_id":  "0x0af7651916cd43dd8448eb211c80319c",
  "parent_id": "0xb7ad6b7169203331"
```

---

[Anterior](2-auto.md) · [Índice](../README.md) · [Siguiente](4-metricas.md)
