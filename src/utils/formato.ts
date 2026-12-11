// Formateos que uso en todas las pantallas

export const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function hoyISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function sumarDias(fecha: string, dias: number) {
  const [y, m, d] = fecha.split('-').map(Number);
  const f = new Date(y, m - 1, d + dias);
  return new Date(f.getTime() - f.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// "2026-10-21" -> "21/10/2026"
export function fechaCorta(iso?: string | null) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

// Cambia las fechas aaaa-mm-dd que aparezcan dentro de un texto libre por dd/mm/aaaa
// (ej. el detalle de la auditoría en registros viejos)
export const fechasEnTexto = (txt?: string | null) => (txt || '').replace(/(\d{4})-(\d{2})-(\d{2})/g, '$3/$2/$1');

// "2026-10-21" -> "miércoles 21 de octubre"
export function fechaLarga(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const txt = new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

export const hora = (h?: string | null) => (h ? h.slice(0, 5) : '-');

export function fechaHora(iso?: string | null) {
  if (!iso) return '-';
  return `${fechaCorta(iso)} ${iso.slice(11, 16)}`;
}

export const nombreCompleto = (p: { apellido: string; nombre: string }) => `${p.apellido}, ${p.nombre}`;
