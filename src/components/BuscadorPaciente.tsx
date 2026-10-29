import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../api/client';
import type { Paciente } from '../types';

// Autocompletado: escribo apellido o DNI y elijo de la lista
export default function BuscadorPaciente({ valor, onElegir }: {
  valor: Paciente | null; onElegir: (p: Paciente | null) => void;
}) {
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<Paciente[]>([]);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (texto.trim().length < 2) { setResultados([]); return; }
    const t = setTimeout(() => {
      api.get('/pacientes', { params: { buscar: texto, limit: 8 } }).then((r) => setResultados(r.data.data));
    }, 250);
    return () => clearTimeout(t);
  }, [texto]);

  if (valor) {
    return (
      <div className="flex items-center justify-between rounded-md border border-verde-500 bg-verde-50 px-3 py-2 text-sm">
        <span><b>{valor.apellido}, {valor.nombre}</b> — DNI {valor.dni} — {valor.obra_social || 'Particular'}</span>
        <button type="button" onClick={() => onElegir(null)} aria-label="Cambiar paciente" className="text-tinta-500 hover:text-tinta-900"><X size={16} /></button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-2.5 text-tinta-500" />
      <input className="input pl-9" placeholder="Apellido, nombre o DNI" value={texto} autoFocus
        onChange={(e) => { setTexto(e.target.value); setAbierto(true); }} onFocus={() => setAbierto(true)} />
      {abierto && resultados.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-tinta-100 bg-white shadow-lg">
          {resultados.map((p) => (
            <li key={p.id}>
              <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-papel"
                onClick={() => { onElegir(p); setTexto(''); setAbierto(false); }}>
                <span className="font-medium">{p.apellido}, {p.nombre}</span>
                <span className="ml-2 text-tinta-500">DNI {p.dni}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {abierto && texto.length >= 2 && resultados.length === 0 && (
        <p className="mt-1 text-xs text-tinta-500">No hay pacientes con "{texto}".</p>
      )}
    </div>
  );
}
