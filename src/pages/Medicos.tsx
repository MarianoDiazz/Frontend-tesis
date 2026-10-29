import { useState, type FormEvent } from 'react';
import { Plus, Pencil, UserX } from 'lucide-react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Cargando, Confirmar, Encabezado, Modal, Vacio } from '../components/ui';
import { ReglasClave } from '../components/ReglasClave';
import type { Especialidad, Medico } from '../types';

export default function Medicos() {
  const { tieneRol } = useAuth();
  const toast = useToast();
  const esAdmin = tieneRol('ADMIN');
  const [editando, setEditando] = useState<Medico | null | undefined>(undefined);
  const [aBaja, setABaja] = useState<Medico | null>(null);
  const [procesando, setProcesando] = useState(false);
  const { data, cargando, error, recargar } = useCarga<Medico[]>(() => api.get('/medicos').then((r) => r.data.data));

  const baja = async () => {
    if (!aBaja) return;
    setProcesando(true);
    try {
      await api.delete(`/medicos/${aBaja.id}`);
      toast('Médico dado de baja');
      setABaja(null);
      recargar();
    } catch (err) {
      toast(mensajeError(err), 'error');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div>
      <Encabezado titulo="Médicos" descripcion="Profesionales del consultorio. Cada médico tiene su usuario para entrar al sistema."
        acciones={esAdmin && <button className="btn-acento" onClick={() => setEditando(null)}><Plus size={16} /> Agregar médico</button>} />
      <AlertaError mensaje={error} />
      <div className="tarjeta overflow-x-auto">
        {cargando ? <Cargando /> : !data?.length ? <Vacio titulo="Todavía no hay médicos cargados" /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
              <tr><th className="px-4 py-3 font-medium">Médico</th><th className="px-4 py-3 font-medium">Especialidad</th>
                <th className="px-4 py-3 font-medium">Matrícula</th><th className="px-4 py-3 font-medium">Contacto</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-tinta-100">
              {data.map((m) => (
                <tr key={m.id} className={m.activo ? '' : 'opacity-50'}>
                  <td className="px-4 py-3 font-medium">{m.apellido}, {m.nombre}{!m.activo && <span className="ml-2 text-xs text-red-700">De baja</span>}</td>
                  <td className="px-4 py-3">{m.especialidad}</td>
                  <td className="tabular px-4 py-3">{m.matricula}</td>
                  <td className="px-4 py-3">{m.email}<span className="block text-xs text-tinta-500">{m.telefono || ''}</span></td>
                  <td className="px-4 py-3">
                    {esAdmin && (
                      <div className="flex justify-end gap-1">
                        <button className="rounded p-1.5 text-tinta-500 hover:bg-tinta-100" onClick={() => setEditando(m)} aria-label="Editar"><Pencil size={16} /></button>
                        {!!m.activo && <button className="rounded p-1.5 text-tinta-500 hover:bg-red-50 hover:text-red-700" onClick={() => setABaja(m)} aria-label="Dar de baja"><UserX size={16} /></button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando !== undefined && (
        <MedicoModal medico={editando} onCerrar={() => setEditando(undefined)}
          onGuardado={() => { toast(editando ? 'Cambios guardados' : 'Médico agregado'); setEditando(undefined); recargar(); }} />
      )}
      <Confirmar abierto={!!aBaja} titulo="Dar de baja al médico" textoBoton="Dar de baja" cargando={procesando}
        onCancelar={() => setABaja(null)} onConfirmar={baja}
        mensaje={<>¿Dar de baja a <b>{aBaja?.apellido}, {aBaja?.nombre}</b>? No va a poder entrar al sistema ni recibir turnos. Si tiene turnos pendientes, primero hay que reprogramarlos.</>} />
    </div>
  );
}

function MedicoModal({ medico, onCerrar, onGuardado }: { medico: Medico | null; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState({
    nombre: medico?.nombre || '', apellido: medico?.apellido || '', email: medico?.email || '', password: '',
    matricula: medico?.matricula || '', especialidad_id: String(medico?.especialidad_id || ''), telefono: medico?.telefono || '',
    activo: String(medico?.activo ?? 1),
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { data: especialidades } = useCarga<Especialidad[]>(() => api.get('/especialidades').then((r) => r.data.data));
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      if (medico) {
        const { password: _omit, ...datos } = form; // la clave se cambia desde Usuarios
        void _omit;
        await api.put(`/medicos/${medico.id}`, datos);
      } else {
        const { activo: _a, ...datos } = form;
        void _a;
        await api.post('/medicos', datos);
      }
      onGuardado();
    } catch (err) {
      setErrores(erroresCampos(err));
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto titulo={medico ? 'Editar médico' : 'Agregar médico'} onCerrar={onCerrar} ancho="max-w-2xl">
      <form onSubmit={enviar} noValidate>
        <AlertaError mensaje={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Apellido" error={errores.apellido}><input className="input" value={form.apellido} onChange={set('apellido')} autoFocus /></Campo>
          <Campo label="Nombre" error={errores.nombre}><input className="input" value={form.nombre} onChange={set('nombre')} /></Campo>
          <Campo label="Especialidad" error={errores.especialidad_id}>
            <select className="input" value={form.especialidad_id} onChange={set('especialidad_id')}>
              <option value="">Elegí una</option>
              {especialidades?.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Matrícula" error={errores.matricula}><input className="input" value={form.matricula} onChange={set('matricula')} placeholder="MP-12345" /></Campo>
          <Campo label="Email (para entrar al sistema)" error={errores.email}><input className="input" type="email" value={form.email} onChange={set('email')} /></Campo>
          <Campo label="Teléfono" error={errores.telefono}><input className="input" value={form.telefono} onChange={set('telefono')} /></Campo>
          {!medico ? (
            <div className="sm:col-span-2">
              <Campo label="Contraseña inicial" error={errores.password}>
                <input className="input" type="text" value={form.password} onChange={set('password')} />
              </Campo>
              <div className="mt-2"><ReglasClave clave={form.password} /></div>
            </div>
          ) : (
            <Campo label="Estado">
              <select className="input" value={form.activo} onChange={set('activo')}>
                <option value="1">Activo</option><option value="0">De baja</option>
              </select>
            </Campo>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} type="submit">{medico ? 'Guardar cambios' : 'Agregar médico'}</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}
