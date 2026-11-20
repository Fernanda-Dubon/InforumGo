import { CopiadoSolicitud } from '../copias.service';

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
  dias_solicitados: number;
  motivo: string | null;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado';
  comentario_revision: string | null;
  revisado_por_nombre: string | null;
  creado_en: string;
  copiados?: CopiadoSolicitud[]; // personas copiadas (solo lectura); solo viene en el detalle
}

export interface SaldoVacaciones {
  aniversariosCumplidos: number;
  diasCorrespondientes: number;
  diasTomados: number;
  /** Días que RRHH rebajó del saldo (cuenta de vacaciones) en el período vigente. */
  diasRebajados?: number;
  diasDisponibles: number;
  fechaProximoAniversario: string;
  diasQueGanaraProximoAniversario: number;
  proyeccionDisponiblesProximoAniversario: number;
}