import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mensajeError } from '../../api/client';
import { AlertaError, BotonCarga, Campo } from '../../components/ui';
import AuthLayout from './AuthLayout';

export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get('expirada') ? 'Tu sesión expiró. Ingresá de nuevo.' : null
  );
  const [cargando, setCargando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      await login(email, password);
      const desde = (location.state as { desde?: string })?.desde || '/';
      navigate(desde, { replace: true });
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout titulo="Ingresar" subtitulo="Usá el email y la contraseña que te dio el administrador.">
      <AlertaError mensaje={error} />
      <form onSubmit={enviar} className="space-y-4">
        <Campo label="Email">
          <input className="input" type="email" autoComplete="email" required autoFocus
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        <Campo label="Contraseña">
          <div className="relative">
            <input className="input pr-10" type={verClave ? 'text' : 'password'} autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setVerClave(!verClave)}
              className="absolute inset-y-0 right-0 px-3 text-tinta-500" aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {verClave ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Campo>
        <BotonCarga cargando={cargando} className="btn-primario w-full" type="submit">Ingresar</BotonCarga>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link to="/olvide-clave" className="text-verde-700 hover:underline">Olvidé mi contraseña</Link>
      </p>
    </AuthLayout>
  );
}
