import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Cargando, Confirmar, Encabezado, Modal, Vacio } from '../components/ui';

/**
 * Pantalla genérica de ABM para catálogos simples.
 * La uso dos veces: Obras sociales y Especialidades. Cambia solo la configuración.
 */
export interface CampoCatalogo { key: string; label: string; tipo?: 'texto' | 'activo' }
interface Config {
  titulo: string; descripcion: string; endpoint: string; singular: string;
  campos: CampoCatalogo[]; contador: { key: string; label: string };
}

type Fila = Record<string, string | number | null> & { id: number };

export default function Catalogo({ config }: { config: Config }) {
  const toast = useToast();
  const [editando, setEditando] = useState<Fila | null | undefined>(undefined);
  const [aBorrar, setABorrar] = useState<Fila | null>(null);
  const [procesando, setProcesando] = useState(false);
  const { data, cargando, error, recargar } = useCarga<Fila[]>(() => api.get(config.endpoint).then((r) => r.data.data), [config.endpoint]);

  const borrar = async () => {
    if (!aBorrar) return;
    setProcesando(true);
    try {
      await api.delete(`${config.endpoint}/${aBorrar.id}`);
      toast(`${config.singular} eliminada`);
      setABorrar(null);
      recargar();
    } catch (err) {
      toast(mensajeError(err), 'error');
      setABorrar(null);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div>
      <Encabezado titulo={config.titulo} descripcion={config.descripcion}
        acciones={<button className="btn-acento" onClick={() => setEditando(null)}><Plus size={16} /> Agregar</button>} />
      <AlertaError mensaje={error} />
      <div className="tarjeta overflow-x-auto">
        {cargando ? <Cargando /> : !data?.length ? <Vacio titulo="Todavía no hay registros" /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
              <tr>
                {config.campos.map((c) => <th key={c.key} className="px-4 py-3 font-medium">{c.label}</th>)}
                <th className="px-4 py-3 font-medium">{config.contador.label}</th><th />
              </tr>
            </thead>
            <tbody className="divide-y divide-tinta-100">
              {data.map((f) => (
                <tr key={f.id}>
                  {config.campos.map((c) => (
                    <td key={c.key} className={`px-4 py-3 ${c.key === 'nombre' ? 'font-medium' : ''}`}>
                      {c.tipo === 'activo' ? (f[c.key] ? 'Activa' : <span className="text-red-700">Inactiva</span>) : f[c.key] || '-'}
                    </td>
                  ))}
                  <td className="tabular px-4 py-3">{f[config.contador.key]}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button className="rounded p-1.5 text-tinta-500 hover:bg-tinta-100" onClick={() => setEditando(f)} aria-label="Editar"><Pencil size={16} /></button>
                      <button className="rounded p-1.5 text-tinta-500 hover:bg-red-50 hover:text-red-700" onClick={() => setABorrar(f)} aria-label="Eliminar"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando !== undefined && (
        <CatalogoModal config={config} fila={editando} onCerrar={() => setEditando(undefined)}
          onGuardado={() => { toast('Guardado'); setEditando(undefined); recargar(); }} />
      )}
      <Confirmar abierto={!!aBorrar} titulo={`Eliminar ${config.singular.toLowerCase()}`} textoBoton="Eliminar" cargando={procesando}
        onCancelar={() => setABorrar(null)} onConfirmar={borrar}
        mensaje={<>¿Eliminar <b>{aBorrar?.nombre}</b>? Si tiene registros asociados el sistema no lo va a permitir, para no dejar datos huérfanos.</>} />
    </div>
  );
}

function CatalogoModal({ config, fila, onCerrar, onGuardado }: {
  config: Config; fila: Fila | null; onCerrar: () => void; onGuardado: () => void;
}) {
  const [form, setForm] = useState<Record<string, string>>(
    Object.fromEntries(config.campos.map((c) => [c.key, String(fila?.[c.key] ?? (c.tipo === 'activo' ? 1 : ''))]))
  );
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      if (fila) await api.put(`${config.endpoint}/${fila.id}`, form);
      else await api.post(config.endpoint, form);
      onGuardado();
    } catch (err) {
      setErrores(erroresCampos(err));
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto titulo={`${fila ? 'Editar' : 'Agregar'} ${config.singular.toLowerCase()}`} onCerrar={onCerrar} ancho="max-w-md">
      <form onSubmit={enviar} className="space-y-4" noValidate>
        <AlertaError mensaje={error} />
        {config.campos.map((c, i) => (
          <Campo key={c.key} label={c.label} error={errores[c.key]}>
            {c.tipo === 'activo' ? (
              <select className="input" value={form[c.key]} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}>
                <option value="1">Activa</option><option value="0">Inactiva</option>
              </select>
            ) : (
              <input className="input" value={form[c.key]} autoFocus={i === 0} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })} />
            )}
          </Campo>
        ))}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} type="submit">Guardar</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}

// Configuraciones de los dos catálogos
export const OBRAS_SOCIALES: Config = {
  titulo: 'Obras sociales', descripcion: 'Coberturas que atiende el consultorio.', endpoint: '/obras-sociales', singular: 'Obra social',
  campos: [{ key: 'nombre', label: 'Nombre' }, { key: 'codigo', label: 'Código' }, { key: 'telefono', label: 'Teléfono' }, { key: 'activo', label: 'Estado', tipo: 'activo' }],
  contador: { key: 'cantidad_pacientes', label: 'Pacientes' },
};
export const ESPECIALIDADES: Config = {
  titulo: 'Especialidades', descripcion: 'Especialidades médicas disponibles.', endpoint: '/especialidades', singular: 'Especialidad',
  campos: [{ key: 'nombre', label: 'Nombre' }, { key: 'descripcion', label: 'Descripción' }],
  contador: { key: 'cantidad_medicos', label: 'Médicos' },
};
