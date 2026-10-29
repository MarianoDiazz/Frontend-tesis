import { useState } from 'react';
import { api, mensajeError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Confirmar } from './ui';
import { hoyISO } from '../utils/formato';
import type { EstadoTurno, Turno } from '../types';

// Botones para cambiar el estado de un turno. Solo muestra lo que se puede hacer según el estado.
export default function AccionesTurno({ turno, onCambio, onReprogramar, onAtender, grande = false }: {
  turno: Turno; onCambio: () => void; onReprogramar?: (t: Turno) => void; onAtender?: (t: Turno) => void; grande?: boolean;
}) {
  const toast = useToast();
  const [cancelando, setCancelando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const abierto = turno.estado === 'PENDIENTE' || turno.estado === 'CONFIRMADO';
  const yaLlego = turno.fecha <= hoyISO();
  const tam = grande ? '' : 'btn-chico';

  const cambiar = async (estado: EstadoTurno, texto: string) => {
    setProcesando(true);
    try {
      await api.patch(`/turnos/${turno.id}/estado`, { estado });
      toast(texto);
      setCancelando(false);
      onCambio();
    } catch (err) {
      toast(mensajeError(err), 'error');
    } finally {
      setProcesando(false);
    }
  };

  if (!abierto) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${grande ? '' : 'justify-end'}`}>
      {onAtender && yaLlego && (
        <button className={`btn-primario ${tam}`} onClick={() => onAtender(turno)}>Atender</button>
      )}
      {turno.estado === 'PENDIENTE' && !onAtender && (
        <button className={`btn-primario ${tam}`} disabled={procesando} onClick={() => cambiar('CONFIRMADO', 'Turno confirmado')}>Confirmar</button>
      )}
      {yaLlego && (
        <button className={`btn-secundario ${tam}`} disabled={procesando} onClick={() => cambiar('AUSENTE', 'Marcado como ausente')}>Marcar ausente</button>
      )}
      {onReprogramar && (
        <button className={`btn-secundario ${tam}`} onClick={() => onReprogramar(turno)}>Reprogramar</button>
      )}
      <button className={`btn ${tam} text-ahora hover:bg-red-50`} onClick={() => setCancelando(true)}>Cancelar turno</button>

      <Confirmar abierto={cancelando} titulo="Cancelar turno" textoBoton="Cancelar turno" cargando={procesando}
        onCancelar={() => setCancelando(false)} onConfirmar={() => cambiar('CANCELADO', 'Turno cancelado; el horario quedó libre')}
        mensaje={<>¿Cancelar el turno de <b>{turno.paciente}</b>? El horario queda libre para otro paciente.</>} />
    </div>
  );
}
