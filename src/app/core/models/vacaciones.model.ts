import { CopiadoSolicitud } from '../copias.service';

/** Medio día de vacaciones: mañana (AM) o tarde (PM). */
export type MedioDia = 'AM' | 'PM';

//Define la estructura del objeto
export interface SolicitudVacacion {
  id: number;
  empleado_id: number;
  creado_por_usuario_id: number;
  nombre_completo: string;
  codigo: string;
  departamento_nombre: string;
  puesto_nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  /** Días laborables de la solicitud; puede llevar medio día (0.5, 1.5...). */
  dias_solicitados: number;
  /** Si es medio día: 'AM' (mañana) o 'PM' (tarde). null = día(s) completo(s). */
  medio_dia?: MedioDia | null;
  motivo: string | null;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado' | 'Cancelada';
  comentario_revision: string | null;
  revisado_por_nombre: string | null;
  creado_en: string;
  /** Si se canceló una solicitud aprobada: quién, cuándo y por qué. Los días se devolvieron al saldo. */
  cancelado_por_nombre?: string | null;
  cancelado_en?: string | null;
  motivo_cancelacion?: string | null;
  /** Si se acortó una solicitud aprobada: cómo era originalmente y quién, cuándo y por qué se acortó. */
  fecha_fin_original?: string | null;
  dias_originales?: number | null;
  acortado_por_nombre?: string | null;
  acortado_en?: string | null;
  motivo_acortamiento?: string | null;
  /** Si las vacaciones las ASIGNÓ un jefe o quien tiene el permiso (no las pidió el empleado): quién y cuándo. */
  asignado_por_usuario_id?: number | null;
  asignado_por_nombre?: string | null;
  asignado_en?: string | null;
  copiados?: CopiadoSolicitud[]; // personas copiadas (solo lectura); solo viene en el detalle
}

/** Empleado al que quien tiene el permiso "asignar vacaciones" le puede asignar vacaciones, con sus días disponibles. */
export interface EmpleadoAsignable {
  id: number;
  codigo: string;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
  puesto_nombre: string;
  tipo_empleado: 'planilla' | 'servicio';
  diasDisponibles: number;
}

/** Una fila de la lista "Vacaciones del equipo" (solo lectura). */
export interface EmpleadoEquipoVacaciones {
  id: number;
  codigo: string;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
  puesto_nombre: string;
  tipo_empleado: 'planilla' | 'servicio';
  fecha_ingreso: string;
  aniversariosCumplidos: number;
  diasCorrespondientes: number;
  /** Días del período anterior que se acumulan (solo planilla). */
  diasAcumulados: number;
  diasTomados: number;
  diasRebajados: number;
  diasDisponibles: number;
  /** De los disponibles, los que se pierden en el próximo aniversario si no se toman. */
  diasPorVencer: number;
  /** Fecha del próximo aniversario (AAAA-MM-DD): cuándo se pierden los días por vencer. */
  fechaVencimiento: string;
}

export interface SaldoVacaciones {
  aniversariosCumplidos: number;
  /** true = empleado de planilla: sus vacaciones se acumulan por 2 períodos consecutivos. */
  acumulable?: boolean;
  /** Días que corresponden al período vigente. */
  diasPeriodoActual?: number;
  /** Días del período anterior que se acumulan al saldo (solo planilla). */
  diasAcumulados?: number;
  /** Período vigente + acumulados del período anterior. */
  diasCorrespondientes: number;
  diasTomados: number;
  /** Días que RRHH rebajó del saldo (cuenta de vacaciones) en el período vigente. */
  diasRebajados?: number;
  diasDisponibles: number;
  fechaProximoAniversario: string;
  diasQueGanaraProximoAniversario: number;
  proyeccionDisponiblesProximoAniversario: number;
}