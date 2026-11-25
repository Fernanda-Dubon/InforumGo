/** Persona que recibe siempre los correos de solicitudes (permisos, incapacidades y vacaciones), además del jefe. */
export interface DestinatarioSolicitud {
  usuario_id: number;
  nombre: string;
  email: string | null;
  /** 0 = inactivo: sigue en la lista pero no recibe correos. */
  activo: number;
  rol_nombre: string | null;
  creado_en: string;
}

/** Usuario activo con correo que todavía no está en la lista (se puede agregar). */
export interface CandidatoDestinatario {
  id: number;
  nombre: string;
  email: string;
  rol_nombre: string | null;
}
