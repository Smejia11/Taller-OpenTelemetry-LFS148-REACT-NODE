# Ejercicio 1: En acción

## 1. Conoce la app

<img src="../img/accion-1.svg" alt="Dibujo: Conoce la app" width="560">

Es una lista de tareas con dos pantallas y un solo backend.

El **generador** crea y borra tareas solo, para que siempre haya tráfico.

## 2. Enciéndelo todo

<img src="../img/accion-2.svg" alt="Dibujo: Enciéndelo todo" width="560">

Un solo comando levanta ocho contenedores.

Espera un minuto para que haya datos.

**Terminal**

```bash
cd $EXERCISES/otel-in-action
docker compose up -d
docker compose ps
```

## 3. Sigue los datos

<img src="../img/accion-3.svg" alt="Dibujo: Sigue los datos" width="560">

Las apps no hablan con Jaeger. Todo pasa por el **Collector**.

Él reparte: trazas a Jaeger, métricas a Prometheus.

## 4. Mira una traza en Jaeger

<img src="../img/search.png" alt="Búsqueda de trazas en Jaeger con el servicio todoui-flask" width="560">

Abre el puerto **16686**, elige un servicio y pulsa Find Traces.

Cada fila es una petición completa.

> Captura real de Jaeger 1.57 hecha al preparar este taller, con pocas trazas. Tú verás más.

## 5. Mira números en Prometheus

<img src="../img/accion-5.svg" alt="Dibujo: Mira números en Prometheus" width="560">

Abre el puerto **9090**. Escribe `http` y deja que el autocompletado te muestre las métricas.

Traza: una petición. Métrica: el resumen de muchas.

## 6. Apágalo antes de seguir

<img src="../img/accion-6.svg" alt="Dibujo: Apágalo antes de seguir" width="560">

Los próximos ejercicios usan los mismos puertos: **4317, 8080 y 16686**.

Si algo dice «port is already allocated», casi siempre es esto.

**Terminal**

```bash
docker compose down
```

---

[Anterior](0-mapa.md) · [Índice](../README.md) · [Siguiente](2-auto.md)
