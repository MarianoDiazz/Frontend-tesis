import { Check, Circle } from 'lucide-react';

// Muestra en vivo qué reglas de la contraseña ya se cumplen (las mismas que valida el backend)
const REGLAS = [
  { texto: 'Al menos 8 caracteres', ok: (c: string) => c.length >= 8 },
  { texto: 'Una mayúscula', ok: (c: string) => /[A-Z]/.test(c) },
  { texto: 'Una minúscula', ok: (c: string) => /[a-z]/.test(c) },
  { texto: 'Un número', ok: (c: string) => /[0-9]/.test(c) },
];

export const claveValida = (c: string) => REGLAS.every((r) => r.ok(c));

export function ReglasClave({ clave }: { clave: string }) {
  return (
    <ul className="grid grid-cols-2 gap-1 text-xs">
      {REGLAS.map((r) => {
        const ok = r.ok(clave);
        return (
          <li key={r.texto} className={`flex items-center gap-1.5 ${ok ? 'text-emerald-700' : 'text-tinta-500'}`}>
            {ok ? <Check size={13} /> : <Circle size={11} />} {r.texto}
          </li>
        );
      })}
    </ul>
  );
}
