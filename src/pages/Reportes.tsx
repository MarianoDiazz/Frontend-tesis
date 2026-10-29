import { useState } from 'react';
import { FileText, FileSpreadsheet, FileType2, Loader2 } from 'lucide-react';
import { api, descargar, mensajeErrorBlob } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { Campo, Encabezado } from '../components/ui';
import { hoyISO } from '../utils/formato';
import type { Medico, ObraSocial, Rol } from '../types';

type Filtro = 'fechas' | 'medico' | 'estado' | 'obra_social';
interface Reporte { id: string; titulo: string; detalle: string; roles: Rol[]; filtros: Filtro[] }

const REPORTES: Reporte[] = [
  { id: 'turnos', titulo: 'Turnos', detalle: 'Listado de turnos de un período con paciente, médico y estado.', roles: ['ADMIN', 'MEDICO', 'RECEPCIONISTA'], filtros: ['fechas', 'medico', 'estado'] },
  { id: 'pacientes', titulo: 'Padrón de pacientes', detalle: 'Datos de contacto y cobertura de los pacientes activos.', roles: ['ADMIN', 'RECEPCIONISTA'], filtros: ['obra_social'] },
  { id: 'obras-sociales', titulo: 'Turnos por obra social', detalle: 'Cuántos turnos se dieron y atendieron por cada cobertura.', roles: ['ADMIN', 'RECEPCIONISTA'], filtros: ['fechas'] },
  { id: 'productividad', titulo: 'Productividad por médico', detalle: 'Atendidos, ausentes, cancelados y porcentaje de ausentismo.', roles: ['ADMIN'], filtros: ['fechas'] },
  { id: 'auditoria', titulo: 'Auditoría', detalle: 'Últimas 1000 acciones registradas en el sistema.', roles: ['ADMIN'], filtros: [] },
];

const FORMATOS = [
  { id: 'pdf', texto: 'PDF', icono: FileText },
  { id: 'xlsx', texto: 'Excel', icono: FileSpreadsheet },
  { id: 'csv', texto: 'CSV', icono: FileType2 },
];

export default function Reportes() {
  const { usuario, tieneRol } = useAuth();
  const toast = useToast();
  const [desde, setDesde] = useState(hoyISO().slice(0, 8) + '01');
  const [hasta, setHasta] = useState(hoyISO());
  const [medicoId, setMedicoId] = useState('');
  const [estado, setEstado] = useState('');
  const [obraSocial, setObraSocial] = useState('');
  const [generando, setGenerando] = useState<string | null>(null);
  const { data: medicos } = useCarga<Medico[]>(() => api.get('/medicos').then((r) => r.data.data));
  const { data: obras } = useCarga<ObraSocial[]>(() => api.get('/obras-sociales').then((r) => r.data.data));

  const generar = async (r: Reporte, formato: string) => {
    if (desde > hasta) return toast('La fecha "desde" no puede ser posterior a "hasta"', 'error');
    setGenerando(`${r.id}-${formato}`);
    try {
      await descargar(`/reportes/${r.id}`, {
        formato,
        ...(r.filtros.includes('fechas') && { desde, hasta }),
        ...(r.filtros.includes('medico') && medicoId && { medico_id: medicoId }),
        ...(r.filtros.includes('estado') && estado && { estado }),
        ...(r.filtros.includes('obra_social') && obraSocial && { obra_social_id: obraSocial }),
      });
    } catch (err) {
      toast(await mensajeErrorBlob(err), 'error');
    } finally {
      setGenerando(null);
    }
  };

  const disponibles = REPORTES.filter((r) => usuario && r.roles.includes(usuario.rol));

  return (
    <div>
      <Encabezado titulo="Reportes" descripcion="Elegí los filtros y descargá en PDF, Excel o CSV." />

      <section className="tarjeta mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
        <Campo label="Desde"><input className="input" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></Campo>
        <Campo label="Hasta"><input className="input" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></Campo>
        {!tieneRol('MEDICO') && (
          <Campo label="Médico (turnos)">
            <select className="input" value={medicoId} onChange={(e) => setMedicoId(e.target.value)}>
              <option value="">Todos</option>
              {medicos?.map((m) => <option key={m.id} value={m.id}>{m.apellido}, {m.nombre}</option>)}
            </select>
          </Campo>
        )}
        <Campo label="Estado (turnos)">
          <select className="input" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {['PENDIENTE', 'CONFIRMADO', 'ATENDIDO', 'AUSENTE', 'CANCELADO'].map((e) => <option key={e} value={e}>{e[0] + e.slice(1).toLowerCase()}</option>)}
          </select>
        </Campo>
        {!tieneRol('MEDICO') && (
          <Campo label="Obra social (padrón)">
            <select className="input" value={obraSocial} onChange={(e) => setObraSocial(e.target.value)}>
              <option value="">Todas</option>
              {obras?.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
          </Campo>
        )}
      </section>

      <ul className="tarjeta divide-y divide-tinta-100">
        {disponibles.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-medium">{r.titulo}</h2>
              <p className="text-sm text-tinta-500">{r.detalle}</p>
            </div>
            <div className="flex gap-2">
              {FORMATOS.map(({ id, texto, icono: Icono }) => (
                <button key={id} className="btn-secundario btn-chico" disabled={!!generando} onClick={() => generar(r, id)}>
                  {generando === `${r.id}-${id}` ? <Loader2 size={14} className="animate-spin" /> : <Icono size={14} />} {texto}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {tieneRol('ADMIN', 'MEDICO') && (
        <p className="mt-4 text-sm text-tinta-500">La historia clínica de cada paciente se descarga desde su ficha.</p>
      )}
    </div>
  );
}
