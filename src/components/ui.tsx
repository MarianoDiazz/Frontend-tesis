import { useEffect, type ReactNode } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { EstadoTurno } from '../types';

// Cierra con Escape (lo usan el modal y el panel lateral)
function useEscape(activo: boolean, fn: () => void) {
  useEffect(() => {
    if (!activo) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && fn();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [activo, fn]);
}

// ---------- Modal (formularios) ----------
export function Modal({ abierto, titulo, onCerrar, children, ancho = 'max-w-lg' }: {
  abierto: boolean; titulo: string; onCerrar: () => void; children: ReactNode; ancho?: string;
}) {
  useEscape(abierto, onCerrar);
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-tinta-950/35 p-4 pt-[7vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className={`w-full ${ancho} rounded-lg border border-regla bg-white`}>
        <div className="flex items-center justify-between border-b border-regla px-6 py-4">
          <h2 className="text-lg font-bold tracking-tight">{titulo}</h2>
          <button onClick={onCerrar} className="rounded p-1 text-tinta-500 hover:bg-papel" aria-label="Cerrar"><X size={18} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ---------- Panel lateral (detalle de un turno) ----------
export function Panel({ abierto, titulo, onCerrar, children }: {
  abierto: boolean; titulo: ReactNode; onCerrar: () => void; children: ReactNode;
}) {
  useEscape(abierto, onCerrar);
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-40 bg-tinta-950/15" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <aside role="dialog" aria-modal="true"
        className="panel-entrar absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-regla bg-white shadow-[-12px_0_32px_-16px_rgba(17,25,22,.25)]">
        <div className="flex items-start justify-between gap-4 border-b border-regla px-6 py-5">
          <div className="min-w-0">{titulo}</div>
          <button onClick={onCerrar} className="rounded p-1 text-tinta-500 hover:bg-papel" aria-label="Cerrar"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}

// ---------- Campo de formulario con su error ----------
export function Campo({ label, error, children, ayuda }: {
  label: string; error?: string; children: ReactNode; ayuda?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error ? <p className="mt-1 text-[13px] text-ahora">{error}</p>
        : ayuda ? <p className="mt-1 text-[13px] text-tinta-500">{ayuda}</p> : null}
    </div>
  );
}

// ---------- Confirmación ----------
export function Confirmar({ abierto, titulo, mensaje, textoBoton, onConfirmar, onCancelar, cargando }: {
  abierto: boolean; titulo: string; mensaje: ReactNode; textoBoton: string;
  onConfirmar: () => void; onCancelar: () => void; cargando?: boolean;
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar} ancho="max-w-md">
      <div className="text-[15px] leading-relaxed text-tinta-700">{mensaje}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secundario" onClick={onCancelar}>Volver</button>
        <button className="btn-peligro" onClick={onConfirmar} disabled={cargando}>
          {cargando && <Loader2 size={16} className="animate-spin" />}{textoBoton}
        </button>
      </div>
    </Modal>
  );
}

// ---------- Estado del turno: un punto de color + texto (se lee igual en blanco y negro) ----------
export const COLOR_ESTADO: Record<EstadoTurno, { punto: string; bloque: string; borde: string }> = {
  PENDIENTE: { punto: 'bg-amber-500', bloque: 'bg-amber-50', borde: 'border-amber-500' },
  CONFIRMADO: { punto: 'bg-sky-600', bloque: 'bg-sky-50', borde: 'border-sky-600' },
  ATENDIDO: { punto: 'bg-verde-600', bloque: 'bg-verde-50', borde: 'border-verde-600' },
  AUSENTE: { punto: 'bg-tinta-300', bloque: 'bg-tinta-100', borde: 'border-tinta-300' },
  CANCELADO: { punto: 'bg-ahora', bloque: 'bg-white', borde: 'border-ahora' },
};
export const TEXTO_ESTADO: Record<EstadoTurno, string> = {
  PENDIENTE: 'Pendiente', CONFIRMADO: 'Confirmado', ATENDIDO: 'Atendido', AUSENTE: 'Ausente', CANCELADO: 'Cancelado',
};

export function EstadoBadge({ estado }: { estado: EstadoTurno }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] ${estado === 'CANCELADO' ? 'text-ahora' : 'text-tinta-700'}`}>
      <span className={`size-2 rounded-full ${COLOR_ESTADO[estado].punto}`} aria-hidden="true" />
      {TEXTO_ESTADO[estado]}
    </span>
  );
}

// ---------- Encabezado de página ----------
export function Encabezado({ titulo, descripcion, acciones }: {
  titulo: string; descripcion?: ReactNode; acciones?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-regla pb-5">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">{titulo}</h1>
        {descripcion && <p className="mt-1 text-[15px] text-tinta-500">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-tinta-500">
      <Loader2 size={18} className="animate-spin" /> {texto}
    </div>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-semibold text-tinta-700">{titulo}</p>
      {children && <div className="mt-2 text-sm text-tinta-500">{children}</div>}
    </div>
  );
}

export function AlertaError({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null;
  return <div role="alert" className="mb-4 border-l-[3px] border-ahora bg-red-50 px-4 py-3 text-sm text-red-900">{mensaje}</div>;
}

export function BotonCarga({ cargando, children, className = 'btn-primario', ...props }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { cargando?: boolean }) {
  return (
    <button className={className} disabled={cargando || props.disabled} {...props}>
      {cargando && <Loader2 size={16} className="animate-spin" />}{children}
    </button>
  );
}
