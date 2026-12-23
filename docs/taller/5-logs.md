# Ejercicio 5: Logs

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. No cambias tu forma de loguear

<img src="../img/logs-1.svg" alt="Dibujo: No cambias tu forma de loguear" width="560">

Sigues usando `logging` de Python. Solo le agregas un **handler** que copia cada mensaje a OpenTelemetry.

## 2. Crea la tubería

<img src="../img/logs-2.svg" alt="Dibujo: Crea la tubería" width="560">

Ya conoces el patrón: provider, processor, exporter.

Aquí el processor es **Simple**: entrega cada log al instante. En producción se usa Batch.

**src/logging_utils.py**

```python
from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
from opentelemetry.sdk._logs.export import ConsoleLogExporter, SimpleLogRecordProcessor
from opentelemetry.sdk.resources import Resource

logger_provider = LoggerProvider(
    resource=Resource.create({"service.name": "example-app"}),
)
logger_provider.add_log_record_processor(SimpleLogRecordProcessor(ConsoleLogExporter()))
handler = LoggingHandler(logger_provider=logger_provider)
```

## 3. Conéctalo y escribe logs

<img src="../img/logs-3.svg" alt="Dibujo: Conéctalo y escribe logs" width="560">

Agrega el handler al logger principal y deja mensajes **donde importa**.

La carpeta es manual-instrumentation-logs. Arranca echo y app como antes.

**src/app.py**

```diff
+import logging
+from logging_utils import handler

+logging.basicConfig(level=logging.INFO)
 app = Flask(__name__)
+logger = logging.getLogger()
+logger.addHandler(handler)

 def get_user():
     user, status = db.get_user(123)
+    logging.info(f"Found user {user!s} with status {status}")
     data = {}
     if user is not None:
         data = {"id": user.id, "name": user.name, "address": user.address}
+    else:
+        logging.warning(f"Could not find user with id {123}")
+    logging.debug(f"Collected data is {data}")

 def index():
     do_stuff()
+    logging.info("Info from the index function")
```

**Debes ver algo así**

```text
"body": "Info from the index function",
"severity_text": "INFO",
"attributes": {
    "code.function": "index",
    "code.lineno": 43
},
"trace_id": "0x00000000000000000000000000000000",
"resource": { "service.name": "example-app" }
```

## 4. Provoca el warning

<img src="../img/logs-4.svg" alt="Dibujo: Provoca el warning" width="560">

La app trae un modo caos: con **CHAOS=true**, 1 de cada 10 usuarios no aparece y algunas respuestas tardan 2 segundos.

**Terminal**

```bash
CHAOS=true python app.py

# en otra terminal
for i in $(seq 20); do curl -s -o /dev/null -w "%{http_code}\n" localhost:5000/users; done
```

## 5. ¿Por qué trace_id está en ceros?

<img src="../img/logs-5.svg" alt="Dibujo: ¿Por qué trace_id está en ceros?" width="560">

Porque aquí no hay spans. Si el log ocurre **dentro de un span**, OpenTelemetry pone el trace_id solo.

Eso une las señales: de un log saltas a su traza. Lo verás en el ejercicio 6.

---

[Anterior](4-metricas.md) · [Índice](../README.md) · [Siguiente](6-collector.md)
