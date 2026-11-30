import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo, Cargando, Modal, Vacio } from '../components/ui';
import AgendaDia, { type Columna } from '../components/AgendaDia';
import AgendaLista, { SelectorVista } from '../components/AgendaLista';
import { useVistaAgenda } from '../hooks/useVistaAgenda';
import DetalleTurno from '../components/DetalleTurno';
import { atiendeEseDia } from './Turnos';
import { fechaLarga, hora, hoyISO, sumarDias } from '../utils/formato';
import type { Turno } from '../types';

// Agenda del médico logueado: su día en grilla y el siguiente paciente a mano
export default function MiAgenda() {
  const { usuario } = useAuth();
  const toast = useToast();
  const [fecha, setFecha] = useState(hoyISO());
  const [abierto, setAbierto] = useState<Turno | null>(null);
  const [atendiendo, setAtendiendo] = useState<Turno | null>(null);
  const [vista, setVista] = useVistaAgenda();

  // Enlace del asistente: /mi-agenda?fecha=aaaa-mm-dd
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const f = params.get('fecha');
    if (!f) return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) setFecha(f);
    setParams({}, { replace: true });
  }, [params, setParams]);

  const { data: columna } = useCarga<Columna>(async () => {
    const [m, h] = await Promise.all([
      api.get(`/medicos/${usuario?.medico_id}`),
      api.get('/horarios', { params: { medico_id: usuario?.medico_id } }),
    ]);
    return { medico: m.data.data, horarios: h.data.data };
  }, [usuario?.medico_id]);
  const { data: turnos, cargando, error, recargar } = useCarga<Turno[]>(
    () => api.get('/turnos', { params: { desde: fecha, hasta: fecha } }).then((r) => r.data.data), [fecha]
  );

  const lista = turnos?.filter((t) => t.estado !== 'CANCELADO') || [];
  const esperando = lista.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'CONFIRMADO');
  const atendidos = lista.filter((t) => t.estado === 'ATENDIDO').length;
  // el siguiente es el primero que todavía no pasó (con 20 min de tolerancia); si no, el más atrasado
  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  const siguiente = fecha === hoyISO()
    ? esperando.find((t) => aMin(t.hora) >= minAhora - 20) || esperando[0]
    : undefined;
  const demorado = siguiente && aMin(siguiente.hora) < minAhora - 20;
  const esHoy = fecha === hoyISO();

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-4 border-b border-regla pb-5">
        <div className="mr-auto">
          <p className="text-[15px] text-tinta-500">Mi agenda</p>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">{fechaLarga(fecha)}</h1>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn-secundario px-2.5" onClick={() => setFecha(sumarDias(fecha, -1))} aria-label="Día anterior"><ChevronLeft size={18} /></button>
          <button className="btn-secundario" onClick={() => setFecha(hoyISO())} disabled={esHoy}>Hoy</button>
          <button className="btn-secundario px-2.5" onClick={() => setFecha(sumarDias(fecha, 1))} aria-label="Día siguiente"><ChevronRight size={18} /></button>
          <input type="date" className="input ml-1 w-auto" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} aria-label="Elegir fecha" />
        </div>
        <SelectorVista vista={vista} onCambiar={setVista} />
      </div>

      <AlertaError mensaje={error} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className={cargando ? 'opacity-70' : ''}>
          {!columna || (cargando && !turnos) ? <Cargando /> : !atiendeEseDia([columna], fecha) && lista.length === 0 ? (
            <div className="tarjeta"><Vacio titulo="No atendés este día">Tus días de atención están en Horarios.</Vacio></div>
          ) : (
            vista === 'grilla'
              ? <AgendaDia fecha={fecha} columnas={[columna]} turnos={turnos || []} onTurno={setAbierto} reservado={15} />
              : <AgendaLista columnas={[columna]} turnos={turnos || []} onTurno={setAbierto} reservado={15} />
          )}
        </div>

        {/* columna derecha: quién sigue */}
        <aside className="lg:sticky lg:top-24">
          {siguiente ? (
            <section className="tarjeta overflow-hidden">
              <div className="border-b border-regla bg-verde-600 px-5 py-3 text-white">
                <p className="text-[14px]">{demorado ? 'Pendiente de más temprano' : 'Siguiente paciente'}, {hora(siguiente.hora)} h</p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xl font-bold leading-tight tracking-tight">{siguiente.paciente}</p>
                <p className="mt-1 text-[14px] text-tinta-500">DNI {siguiente.paciente_dni}, {siguiente.obra_social || 'Particular'}</p>
                <p className="mt-3 text-[15px]">{siguiente.motivo || 'Sin motivo cargado'}</p>
                <div className="mt-4 flex gap-2">
                  <button className="btn-primario flex-1" onClick={() => setAtendiendo(siguiente)}>Atender</button>
                  <Link to={`/pacientes/${siguiente.paciente_id}`} className="btn-secundario">Historia clínica</Link>
                </div>
              </div>
            </section>
          ) : (
            <section className="tarjeta px-5 py-4 text-[15px] text-tinta-700">
              {esHoy ? (lista.length ? 'No quedan pacientes por atender hoy.' : 'Hoy no tenés turnos.') : 'Elegí el día de hoy para ver quién sigue.'}
            </section>
          )}
          <p className="mt-4 text-[14px] text-tinta-500">
            <b className="tabular text-tinta-900">{atendidos}</b> atendidos de <b className="tabular text-tinta-900">{lista.length}</b> turnos.
            {esperando.length > 0 && <> Quedan <b className="tabular text-tinta-900">{esperando.length}</b>.</>}
          </p>
        </aside>
      </div>

      <DetalleTurno turno={abierto} onCerrar={() => setAbierto(null)} onCambio={recargar}
        onAtender={(t) => { setAbierto(null); setAtendiendo(t); }} />

      {atendiendo && (
        <ConsultaModal turno={atendiendo} onCerrar={() => setAtendiendo(null)}
          onGuardada={() => { toast(`Consulta de ${atendiendo.paciente} guardada`); setAtendiendo(null); recargar(); }} />
      )}
    </div>
  );
}

function ConsultaModal({ turno, onCerrar, onGuardada }: { turno: Turno; onCerrar: () => void; onGuardada: () => void }) {
  const [form, setForm] = useState({
    motivo_consulta: turno.motivo || '', diagnostico: '', tratamiento: '', indicaciones: '', peso_kg: '', presion: '',
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setErrores({});
    try {
      await api.post('/consultas', { ...form, turno_id: turno.id });
      onGuardada();
    } catch (err) {
      setErrores(erroresCampos(err));
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal abierto titulo={`Consulta — ${turno.paciente}`} onCerrar={onCerrar} ancho="max-w-2xl">
      <form onSubmit={enviar} className="space-y-4" noValidate>
        <AlertaError mensaje={error} />
        <Campo label="Motivo de consulta" error={errores.motivo_consulta}>
          <input className="input" value={form.motivo_consulta} onChange={set('motivo_consulta')} autoFocus />
        </Campo>
        <Campo label="Diagnóstico" error={errores.diagnostico}>
          <input className="input" value={form.diagnostico} onChange={set('diagnostico')} />
        </Campo>
        <Campo label="Tratamiento" error={errores.tratamiento}>
          <textarea className="input min-h-20" value={form.tratamiento} onChange={set('tratamiento')} placeholder="Medicación, dosis, estudios…" />
        </Campo>
        <Campo label="Indicaciones al paciente" error={errores.indicaciones}>
          <textarea className="input min-h-16" value={form.indicaciones} onChange={set('indicaciones')} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Peso (kg)" error={errores.peso_kg}>
            <input className="input tabular" inputMode="decimal" value={form.peso_kg} onChange={set('peso_kg')} />
          </Campo>
          <Campo label="Presión arterial" error={errores.presion} ayuda="Formato 120/80">
            <input className="input tabular" value={form.presion} onChange={set('presion')} />
          </Campo>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <BotonCarga cargando={guardando} className="btn-acento" type="submit">Guardar y marcar atendido</BotonCarga>
        </div>
      </form>
    </Modal>
  );
}
