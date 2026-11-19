import { CopiadoSolicitud } from '../copias.service';

//Define la estructura del objeto 
export interface PerfilEmpleado {
  id: number;
  nombre_completo: string;
  codigo: string;
  departamento_id: number;
  departamento_nombre: string;
  puesto_id: number;
  puesto_nombre: string;
  fecha_nacimiento?: string;
}

export interface SolicitudPermiso {
  id: number;
  empleado_id: number;
  creado_por_usuario_id: number;
  nombre_completo: string;
  codigo: string;
  departamento_nombre: string;
  puesto_nombre: string;
  fecha_inicio: string;
  fecha_fin: string;
  horario: string;
  motivo: string;
  motivo_otro?: string | null; // texto cuando el motivo es "Otro"
  comentario: string | null;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado';
  comentario_revision: string | null;
  revisado_por_nombre: string | null;
  creado_en: string;
  copiados?: CopiadoSolicitud[]; // personas copiadas (solo lectura); solo viene en el detalle
}

export interface SolicitudPermisoPayload {
  fechaInicio: string;
  fechaFin: string;
  horaInicio: string; // 24 h "HH:MM", dentro del horario laboral (7:00 a 18:00)
  horaFin: string;
  motivo: string;
  motivoOtro?: string;
  comentario?: string;
  copiarA?: number[]; // ids de usuario a copiar (solo al crear)
}