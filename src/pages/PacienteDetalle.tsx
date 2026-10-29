import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileDown, Lock, Plus } from 'lucide-react';
import { api, descargar, mensajeErrorBlob } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, Cargando, EstadoBadge, Vacio } from '../components/ui';
import { fechaCorta, fechaLarga, hora, hoyISO } from '../utils/formato';
import { NuevoTurnoModal } from '../components/TurnoModales';
import type { Consulta, Paciente, Turno } from '../types';

interface Historia { paciente: Paciente; consultas: Consulta[]; turnos: Turno[] }

export default function PacienteDetalle() {
  const { id } = useParams();
  const { tieneRol } = useAuth();
  const toast = useToast();
  const veClinica = tieneRol('ADMIN', 'MEDICO'); // la historia clínica es información sensible
  const [pestaña, setPestaña] = useState<'historia' | 'turnos'>(veClinica ? 'historia' : 'turnos');
  const puedeDarTurno = tieneRol('ADMIN', 'RECEPCIONISTA');
  const [darTurno, setDarTurno] = useState(false);

  const { data, cargando, error, recargar } = useCarga<Historia>(async () => {
    if (veClinica) return (await api.get(`/pacientes/${id}/historia`)).data.data;
    const [p, t] = await Promise.all([api.get(`/pacientes/${id}`), api.get('/turnos', { params: { paciente_id: id } })]);
    return { paciente: p.data.data, turnos: t.data.data, consultas: [] };
  }, [id]);

  const exportar = async () => {
    try {
      await descargar(`/reportes/historia/${id}`, { formato: 'pdf' });
    } catch (err) {
      toast(await mensajeErrorBlob(err), 'error');
    }
  };

  if (cargando) return <Cargando />;
  if (error || !data) return <AlertaError mensaje={error} />;
  const p = data.paciente;
  const turnos = [...data.turnos].sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
  // el turno que viene: el más cercano de hoy en adelante que siga abierto
  const proximo = [...data.turnos]
    .filter((t) => t.fecha >= hoyISO() && (t.estado === 'PENDIENTE' || t.estado === 'CONFIRMADO'))
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))[0];

  return (
    <div>
      <Link to="/pacientes" className="mb-4 inline-flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900">
        <ArrowLeft size={15} /> Pacientes
      </Link>

      <div className="tarjeta mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight">{p.apellido}, {p.nombre}</h1>
            <p className="mt-1 text-sm text-tinta-500">
              DNI {p.dni} — {p.edad} años — {p.obra_social ? `${p.obra_social} (afiliado ${p.nro_afiliado})` : 'Particular'}
            </p>
            {!p.activo && <p className="mt-2 text-sm font-semibold text-ahora">Paciente dado de baja</p>}
            <p className="mt-3 text-[15px]">
              {proximo
                ? <>Próximo turno: <b>{fechaLarga(proximo.fecha)}, {hora(proximo.hora)} h</b> con {proximo.medico}.</>
                : <span className="text-tinta-500">No tiene turnos pendientes.</span>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {puedeDarTurno && !!p.activo && (
              <button className="btn-primario" onClick={() => setDarTurno(true)}><Plus size={16} /> Dar turno</button>
            )}
            {veClinica && (
              <button className="btn-secundario" onClick={exportar}><FileDown size={16} /> Historia clínica en PDF</button>
            )}
          </div>
        </div>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-4">
          {[
            ['Nacimiento', fechaCorta(p.fecha_nacimiento)],
            ['Teléfono', p.telefono || '-'],
            ['Email', p.email || '-'],
            ['Dirección', p.direccion || '-'],
          ].map(([k, v]) => (
            <div key={k}><dt className="text-xs text-tinta-500">{k}</dt><dd className="mt-0.5 break-words">{v}</dd></div>
          ))}
        </dl>
      </div>

      <div className="mb-4 flex gap-1 border-b border-tinta-100" role="tablist">
        {(veClinica ? ['historia', 'turnos'] as const : ['turnos'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={pestaña === t} onClick={() => setPestaña(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${pestaña === t ? 'border-verde-600 text-tinta-900' : 'border-transparent text-tinta-500 hover:text-tinta-900'}`}>
            {t === 'historia' ? `Historia clínica (${data.consultas.length})` : `Turnos (${data.turnos.length})`}
          </button>
        ))}
      </div>

      {!veClinica && (
        <p className="mb-4 flex items-center gap-2 text-sm text-tinta-500">
          <Lock size={14} /> La historia clínica solo la ven los médicos y la administración.
        </p>
      )}

      {pestaña === 'historia' ? (
        data.consultas.length === 0 ? <div className="tarjeta"><Vacio titulo="Sin consultas registradas" /></div> : (
          // línea de tiempo de consultas
          <ol className="relative space-y-4 border-l-2 border-verde-100 pl-6">
            {data.consultas.map((c) => (
              <li key={c.id} className="relative">
                <span className="absolute -left-[31px] top-5 size-3 rounded-full border-2 border-white bg-verde-500" />
                <article className="tarjeta p-5">
                  <header className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold">{c.diagnostico}</h3>
                    <span className="tabular text-sm text-tinta-500">{fechaCorta(c.fecha)} {hora(c.hora)}</span>
                  </header>
                  <p className="text-xs text-tinta-500">{c.medico} — {c.especialidad}</p>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-tinta-500">Motivo</dt><dd>{c.motivo_consulta}</dd></div>
                    {c.tratamiento && <div><dt className="text-xs text-tinta-500">Tratamiento</dt><dd>{c.tratamiento}</dd></div>}
                    {c.indicaciones && <div><dt className="text-xs text-tinta-500">Indicaciones</dt><dd>{c.indicaciones}</dd></div>}
                    {(c.peso_kg || c.presion) && (
                      <div><dt className="text-xs text-tinta-500">Signos</dt>
                        <dd className="tabular">{c.peso_kg && `${Number(c.peso_kg)} kg`}{c.peso_kg && c.presion && ' — '}{c.presion && `TA ${c.presion}`}</dd></div>
                    )}
                  </dl>
                </article>
              </li>
            ))}
          </ol>
        )
      ) : (
        <div className="tarjeta overflow-x-auto">
          {turnos.length === 0 ? <Vacio titulo="Todavía no tiene turnos" /> : (
            <table className="w-full text-sm">
              <thead className="border-b border-tinta-100 text-left text-xs text-tinta-500">
                <tr><th className="px-4 py-3 font-medium">Fecha</th><th className="px-4 py-3 font-medium">Médico</th>
                  <th className="px-4 py-3 font-medium">Motivo</th><th className="px-4 py-3 font-medium">Estado</th></tr>
              </thead>
              <tbody className="divide-y divide-tinta-100">
                {turnos.map((t) => (
                  <tr key={t.id}>
                    <td className="tabular px-4 py-3">{fechaCorta(t.fecha)} {hora(t.hora)}</td>
                    <td className="px-4 py-3">{t.medico}<span className="block text-xs text-tinta-500">{t.especialidad}</span></td>
                    <td className="px-4 py-3">{t.motivo || '-'}</td>
                    <td className="px-4 py-3"><EstadoBadge estado={t.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {darTurno && (
        <NuevoTurnoModal abierto inicial={{ paciente: p }} onCerrar={() => setDarTurno(false)}
          onCreado={(t) => { toast(`Turno dado: ${fechaLarga(t.fecha)}, ${hora(t.hora)} con ${t.medico}`); setDarTurno(false); recargar(); }} />
      )}
    </div>
  );
}
