import { useState } from 'react';

export type VistaAgenda = 'grilla' | 'lista';
const CLAVE = 'agenda.vista';

// Vista elegida (grilla o lista), recordada en este navegador.
// localStorage puede no estar disponible (modo privado, datos bloqueados): siempre con try/catch.
export function useVistaAgenda() {
  const [vista, setVistaState] = useState<VistaAgenda>(() => {
    try {
      return localStorage.getItem(CLAVE) === 'lista' ? 'lista' : 'grilla';
    } catch {
      return 'grilla';
    }
  });
  const setVista = (v: VistaAgenda) => {
    setVistaState(v);
    try { localStorage.setItem(CLAVE, v); } catch { /* sin almacenamiento: la vista vale solo para esta sesión */ }
  };
  return [vista, setVista] as const;
}
