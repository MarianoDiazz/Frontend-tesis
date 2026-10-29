import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, erroresCampos, mensajeError } from '../../api/client';
import { AlertaError, BotonCarga, Campo } from '../../components/ui';
import { ReglasClave } from '../../components/ReglasClave';
import AuthLayout from './AuthLayout';

export default function ResetClave() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState<string | null>(token ? null : 'El link no tiene token. Pedí uno nuevo.');
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== repetir) return setError('Las contraseñas no coinciden');
    setError(null);
    setCargando(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setListo(true);
    } catch (err) {
      setError(erroresCampos(err).password || mensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout titulo="Nueva contraseña" subtitulo="Elegí una contraseña que no uses en otros sitios.">
      {listo ? (
        <div className="rounded-md border border-tinta-100 bg-white p-5 text-sm">
          <p className="font-medium">Contraseña actualizada</p>
          <p className="mt-1 text-tinta-500">Ya podés ingresar con la contraseña nueva.</p>
          <Link to="/login" className="btn-primario mt-4 w-full">Ingresar</Link>
        </div>
      ) : (
        <>
          <AlertaError mensaje={error} />
          <form onSubmit={enviar} className="space-y-4">
            <Campo label="Contraseña nueva">
              <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Campo>
            <ReglasClave clave={password} />
            <Campo label="Repetir contraseña">
              <input className="input" type="password" required value={repetir} onChange={(e) => setRepetir(e.target.value)} />
            </Campo>
            <BotonCarga cargando={cargando} disabled={!token} className="btn-primario w-full" type="submit">
              Guardar contraseña
            </BotonCarga>
          </form>
          <p className="mt-6 text-center text-sm">
            <Link to="/olvide-clave" className="text-verde-700 hover:underline">Pedir un link nuevo</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
