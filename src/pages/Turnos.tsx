import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, Cargando, Vacio, COLOR_ESTADO, TEXTO_ESTADO } from '../components/ui';
import AgendaDia, { type Columna } from '../components/AgendaDia';
import AgendaLista, { SelectorVista } from '../components/AgendaLista';
import { useVistaAgenda } from '../hooks/useVistaAgenda';
import DetalleTurno from '../components/DetalleTurno';
import { NuevoTurnoModal, ReprogramarModal } from '../components/TurnoModales';
import { fechaLarga, hora, hoyISO, sumarDias } from '../utils/formato';
import type { EstadoTurno, Horario, Medico, Turno } from '../types';

// ¿Algún médico atiende ese día? (1 = lunes ... 7 = domingo)
export function atiendeEseDia(columnas: Columna[], fecha: string) {
  const d = new Date(`${fecha}T12:00:00`).getDay() || 7;
  return columnas.some((c) => c.horarios.some((h) => h.dia_semana === d));
}

// Agenda de recepción: todos los médicos del día en columnas
export default function Turnos() {
  const toast = useToast();
  const [fecha, setFecha] = useState(hoyISO());
  const [medicoId, setMedicoId] = useState('');
  const [nuevo, setNuevo] = useState<{ medico_id?: string; fecha?: string; hora?: string } | null>(null);
  const [abierto, setAbierto] = useState<Turno | null>(null);
  const [reprogramar, setReprogramar] = useState<Turno | null>(null);
  const [vista, setVista] = useVistaAgenda();

  // Enlaces del asistente: /turnos?fecha=aaaa-mm-dd  y  /turnos?nuevo=1&medico=1&fecha=...&hora=10:20
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const f = params.get('fecha');
    const fechaOk = f && /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null;
    if (!fechaOk && !params.get('nuevo')) return;
    if (fechaOk) setFecha(fechaOk);
    if (params.get('nuevo')) {
      const h = params.get('hora');
      setNuevo({
        medico_id: params.get('medico') || '',
        fecha: fechaOk || hoyISO(),
        hora: h && /^\d{2}:\d{2}$/.test(h) ? `${h}:00` : undefined,
      });
    }
    setParams({}, { replace: true });
  }, [params, setParams]);

  // médicos y sus horarios cambian poco: se cargan una vez
  const { data: columnas } = useCarga<Columna[]>(async () => {
    const medicos: Medico[] = (await api.get('/medicos', { params: { activos: 1 } })).data.data;
    const horarios = await Promise.all(medicos.map((m) => api.get('/horarios', { params: { medico_id: m.id } })));
    return medicos.map((m, i) => ({ medico: m, horarios: horarios[i].data.data as Horario[] }));
  });
  const { data: turnos, cargando, error, recargar } = useCarga<Turno[]>(
    () => api.get('/turnos', { params: { desde: fecha, hasta: fecha } }).then((r) => r.data.data), [fecha]
  );

  const delDia = (turnos || []).filter((t) => !medicoId || String(t.medico_id) === medicoId);
  // con "Todos", solo muestro las columnas de quienes atienden ese día (o tienen algún turno)
  const elegidos = (columnas || []).filter((c) => !medicoId || String(c.medico.id) === medicoId);
  const visibles = medicoId ? elegidos
    : elegidos.filter((c) => atiendeEseDia([c], fecha) || delDia.some((t) => t.medico_id === c.medico.id));
  const ausentes = elegidos.filter((c) => !visibles.includes(c));
  const activos = delDia.filter((t) => t.estado !== 'CANCELADO');
  const conteo = (e: EstadoTurno) => delDia.filter((t) => t.estado === e).length;
  const esHoy = fecha === hoyISO();

  return (
    <div>
      {/* encabezado: la fecha es el título */}
      <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-4 border-b border-regla pb-5">
        <div className="mr-auto">
          <p className="text-[15px] text-tinta-500">{esHoy ? 'Hoy' : fecha < hoyISO() ? 'Día pasado' : 'Próximamente'}</p>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">{fechaLarga(fecha)}</h1>
        </div>

        <div className="flex items-center gap-1">
          <button className="btn-secundario px-2.5" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><ChevronLeft size={18} /></button>
          <button className="btn-secundario" onClick={() => setFecha(hoyISO())} disabled={esHoy}>Hoy</button>
          <button className="btn-secundario px-2.5" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><ChevronRight size={18} /></button>
          <input type="date" className="input ml-1 w-auto" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} aria-label="Elegir fecha" />
        </div>
        <select className="input w-auto min-w-52" value={medicoId} onChange={(e) => setMedicoId(e.target.value)} aria-label="Médico">
          <option value="">Todos los médicos</option>
          {columnas?.map(({ medico: m }) => <option key={m.id} value={m.id}>{m.apellido}, {m.nombre}</option>)}
        </select>
        <SelectorVista vista={vista} onCambiar={setVista} />
        <button className="btn-primario" onClick={() => setNuevo({ medico_id: medicoId, fecha: fecha < hoyISO() ? hoyISO() : fecha })}>
          <Plus size={17} /> Dar turno
        </button>
      </div>

      {/* resumen del día en una línea, que además sirve de referencia de colores */}
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-tinta-700">
        <span><b className="tabular text-tinta-900">{activos.length}</b> turnos</span>
        {(['PENDIENTE', 'CONFIRMADO', 'ATENDIDO', 'AUSENTE', 'CANCELADO'] as EstadoTurno[]).map((e) => (
          <span key={e} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${COLOR_ESTADO[e].punto}`} />
            {TEXTO_ESTADO[e]} <span className="tabular text-tinta-500">{conteo(e)}</span>
          </span>
        ))}
        <span className="ml-auto hidden text-tinta-500 md:inline">
          {ausentes.length > 0 && <>No atiende{ausentes.length > 1 ? 'n' : ''} este día: {ausentes.map((c) => c.medico.apellido).join(', ')}. </>}
          Tocá un horario libre para dar un turno.
        </span>
      </div>

      <AlertaError mensaje={error} />
      {!columnas || (cargando && !turnos) ? <Cargando /> : !atiendeEseDia(visibles, fecha) && delDia.length === 0 ? (
        <div className="tarjeta"><Vacio titulo="Nadie atiende este día">Elegí otra fecha con las flechas.</Vacio></div>
      ) : (
        <div className={cargando ? 'opacity-70' : ''}>
          {vista === 'grilla' ? (
            <AgendaDia fecha={fecha} columnas={visibles} turnos={delDia} onTurno={setAbierto} reservado={19}
              onLibre={(id, h) => setNuevo({ medico_id: String(id), fecha, hora: h })} />
          ) : (
            <AgendaLista columnas={visibles} turnos={delDia} onTurno={setAbierto} reservado={19} />
          )}
        </div>
      )}

      <DetalleTurno turno={abierto} onCerrar={() => setAbierto(null)} onCambio={recargar}
        onReprogramar={(t) => { setAbierto(null); setReprogramar(t); }} />

      {nuevo && (
        <NuevoTurnoModal abierto inicial={nuevo} onCerrar={() => setNuevo(null)}
          onCreado={(t) => {
            toast(`Turno dado: ${t.paciente}, ${hora(t.hora)} con ${t.medico}`);
            setNuevo(null);
            setFecha(t.fecha);
            recargar();
          }} />
      )}
      {reprogramar && (
        <ReprogramarModal key={reprogramar.id} turno={reprogramar} onCerrar={() => setReprogramar(null)}
          onListo={() => { toast('Turno reprogramado'); setReprogramar(null); recargar(); }} />
      )}
    </div>
  );
}
