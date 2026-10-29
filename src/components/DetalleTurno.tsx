import { Link } from 'react-router-dom';
import { Panel, EstadoBadge } from './ui';
import AccionesTurno from './AccionesTurno';
import { fechaLarga, hora } from '../utils/formato';
import type { Turno } from '../types';

// Panel lateral con los datos de un turno y lo que se puede hacer con él
export default function DetalleTurno({ turno, onCerrar, onCambio, onReprogramar, onAtender }: {
  turno: Turno | null; onCerrar: () => void; onCambio: () => void;
  onReprogramar?: (t: Turno) => void; onAtender?: (t: Turno) => void;
}) {
  if (!turno) return null;
  const filas: [string, React.ReactNode][] = [
    ['Cuándo', <span className="tabular">{fechaLarga(turno.fecha)}, {hora(turno.hora)} h</span>],
    ['Médico', <>{turno.medico}<span className="block text-[13px] text-tinta-500">{turno.especialidad}</span></>],
    ['DNI', <span className="tabular">{turno.paciente_dni}</span>],
    ['Cobertura', turno.obra_social || 'Particular'],
    ['Motivo', turno.motivo || <span className="text-tinta-500">Sin motivo cargado</span>],
    ['Dado por', turno.creado_por_nombre],
  ];

  return (
    <Panel abierto onCerrar={onCerrar} titulo={
      <>
        <EstadoBadge estado={turno.estado} />
        <h2 className="mt-1 text-xl font-bold leading-tight tracking-tight">{turno.paciente}</h2>
      </>
    }>
      <dl className="divide-y divide-regla-suave">
        {filas.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[96px_1fr] gap-3 py-2.5 text-[15px]">
            <dt className="text-tinta-500">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <AccionesTurno grande turno={turno} onCambio={() => { onCambio(); onCerrar(); }}
          onReprogramar={onReprogramar} onAtender={onAtender} />
      </div>

      <Link to={`/pacientes/${turno.paciente_id}`} className="mt-6 inline-block text-[15px] font-semibold text-verde-600 underline-offset-4 hover:underline">
        Ver ficha del paciente
      </Link>
    </Panel>
  );
}
