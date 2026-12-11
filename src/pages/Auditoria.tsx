import { api } from '../api/client';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, Cargando, Encabezado } from '../components/ui';
import { fechaHora, fechasEnTexto } from '../utils/formato';
import type { Auditoria as Registro } from '../types';

// Registro de quién hizo qué. Sirve para control interno y para detectar errores.
export default function Auditoria() {
  const { data, cargando, error } = useCarga<Registro[]>(() => api.get('/usuarios/auditoria', { params: { limite: 200 } }).then((r) => r.data.data));
  return (
    <div>
      <Encabezado titulo="Auditoría" descripcion="Últimas 200 acciones. El listado completo se descarga desde Reportes." />
      <AlertaError mensaje={error} />
      <div className="tarjeta overflow-x-auto">
        {cargando ? <Cargando /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
              <tr><th className="px-4 py-3 font-medium">Fecha</th><th className="px-4 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">Acción</th><th className="px-4 py-3 font-medium">Sobre</th><th className="px-4 py-3 font-medium">Detalle</th></tr>
            </thead>
            <tbody className="divide-y divide-tinta-100">
              {data?.map((a) => (
                <tr key={a.id}>
                  <td className="tabular whitespace-nowrap px-4 py-2.5">{fechaHora(a.fecha)}</td>
                  <td className="px-4 py-2.5">{a.usuario || '-'}</td>
                  <td className="px-4 py-2.5 font-medium">{a.accion}</td>
                  <td className="px-4 py-2.5">{a.entidad}{a.entidad_id ? ` #${a.entidad_id}` : ''}</td>
                  <td className="px-4 py-2.5 text-tinta-500">{fechasEnTexto(a.detalle)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
