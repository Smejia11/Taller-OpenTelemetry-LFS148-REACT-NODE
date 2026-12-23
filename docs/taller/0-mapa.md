# Empezar

## 1. Seis ejercicios, una sola idea

<img src="../img/mapa-1.svg" alt="Dibujo: Seis ejercicios, una sola idea" width="560">

Una app funciona, pero no sabes qué pasa adentro. OpenTelemetry le pone **ojos**.

Primero lo verás funcionando. Después lo construyes tú, señal por señal.

## 2. Abre el laboratorio

<img src="../img/mapa-2.svg" alt="Dibujo: Abre el laboratorio" width="560">

Lo más fácil es GitHub Codespaces: ya trae Python, Java, Docker y las librerías.

Abre [codespaces.new/lftraining/LFS148-code](https://codespaces.new/lftraining/LFS148-code) y espera a que cargue la terminal.

**Terminal**

```bash
cd $EXERCISES
ls
```

**Debes ver algo así**

```text
automatic-instrumentation
collector
manual-instrumentation-logs
manual-instrumentation-metrics
manual-instrumentation-traces
otel-in-action
README.md
```

## 3. initial y solution

<img src="../img/mapa-3.svg" alt="Dibujo: initial y solution" width="560">

Trabaja siempre en **initial**. Mira solution solo si te atascas.

El ejercicio 1 no tiene estas carpetas porque solo se observa.

**Comparar tu trabajo**

```bash
cd $EXERCISES/manual-instrumentation-traces
diff -r initial/src solution/src
```

---

[Índice](../README.md) · [Siguiente](1-accion.md)
