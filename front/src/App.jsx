import { useState } from 'react';
import { fetchConTraza } from './telemetry.js';

export default function App() {
  const [tipo, setTipo] = useState('boda');
  const [personas, setPersonas] = useState(100);
  const [resultado, setResultado] = useState(null);

  async function cotizar(e) {
    e.preventDefault();
    const r = await fetchConTraza('cotizar', '/api/cotizaciones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo, personas }),
    });
    setResultado(await r.json());
  }

  return (
    <form onSubmit={cotizar} style={{ fontFamily: 'sans-serif', display: 'grid', gap: 12, maxWidth: 320, margin: '40px auto' }}>
      <h1>Cotizador de eventos</h1>
      <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
        <option value="boda">Boda</option>
        <option value="cumpleanos">Cumpleaños</option>
        <option value="empresa">Empresarial</option>
      </select>
      <input type="number" min="1" value={personas} onChange={(e) => setPersonas(Number(e.target.value))} />
      <button>Cotizar</button>
      {resultado?.total && <h2>Total: ${resultado.total.toLocaleString('es-CO')}</h2>}
      {resultado?.error && <p>{resultado.error}</p>}
    </form>
  );
}
