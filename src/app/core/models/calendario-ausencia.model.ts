//Definir los tipos de Ausencias
export type TipoAusencia = 'Permiso' | 'Incapacidad' | 'Vacaciones' | 'Sin Justificación';

//Define la estructura del objeto 
export interface AusenciaCalendario {
  empleado_id: number;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  tipo: TipoAusencia;
  origen_id: number;
}

export interface EmpleadoDisponible {
  id: number;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
}

export interface DepartamentoVisible {
  id: number;
  nombre: string;
}