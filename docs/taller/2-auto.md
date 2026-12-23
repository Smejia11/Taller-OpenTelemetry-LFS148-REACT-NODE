# Ejercicio 2: Automático

**En el código, las líneas con `+` son nuevas y las líneas con `-` se borran.**

## 1. La idea: envolver la app

<img src="../img/auto-1.svg" alt="Dibujo: La idea: envolver la app" width="560">

No cambias el código. Cambias **cómo la arrancas**.

Un agente se pega a Flask o Spring y crea los spans por ti.

## 2. Enciende Jaeger

<img src="../img/auto-2.svg" alt="Dibujo: Enciende Jaeger" width="560">

Necesitamos dónde ver las trazas. Aquí Jaeger recibe directo, **sin Collector**.

**Terminal 1**

```bash
docker run -d --name jaeger \
  -p 16686:16686 -p 4317:4317 \
  jaegertracing/all-in-one:1.57
```

## 3. Arranca el backend Java

<img src="../img/auto-3.svg" alt="Dibujo: Arranca el backend Java" width="560">

El agente es un archivo `.jar`. Se engancha con **-javaagent**.

Usa una base en memoria, así que no necesitas PostgreSQL.

> Este bloque no se probó al preparar el taller.

**Terminal 2**

```diff
cd $EXERCISES/automatic-instrumentation/initial/todobackend-springboot
mvn clean package -DskipTests
+curl -LO https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/download/v2.8.0/opentelemetry-javaagent.jar

export OTEL_SERVICE_NAME=todobackend
export OTEL_TRACES_EXPORTER=otlp
export OTEL_METRICS_EXPORTER=none OTEL_LOGS_EXPORTER=none
export OTEL_EXPORTER_OTLP_PROTOCOL=grpc
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317

+java -javaagent:./opentelemetry-javaagent.jar \
   -jar target/todobackend-0.0.1-SNAPSHOT.jar
```

## 4. Arranca Flask

<img src="../img/auto-4.svg" alt="Dibujo: Arranca Flask" width="560">

Mismo truco en Python: pones **opentelemetry-instrument** delante del comando.

**Terminal 3**

```diff
cd $EXERCISES/automatic-instrumentation/initial/todoui-flask

export OTEL_SERVICE_NAME=todoui-flask
export OTEL_TRACES_EXPORTER=otlp
export OTEL_METRICS_EXPORTER=none OTEL_LOGS_EXPORTER=none
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317

+opentelemetry-instrument python app.py
```

## 5. Crea una tarea

<img src="../img/ui.png" alt="Pantalla de la lista de tareas en Flask" width="560">

Abre el puerto **5000**, escribe una tarea y pulsa Submit.

Eso cruza los dos servicios.

> Captura real de la app Flask del curso.

**O desde la terminal**

```bash
curl localhost:5000/add -d todo=comprar-pan
```

## 6. Lee la cascada

<img src="../img/auto-6.svg" alt="Dibujo: Lee la cascada" width="560">

Barra larga: tardó más. Barra adentro: la llamó la de arriba.

**Sin escribir código** ya sabes que Flask llamó al backend.

## 7. Agrega tu propio span

<img src="../img/auto-7.svg" alt="Dibujo: Agrega tu propio span" width="560">

Lo automático no conoce tu negocio. Un span manual sí: guarda **qué tarea** se creó.

Guarda, detén Flask con Ctrl+C y arráncalo igual que antes.

**todoui-flask/app.py**

```diff
+from opentelemetry import trace
+
+tracer = trace.get_tracer("todo.tracer")

 @app.route('/add', methods=['POST'])
 def add():

     if request.method == 'POST':
+        with tracer.start_as_current_span("add") as span:
             new_todo = request.form['todo']
+            span.set_attribute("todo.value", new_todo)
             logging.info("POST  %s/todos/%s",app.config['BACKEND_URL'],new_todo)
             response = requests.post(app.config['BACKEND_URL']+new_todo)
     return redirect(url_for('index'))
```

## 8. Encuéntralo en Jaeger

<img src="../img/span.png" alt="Traza en Jaeger con el span add abierto y la etiqueta todo.value igual a estudiar-otel" width="560">

Abre la traza y pulsa la barra **add**. En Tags aparece tu dato: `todo.value`.

> Captura real de la solución del curso. El backend era un reemplazo en Python; con el de Java verás además spans de base de datos.

## 9. Lo mismo en Java

<img src="../img/auto-9.svg" alt="Dibujo: Lo mismo en Java" width="560">

En Java basta una anotación: **@WithSpan** crea el span y **@SpanAttribute** guarda el dato.

Recompila con mvn y arranca de nuevo.

**pom.xml y TodobackendApplication.java**

```diff
+<dependency>
+  <groupId>io.opentelemetry.instrumentation</groupId>
+  <artifactId>opentelemetry-instrumentation-annotations</artifactId>
+  <version>2.4.0</version>
+</dependency>

+import io.opentelemetry.instrumentation.annotations.SpanAttribute;
+import io.opentelemetry.instrumentation.annotations.WithSpan;

+@WithSpan
+String someInternalMethod(@SpanAttribute String todo){
```

## 10. Rómpelo a propósito

<img src="../img/auto-10.svg" alt="Dibujo: Rómpelo a propósito" width="560">

El backend tiene dos trampas: la tarea **slow** duerme 1 segundo y **fail** lanza una excepción.

Búscalas en Jaeger. Así se investiga un problema real.

**Terminal**

```bash
curl localhost:5000/add -d todo=slow
curl localhost:5000/add -d todo=fail

# al terminar
docker rm -f jaeger
```

---

[Anterior](1-accion.md) · [Índice](../README.md) · [Siguiente](3-trazas.md)
