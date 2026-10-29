import axios, { AxiosError } from 'axios';

// Cliente HTTP único: todas las pantallas hablan con la API a través de acá
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

const TOKEN_KEY = 'consultorio_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Le pego el token a cada pedido
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el token venció, cierro sesión y mando al login
api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const enLogin = window.location.pathname === '/login';
    if (error.response?.status === 401 && tokenStorage.get() && !enLogin) {
      tokenStorage.clear();
      window.location.href = '/login?expirada=1';
    }
    return Promise.reject(error);
  }
);

export interface ErrorCampo { campo: string; mensaje: string }

// Saco un mensaje legible de cualquier error de la API
export function mensajeError(err: unknown): string {
  const e = err as AxiosError<{ message?: string }>;
  if (e.response?.data?.message) return e.response.data.message;
  if (e.code === 'ERR_NETWORK') return 'No hay conexión con el servidor. ¿Está corriendo la API?';
  return 'Ocurrió un error inesperado';
}

export function erroresCampos(err: unknown): Record<string, string> {
  const e = err as AxiosError<{ errores?: ErrorCampo[] }>;
  const out: Record<string, string> = {};
  e.response?.data?.errores?.forEach((x) => { if (!out[x.campo]) out[x.campo] = x.mensaje; });
  return out;
}

// Descarga un reporte (PDF/Excel/CSV) como archivo
export async function descargar(url: string, params: Record<string, unknown>) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const dispo = res.headers['content-disposition'] as string | undefined;
  const nombre = dispo?.match(/filename="(.+)"/)?.[1] || 'reporte';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(res.data);
  link.download = nombre;
  link.click();
  URL.revokeObjectURL(link.href);
}

// Cuando la descarga falla, el error viene como Blob: lo paso a texto para leer el mensaje
export async function mensajeErrorBlob(err: unknown): Promise<string> {
  const e = err as AxiosError;
  if (e.response?.data instanceof Blob) {
    try {
      const json = JSON.parse(await e.response.data.text());
      return json.message || 'No se pudo generar el reporte';
    } catch { /* sigue abajo */ }
  }
  return mensajeError(err);
}
