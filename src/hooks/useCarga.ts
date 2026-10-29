import { useCallback, useEffect, useState } from 'react';
import { mensajeError } from '../api/client';

/**
 * Hook reutilizable para traer datos de la API.
 * Maneja solo el "cargando", el error y me da recargar() para después de guardar.
 */
export function useCarga<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cargar = useCallback(fn, deps);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setData(await cargar());
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }, [cargar]);

  useEffect(() => { recargar(); }, [recargar]);

  return { data, cargando, error, recargar, setData };
}
