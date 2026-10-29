import { useState, type FormEvent } from 'react';
import { Plus, Pencil, UserX } from 'lucide-react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Cargando, Confirmar, Encabezado, Modal } from '../components/ui';
import { ReglasClave } from '../components/ReglasClave';
import { fechaHora } from '../utils/formato';
import type { Usuario } from '../types';

const ROLES = [{ id: 1, nombre: 'Administración' }, { id: 2, nombre: 'Médico' }, { id: 3, nombre: 'Recepción' }];

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const toast = useToast();
  const [rol, setRol] = useState('');
  const [editando, setEditando] = useState<Usuario | null | undefined>(undefined);
  const [aBaja, setABaja] = useState<Usuario | null>(null);
  const [procesando, setProcesando] = useState(false);
  const { data, cargando, error, recargar } = useCarga<Usuario[]>(
    () => api.get('/usuarios', { params: { rol_id: rol } }).then((r) => r.data.data), [rol]
  );

  const baja = async () => {
    if (!aBaja) return;
    setProcesando(true);
    try {
      await api.delete(`/usuarios/${aBaja.id}`);
      toast('Usuario dado de baja');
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
      <Encabezado titulo="Usuarios" descripcion="Quiénes pueden entrar al sistema y con qué permisos."
        acciones={<button className="btn-acento" onClick={() => setEditando(null)}><Plus size={16} /> Agregar usuario</button>} />
      <select className="input mb-4 w-auto" value={rol} onChange={(e) => setRol(e.target.value)} aria-label="Rol">
        <option value="">Todos los roles</option>
        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
      </select>
      <AlertaError mensaje={error} />
      <div className="tarjeta overflow-x-auto">
        {cargando ? <Cargando /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
              <tr><th className="px-4 py-3 font-medium">Usuario</th><th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Último ingreso</th><th className="px-4 py-3 font-medium">Estado</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-tinta-100">
              {data?.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3"><p className="font-medium">{u.apellido}, {u.nombre}</p><p className="text-xs text-tinta-500">{u.email}</p></td>
                  <td className="px-4 py-3">{ROLES.find((r) => r.id === u.rol_id)?.nombre}</td>
                  <td className="tabular px-4 py-3">{u.ultimo_login ? fechaHora(u.ultimo_login) : <span className="text-tinta-500">Nunca</span>}</td>
                  <td className="px-4 py-3">{u.activo ? 'Activo' : <span className="text-red-700">De baja</span>}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button className="rounded p-1.5 text-tinta-500 hover:bg-tinta-100" onClick={() => setEditando(u)} aria-label="Editar"><Pencil size={16} /></button>
                      {!!u.activo && u.id !== yo?.id && (
                        <button className="rounded p-1.5 text-tinta-500 hover:bg-red-50 hover:text-red-700" onClick={() => setABaja(u)} aria-label="Dar de baja"><UserX size={16} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editando !== undefined && (
        <UsuarioModal usuario={editando} onCerrar={() => setEditando(undefined)}
          onGuardado={() => { toast('Usuario guardado'); setEditando(undefined); recargar(); }} />
      )}
      <Confirmar abierto={!!aBaja} titulo="Dar de baja al usuario" textoBoton="Dar de baja" cargando={procesando}
        onCancelar={() => setABaja(null)} onConfirmar={baja}
        mensaje={<>¿Dar de baja a <b>{aBaja?.email}</b>? No va a poder entrar más al sistema. Su historial queda guardado.</>} />
    </div>
  );
}

function UsuarioModal({ usuario, onCerrar, onGuardado }: { usuario: Usuario | null; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState({
    nombre: usuario?.nombre || '', apellido: usuario?.apellido || '', email: usuario?.email || '',
    rol_id: String(usuario?.rol_id || 3), password: '', activo: String(usuario?.activo ?? 1),
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const esMedico = usuario?.rol_id === 2;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      if (usuario) await api.put(`/usuarios/${usuario.id}`, form);
      else {
        const { activo: _a, ...datos } = form;
        void _a;
        await api.post('/usuarios', datos);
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
    <Modal abierto titulo={usuario ? 'Editar usuario' : 'Agregar usuario'} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-4" noValidate>
        <AlertaError mensaje={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Apellido" error={errores.apellido}><input className="input" value={form.apellido} onChange={set('apellido')} autoFocus /></Campo>
          <Campo label="Nombre" error={errores.nombre}><input className="input" value={form.nombre} onChange={set('nombre')} /></Campo>
        </div>
        <Campo label="Email" error={errores.email}><input className="input" type="email" value={form.email} onChange={set('email')} /></Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Rol" error={errores.rol_id} ayuda={!usuario ? 'Los médicos se agregan desde Médicos' : undefined}>
            <select className="input" value={form.rol_id} onChange={set('rol_id')} disabled={esMedico}>
              {ROLES.filter((r) => r.id !== 2 || esMedico).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
          </Campo>
          {usuario && (
            <Campo label="Estado"><select className="input" value={form.activo} onChange={set('activo')}>
              <option value="1">Activo</option><option value="0">De baja</option></select></Campo>
          )}
        </div>
        <Campo label={usuario ? 'Nueva contraseña (dejar vacío para no cambiarla)' : 'Contraseña inicial'} error={errores.password}>
          <input className="input" type="text" value={form.password} onChange={set('password')} />
        </Campo>
        {(form.password || !usuario) && <ReglasClave clave={form.password} />}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} type="submit">Guardar</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}
