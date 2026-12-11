import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Bone, Baby, Clock, HeartPulse, Mail, MapPin, Menu, MessageCircle, ShieldCheck, Stethoscope, Users, X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Marca } from '../components/Layout';

/**
 * Página de inicio pública (antes de iniciar sesión): quiénes somos, misión, especialidades,
 * profesionales, obras sociales y contacto. Médicos, especialidades y horarios salen de la base
 * (GET /api/publico/consultorio); los textos y datos de contacto se editan acá abajo.
 * Animaciones: la portada entra escalonada y el resto aparece al hacer scroll (.entrar / .revelar en index.css).
 */

// ---- Datos del consultorio: editar con los reales ----
const RECEPCION = {
  nombre: 'Isaías',
  telefono: '3865 32-3306',
  whatsapp: '5493865323306', // formato internacional para wa.me: 54 + 9 + característica + número
};
const CONSULTORIO = {
  nombre: 'Consultorio',
  direccion: 'Av. Mitre 123, Concepción, Tucumán',
  email: 'turnos@consultorio.com',
  atencion: 'Lunes a viernes de 8 a 20 h · Sábados de 9 a 12 h',
};

const QUIENES_SOMOS = [
  'Somos un consultorio de atención ambulatoria formado por profesionales de distintas especialidades que trabajan en equipo.',
  'Cada paciente tiene una única historia clínica que comparten sus médicos, y cada turno queda registrado desde que se pide hasta que se atiende.',
];

const PILARES = [
  { icono: HeartPulse, titulo: 'Misión', texto: 'Brindar atención médica de calidad, humana y puntual, acompañando a cada paciente y a su familia en el cuidado de su salud.' },
  { icono: Stethoscope, titulo: 'Visión', texto: 'Ser el consultorio de referencia de la zona por la confianza de nuestros pacientes y la organización de nuestra atención.' },
  { icono: ShieldCheck, titulo: 'Valores', texto: 'Respeto, compromiso, confidencialidad de los datos de salud y trabajo en equipo entre profesionales.' },
];
// ------------------------------------------------------

const MENSAJE_TURNO = `Hola ${RECEPCION.nombre}, quisiera pedir un turno en el consultorio.`;
const LINK_WHATSAPP = `https://wa.me/${RECEPCION.whatsapp}?text=${encodeURIComponent(MENSAJE_TURNO)}`;

interface DatosPublicos {
  medicos: { nombre: string; apellido: string; especialidad: string; horarios: { dia_semana: number; hora_inicio: string; hora_fin: string }[] }[];
  especialidades: { nombre: string; descripcion: string | null }[];
  obras_sociales: string[];
}

const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DIAS_CORTOS = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const SECCIONES = [
  { id: 'nosotros', texto: 'Quiénes somos' },
  { id: 'especialidades', texto: 'Especialidades' },
  { id: 'profesionales', texto: 'Profesionales' },
  { id: 'contacto', texto: 'Contacto' },
];

// cada especialidad con su ícono y color (las que no estén acá usan el estetoscopio)
const ICONO_ESPECIALIDAD: Record<string, typeof Stethoscope> = {
  'Cardiología': HeartPulse, 'Pediatría': Baby, 'Traumatología': Bone, 'Clínica Médica': Stethoscope,
};
const TINTES = [
  'bg-rose-50 text-rose-600', 'bg-emerald-50 text-emerald-600', 'bg-sky-50 text-sky-600', 'bg-amber-50 text-amber-600', 'bg-violet-50 text-violet-600',
];

const ANIO = new Date().getFullYear();
const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const retardo = (s: number) => ({ '--retardo': `${s}s` }) as CSSProperties;

// Agrega .visible a cada .revelar cuando entra en pantalla
function useRevelar(dependencia: unknown) {
  useEffect(() => {
    const elementos = document.querySelectorAll('.revelar:not(.visible)');
    if (!('IntersectionObserver' in window)) {
      elementos.forEach((e) => e.classList.add('visible'));
      return;
    }
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    elementos.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [dependencia]);
}

// Número que cuenta desde 0 cuando aparece en pantalla
function Contador({ valor }: { valor: number }) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(valor);
      return;
    }
    let frame = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const inicio = performance.now();
      const paso = (t: number) => {
        const p = Math.min(1, (t - inicio) / 1200);
        setN(Math.round(valor * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(paso);
      };
      frame = requestAnimationFrame(paso);
    });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(frame); };
  }, [valor]);
  return <span ref={ref} className="tabular">{n}</span>;
}

export default function Inicio() {
  const { usuario } = useAuth();
  const [datos, setDatos] = useState<DatosPublicos | null>(null);
  const [menu, setMenu] = useState(false);
  const [ahora] = useState(() => new Date());
  useRevelar(datos);

  useEffect(() => {
    api.get('/publico/consultorio').then((r) => setDatos(r.data.data)).catch(() => setDatos(null));
  }, []);

  const hoy = ahora.getDay() || 7;
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const atiendenHoy = (datos?.medicos || [])
    .map((m) => {
      const franjas = m.horarios.filter((h) => h.dia_semana === hoy);
      const enConsultorio = franjas.some((f) => minAhora >= aMin(f.hora_inicio) && minAhora < aMin(f.hora_fin));
      return { ...m, franjas, enConsultorio };
    })
    .filter((m) => m.franjas.length > 0);
  const acceso = usuario
    ? <Link to="/" className="btn-primario">Ir al sistema <ArrowRight size={16} /></Link>
    : <Link to="/login" className="btn-primario">Ingresar</Link>;

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      {/* barra superior */}
      <header className="sticky top-0 z-30 border-b border-regla/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-8 px-4 py-3 sm:px-8">
          <a href="#arriba" aria-label="Inicio"><Marca /></a>
          <nav className="hidden flex-1 items-center gap-6 md:flex" aria-label="Secciones">
            {SECCIONES.map((s) => (
              <a key={s.id} href={`#${s.id}`}
                className="relative text-[15px] text-tinta-500 transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded after:bg-verde-500 after:transition-transform hover:text-tinta-900 hover:after:scale-x-100">
                {s.texto}
              </a>
            ))}
          </nav>
          <div className="ml-auto hidden md:block">{acceso}</div>
          <button className="ml-auto md:hidden" onClick={() => setMenu(!menu)} aria-label={menu ? 'Cerrar menú' : 'Abrir menú'}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && (
          <nav className="flex flex-col border-t border-regla px-4 pb-4 md:hidden">
            {SECCIONES.map((s) => (
              <a key={s.id} href={`#${s.id}`} onClick={() => setMenu(false)} className="border-b border-regla-suave py-3 text-tinta-700">{s.texto}</a>
            ))}
            <div className="mt-4">{acceso}</div>
          </nav>
        )}
      </header>

      {/* portada */}
      <section id="arriba" className="relative isolate overflow-hidden bg-gradient-to-br from-verde-800 via-verde-600 to-teal-700 text-white">
        {/* manchas de luz y puntos de fondo */}
        <div className="deriva pointer-events-none absolute -right-32 -top-40 -z-10 size-[30rem] rounded-full bg-emerald-400/25 blur-3xl" />
        <div className="deriva pointer-events-none absolute -bottom-40 -left-24 -z-10 size-[26rem] rounded-full bg-teal-300/20 blur-3xl [animation-delay:-7s]" />
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-[.12] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <p className="entrar mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[13px] font-semibold backdrop-blur" style={retardo(0)}>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
              </span>
              Turnos con todas las especialidades
            </p>
            <h1 className="entrar text-[36px] font-bold leading-[1.1] tracking-tight sm:text-[50px]" style={retardo(0.1)}>
              Atención médica <span className="texto-brillo">cercana</span>, con turnos en orden y tu historia clínica siempre a mano.
            </h1>
            <p className="entrar mt-5 max-w-lg text-[17px] leading-relaxed text-white/80" style={retardo(0.2)}>
              Escribile a {RECEPCION.nombre}, de recepción, y coordinás tu turno en minutos. Cada consulta queda registrada en tu historia clínica.
            </p>
            <div className="entrar mt-8 flex flex-wrap gap-3" style={retardo(0.3)}>
              <a href={LINK_WHATSAPP} target="_blank" rel="noreferrer"
                className="btn group bg-white px-5 py-2.5 text-[15px] text-verde-700 shadow-lg shadow-black/15 transition-all hover:-translate-y-0.5 hover:shadow-xl">
                <MessageCircle size={18} className="text-emerald-600" /> Pedir turno por WhatsApp
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </a>
              <a href="#profesionales" className="btn border border-white/30 px-5 py-2.5 text-[15px] text-white transition-colors hover:bg-white/10">Ver profesionales</a>
            </div>
            <p className="entrar mt-4 text-[14px] text-white/60" style={retardo(0.4)}>
              o llamá al <a href={`tel:+${RECEPCION.whatsapp}`} className="font-semibold text-white/90 underline-offset-4 hover:underline">{RECEPCION.telefono}</a>
            </p>
          </div>

          {/* quién atiende hoy: datos reales */}
          <div className="entrar" style={retardo(0.35)}>
            <div className="flotar rounded-2xl bg-white p-6 text-tinta-900 shadow-[0_30px_70px_-20px_rgba(0,0,0,.5)] ring-1 ring-white/50">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-lg font-bold">Hoy atienden</h2>
                <span className="rounded-full bg-verde-50 px-2.5 py-0.5 text-[12.5px] font-semibold text-verde-700">{DIAS[hoy]}</span>
              </div>
              {!datos ? (
                <p className="py-6 text-center text-[14px] text-tinta-500">Cargando…</p>
              ) : atiendenHoy.length === 0 ? (
                <p className="py-6 text-center text-[14px] text-tinta-500">Hoy no hay atención. Consultá los horarios más abajo.</p>
              ) : (
                <ul className="divide-y divide-regla-suave">
                  {atiendenHoy.map((m, i) => (
                    <li key={`${m.apellido}${m.nombre}`} className="entrar flex items-center gap-3 py-3" style={retardo(0.5 + i * 0.1)}>
                      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-verde-100 to-emerald-50 text-[13px] font-bold text-verde-700">
                        {m.nombre[0]}{m.apellido[0]}
                        {m.enConsultorio && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-emerald-500" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">Dr/a. {m.nombre} {m.apellido}</span>
                        <span className="block truncate text-[13px] text-tinta-500">
                          {m.especialidad}{m.enConsultorio && <span className="font-semibold text-emerald-600"> · Atendiendo ahora</span>}
                        </span>
                      </span>
                      <span className="tabular text-right text-[13px] text-tinta-700">
                        {m.franjas.map((f) => <span key={f.hora_inicio} className="block">{f.hora_inicio.slice(0, 5)} a {f.hora_fin.slice(0, 5)}</span>)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* curva de transición hacia la sección siguiente */}
        <svg className="block h-10 w-full text-white sm:h-14" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 60V20C240 50 480 60 720 40s480-40 720-20v40z" fill="currentColor" />
        </svg>
      </section>

      {/* cifras */}
      {datos && (
        <div className="mx-auto -mt-2 grid max-w-4xl grid-cols-3 gap-3 px-4 sm:px-8">
          {[
            { n: datos.medicos.length, t: datos.medicos.length === 1 ? 'profesional' : 'profesionales', i: Users },
            { n: datos.especialidades.length, t: datos.especialidades.length === 1 ? 'especialidad' : 'especialidades', i: Stethoscope },
            { n: datos.obras_sociales.length, t: 'obras sociales', i: ShieldCheck },
          ].map(({ n, t, i: Icono }, idx) => (
            <div key={t} className="revelar flex flex-col items-center gap-2 rounded-xl border border-regla bg-white px-2 py-5 text-center shadow-sm sm:flex-row sm:justify-center sm:gap-3" style={retardo(idx * 0.1)}>
              <span className="grid size-10 place-items-center rounded-full bg-verde-50 text-verde-600"><Icono size={20} /></span>
              <p className="leading-tight"><b className="text-[28px]"><Contador valor={n} /></b> <span className="block text-[13px] text-tinta-500 sm:inline">{t}</span></p>
            </div>
          ))}
        </div>
      )}

      {/* quiénes somos + misión, visión, valores */}
      <section id="nosotros" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
            <div className="revelar">
              <p className="text-[13px] font-bold uppercase tracking-wider text-verde-600">Quiénes somos</p>
              <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-tight">Un equipo de salud que te conoce</h2>
              <span className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-verde-600 to-emerald-400" />
            </div>
            <div className="revelar space-y-4 text-[17px] leading-relaxed text-tinta-700" style={retardo(0.1)}>
              {QUIENES_SOMOS.map((p) => <p key={p}>{p}</p>)}
            </div>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PILARES.map(({ icono: Icono, titulo, texto }, i) => (
              <article key={titulo} style={retardo(i * 0.12)}
                className="revelar group relative overflow-hidden rounded-2xl border border-regla bg-white p-7 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-verde-500/40 hover:shadow-[0_20px_40px_-20px_rgba(31,84,70,.35)]">
                <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-verde-600 to-emerald-400 transition-transform duration-500 group-hover:scale-x-100" />
                <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-verde-600 to-emerald-500 text-white shadow-md shadow-verde-600/20 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110">
                  <Icono size={23} />
                </span>
                <h3 className="mt-5 text-lg font-bold">{titulo}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-tinta-700">{texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* especialidades */}
      <section id="especialidades" className="scroll-mt-16 bg-gradient-to-b from-papel to-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <div className="revelar">
            <p className="text-[13px] font-bold uppercase tracking-wider text-verde-600">Especialidades</p>
            <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-tight">En qué te podemos atender</h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(datos?.especialidades || []).map((e, i) => {
              const Icono = ICONO_ESPECIALIDAD[e.nombre] || Stethoscope;
              return (
                <article key={e.nombre} style={retardo(i * 0.08)}
                  className="revelar group flex gap-4 rounded-2xl border border-regla bg-white p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${TINTES[i % TINTES.length]}`}>
                    <Icono size={22} />
                  </span>
                  <div>
                    <h3 className="font-bold">{e.nombre}</h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-tinta-500">{e.descripcion || 'Consultas y controles.'}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* profesionales y sus días */}
      <section id="profesionales" className="scroll-mt-16 bg-papel">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <div className="revelar">
            <p className="text-[13px] font-bold uppercase tracking-wider text-verde-600">Profesionales</p>
            <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-tight">Nuestro equipo y sus horarios</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {(datos?.medicos || []).map((m, i) => {
              const dias = [...new Set(m.horarios.map((h) => h.dia_semana))].sort();
              return (
                <article key={`${m.apellido}${m.nombre}`} style={retardo(i * 0.12)}
                  className="revelar overflow-hidden rounded-2xl border border-regla bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_-20px_rgba(31,84,70,.35)]">
                  <div className="h-16 bg-gradient-to-r from-verde-600 to-teal-600" />
                  <div className="px-6 pb-6">
                    <span className="-mt-8 grid size-16 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-verde-100 to-emerald-50 text-lg font-bold text-verde-700 shadow-sm">
                      {m.nombre[0]}{m.apellido[0]}
                    </span>
                    <h3 className="mt-3 font-bold">Dr/a. {m.nombre} {m.apellido}</h3>
                    <p className="text-[14px] font-semibold text-verde-600">{m.especialidad}</p>
                    <div className="mt-5 flex gap-1" aria-label="Días de atención">
                      {[1, 2, 3, 4, 5, 6].map((d) => (
                        <span key={d} className={`flex-1 rounded-md py-1 text-center text-[12px] font-semibold ${
                          dias.includes(d) ? 'bg-verde-600 text-white' : 'bg-tinta-100 text-tinta-300'}`}>{DIAS_CORTOS[d]}</span>
                      ))}
                    </div>
                    <ul className="mt-4 space-y-1 text-[13.5px] text-tinta-700">
                      {dias.map((d) => (
                        <li key={d} className="flex justify-between gap-3">
                          <span>{DIAS[d]}</span>
                          <span className="tabular text-tinta-500">
                            {m.horarios.filter((h) => h.dia_semana === d).map((h) => `${h.hora_inicio.slice(0, 5)}–${h.hora_fin.slice(0, 5)}`).join(' · ')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* obras sociales */}
      {datos && datos.obras_sociales.length > 0 && (
        <section className="border-b border-regla">
          <div className="revelar mx-auto max-w-6xl px-4 py-14 text-center sm:px-8">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-tinta-500">Obras sociales y prepagas</h2>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {datos.obras_sociales.map((o) => (
                <span key={o} className="rounded-full border border-regla bg-white px-4 py-1.5 text-[14px] font-semibold text-tinta-700 transition-colors hover:border-verde-500 hover:bg-verde-50 hover:text-verde-700">{o}</span>
              ))}
              <span className="rounded-full border border-dashed border-regla px-4 py-1.5 text-[14px] text-tinta-500">Particulares</span>
            </div>
          </div>
        </section>
      )}

      {/* contacto */}
      <section id="contacto" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <div className="revelar relative isolate grid gap-10 overflow-hidden rounded-3xl bg-gradient-to-br from-verde-700 via-verde-600 to-teal-700 p-8 text-white sm:p-12 lg:grid-cols-2">
            <div className="deriva pointer-events-none absolute -right-20 -top-20 -z-10 size-80 rounded-full bg-emerald-400/20 blur-3xl" />
            <div>
              <p className="text-[13px] font-bold uppercase tracking-wider text-white/60">Contacto</p>
              <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-tight">Pedí tu turno</h2>
              <p className="mt-3 max-w-md text-[16px] leading-relaxed text-white/80">
                Escribile a {RECEPCION.nombre}, de recepción, por WhatsApp o llamalo. Si ya tenés turno y no podés venir, avisanos así el horario queda libre para otro paciente.
              </p>
              <a href={LINK_WHATSAPP} target="_blank" rel="noreferrer"
                className="btn mt-6 bg-emerald-500 px-5 py-2.5 text-[15px] text-white shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 hover:bg-emerald-400">
                <MessageCircle size={18} /> Escribir a {RECEPCION.nombre}
              </a>
            </div>
            <ul className="space-y-4 text-[16px]">
              {[
                { i: MessageCircle, t: <>{RECEPCION.telefono} <span className="text-white/60">· {RECEPCION.nombre}, recepción (WhatsApp y llamadas)</span></> },
                { i: MapPin, t: CONSULTORIO.direccion },
                { i: Mail, t: CONSULTORIO.email },
                { i: Clock, t: CONSULTORIO.atencion },
              ].map(({ i: Icono, t }, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15"><Icono size={18} /></span>
                  <span className="pt-2">{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-regla">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[13px] text-tinta-500 sm:px-8">
          <Marca />
          <p>© {ANIO} {CONSULTORIO.nombre} · Trabajo Final Integrador, UTN Concepción</p>
          <Link to={usuario ? '/' : '/login'} className="font-semibold text-verde-700 hover:underline">
            {usuario ? 'Ir al sistema' : 'Acceso para el personal'}
          </Link>
        </div>
      </footer>

      {/* WhatsApp flotante */}
      <a href={LINK_WHATSAPP} target="_blank" rel="noreferrer" aria-label={`Pedir turno por WhatsApp a ${RECEPCION.nombre}`}
        className="onda fixed bottom-5 right-5 z-40 isolate grid size-14 place-items-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-900/30 transition-transform hover:scale-110">
        <MessageCircle size={26} />
      </a>
    </div>
  );
}
