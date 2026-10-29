// Tipos que comparten todas las pantallas (espejo de lo que devuelve la API)

export type Rol = 'ADMIN' | 'MEDICO' | 'RECEPCIONISTA';

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  rol_id: number;
  rol: Rol;
  activo: number;
  ultimo_login: string | null;
  creado_en: string;
  medico_id: number | null;
}

export interface Especialidad {
  id: number;
  nombre: string;
  descripcion: string | null;
  cantidad_medicos?: number;
}

export interface ObraSocial {
  id: number;
  nombre: string;
  codigo: string | null;
  telefono: string | null;
  activo: number;
  cantidad_pacientes?: number;
}

export interface Medico {
  id: number;
  usuario_id: number;
  matricula: string;
  especialidad_id: number;
  especialidad: string;
  telefono: string | null;
  nombre: string;
  apellido: string;
  email: string;
  activo: number;
}

export interface Paciente {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  sexo: 'F' | 'M' | 'X';
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  obra_social_id: number | null;
  obra_social: string | null;
  nro_afiliado: string | null;
  activo: number;
  edad: number;
}

export type EstadoTurno = 'PENDIENTE' | 'CONFIRMADO' | 'ATENDIDO' | 'AUSENTE' | 'CANCELADO';

export interface Turno {
  id: number;
  paciente_id: number;
  medico_id: number;
  fecha: string;
  hora: string;
  estado: EstadoTurno;
  motivo: string | null;
  paciente: string;
  paciente_dni: string;
  obra_social: string | null;
  medico: string;
  especialidad: string;
  creado_por_nombre: string;
  consulta_id: number | null;
}

export interface Horario {
  id: number;
  medico_id: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  duracion_turno: number;
}

export interface Consulta {
  id: number;
  turno_id: number;
  motivo_consulta: string;
  diagnostico: string;
  tratamiento: string | null;
  indicaciones: string | null;
  peso_kg: string | null;
  presion: string | null;
  fecha: string;
  hora: string;
  medico: string;
  especialidad: string;
}

export interface Auditoria {
  id: number;
  usuario: string | null;
  accion: string;
  entidad: string;
  entidad_id: number | null;
  detalle: string | null;
  fecha: string;
}
