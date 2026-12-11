import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, Cargando, EstadoBadge, Vacio } from '../components/ui';
import type { Columna } from '../components/AgendaLista';
import { fechaLarga, hora, hoyISO, sumarDias } from '../utils/formato';
import type { EstadoTurno, Horario, Medico, Turno } from '../types';

interface Resumen {
  hoy: string;
  totales: { pacientes: number; medicos: number; pacientes_nuevos_mes: number };
  turnosHoy: Turno[];
  porEstadoMes: { estado: EstadoTurno; cantidad: number }[];
}

const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const diaSemana = (f: string) => new Date(`${f}T12:00:00`).getDay() || 7;

// Cuántos turnos entran en un día según las franjas de los médicos
function capacidad(columnas: Columna[], fecha: string) {
  const d = diaSemana(fecha);
  return columnas.reduce((s, c) => s + c.horarios.filter((h) => h.dia_semana === d)
    .reduce((a, h) => a + Math.floor((aMin(h.hora_fin) - aMin(h.hora_inicio)) / h.duracion_turno), 0), 0);
}

// "con 3 médicos" o, si es uno solo, "con Diaz, Mariano"
function conQuien(turnos: Turno[]) {
  const medicos = [...new Set(turnos.map((t) => t.medico))];
  return medicos.length === 1 ? ` con ${medicos[0]}` : ` con ${medicos.length} médicos`;
}

export default function Dashboard() {
  const { usuario } = useAuth();
  const esMedico = usuario?.rol === 'MEDICO';
  const hoy = hoyISO();

  const { data, cargando, error } = useCarga(async () => {
    const [res, meds, semana] = await Promise.all([
      api.get('/dashboard'),
      api.get('/medicos', { params: { activos: 1 } }),
      api.get('/turnos', { params: { desde: sumarDias(hoy, 1), hasta: sumarDias(hoy, 7) } }),
    ]);
    let medicos: Medico[] = meds.data.data;
    if (esMedico) medicos = medicos.filter((m) => m.id === usuario?.medico_id);
    const hs = await Promise.all(medicos.map((m) => api.get('/horarios', { params: { medico_id: m.id } })));
    const columnas: Columna[] = medicos.map((m, i) => ({ medico: m, horarios: hs[i].data.data as Horario[] }));
    return { resumen: res.data.data as Resumen, columnas, semana: semana.data.data as Turno[] };
  });

  if (cargando) return <Cargando />;
  if (error || !data) return <AlertaError mensaje={error} />;
  const { resumen, columnas, semana } = data;

  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const activos = resumen.turnosHoy.filter((t) => t.estado !== 'CANCELADO');
  const porAtender = activos.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'CONFIRMADO');
  // los que siguen: desde 20 minutos antes de ahora (puede haber alguien en sala de espera)
  const proximos = porAtender.filter((t) => aMin(t.hora) >= minAhora - 20);
  const demorados = porAtender.filter((t) => aMin(t.hora) < minAhora - 20);
  const siguiente = proximos[0];

  const mes = (e: EstadoTurno) => Number(resumen.porEstadoMes.find((x) => x.estado === e)?.cantidad || 0);
  const cerrados = mes('ATENDIDO') + mes('AUSENTE');
  const ausentismo = cerrados ? Math.round((mes('AUSENTE') / cerrados) * 100) : 0;

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i + 1))
    .map((f) => ({ fecha: f, cap: capacidad(columnas, f), dados: semana.filter((t) => t.fecha === f && t.estado !== 'CANCELADO').length }))
    .filter((d) => d.cap > 0);

  return (
    <div>
      {/* resumen del día en una frase */}
      <div className="mb-8 border-b border-regla pb-6">
        <p className="text-[15px] text-tinta-500">Hoy, {fechaLarga(resumen.hoy).toLowerCase()}</p>
        <h1 className="mt-1 max-w-3xl text-[30px] font-bold leading-[1.2] tracking-tight">
          {activos.length === 0 ? 'No hay turnos para hoy.'
            : porAtender.length === 0 ? `Los ${activos.length} turnos de hoy ya están cerrados.`
              : `Quedan ${porAtender.length} de ${activos.length} turnos por atender${esMedico ? '' : conQuien(porAtender)}.`}
        </h1>
        {siguiente && (
          <p className="mt-2 text-[16px] text-tinta-700">
            Sigue {siguiente.paciente} a las <span className="tabular font-semibold">{hora(siguiente.hora)}</span>
            {!esMedico && <> con {siguiente.medico}</>}.
          </p>
        )}
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        {/* próximos turnos */}
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-bold">Próximos turnos</h2>
            <Link to={esMedico ? '/mi-agenda' : '/turnos'} className="text-[15px] font-semibold text-verde-600 underline-offset-4 hover:underline">
              {esMedico ? 'Abrir mi agenda' : 'Abrir la agenda'}
            </Link>
          </div>
          {demorados.length > 0 && (
            <p className="mb-3 border-l-[3px] border-amber-500 bg-amber-50 px-3 py-2 text-[14px] text-amber-900">
              {demorados.length === 1 ? 'Hay 1 turno' : `Hay ${demorados.length} turnos`} de más temprano sin marcar como atendido o ausente.
            </p>
          )}
          {proximos.length === 0 ? (
            <div className="tarjeta"><Vacio titulo="No quedan turnos por hoy" /></div>
          ) : (
            <ol className="tarjeta divide-y divide-regla-suave">
              {proximos.slice(0, 9).map((t) => (
                <li key={t.id} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 px-5 py-3">
                  <span className="tabular text-[17px] font-bold">{hora(t.hora)}</span>
                  <div className="min-w-0">
                    <Link to={`/pacientes/${t.paciente_id}`} className="block truncate font-semibold hover:underline">{t.paciente}</Link>
                    <p className="truncate text-[14px] text-tinta-500">{esMedico ? (t.motivo || 'Sin motivo cargado') : `${t.medico}, ${t.especialidad}`}</p>
                  </div>
                  <EstadoBadge estado={t.estado} />
                </li>
              ))}
              {proximos.length > 9 && (
                <li className="px-5 py-3 text-[14px] text-tinta-500">Y {proximos.length - 9} más en la agenda.</li>
              )}
            </ol>
          )}
        </section>

        <div className="space-y-10">
          {/* avance por médico */}
          {!esMedico && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Hoy por médico</h2>
              <ul className="space-y-4">
                {columnas.filter((c) => capacidad([c], hoy) > 0 || activos.some((t) => t.medico_id === c.medico.id)).map(({ medico: m }) => {
                  const suyos = activos.filter((t) => t.medico_id === m.id);
                  const hechos = suyos.filter((t) => t.estado === 'ATENDIDO' || t.estado === 'AUSENTE').length;
                  return (
                    <li key={m.id}>
                      <div className="flex items-baseline justify-between text-[15px]">
                        <span className="font-semibold">{m.apellido}, {m.nombre}</span>
                        <span className="tabular text-tinta-500">{suyos.length ? `${hechos} de ${suyos.length}` : 'sin turnos'}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-regla-suave">
                        <div className="h-full rounded-full bg-verde-600" style={{ width: suyos.length ? `${(hechos / suyos.length) * 100}%` : 0 }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* lugar disponible en la semana: lo que más pregunta la recepción */}
          <section>
            <h2 className="text-lg font-bold">Lugar en los próximos días</h2>
            <p className="mb-3 text-[14px] text-tinta-500">Turnos dados sobre los que entran en el horario de atención.</p>
            <ul className="divide-y divide-regla-suave border-y border-regla-suave">
              {dias.map((d) => {
                const pct = Math.min(100, Math.round((d.dados / d.cap) * 100));
                const lleno = pct >= 90;
                return (
                  <li key={d.fecha} className="grid grid-cols-[120px_1fr_76px] items-center gap-3 py-2 text-[14px]">
                    <span>{fechaLarga(d.fecha).split(' de ')[0]}</span>
                    <div className="h-2 rounded-full bg-regla-suave">
                      <div className={`h-full rounded-full ${lleno ? 'bg-ahora' : 'bg-verde-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={`tabular text-right ${lleno ? 'font-semibold text-ahora' : 'text-tinta-500'}`}>
                      {d.cap - d.dados > 1 ? `${d.cap - d.dados} libres` : d.cap - d.dados === 1 ? '1 libre' : 'completo'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* el mes en tres datos */}
          <section>
            <h2 className="mb-3 text-lg font-bold">Este mes</h2>
            <dl className="grid grid-cols-3 gap-4 text-[14px]">
              <div><dt className="text-tinta-500">Atendidos</dt><dd className="tabular text-2xl font-bold">{mes('ATENDIDO')}</dd></div>
              <div><dt className="text-tinta-500">Ausentismo</dt><dd className="tabular text-2xl font-bold">{ausentismo}%</dd></div>
              <div><dt className="text-tinta-500">Pacientes nuevos</dt><dd className="tabular text-2xl font-bold">{resumen.totales.pacientes_nuevos_mes}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
