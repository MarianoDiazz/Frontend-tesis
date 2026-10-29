import { api } from '../api/client';
import { useCarga } from '../hooks/useCarga';
import { hora as fmtHora } from '../utils/formato';

interface Slot { hora: string; disponible: boolean }

// Horarios libres de un médico en una fecha (se usa para dar y reprogramar turnos).
// Solo muestra los libres: los ocupados no le sirven a quien está dando el turno.
export default function SelectorHorario({ medicoId, fecha, valor, onElegir, horaPropia }: {
  medicoId: string | number; fecha: string; valor: string; onElegir: (h: string) => void; horaPropia?: string;
}) {
  const { data, cargando, error } = useCarga<Slot[]>(
    () => (medicoId && fecha
      ? api.get('/turnos/disponibles', { params: { medico_id: medicoId, fecha } }).then((r) => r.data.data)
      : Promise.resolve([])),
    [medicoId, fecha]
  );

  const caja = (texto: string) => <p className="rounded-md border border-dashed border-regla px-3 py-3 text-[14px] text-tinta-500">{texto}</p>;
  if (!medicoId || !fecha) return caja('Elegí médico y fecha para ver los horarios libres.');
  if (cargando) return caja('Buscando horarios…');
  if (error) return <p className="text-sm text-ahora">{error}</p>;
  if (!data?.length) return caja('El médico no atiende ese día. Probá con "Buscar el primer horario libre".');

  const libres = data.filter((s) => s.disponible || s.hora === horaPropia);
  if (libres.length === 0) return caja(`No quedan horarios libres ese día (${data.length} ocupados o ya pasados).`);

  return (
    <div className="flex flex-wrap gap-1.5">
      {libres.map((s) => {
        const elegido = valor === s.hora;
        return (
          <button key={s.hora} type="button" onClick={() => onElegir(s.hora)} aria-pressed={elegido}
            className={`tabular min-w-[68px] rounded-md border px-2 py-1.5 text-[15px] ${
              elegido ? 'border-verde-600 bg-verde-600 font-semibold text-white' : 'border-regla bg-white hover:border-verde-600 hover:bg-verde-50'}`}>
            {fmtHora(s.hora)}
          </button>
        );
      })}
    </div>
  );
}
