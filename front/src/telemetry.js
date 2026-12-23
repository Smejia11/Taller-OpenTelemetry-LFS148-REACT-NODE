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
