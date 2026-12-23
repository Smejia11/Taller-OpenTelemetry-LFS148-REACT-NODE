const express = require('express');
const app = express();

const EVENTOS = {
  boda:       { nombre: 'Boda',        precioPersona: 120000 },
  cumpleanos: { nombre: 'Cumpleaños',  precioPersona: 60000 },
  empresa:    { nombre: 'Empresarial', precioPersona: 90000 },
};

app.get('/eventos/:tipo', async (req, res) => {
  const evento = EVENTOS[req.params.tipo];
  if (req.params.tipo === 'empresa') await new Promise((ok) => setTimeout(ok, 1500));
  if (!evento) return res.status(404).json({ error: 'Evento no existe' });
  res.json(evento);
});

app.listen(3002, () => console.log('api-eventos en 3002'));
