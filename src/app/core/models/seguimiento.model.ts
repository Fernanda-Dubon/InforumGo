export interface Seguimiento {
  id: number;
  cliente_id: number;
  nombre_empresa: string;
  telefono?: string | null;
  correo?: string | null;
  tipo: 'Llamada' | 'WhatsApp' | 'Correo' | 'Reunión';
  fecha_programada: string;
  nota: string | null;
  estado: 'Pendiente' | 'Completado' | 'Cancelado';
  interaccion_generada_id: number | null;
  creado_por_usuario_id: number;
  creado_por_nombre?: string | null;
  creado_en: string;
  ultimo_contacto: string | null;
}

export interface AlertaCliente {
  id: number;
  nombre_empresa: string;
  estado: string;
  ultima_actividad: string;
  dias_sin_seguimiento: number;
}