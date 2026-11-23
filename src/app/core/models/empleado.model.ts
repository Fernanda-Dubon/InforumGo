import type { Pais } from '../formato-campos';

export interface Departamento {
  id: number;
  nombre: string;
  descripcion: string | null;
}

export interface Puesto {
  id: number;
  nombre: string;
  perfil?: string | null; // perfil del puesto (texto libre)
  departamento_id: number;
  departamento_nombre?: string;
}

//Definir valores
export type Genero = 'Masculino' | 'Femenino';
export type EstadoCivil = 'Soltero' | 'Casado' | 'Divorciado' | 'Viudo' | 'Unión libre';
// planilla: vacaciones según el Código del Trabajo · servicio: 15 días de vacaciones
export type TipoEmpleado = 'planilla' | 'servicio';

//Define la estructura del objeto
export interface Empleado {
  id: number;
  codigo: string;
  nombre_completo: string;
  identidad: string;
  pais: Pais; // define el código del teléfono: Honduras (+504) o Guatemala (+502)
  correo: string | null;
  telefono: string | null;
  fecha_nacimiento: string | null;
  genero: Genero;
  estado_civil: EstadoCivil;
  fecha_ingreso: string;
  direccion: string | null;
  activo: number;
  creado_en: string;
  departamento_id: number;
  departamento_nombre: string;
  puesto_id: number;
  puesto_nombre: string;
  tipo_empleado: TipoEmpleado;
  puesto_perfil?: string | null; // perfil del puesto, solo viene en el detalle del empleado
}

//? = Opcional
export interface EmpleadoPayload {
  codigo: string;
  nombreCompleto: string;
  identidad: string;
  pais: Pais;
  correo?: string;
  telefono?: string;
  fechaNacimiento?: string;
  genero: Genero;
  estadoCivil: EstadoCivil;
  departamentoId: number;
  puestoId: number;
  tipoEmpleado: TipoEmpleado;
  fechaIngreso: string;
  direccion?: string;
}