import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { api, mensajeError } from '../../api/client';
import { AlertaError, BotonCarga, Campo } from '../../components/ui';
import AuthLayout from './AuthLayout';

export default function OlvideClave() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setEnviado(true);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout titulo="Recuperar contraseña" subtitulo="Te mandamos un link a tu email para crear una contraseña nueva.">
      {enviado ? (
        <div className="rounded-md border border-tinta-100 bg-white p-5 text-sm">
          <MailCheck className="mb-2 text-verde-600" />
          <p className="font-medium">Revisá tu correo</p>
          <p className="mt-1 text-tinta-500">
            Si <b>{email}</b> está registrado, vas a recibir el link en unos minutos. Vence en 30 minutos.
            Mirá también en spam.
          </p>
        </div>
      ) : (
        <>
          <AlertaError mensaje={error} />
          <form onSubmit={enviar} className="space-y-4">
            <Campo label="Email">
              <input className="input" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
            </Campo>
            <BotonCarga cargando={cargando} className="btn-primario w-full" type="submit">Enviar link</BotonCarga>
          </form>
        </>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="text-verde-700 hover:underline">Volver a ingresar</Link>
      </p>
    </AuthLayout>
  );
}
