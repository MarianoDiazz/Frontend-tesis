import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation, Link } from 'react-router-dom';
import { Menu, X, LogOut, KeyRound, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Rol } from '../types';
import { Cargando } from './ui';
import BuscarRapido from './BuscarRapido';
import Asistente from './Asistente';

interface Item { to: string; texto: string; roles: Rol[] }

// Menú principal: cada opción dice qué roles la ven
const MENU: Item[] = [
  { to: '/', texto: 'Hoy', roles: ['ADMIN', 'MEDICO', 'RECEPCIONISTA'] },
  { to: '/mi-agenda', texto: 'Mi agenda', roles: ['MEDICO'] },
  { to: '/turnos', texto: 'Agenda', roles: ['ADMIN', 'RECEPCIONISTA'] },
  { to: '/pacientes', texto: 'Pacientes', roles: ['ADMIN', 'MEDICO', 'RECEPCIONISTA'] },
  { to: '/medicos', texto: 'Médicos', roles: ['ADMIN', 'RECEPCIONISTA'] },
  { to: '/horarios', texto: 'Horarios', roles: ['ADMIN', 'MEDICO', 'RECEPCIONISTA'] },
  { to: '/reportes', texto: 'Reportes', roles: ['ADMIN', 'MEDICO', 'RECEPCIONISTA'] },
];

// Configuración: solo administración, va en un grupo aparte
const ADMIN_MENU: Item[] = [
  { to: '/usuarios', texto: 'Usuarios', roles: ['ADMIN'] },
  { to: '/obras-sociales', texto: 'Obras sociales', roles: ['ADMIN'] },
  { to: '/especialidades', texto: 'Especialidades', roles: ['ADMIN'] },
  { to: '/auditoria', texto: 'Auditoría', roles: ['ADMIN'] },
];

const NOMBRE_ROL: Record<Rol, string> = { ADMIN: 'Administración', MEDICO: 'Médico', RECEPCIONISTA: 'Recepción' };

// Marca: una cruz sanitaria dentro de un cuadrado verde
export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill={claro ? '#f5f6f3' : '#1F5446'} />
        <path d="M13.5 7h5v6.5H25v5h-6.5V25h-5v-6.5H7v-5h6.5z" fill={claro ? '#1F5446' : '#f5f6f3'} />
      </svg>
      <span className={`text-[17px] font-bold tracking-tight ${claro ? 'text-white' : 'text-tinta-900'}`}>Consultorio</span>
    </span>
  );
}

export default function Layout() {
  const { usuario, cargando, logout } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const location = useLocation();

  if (cargando) return <Cargando />;
  // sin sesión: la raíz muestra la página pública; cualquier otra pantalla pide login
  if (!usuario) {
    return location.pathname === '/'
      ? <Navigate to="/inicio" replace />
      : <Navigate to="/login" state={{ desde: location.pathname }} replace />;
  }

  const items = MENU.filter((m) => m.roles.includes(usuario.rol));
  const config = ADMIN_MENU.filter((m) => m.roles.includes(usuario.rol));

  const enlace = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap px-1 py-4 text-[15px] transition-colors ${
      isActive
        ? 'font-semibold text-tinta-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-t after:bg-verde-600'
        : 'text-tinta-500 hover:text-tinta-900'}`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-regla bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center gap-8 px-4 sm:px-8">
          <Link to="/" aria-label="Inicio"><Marca /></Link>

          <nav className="hidden flex-1 items-center gap-6 lg:flex" aria-label="Principal">
            {items.map((m) => <NavLink key={m.to} to={m.to} end={m.to === '/'} className={enlace}>{m.texto}</NavLink>)}
            {config.length > 0 && <MenuConfiguracion items={config} />}
          </nav>

          <div className="ml-auto hidden xl:block"><BuscarRapido /></div>

          {/* usuario */}
          <div className="hidden items-center gap-1 lg:ml-auto lg:flex xl:ml-0">
            <div className="mr-2 text-right leading-tight">
              <p className="whitespace-nowrap text-sm font-semibold">{usuario.rol === 'MEDICO' ? 'Dr. ' : ''}{usuario.nombre} {usuario.apellido}</p>
              <p className="text-xs text-tinta-500">{NOMBRE_ROL[usuario.rol]}</p>
            </div>
            <NavLink to="/perfil" className="rounded-md p-2 text-tinta-500 hover:bg-papel hover:text-tinta-900" title="Cambiar contraseña" aria-label="Cambiar contraseña">
              <KeyRound size={18} />
            </NavLink>
            <button onClick={logout} className="rounded-md p-2 text-tinta-500 hover:bg-papel hover:text-tinta-900" title="Cerrar sesión" aria-label="Cerrar sesión">
              <LogOut size={18} />
            </button>
          </div>

          <button onClick={() => setAbierto(true)} className="ml-auto py-4 lg:hidden" aria-label="Abrir menú"><Menu /></button>
        </div>
      </header>

      {/* menú en celular */}
      {abierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-tinta-950/40" onClick={() => setAbierto(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-72 flex-col bg-white p-5">
            <div className="mb-6 flex items-center justify-between">
              <Marca />
              <button onClick={() => setAbierto(false)} aria-label="Cerrar menú"><X /></button>
            </div>
            <nav className="flex flex-col">
              {[...items, ...config].map((m) => (
                <NavLink key={m.to} to={m.to} end={m.to === '/'} onClick={() => setAbierto(false)}
                  className={({ isActive }) => `border-b border-regla-suave py-3 ${isActive ? 'font-semibold text-verde-600' : 'text-tinta-700'}`}>
                  {m.texto}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto border-t border-regla pt-4 text-sm">
              <p className="font-semibold">{usuario.nombre} {usuario.apellido}</p>
              <p className="mb-3 text-tinta-500">{NOMBRE_ROL[usuario.rol]}</p>
              <NavLink to="/perfil" onClick={() => setAbierto(false)} className="block py-2 text-tinta-700">Cambiar contraseña</NavLink>
              <button onClick={logout} className="py-2 text-tinta-700">Cerrar sesión</button>
            </div>
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>

      {/* asistente: botón flotante abajo a la derecha, para todos los roles */}
      <Asistente />
    </div>
  );
}

// Opciones de administración agrupadas, para que la barra no quede saturada
function MenuConfiguracion({ items }: { items: Item[] }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const activo = items.some((i) => location.pathname.startsWith(i.to));

  useEffect(() => setAbierto(false), [location.pathname]);
  useEffect(() => {
    const fuera = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto}
        className={`relative flex items-center gap-1 px-1 py-4 text-[15px] ${activo
          ? 'font-semibold text-tinta-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-t after:bg-verde-600'
          : 'text-tinta-500 hover:text-tinta-900'}`}>
        Configuración <ChevronDown size={15} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="absolute left-0 top-full z-40 mt-px w-52 rounded-md border border-regla bg-white py-1 shadow-lg">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to}
              className={({ isActive }) => `block px-4 py-2 text-[15px] ${isActive ? 'bg-verde-50 font-semibold text-verde-700' : 'text-tinta-700 hover:bg-papel'}`}>
              {i.texto}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

// Bloquea una pantalla si el rol no corresponde
export function SoloRoles({ roles, children }: { roles: Rol[]; children: React.ReactNode }) {
  const { usuario } = useAuth();
  if (!usuario || !roles.includes(usuario.rol)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
