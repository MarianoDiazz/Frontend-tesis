import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, UserX, UserCheck } from 'lucide-react';
import { api, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, Cargando, Confirmar, Encabezado, Modal, Vacio } from '../components/ui';
import PacienteForm from '../components/PacienteForm';
import type { ObraSocial, Paciente } from '../types';

interface Pagina { data: Paciente[]; total: number; page: number; paginas: number }

export default function Pacientes() {
  const { tieneRol } = useAuth();
  const toast = useToast();
  const puedeEditar = tieneRol('ADMIN', 'RECEPCIONISTA');
  const [buscar, setBuscar] = useState('');
  const [busquedaActiva, setBusquedaActiva] = useState('');
  const [obraSocial, setObraSocial] = useState('');
  const [activo, setActivo] = useState('1');
  const [page, setPage] = useState(1);
  const [editando, setEditando] = useState<Paciente | null | undefined>(undefined); // undefined = cerrado
  const [aBaja, setABaja] = useState<Paciente | null>(null);
  const [procesando, setProcesando] = useState(false);

  // espero 300 ms a que deje de tipear para buscar
  useEffect(() => {
    const t = setTimeout(() => { setBusquedaActiva(buscar); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [buscar]);

  const { data, cargando, error, recargar } = useCarga<Pagina>(
    () => api.get('/pacientes', { params: { buscar: busquedaActiva, obra_social_id: obraSocial, activo, page, limit: 15 } })
      .then((r) => r.data),
    [busquedaActiva, obraSocial, activo, page]
  );
  const { data: obras } = useCarga<ObraSocial[]>(() => api.get('/obras-sociales').then((r) => r.data.data));

  const darDeBaja = async () => {
    if (!aBaja) return;
    setProcesando(true);
    try {
      await api.delete(`/pacientes/${aBaja.id}`);
      toast(`${aBaja.apellido}, ${aBaja.nombre} quedó dado de baja`);
      setABaja(null);
      recargar();
    } catch (err) {
      toast(mensajeError(err), 'error');
    } finally {
      setProcesando(false);
    }
  };

  const reactivar = async (p: Paciente) => {
    try {
      await api.patch(`/pacientes/${p.id}/reactivar`);
      toast('Paciente reactivado');
      recargar();
    } catch (err) {
      toast(mensajeError(err), 'error');
    }
  };

  return (
    <div>
      <Encabezado titulo="Pacientes" descripcion={data ? `${data.total} pacientes encontrados` : undefined}
        acciones={puedeEditar && (
          <button className="btn-acento" onClick={() => setEditando(null)}><Plus size={16} /> Agregar paciente</button>
        )} />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-64 flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-tinta-500" />
          <input className="input pl-9" placeholder="Buscar por apellido, nombre o DNI"
            value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar paciente" />
        </div>
        <select className="input w-auto" value={obraSocial} onChange={(e) => { setObraSocial(e.target.value); setPage(1); }} aria-label="Obra social">
          <option value="">Todas las obras sociales</option>
          {obras?.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>
        <select className="input w-auto" value={activo} onChange={(e) => { setActivo(e.target.value); setPage(1); }} aria-label="Estado">
          <option value="1">Activos</option>
          <option value="0">Dados de baja</option>
          <option value="todos">Todos</option>
        </select>
      </div>

      <AlertaError mensaje={error} />
      <div className="tarjeta overflow-x-auto">
        {cargando && !data ? <Cargando /> : data?.data.length === 0 ? (
          <Vacio titulo="No hay pacientes con esos filtros">Probá con otra búsqueda o agregá uno nuevo.</Vacio>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
              <tr>
                <th className="px-4 py-3 font-medium">Paciente</th>
                <th className="px-4 py-3 font-medium">DNI</th>
                <th className="px-4 py-3 font-medium">Edad</th>
                <th className="px-4 py-3 font-medium">Obra social</th>
                <th className="px-4 py-3 font-medium">Teléfono</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className={`divide-y divide-tinta-100 ${cargando ? 'opacity-60' : ''}`}>
              {data?.data.map((p) => (
                <tr key={p.id} className="hover:bg-papel">
                  <td className="px-4 py-3">
                    <Link to={`/pacientes/${p.id}`} className="font-medium hover:text-verde-700 hover:underline">
                      {p.apellido}, {p.nombre}
                    </Link>
                    {!p.activo && <span className="ml-2 text-xs text-red-700">De baja</span>}
                  </td>
                  <td className="tabular px-4 py-3">{p.dni}</td>
                  <td className="tabular px-4 py-3">{p.edad}</td>
                  <td className="px-4 py-3">{p.obra_social || <span className="text-tinta-500">Particular</span>}</td>
                  <td className="px-4 py-3">{p.telefono || '-'}</td>
                  <td className="px-4 py-3">
                    {puedeEditar && (
                      <div className="flex justify-end gap-1">
                        <button className="rounded p-1.5 text-tinta-500 hover:bg-tinta-100 hover:text-tinta-900"
                          onClick={() => setEditando(p)} aria-label="Editar" title="Editar"><Pencil size={16} /></button>
                        {p.activo ? (
                          <button className="rounded p-1.5 text-tinta-500 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setABaja(p)} aria-label="Dar de baja" title="Dar de baja"><UserX size={16} /></button>
                        ) : (
                          <button className="rounded p-1.5 text-tinta-500 hover:bg-emerald-50 hover:text-emerald-700"
                            onClick={() => reactivar(p)} aria-label="Reactivar" title="Reactivar"><UserCheck size={16} /></button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.paginas > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-tinta-500">Página {data.page} de {data.paginas}</span>
          <div className="flex gap-2">
            <button className="btn-secundario btn-chico" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
            <button className="btn-secundario btn-chico" disabled={page >= data.paginas} onClick={() => setPage(page + 1)}>Siguiente</button>
          </div>
        </div>
      )}

      <Modal abierto={editando !== undefined} titulo={editando ? 'Editar paciente' : 'Agregar paciente'}
        onCerrar={() => setEditando(undefined)} ancho="max-w-2xl">
        <PacienteForm paciente={editando} onCancelar={() => setEditando(undefined)}
          onGuardado={(p) => { toast(editando ? 'Cambios guardados' : `${p.apellido}, ${p.nombre} agregado`); setEditando(undefined); recargar(); }} />
      </Modal>

      <Confirmar abierto={!!aBaja} titulo="Dar de baja al paciente" textoBoton="Dar de baja" cargando={procesando}
        onCancelar={() => setABaja(null)} onConfirmar={darDeBaja}
        mensaje={<>¿Dar de baja a <b>{aBaja?.apellido}, {aBaja?.nombre}</b>? Su historia clínica se conserva y se puede reactivar después.</>} />
    </div>
  );
}
