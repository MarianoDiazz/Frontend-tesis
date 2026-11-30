import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Send, X } from 'lucide-react';
import { api, mensajeError } from '../api/client';
import { useAuth } from '../context/AuthContext';

/**
 * Asistente del consultorio: botón flotante abajo a la derecha que abre un chat.
 * Habla con POST /api/asistente (sin IA externa: el backend detecta la intención con palabras clave).
 * Las respuestas pueden traer botones: "ruta" abre una pantalla, "mensaje" envía esa frase.
 */

interface Accion { tipo: 'ruta' | 'mensaje'; texto: string; ruta?: string; mensaje?: string }
interface Mensaje { id: number; de: 'yo' | 'asistente'; texto: string; acciones?: Accion[]; error?: boolean }

let contador = 0;
const nuevoId = () => ++contador;

export default function Asistente() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const fin = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // saludo inicial con ejemplos para tocar, la primera vez que se abre
  useEffect(() => {
    if (!abierto || mensajes.length > 0 || !usuario) return;
    const esMedico = usuario.rol === 'MEDICO';
    setMensajes([{
      id: nuevoId(), de: 'asistente',
      texto: `Hola, ${usuario.nombre}. Soy el asistente del consultorio. Puedo buscar turnos libres, pacientes y explicarte cómo usar el sistema.`,
      acciones: esMedico
        ? [
          { tipo: 'mensaje', texto: '¿Quién sigue?', mensaje: 'quién sigue' },
          { tipo: 'mensaje', texto: '¿Cuántos turnos me quedan hoy?', mensaje: 'cuántos turnos quedan hoy' },
          { tipo: 'mensaje', texto: 'Ayuda', mensaje: 'ayuda' },
        ]
        : [
          { tipo: 'mensaje', texto: '¿Cuántos turnos quedan hoy?', mensaje: 'cuántos turnos quedan hoy' },
          { tipo: 'mensaje', texto: 'Turnos libres', mensaje: 'turnos libres mañana' },
          { tipo: 'mensaje', texto: 'Buscar paciente', mensaje: 'buscar paciente' },
          { tipo: 'mensaje', texto: 'Ayuda', mensaje: 'ayuda' },
        ],
    }]);
  }, [abierto, mensajes.length, usuario]);

  // al abrir, el cursor va al campo; con Escape se cierra
  useEffect(() => {
    if (!abierto) return;
    campo.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto]);

  // siempre muestro lo último
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }); }, [mensajes, enviando, abierto]);

  const enviar = async (frase: string) => {
    const limpio = frase.trim();
    if (!limpio || enviando) return;
    setMensajes((m) => [...m, { id: nuevoId(), de: 'yo', texto: limpio }]);
    setTexto('');
    setEnviando(true);
    try {
      const r = await api.post('/asistente', { mensaje: limpio });
      const { respuesta, acciones } = r.data.data as { respuesta: string; acciones: Accion[] };
      setMensajes((m) => [...m, { id: nuevoId(), de: 'asistente', texto: respuesta, acciones }]);
    } catch (err) {
      setMensajes((m) => [...m, { id: nuevoId(), de: 'asistente', texto: mensajeError(err), error: true }]);
    } finally {
      setEnviando(false);
      campo.current?.focus();
    }
  };

  const usar = (a: Accion) => {
    if (a.tipo === 'mensaje') return enviar(a.mensaje || a.texto);
    if (a.ruta) {
      navigate(a.ruta);
      if (window.innerWidth < 768) setAbierto(false); // en celular el chat tapa la pantalla
    }
  };

  const enviarForm = (e: FormEvent) => { e.preventDefault(); enviar(texto); };

  if (!usuario) return null;

  return (
    <>
      {abierto && (
        <section role="dialog" aria-label="Asistente del consultorio"
          className="fixed bottom-20 right-4 z-50 flex h-[34rem] max-h-[calc(100vh-6.5rem)] w-[23.5rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-regla bg-white shadow-xl sm:right-6">
          <header className="flex items-center justify-between bg-verde-600 px-4 py-3 text-white">
            <div className="leading-tight">
              <h2 className="text-[15px] font-bold">Asistente</h2>
              <p className="text-[12.5px] text-verde-100">Preguntame por turnos y pacientes</p>
            </div>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar el asistente" className="rounded-md p-1.5 hover:bg-verde-700">
              <X size={18} />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-papel px-3 py-3" role="log" aria-live="polite">
            {mensajes.map((m) => (
              <div key={m.id} className={m.de === 'yo' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[88%] ${m.de === 'yo' ? '' : 'w-full'}`}>
                  <p className={`whitespace-pre-line rounded-lg px-3 py-2 text-[14px] leading-snug ${
                    m.de === 'yo' ? 'bg-verde-600 text-white'
                      : m.error ? 'border border-ahora/40 bg-white text-ahora'
                        : 'border border-regla bg-white text-tinta-900'}`}>
                    {m.texto}
                  </p>
                  {m.acciones && m.acciones.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.acciones.map((a, i) => (
                        <button key={i} onClick={() => usar(a)} disabled={enviando && a.tipo === 'mensaje'}
                          className="rounded-md border border-verde-500 bg-white px-2.5 py-1 text-left text-[13px] font-semibold text-verde-700 transition-colors hover:bg-verde-50 disabled:opacity-50">
                          {a.texto}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {enviando && <p className="text-[13px] text-tinta-500">Escribiendo…</p>}
            <div ref={fin} />
          </div>

          <form onSubmit={enviarForm} className="flex gap-2 border-t border-regla bg-white p-3">
            <input ref={campo} className="input" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300}
              placeholder="Escribí tu pregunta…" aria-label="Mensaje para el asistente" autoComplete="off" />
            <button type="submit" className="btn-primario px-3" disabled={enviando || !texto.trim()} aria-label="Enviar">
              <Send size={17} />
            </button>
          </form>
        </section>
      )}

      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label={abierto ? 'Cerrar el asistente' : 'Abrir el asistente'}
        className="fixed bottom-4 right-4 z-50 flex size-13 items-center justify-center rounded-full bg-verde-600 text-white shadow-lg transition-colors hover:bg-verde-700 sm:bottom-6 sm:right-6">
        {abierto ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </>
  );
}
