import { TipoEmpleado } from './empleado.model';

/** Empleado activo con su saldo de vacaciones actual (pantalla "Cuenta de Vacaciones"). */
export interface EmpleadoCuenta {
  id: number;
  codigo: string;
  nombre_completo: string;
  departamento_nombre: string;
  puesto_nombre: string;
  tipo_empleado: TipoEmpleado;
  diasCorrespondientes: number;
  diasTomados: number;
  diasRebajados: number;
  diasDisponibles: number;
}

/** Una rebaja de días registrada en la cuenta de vacaciones de un empleado. */
export interface AjusteVacaciones {
  id: number;
  lote: string;
  empleado_id: number;
  nombre_completo: string;
  codigo: string;
  departamento_nombre: string;
  dias: number;
  comentario: string;
  periodo_inicio: string;
  creado_en: string;
  registrado_por_usuario_id: number;
  registrado_por_nombre: string;
  anulado: number; // 1 = anulada (el registro se conserva, pero ya no resta)
  anulado_en: string | null;
  anulado_por_nombre: string | null;
}
