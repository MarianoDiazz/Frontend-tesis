import { useState, type FormEvent } from 'react';
import { UserPlus, CalendarSearch } from 'lucide-react';
import { api, mensajeError } from '../api/client';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Modal } from './ui';
import BuscadorPaciente from './BuscadorPaciente';
import SelectorHorario from './SelectorHorario';
import PacienteForm from './PacienteForm';
import { fechaCorta, fechaLarga, hora, hoyISO } from '../utils/formato';
import type { Medico, Paciente, Turno } from '../types';

// ---------- Dar turno ----------
export function NuevoTurnoModal({ abierto, onCerrar, onCreado, inicial }: {
  abierto: boolean; onCerrar: () => void; onCreado: (t: Turno) => void;
  inicial?: { medico_id?: string; fecha?: string; hora?: string; paciente?: Paciente };
}) {
  const [paciente, setPaciente] = useState<Paciente | null>(inicial?.paciente || null);
  const [buscando, setBuscando] = useState(false);
  const [medicoId, setMedicoId] = useState(inicial?.medico_id || '');
  const [fecha, setFecha] = useState(inicial?.fecha || hoyISO());
  const [horaSel, setHoraSel] = useState(inicial?.hora || '');
  const [motivo, setMotivo] = useState('');
  const [nuevoPaciente, setNuevoPaciente] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { data: medicos } = useCarga<Medico[]>(() => api.get('/medicos', { params: { activos: 1 } }).then((r) => r.data.data));

  const medico = medicos?.find((m) => String(m.id) === medicoId);
  const avisoEdad = paciente && medico && (paciente.edad < 16) !== (medico.especialidad === 'Pediatría')
    ? (paciente.edad < 16 ? 'El paciente es menor: ¿no corresponde Pediatría?' : 'Pediatría atiende solo a menores de 16 años.')
    : null;

  // Pide al backend el primer horario libre del médico desde la fecha elegida
  const buscarPrimerLibre = async () => {
    setBuscando(true);
    setError(null);
    try {
      const r = await api.get('/turnos/primer-libre', { params: { medico_id: medicoId, desde: fecha } });
      setFecha(r.data.data.fecha);
      setHoraSel(r.data.data.hora);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setBuscando(false);
    }
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!paciente) return setError('Elegí el paciente');
    if (!horaSel) return setError('Elegí un horario');
    setError(null);
    setGuardando(true);
    try {
      const r = await api.post('/turnos', { paciente_id: paciente.id, medico_id: medicoId, fecha, hora: horaSel, motivo });
      onCreado(r.data.data);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto={abierto} titulo={nuevoPaciente ? 'Agregar paciente' : 'Dar turno'} onCerrar={onCerrar} ancho="max-w-2xl">
      {nuevoPaciente ? (
        <PacienteForm onCancelar={() => setNuevoPaciente(false)}
          onGuardado={(p) => { setPaciente(p); setNuevoPaciente(false); }} />
      ) : (
        <form onSubmit={enviar} className="space-y-4">
          <AlertaError mensaje={error} />
          <Campo label="Paciente">
            <BuscadorPaciente valor={paciente} onElegir={setPaciente} />
          </Campo>
          {!paciente && (
            <button type="button" className="-mt-2 inline-flex items-center gap-1 text-sm font-semibold text-verde-600 hover:underline"
              onClick={() => setNuevoPaciente(true)}>
              <UserPlus size={14} /> El paciente es nuevo
            </button>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Médico">
              <select className="input" value={medicoId} onChange={(e) => { setMedicoId(e.target.value); setHoraSel(''); }}>
                <option value="">Elegí un médico</option>
                {medicos?.map((m) => <option key={m.id} value={m.id}>{m.apellido}, {m.nombre} — {m.especialidad}</option>)}
              </select>
            </Campo>
            <Campo label="Fecha">
              <input className="input" type="date" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setHoraSel(''); }} />
            </Campo>
          </div>
          {avisoEdad && <p className="-mt-1 border-l-[3px] border-amber-500 bg-amber-50 px-3 py-2 text-[14px] text-amber-900">{avisoEdad}</p>}
          <div>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="label mb-0">Horario libre</span>
              {medicoId && (
                <button type="button" onClick={buscarPrimerLibre} disabled={buscando}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-verde-600 hover:underline disabled:opacity-50">
                  <CalendarSearch size={15} /> {buscando ? 'Buscando…' : 'Buscar el primer horario libre'}
                </button>
              )}
            </div>
            <SelectorHorario medicoId={medicoId} fecha={fecha} valor={horaSel} onElegir={setHoraSel} />
            {horaSel && <p className="mt-2 text-[14px] text-tinta-700">Turno: <b>{fechaLarga(fecha)}, {hora(horaSel)} h</b>{medico ? ` con ${medico.apellido}` : ''}.</p>}
          </div>
          <Campo label="Motivo (opcional)">
            <input className="input" maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej: control de presión" />
          </Campo>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
            <BotonCarga cargando={guardando} className="btn-primario" type="submit">Dar turno</BotonCarga>
          </div>
        </form>
      )}
    </Modal>
  );
}

// ---------- Reprogramar ----------
export function ReprogramarModal({ turno, onCerrar, onListo }: {
  turno: Turno | null; onCerrar: () => void; onListo: () => void;
}) {
  const [fecha, setFecha] = useState(turno?.fecha || hoyISO());
  const [horaSel, setHoraSel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  if (!turno) return null;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!horaSel) return setError('Elegí el nuevo horario');
    setGuardando(true);
    try {
      await api.patch(`/turnos/${turno.id}/reprogramar`, { fecha, hora: horaSel });
      onListo();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto titulo="Reprogramar turno" onCerrar={onCerrar} ancho="max-w-xl">
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-sm text-tinta-700">
          <b>{turno.paciente}</b> con {turno.medico}. Ahora: {fechaCorta(turno.fecha)} a las {hora(turno.hora)}.
        </p>
        <AlertaError mensaje={error} />
        <Campo label="Nueva fecha">
          <input className="input" type="date" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setHoraSel(''); }} />
        </Campo>
        <Campo label="Nuevo horario">
          <SelectorHorario medicoId={turno.medico_id} fecha={fecha} valor={horaSel} onElegir={setHoraSel}
            horaPropia={fecha === turno.fecha ? turno.hora : undefined} />
        </Campo>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} type="submit">Reprogramar</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}
