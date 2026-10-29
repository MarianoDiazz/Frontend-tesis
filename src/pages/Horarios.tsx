import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Cargando, Encabezado, Modal } from '../components/ui';
import { DIAS, hora } from '../utils/formato';
import type { Horario, Medico } from '../types';

// Franjas de atención semanales de cada médico. De acá salen los horarios para dar turnos.
export default function Horarios() {
  const { usuario, tieneRol } = useAuth();
  const toast = useToast();
  const esMedico = usuario?.rol === 'MEDICO';
  const puedeEditar = tieneRol('ADMIN') || esMedico;
  const [medicoId, setMedicoId] = useState(esMedico ? String(usuario?.medico_id) : '');
  const [nuevo, setNuevo] = useState(false);

  const { data: medicos } = useCarga<Medico[]>(() => api.get('/medicos', { params: { activos: 1 } }).then((r) => r.data.data));
  const idActual = medicoId || (medicos?.[0] ? String(medicos[0].id) : '');
  const { data: horarios, cargando, error, recargar } = useCarga<Horario[]>(
    () => (idActual ? api.get('/horarios', { params: { medico_id: idActual } }).then((r) => r.data.data) : Promise.resolve([])),
    [idActual]
  );

  const eliminar = async (h: Horario) => {
    try {
      await api.delete(`/horarios/${h.id}`);
      toast('Franja eliminada');
      recargar();
    } catch (err) {
      toast(mensajeError(err), 'error');
    }
  };

  const turnosPorSemana = horarios?.reduce((s, h) => {
    const [a, b] = [h.hora_inicio, h.hora_fin].map((x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)));
    return s + Math.floor((b - a) / h.duracion_turno);
  }, 0) || 0;

  return (
    <div>
      <Encabezado titulo="Horarios de atención" descripcion="Los turnos solo se pueden dar dentro de estas franjas."
        acciones={puedeEditar && idActual && <button className="btn-acento" onClick={() => setNuevo(true)}><Plus size={16} /> Agregar franja</button>} />

      {!esMedico && (
        <select className="input mb-6 w-auto min-w-64" value={idActual} onChange={(e) => setMedicoId(e.target.value)} aria-label="Médico">
          {medicos?.map((m) => <option key={m.id} value={m.id}>{m.apellido}, {m.nombre} — {m.especialidad}</option>)}
        </select>
      )}
      <AlertaError mensaje={error} />
      {cargando ? <Cargando /> : (
        <>
          <p className="mb-3 text-sm text-tinta-500"><span className="tabular font-medium text-tinta-900">{turnosPorSemana}</span> turnos posibles por semana</p>
          {/* semana de lunes a sábado */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((d) => {
              const delDia = horarios?.filter((h) => h.dia_semana === d) || [];
              return (
                <section key={d} className="tarjeta min-h-32 p-3">
                  <h3 className="mb-2 text-sm font-semibold">{DIAS[d]}</h3>
                  {delDia.length === 0 ? <p className="text-xs text-tinta-300">No atiende</p> : delDia.map((h) => (
                    <div key={h.id} className="group mb-2 rounded-md bg-verde-50 px-2.5 py-2 text-sm">
                      <div className="flex items-start justify-between">
                        <span className="tabular font-medium">{hora(h.hora_inicio)}–{hora(h.hora_fin)}</span>
                        {puedeEditar && (
                          <button onClick={() => eliminar(h)} className="text-tinta-300 hover:text-red-700" aria-label="Eliminar franja"><Trash2 size={14} /></button>
                        )}
                      </div>
                      <p className="text-xs text-tinta-500">Turnos de {h.duracion_turno} min</p>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        </>
      )}

      {nuevo && <FranjaModal medicoId={idActual} onCerrar={() => setNuevo(false)}
        onGuardada={() => { toast('Franja agregada'); setNuevo(false); recargar(); }} />}
    </div>
  );
}

function FranjaModal({ medicoId, onCerrar, onGuardada }: { medicoId: string; onCerrar: () => void; onGuardada: () => void }) {
  const [form, setForm] = useState({ dia_semana: '1', hora_inicio: '08:00', hora_fin: '12:00', duracion_turno: '20' });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.post('/horarios', { ...form, medico_id: medicoId });
      onGuardada();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto titulo="Agregar franja de atención" onCerrar={onCerrar} ancho="max-w-md">
      <form onSubmit={enviar} className="space-y-4">
        <AlertaError mensaje={error} />
        <Campo label="Día">
          <select className="input" value={form.dia_semana} onChange={set('dia_semana')}>
            {DIAS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
          </select>
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo label="Desde"><input className="input" type="time" value={form.hora_inicio} onChange={set('hora_inicio')} /></Campo>
          <Campo label="Hasta"><input className="input" type="time" value={form.hora_fin} onChange={set('hora_fin')} /></Campo>
        </div>
        <Campo label="Duración de cada turno">
          <select className="input" value={form.duracion_turno} onChange={set('duracion_turno')}>
            {[10, 15, 20, 30, 40, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}
          </select>
        </Campo>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} type="submit">Agregar franja</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}
