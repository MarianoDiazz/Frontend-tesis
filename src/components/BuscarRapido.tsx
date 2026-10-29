import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import type { Paciente } from '../types';

// Buscador de pacientes de la barra superior: escribo apellido o DNI y voy directo a la ficha.
// Atajo: la tecla "/" pone el cursor acá desde cualquier pantalla.
export default function BuscarRapido() {
  const navigate = useNavigate();
  const ref = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState('');
  const [res, setRes] = useState<Paciente[]>([]);
  const [activo, setActivo] = useState(0);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      const escribiendo = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName);
      if (e.key === '/' && !escribiendo) { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, []);

  useEffect(() => {
    if (texto.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(() => {
      api.get('/pacientes', { params: { buscar: texto, limit: 6 } }).then((r) => { setRes(r.data.data); setActivo(0); });
    }, 200);
    return () => clearTimeout(t);
  }, [texto]);

  const ir = (p: Paciente) => {
    navigate(`/pacientes/${p.id}`);
    setTexto(''); setRes([]); setAbierto(false); ref.current?.blur();
  };

  return (
    <div className="relative w-64">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-500" />
      <input ref={ref} value={texto} placeholder="Buscar paciente" aria-label="Buscar paciente por apellido o DNI"
        className="w-full rounded-md border border-regla bg-papel py-1.5 pl-9 pr-8 text-[14px] placeholder:text-tinta-500 focus:border-verde-600 focus:bg-white focus:outline-none"
        onChange={(e) => { setTexto(e.target.value); setAbierto(true); }}
        onFocus={() => setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((a) => Math.min(a + 1, res.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((a) => Math.max(a - 1, 0)); }
          if (e.key === 'Enter' && res[activo]) ir(res[activo]);
          if (e.key === 'Escape') { setTexto(''); ref.current?.blur(); }
        }} />
      {!texto && <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-regla px-1.5 text-[12px] text-tinta-500">/</kbd>}

      {abierto && texto.trim().length >= 2 && (
        <ul className="absolute right-0 z-40 mt-1 w-80 overflow-hidden rounded-md border border-regla bg-white shadow-lg">
          {res.length === 0 ? (
            <li className="px-3 py-2.5 text-[14px] text-tinta-500">Ningún paciente coincide con "{texto}".</li>
          ) : res.map((p, i) => (
            <li key={p.id}>
              <button onMouseDown={() => ir(p)} onMouseEnter={() => setActivo(i)}
                className={`w-full px-3 py-2 text-left ${i === activo ? 'bg-verde-50' : ''}`}>
                <span className="block text-[14px] font-semibold">{p.apellido}, {p.nombre}</span>
                <span className="tabular block text-[13px] text-tinta-500">DNI {p.dni}, {p.edad} años, {p.obra_social || 'Particular'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
