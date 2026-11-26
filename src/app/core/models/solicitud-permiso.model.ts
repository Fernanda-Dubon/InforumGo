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

/** Empleado al que quien tiene el permiso de asignar le puede asignar un permiso o una incapacidad. */
export interface EmpleadoParaAsignar {
  id: number;
  codigo: string;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
  puesto_nombre: string;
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
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado' | 'Cancelada';
  comentario_revision: string | null;
  revisado_por_nombre: string | null;
  creado_en: string;
  /** Si se canceló (revirtió) una solicitud aprobada: quién, cuándo y por qué. No devuelve días; es solo historial. */
  cancelado_por_nombre?: string | null;
  cancelado_en?: string | null;
  motivo_cancelacion?: string | null;
  /** Si lo ASIGNÓ un jefe (u otra persona con el permiso) en vez de pedirlo el empleado: quién y cuándo. */
  asignado_por_usuario_id?: number | null;
  asignado_por_nombre?: string | null;
  asignado_en?: string | null;
}

export interface AsignarPermisoPayload extends SolicitudPermisoPayload {
  empleadoId: number;
}

export interface SolicitudPermisoPayload {
  fechaInicio: string;
  fechaFin: string;
  horaInicio: string; // 24 h "HH:MM", dentro del horario laboral (7:00 a 18:00)
  horaFin: string;
  motivo: string;
  motivoOtro?: string;
  comentario?: string;
}