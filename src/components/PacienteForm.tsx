import { useState, type FormEvent } from 'react';
import { api, erroresCampos, mensajeError } from '../api/client';
import { useCarga } from '../hooks/useCarga';
import { AlertaError, BotonCarga, Campo } from './ui';
import type { ObraSocial, Paciente } from '../types';

const VACIO = {
  dni: '', nombre: '', apellido: '', fecha_nacimiento: '', sexo: 'F', telefono: '',
  email: '', direccion: '', obra_social_id: '', nro_afiliado: '',
};

// Formulario de alta / edición de paciente. Lo uso en Pacientes y al dar un turno.
export default function PacienteForm({ paciente, onGuardado, onCancelar }: {
  paciente?: Paciente | null; onGuardado: (p: Paciente) => void; onCancelar: () => void;
}) {
  const [form, setForm] = useState(() =>
    paciente
      ? Object.fromEntries(Object.keys(VACIO).map((k) => [k, String((paciente as unknown as Record<string, unknown>)[k] ?? '')]))
      : { ...VACIO }
  );
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { data: obras } = useCarga<ObraSocial[]>(() => api.get('/obras-sociales').then((r) => r.data.data));

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErrores({});
    setError(null);
    setGuardando(true);
    try {
      const r = paciente
        ? await api.put(`/pacientes/${paciente.id}`, form)
        : await api.post('/pacientes', form);
      onGuardado(r.data.data);
    } catch (err) {
      setErrores(erroresCampos(err));
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate>
      <AlertaError mensaje={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Apellido" error={errores.apellido}>
          <input className="input" value={form.apellido} onChange={set('apellido')} autoFocus />
        </Campo>
        <Campo label="Nombre" error={errores.nombre}>
          <input className="input" value={form.nombre} onChange={set('nombre')} />
        </Campo>
        <Campo label="DNI" error={errores.dni} ayuda="Solo números, sin puntos">
          <input className="input tabular" inputMode="numeric" maxLength={8} value={form.dni}
            onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '') })} />
        </Campo>
        <Campo label="Fecha de nacimiento" error={errores.fecha_nacimiento}>
          <input className="input" type="date" value={form.fecha_nacimiento.slice(0, 10)} onChange={set('fecha_nacimiento')} />
        </Campo>
        <Campo label="Sexo" error={errores.sexo}>
          <select className="input" value={form.sexo} onChange={set('sexo')}>
            <option value="F">Femenino</option>
            <option value="M">Masculino</option>
            <option value="X">X / No binario</option>
          </select>
        </Campo>
        <Campo label="Teléfono" error={errores.telefono}>
          <input className="input" value={form.telefono} onChange={set('telefono')} />
        </Campo>
        <Campo label="Email" error={errores.email}>
          <input className="input" type="email" value={form.email} onChange={set('email')} />
        </Campo>
        <Campo label="Dirección" error={errores.direccion}>
          <input className="input" value={form.direccion} onChange={set('direccion')} />
        </Campo>
        <Campo label="Obra social" error={errores.obra_social_id}>
          <select className="input" value={form.obra_social_id} onChange={set('obra_social_id')}>
            <option value="">Particular (sin obra social)</option>
            {obras?.filter((o) => o.activo || String(o.id) === form.obra_social_id).map((o) => (
              <option key={o.id} value={o.id}>{o.nombre}</option>
            ))}
          </select>
        </Campo>
        <Campo label="N° de afiliado" error={errores.nro_afiliado}>
          <input className="input" value={form.nro_afiliado} onChange={set('nro_afiliado')} disabled={!form.obra_social_id} />
        </Campo>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-secundario" onClick={onCancelar}>Cancelar</button>
        <BotonCarga cargando={guardando} type="submit">{paciente ? 'Guardar cambios' : 'Agregar paciente'}</BotonCarga>
      </div>
    </form>
  );
}
