import { LayoutGrid, List } from 'lucide-react';
import { EstadoBadge } from './ui';
import { alturaAgenda, type Columna } from './AgendaDia';
import type { VistaAgenda } from '../hooks/useVistaAgenda';
import type { Turno } from '../types';

/**
 * Vista "Lista" de la agenda: los turnos del día agrupados por médico, en una tabla corta.
 * Comparte el recuadro de alto fijo con la grilla; el detalle sigue en el panel lateral.
 */
export default function AgendaLista({ columnas, turnos, onTurno, reservado = 17 }: {
  columnas: Columna[];
  turnos: Turno[];
  onTurno: (t: Turno) => void;
  reservado?: number;
}) {
  const grupos = columnas
    .map(({ medico }) => ({
      medico,
      turnos: turnos.filter((t) => t.medico_id === medico.id).sort((a, b) => a.hora.localeCompare(b.hora)),
    }))
    .filter((g) => g.turnos.length > 0);

  if (grupos.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-regla bg-white text-[15px] text-tinta-500"
        style={{ height: alturaAgenda(reservado) }}>
        No hay turnos para mostrar este día.
      </div>
    );
  }

  return (
    <div className="overflow-auto overscroll-contain rounded-lg border border-regla bg-white" style={{ maxHeight: alturaAgenda(reservado) }}>
      <table className="w-full text-left text-[14px]">
        <thead className="sticky top-0 z-10 bg-white text-[12.5px] text-tinta-500 shadow-[0_1px_0_var(--color-regla)]">
          <tr>
            <th className="w-20 px-4 py-2 font-semibold">Hora</th>
            <th className="px-4 py-2 font-semibold">Paciente</th>
            <th className="hidden px-4 py-2 font-semibold sm:table-cell">Obra social</th>
            <th className="w-36 px-4 py-2 font-semibold">Estado</th>
          </tr>
        </thead>
        {grupos.map(({ medico, turnos: lista }) => (
          <tbody key={medico.id}>
            <tr className="bg-papel">
              <th colSpan={4} className="px-4 py-1.5 text-[13.5px] font-bold">
                {medico.apellido}, {medico.nombre}
                <span className="ml-2 font-normal text-tinta-500">
                  {medico.especialidad} — {lista.filter((t) => t.estado !== 'CANCELADO').length} turnos
                </span>
              </th>
            </tr>
            {lista.map((t) => (
              <tr key={t.id} onClick={() => onTurno(t)} tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTurno(t); } }}
                className={`cursor-pointer border-t border-regla-suave hover:bg-verde-50 ${t.estado === 'CANCELADO' ? 'text-tinta-500' : ''}`}>
                <td className="tabular px-4 py-1.5 font-semibold">{t.hora.slice(0, 5)}</td>
                <td className={`px-4 py-1.5 ${t.estado === 'CANCELADO' ? 'line-through' : ''}`}>{t.paciente}</td>
                <td className="hidden px-4 py-1.5 text-tinta-500 sm:table-cell">{t.obra_social || 'Particular'}</td>
                <td className="px-4 py-1.5"><EstadoBadge estado={t.estado} /></td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

// Botón doble "Grilla / Lista"
export function SelectorVista({ vista, onCambiar }: { vista: VistaAgenda; onCambiar: (v: VistaAgenda) => void }) {
  const op = (v: VistaAgenda, texto: string, icono: React.ReactNode) => (
    <button type="button" onClick={() => onCambiar(v)} aria-pressed={vista === v}
      className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold transition-colors ${
        vista === v ? 'bg-verde-600 text-white' : 'bg-white text-tinta-700 hover:bg-papel'}`}>
      {icono} {texto}
    </button>
  );
  return (
    <div className="inline-flex overflow-hidden rounded-md border border-regla" role="group" aria-label="Vista de la agenda">
      {op('grilla', 'Grilla', <LayoutGrid size={15} />)}
      {op('lista', 'Lista', <List size={15} />)}
    </div>
  );
}
