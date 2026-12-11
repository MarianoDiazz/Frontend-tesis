import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { COLOR_ESTADO, EstadoBadge } from './ui';
import { hoyISO } from '../utils/formato';
import type { EstadoTurno, Horario, Medico, Turno } from '../types';

/**
 * Agenda del día como una lista única, ordenada por hora (como una planilla de recepción):
 * - arriba, filtros por estado con su cantidad y un buscador de paciente;
 * - los turnos separados en Mañana / Tarde, con una línea roja en la hora actual si es hoy;
 * - al costado (si se puede dar turnos), la disponibilidad de cada médico: cuántos libres y el próximo.
 * El detalle de cada turno se abre en el panel lateral (DetalleTurno).
 */

export interface Columna { medico: Medico; horarios: Horario[] }

const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const aHora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const diaSemana = (f: string) => new Date(`${f}T12:00:00`).getDay() || 7;

type Filtro = 'TODOS' | 'POR_ATENDER' | 'ATENDIDO' | 'AUSENTE' | 'CANCELADO';
const FILTROS: { id: Filtro; texto: string; estados: EstadoTurno[] }[] = [
  { id: 'TODOS', texto: 'Todos', estados: ['PENDIENTE', 'CONFIRMADO', 'ATENDIDO', 'AUSENTE'] },
  { id: 'POR_ATENDER', texto: 'Por atender', estados: ['PENDIENTE', 'CONFIRMADO'] },
  { id: 'ATENDIDO', texto: 'Atendidos', estados: ['ATENDIDO'] },
  { id: 'AUSENTE', texto: 'Ausentes', estados: ['AUSENTE'] },
  { id: 'CANCELADO', texto: 'Cancelados', estados: ['CANCELADO'] },
];

const MOMENTOS = [
  { texto: 'Mañana', hasta: 13 * 60 },
  { texto: 'Tarde', hasta: 24 * 60 },
];

export default function AgendaLista({ fecha, columnas, turnos, onTurno, onLibre }: {
  fecha: string;
  columnas: Columna[];
  turnos: Turno[];
  onTurno: (t: Turno) => void;
  onLibre?: (medicoId: number, hora: string) => void;
}) {
  const [filtro, setFiltro] = useState<Filtro>('TODOS');
  const [buscar, setBuscar] = useState('');

  // minuto actual, se actualiza cada 30 s para mover la línea de "ahora"
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const esHoy = fecha === hoyISO();
  const esPasado = fecha < hoyISO();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const variosMedicos = columnas.length > 1;

  const ordenados = useMemo(() => [...turnos].sort((a, b) => a.hora.localeCompare(b.hora)), [turnos]);
  const cantidad = (f: Filtro) => ordenados.filter((t) => FILTROS.find((x) => x.id === f)!.estados.includes(t.estado)).length;

  const texto = buscar.trim().toLowerCase();
  const visibles = ordenados.filter((t) =>
    FILTROS.find((x) => x.id === filtro)!.estados.includes(t.estado)
    && (!texto || t.paciente.toLowerCase().includes(texto) || t.paciente_dni.includes(texto)));

  // disponibilidad de cada médico ese día (solo si desde acá se pueden dar turnos)
  const disponibilidad = useMemo(() => {
    if (!onLibre) return [];
    const dia = diaSemana(fecha);
    return columnas.map(({ medico, horarios }) => {
      const ocupados = new Set(turnos.filter((t) => t.medico_id === medico.id && t.estado !== 'CANCELADO').map((t) => aMin(t.hora)));
      const franjas = horarios.filter((h) => h.dia_semana === dia).sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
      const libres: number[] = [];
      for (const h of franjas) {
        for (let m = aMin(h.hora_inicio); m + h.duracion_turno <= aMin(h.hora_fin); m += h.duracion_turno) {
          if (!ocupados.has(m) && !esPasado && !(esHoy && m <= minAhora)) libres.push(m);
        }
      }
      const atiende = franjas.map((h) => `${h.hora_inicio.slice(0, 5)} a ${h.hora_fin.slice(0, 5)}`).join(' y ');
      return { medico, atiende, libres };
    });
  }, [onLibre, columnas, turnos, fecha, esHoy, esPasado, minAhora]);

  // índice de la primera fila que todavía no llegó (ahí va la línea de "ahora")
  const posAhora = esHoy ? visibles.findIndex((t) => aMin(t.hora) > minAhora) : -2;

  const lista = (
    <div className="min-w-0">
      {/* filtros + buscador */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar por estado">
          {FILTROS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filtro === f.id} onClick={() => setFiltro(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold transition-colors ${
                filtro === f.id ? 'border-verde-600 bg-verde-600 text-white' : 'border-regla bg-white text-tinta-700 hover:border-tinta-300'}`}>
              {f.texto}
              <span className={`tabular rounded-full px-1.5 text-[12px] ${filtro === f.id ? 'bg-white/20' : 'bg-papel text-tinta-500'}`}>{cantidad(f.id)}</span>
            </button>
          ))}
        </div>
        <label className="relative ml-auto w-full sm:w-60">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-300" />
          <input className="input pl-9" placeholder="Buscar paciente o DNI" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        </label>
      </div>

      <div className="overflow-hidden rounded-lg border border-regla bg-white">
        {visibles.length === 0 ? (
          <p className="px-6 py-14 text-center text-[15px] text-tinta-500">
            {texto ? 'Ningún turno coincide con la búsqueda.' : filtro === 'TODOS' ? 'No hay turnos este día.' : 'No hay turnos con este estado.'}
          </p>
        ) : (
          MOMENTOS.map((mo, iMo) => {
            const desde = iMo === 0 ? 0 : MOMENTOS[iMo - 1].hasta;
            const delMomento = visibles.filter((t) => aMin(t.hora) >= desde && aMin(t.hora) < mo.hasta);
            if (delMomento.length === 0) return null;
            return (
              <section key={mo.texto}>
                {/* si el próximo turno abre esta sección, la línea de "ahora" va antes del título */}
                {visibles.indexOf(delMomento[0]) === posAhora && <ul><LineaAhora min={minAhora} /></ul>}
                <h3 className="flex items-baseline justify-between border-b border-regla bg-papel px-5 py-2 text-[12.5px] font-bold uppercase tracking-wider text-tinta-500">
                  {mo.texto}
                  <span className="tabular font-semibold normal-case tracking-normal">{delMomento.length} {delMomento.length === 1 ? 'turno' : 'turnos'}</span>
                </h3>
                <ul>
                  {delMomento.map((t) => {
                    const i = visibles.indexOf(t);
                    return [
                      i === posAhora && t !== delMomento[0] && <LineaAhora key="ahora" min={minAhora} />,
                      <FilaTurno key={t.id} turno={t} conMedico={variosMedicos} onTurno={onTurno}
                        atrasado={esHoy && (t.estado === 'PENDIENTE' || t.estado === 'CONFIRMADO') && aMin(t.hora) + 20 < minAhora} />,
                    ];
                  })}
                </ul>
              </section>
            );
          })
        )}
        {/* si ya pasaron todos los turnos, la línea de "ahora" va al final */}
        {visibles.length > 0 && posAhora === -1 && <ul><LineaAhora min={minAhora} /></ul>}
      </div>
    </div>
  );

  if (!onLibre) return lista;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      {lista}
      <aside className="lg:sticky lg:top-24">
        <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-tinta-500">Disponibilidad</h3>
        <div className="divide-y divide-regla-suave overflow-hidden rounded-lg border border-regla bg-white">
          {disponibilidad.map(({ medico, atiende, libres }) => (
            <div key={medico.id} className="px-4 py-3.5">
              <p className="font-bold leading-tight">{medico.apellido}, {medico.nombre}</p>
              <p className="text-[13px] text-tinta-500">{medico.especialidad}</p>
              <p className="mt-2 text-[13.5px] text-tinta-700">
                {!atiende ? 'No atiende este día'
                  : libres.length === 0 ? <>Atiende {atiende}. <b>Sin horarios libres.</b></>
                  : <>Atiende {atiende}. <b className="tabular">{libres.length}</b> {libres.length === 1 ? 'libre' : 'libres'}.</>}
              </p>
              {libres.length > 0 && (
                <button type="button" onClick={() => onLibre(medico.id, `${aHora(libres[0])}:00`)}
                  className="mt-2.5 flex w-full items-center justify-between rounded-md border border-verde-100 bg-verde-50 px-3 py-2 text-left text-[13.5px] text-verde-700 transition-colors hover:border-verde-500">
                  <span>Próximo libre <b className="tabular">{aHora(libres[0])}</b></span>
                  <span className="font-semibold">Dar turno</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function LineaAhora({ min }: { min: number }) {
  return (
    <li className="flex items-center gap-3 px-5 py-1" aria-label={`Ahora, ${aHora(min)}`}>
      <span className="tabular rounded-sm bg-ahora px-1.5 py-px text-[12px] font-bold text-white">{aHora(min)}</span>
      <span className="h-[2px] flex-1 bg-ahora" />
    </li>
  );
}

function FilaTurno({ turno: t, conMedico, atrasado, onTurno }: {
  turno: Turno; conMedico: boolean; atrasado: boolean; onTurno: (t: Turno) => void;
}) {
  const cancelado = t.estado === 'CANCELADO';
  const terminado = cancelado || t.estado === 'ATENDIDO' || t.estado === 'AUSENTE';
  const iniciales = t.paciente.split(/[ ,]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return (
    <li className="border-b border-regla-suave last:border-b-0">
      <button type="button" onClick={() => onTurno(t)}
        className="group flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-verde-50/70">
        <span className={`tabular w-12 shrink-0 text-[15px] font-bold ${terminado ? 'text-tinta-300' : 'text-tinta-900'}`}>{t.hora.slice(0, 5)}</span>

        <span className={`grid size-9 shrink-0 place-items-center rounded-full text-[12.5px] font-bold ${
          terminado ? 'bg-tinta-100 text-tinta-500' : 'bg-verde-100 text-verde-700'}`} aria-hidden="true">{iniciales}</span>

        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[15px] font-semibold ${terminado ? 'text-tinta-500' : 'text-tinta-900'} ${cancelado || t.estado === 'AUSENTE' ? 'line-through' : ''}`}>
            {t.paciente}
          </span>
          <span className="block truncate text-[13px] text-tinta-500">
            DNI {t.paciente_dni} · {t.obra_social || 'Particular'}{t.motivo ? ` · ${t.motivo}` : ''}
          </span>
        </span>

        {conMedico && (
          <span className="hidden w-44 shrink-0 md:block">
            <span className="block truncate text-[14px] text-tinta-700">{t.medico}</span>
            <span className="block truncate text-[12.5px] text-tinta-500">{t.especialidad}</span>
          </span>
        )}

        <span className="hidden w-32 shrink-0 sm:block">
          {atrasado
            ? <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-ahora">
                <span className={`size-2 rounded-full ${COLOR_ESTADO[t.estado].punto}`} aria-hidden="true" />Atrasado</span>
            : <EstadoBadge estado={t.estado} />}
        </span>
        <ChevronRight size={17} className="shrink-0 text-tinta-300 transition-transform group-hover:translate-x-0.5 group-hover:text-tinta-500" />
      </button>
    </li>
  );
}
