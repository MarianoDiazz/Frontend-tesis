import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Marca } from '../../components/Layout';

// Un pedazo de agenda dibujado: el mismo lenguaje visual que la pantalla de turnos
const BLOQUES = [
  { hora: '08:00', alto: 2, nombre: 'Romano, Norma', estado: 'atendido' },
  { hora: '08:40', alto: 2, nombre: 'Gómez, Laura', estado: 'atendido' },
  { hora: '09:20', alto: 2, nombre: 'Herrera, Pedro', estado: 'confirmado' },
  { hora: '10:00', alto: 3, nombre: 'Coronel, Hugo', estado: 'pendiente' },
  { hora: '11:00', alto: 2, nombre: 'Sosa, Juan', estado: 'pendiente' },
];
const FILA = 17; // px por cada 10 minutos
const desde8 = (h: string) => ((Number(h.slice(0, 2)) - 8) * 60 + Number(h.slice(3))) / 10;

function AgendaIlustrada() {
  const horas = ['08:00', '09:00', '10:00', '11:00', '12:00'];
  return (
    <div className="relative my-10" style={{ height: 24 * FILA }} aria-hidden="true">
      {horas.map((h) => (
        <div key={h} className="absolute inset-x-0 flex items-center gap-3" style={{ top: desde8(h) * FILA }}>
          <span className="tabular w-12 -translate-y-1/2 text-[13px] font-semibold text-white/55">{h}</span>
          <span className="h-px flex-1 -translate-y-1/2 bg-white/15" />
        </div>
      ))}
      {BLOQUES.map((b) => (
        <div key={b.hora}
          className={`absolute left-16 right-0 rounded-[3px] border-l-[3px] flex items-center px-3 ${
            b.estado === 'atendido' ? 'border-white/40 bg-white/[.07] text-white/55' : 'border-white bg-white/15 text-white'}`}
          style={{ top: desde8(b.hora) * FILA + 2, height: b.alto * FILA - 4 }}>

          <span className="tabular text-[13px] font-semibold">{b.hora}</span>
          <span className="ml-2 text-[14px] font-semibold">{b.nombre}</span>
        </div>
      ))}
      {/* línea de ahora */}
      <div className="absolute inset-x-0 flex items-center" style={{ top: desde8('09:52') * FILA }}>
        <span className="tabular w-12 shrink-0 text-[12px] font-bold"><span className="rounded-sm bg-ahora px-1 py-px text-white">09:52</span></span>
        <span className="ml-4 h-[2px] flex-1 bg-ahora" />
      </div>
    </div>
  );
}

// Marco común de login / recuperar contraseña
export default function AuthLayout({ titulo, subtitulo, children }: {
  titulo: string; subtitulo: string; children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-verde-600 px-14 py-12 lg:flex">
        <Link to="/inicio" className="self-start" aria-label="Ir a la página de inicio"><Marca claro /></Link>
        <div className="w-full max-w-md">
          <AgendaIlustrada />
        </div>
        <div className="max-w-md text-white">
          <p className="text-[26px] font-bold leading-snug tracking-tight">
            El día del consultorio en una sola hoja: turnos, pacientes e historia clínica.
          </p>
          <p className="mt-6 text-[13px] text-white/60">Trabajo Final Integrador, UTN Concepción</p>
        </div>
      </section>

      <section className="relative flex items-center justify-center px-6 py-12">
        <Link to="/inicio" className="absolute left-6 top-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-tinta-500 hover:text-tinta-900">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Link to="/inicio"><Marca /></Link></div>
          <h1 className="text-[28px] font-bold tracking-tight">{titulo}</h1>
          <p className="mb-8 mt-1 text-[15px] text-tinta-500">{subtitulo}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
