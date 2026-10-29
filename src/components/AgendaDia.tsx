import { useEffect, useMemo, useState } from 'react';
import { COLOR_ESTADO, TEXTO_ESTADO } from './ui';
import { hoyISO } from '../utils/formato';
import type { Horario, Medico, Turno } from '../types';

/**
 * Agenda del día en grilla, como una agenda de papel:
 * una columna por médico, las horas a la izquierda y cada turno ocupa el alto que dura.
 * La línea roja marca la hora actual.
 */

const PX_MIN = 2.35; // alto en píxeles de cada minuto (un turno de 20 min mide 47 px)

const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const aHora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const diaSemana = (f: string) => { const d = new Date(`${f}T12:00:00`).getDay(); return d === 0 ? 7 : d; };

export interface Columna { medico: Medico; horarios: Horario[] }

export default function AgendaDia({ fecha, columnas, turnos, onTurno, onLibre }: {
  fecha: string;
  columnas: Columna[];
  turnos: Turno[];
  onTurno: (t: Turno) => void;
  onLibre?: (medicoId: number, hora: string) => void;
}) {
  // minuto actual, se actualiza solo cada 30 s para mover la línea de "ahora"
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const esHoy = fecha === hoyISO();
  const esPasado = fecha < hoyISO();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

  const dia = diaSemana(fecha);

  // armo los datos de cada columna: franjas del día, turnos y horarios libres
  const cols = useMemo(() => columnas.map(({ medico, horarios }) => {
    const franjas = horarios.filter((h) => h.dia_semana === dia)
      .map((h) => ({ ini: aMin(h.hora_inicio), fin: aMin(h.hora_fin), dur: h.duracion_turno }));
    const delMedico = turnos.filter((t) => t.medico_id === medico.id);
    const activos = delMedico.filter((t) => t.estado !== 'CANCELADO');
    const ocupados = new Set(activos.map((t) => aMin(t.hora)));
    // los cancelados solo se muestran si nadie tomó ese horario después
    const cancelados = delMedico.filter((t) => t.estado === 'CANCELADO' && !ocupados.has(aMin(t.hora)));
    const duracionDe = (m: number) => franjas.find((f) => m >= f.ini && m < f.fin)?.dur ?? 20;

    const libres: number[] = [];
    for (const f of franjas) {
      for (let m = f.ini; m + f.dur <= f.fin; m += f.dur) {
        if (!ocupados.has(m) && !esPasado && !(esHoy && m <= minAhora)) libres.push(m);
      }
    }
    return { medico, franjas, activos, cancelados, libres, duracionDe };
  }), [columnas, turnos, dia, esHoy, esPasado, minAhora]);

  // rango de horas a dibujar: desde la primera franja hasta la última, en horas enteras
  const minimos = cols.flatMap((c) => [...c.franjas.map((f) => f.ini), ...c.activos.map((t) => aMin(t.hora))]);
  const maximos = cols.flatMap((c) => [...c.franjas.map((f) => f.fin), ...c.activos.map((t) => aMin(t.hora) + 20)]);
  if (minimos.length === 0) return null;
  const inicio = Math.floor(Math.min(...minimos) / 60) * 60;
  const fin = Math.ceil(Math.max(...maximos) / 60) * 60;
  const alto = (fin - inicio) * PX_MIN;
  const y = (m: number) => (m - inicio) * PX_MIN;
  const horas = Array.from({ length: (fin - inicio) / 60 + 1 }, (_, i) => inicio + i * 60);
  const mostrarAhora = esHoy && minAhora >= inicio && minAhora <= fin;

  return (
    <div className="overflow-x-auto rounded-lg border border-regla bg-white">
      <div className="min-w-fit">
        {/* encabezado de columnas */}
        <div className="sticky top-0 z-20 flex border-b border-regla bg-white">
          <div className="w-16 shrink-0" />
          {cols.map((c) => (
            <div key={c.medico.id} className="min-w-[230px] flex-1 border-l border-regla px-4 py-3">
              <p className="truncate font-bold leading-tight">{c.medico.apellido}, {c.medico.nombre}</p>
              <p className="truncate text-[13px] text-tinta-500">
                {c.medico.especialidad} — {c.franjas.length === 0 ? 'no atiende' : `${c.activos.length} ${c.activos.length === 1 ? 'turno' : 'turnos'}, ${c.libres.length} ${c.libres.length === 1 ? 'libre' : 'libres'}`}
              </p>
            </div>
          ))}
        </div>

        <div className="relative flex" style={{ height: alto + 16 }}>
          {/* columna de horas */}
          <div className="relative w-16 shrink-0">
            {horas.map((h) => (
              <span key={h} className="tabular absolute right-3 -translate-y-1/2 text-[13px] font-semibold text-tinta-500" style={{ top: y(h) + 8 }}>
                {aHora(h)}
              </span>
            ))}
          </div>

          {cols.map((c) => (
            <div key={c.medico.id} className="relative min-w-[230px] flex-1 border-l border-regla"
              style={{
                // fuera del horario de atención: rayado suave, como hoja anulada
                backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 7px, rgba(24,33,30,.035) 7px 8px)',
              }}>
              <div className="absolute inset-x-0 top-2" style={{ height: alto }}>
                {/* franjas en que atiende: fondo blanco */}
                {c.franjas.map((f, i) => (
                  <div key={i} className="absolute inset-x-0 bg-white" style={{ top: y(f.ini), height: (f.fin - f.ini) * PX_MIN }} />
                ))}
                {/* líneas de cada hora y media hora */}
                {horas.map((h) => (
                  <div key={h}>
                    <div className="absolute inset-x-0 border-t border-regla" style={{ top: y(h) }} />
                    {h < fin && <div className="absolute inset-x-0 border-t border-dashed border-regla-suave" style={{ top: y(h + 30) }} />}
                  </div>
                ))}

                {/* horarios libres */}
                {onLibre && c.libres.map((m) => (
                  <button key={`l${m}`} onClick={() => onLibre(c.medico.id, `${aHora(m)}:00`)}
                    className="group absolute inset-x-1.5 flex items-center rounded-[3px] px-2 text-left text-[13px] text-tinta-300 hover:bg-verde-50 hover:text-verde-700 hover:outline hover:outline-1 hover:outline-dashed hover:outline-verde-500"
                    style={{ top: y(m) + 1, height: c.duracionDe(m) * PX_MIN - 2 }}
                    aria-label={`Dar turno a las ${aHora(m)} con ${c.medico.apellido}`}>
                    <span className="tabular">{aHora(m)}</span>
                    <span className="ml-2 hidden group-hover:inline">Dar turno</span>
                  </button>
                ))}

                {/* cancelados que dejaron el horario vacío */}
                {c.cancelados.map((t) => (
                  <button key={t.id} onClick={() => onTurno(t)}
                    className="absolute inset-x-1.5 flex items-center gap-2 rounded-[3px] border border-dashed border-ahora/40 px-2 text-left text-[13px] text-tinta-500"
                    style={{ top: y(aMin(t.hora)) + 1, height: c.duracionDe(aMin(t.hora)) * PX_MIN - 2 }}>
                    <span className="tabular">{t.hora.slice(0, 5)}</span>
                    <span className="truncate line-through">{t.paciente}</span>
                  </button>
                ))}

                {/* turnos */}
                {c.activos.map((t) => {
                  const m = aMin(t.hora);
                  const h = c.duracionDe(m) * PX_MIN - 2;
                  const col = COLOR_ESTADO[t.estado];
                  const terminado = t.estado === 'ATENDIDO' || t.estado === 'AUSENTE';
                  return (
                    <button key={t.id} onClick={() => onTurno(t)}
                      title={`${t.hora.slice(0, 5)} ${t.paciente} — ${TEXTO_ESTADO[t.estado]}`}
                      className={`absolute inset-x-1.5 overflow-hidden rounded-[3px] border-l-[3px] px-2 text-left transition-[filter] hover:brightness-[.97] focus-visible:z-10 ${col.bloque} ${col.borde}`}
                      style={{ top: y(m) + 1, height: h }}>
                      <div className={`flex items-baseline gap-2 ${h < 42 ? 'h-full items-center' : 'pt-1'}`}>
                        <span className="tabular text-[13px] font-semibold text-tinta-700">{t.hora.slice(0, 5)}</span>
                        <span className={`truncate text-[14px] font-semibold ${terminado ? 'text-tinta-500' : 'text-tinta-900'} ${t.estado === 'AUSENTE' ? 'line-through' : ''}`}>
                          {t.paciente}
                        </span>
                      </div>
                      {h >= 42 && (
                        <p className="truncate text-[12.5px] text-tinta-500">
                          {TEXTO_ESTADO[t.estado]} — {t.obra_social || 'Particular'}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* línea de "ahora" que cruza todas las columnas */}
          {mostrarAhora && (
            <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: y(minAhora) + 8 }} aria-hidden="true">
              <span className="tabular w-16 shrink-0 pr-1.5 text-right">
                <span className="rounded-sm bg-ahora px-1 py-px text-[12px] font-bold text-white">{aHora(minAhora)}</span>
              </span>
              <span className="h-[2px] flex-1 bg-ahora" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
