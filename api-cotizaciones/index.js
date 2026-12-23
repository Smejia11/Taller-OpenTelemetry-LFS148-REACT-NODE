const express = require('express');
const { trace, metrics } = require('@opentelemetry/api');

const tracer = trace.getTracer('cotizaciones');
const contador = metrics.getMeter('cotizaciones').createCounter('cotizaciones_creadas');

const app = express();
app.use(express.json());

const EVENTOS_URL = process.env.EVENTOS_URL || 'http://localhost:3002';

app.post('/api/cotizaciones', async (req, res) => {
  const { tipo, personas } = req.body;

  const r = await fetch(`${EVENTOS_URL}/eventos/${encodeURIComponent(tipo)}`);
  if (!r.ok) return res.status(r.status).json(await r.json());
  const evento = await r.json();

  const total = tracer.startActiveSpan('calcular-total', (span) => {
    const valor = calcularTotal(evento, personas);
    span.setAttributes({ 'evento.tipo': tipo, 'evento.personas': personas, 'cotizacion.total': valor });
    span.end();
    return valor;
  });
  contador.add(1, { tipo });
  res.json({ evento: evento.nombre, personas, total });
});

function calcularTotal(evento, personas) {
  const subtotal = evento.precioPersona * personas;
  return personas >= 100 ? subtotal * 0.9 : subtotal; // 10 % de descuento
}

app.listen(3001, () => console.log('api-cotizaciones en 3001'));
