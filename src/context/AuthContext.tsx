import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, tokenStorage } from '../api/client';
import type { Rol, Usuario } from '../types';

interface AuthCtx {
  usuario: Usuario | null;
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  tieneRol: (...roles: Rol[]) => boolean;
}

const AuthContext = createContext<AuthCtx | null>(null);

// Guarda quién está logueado y lo comparte con toda la app
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app, si hay token guardado, recupero el usuario
  useEffect(() => {
    if (!tokenStorage.get()) { setCargando(false); return; }
    api.get('/auth/me')
      .then((r) => setUsuario(r.data.usuario))
      .catch(() => tokenStorage.clear())
      .finally(() => setCargando(false));
  }, []);

  const login = async (email: string, password: string) => {
    const r = await api.post('/auth/login', { email, password });
    tokenStorage.set(r.data.token);
    setUsuario(r.data.usuario);
  };

  const logout = () => {
    tokenStorage.clear();
    setUsuario(null);
  };

  const tieneRol = (...roles: Rol[]) => !!usuario && roles.includes(usuario.rol);

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, logout, tieneRol }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth tiene que usarse dentro de AuthProvider');
  return ctx;
}
