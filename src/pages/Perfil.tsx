import { useState, type FormEvent } from 'react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AlertaError, BotonCarga, Campo, Encabezado } from '../components/ui';
import { ReglasClave, claveValida } from '../components/ReglasClave';

export default function Perfil() {
  const { usuario } = useAuth();
  const toast = useToast();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden');
    setError(null);
    setGuardando(true);
    try {
      await api.put('/auth/cambiar-password', { actual, nueva });
      toast('Contraseña cambiada');
      setActual(''); setNueva(''); setRepetir('');
    } catch (err) {
      setError(erroresCampos(err).nueva || mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-md">
      <Encabezado titulo="Cambiar contraseña" descripcion={`${usuario?.nombre} ${usuario?.apellido} — ${usuario?.email}`} />
      <form onSubmit={enviar} className="tarjeta space-y-4 p-5">
        <AlertaError mensaje={error} />
        <Campo label="Contraseña actual"><input className="input" type="password" value={actual} onChange={(e) => setActual(e.target.value)} required /></Campo>
        <Campo label="Contraseña nueva"><input className="input" type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} required /></Campo>
        <ReglasClave clave={nueva} />
        <Campo label="Repetir contraseña nueva"><input className="input" type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required /></Campo>
        <BotonCarga cargando={guardando} disabled={!claveValida(nueva)} type="submit" className="btn-primario w-full">Cambiar contraseña</BotonCarga>
      </form>
    </div>
  );
}
