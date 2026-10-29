import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

type Tipo = 'ok' | 'error';
interface Toast { id: number; tipo: Tipo; texto: string }

const ToastContext = createContext<(texto: string, tipo?: Tipo) => void>(() => {});

// Mensajitos de confirmación abajo a la derecha ("Paciente guardado", etc.)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const mostrar = useCallback((texto: string, tipo: Tipo = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tipo, texto }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id}
            className={`flex max-w-sm items-start gap-2 rounded-md px-4 py-3 text-sm text-white shadow-lg ${t.tipo === 'ok' ? 'bg-tinta-900' : 'bg-red-700'}`}>
            {t.tipo === 'ok' ? <CheckCircle2 size={18} className="mt-px shrink-0 text-verde-100" /> : <AlertCircle size={18} className="mt-px shrink-0" />}
            {t.texto}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
