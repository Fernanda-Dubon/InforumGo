export interface Envio {
  id: number;
  plantilla_id: number;
  plantilla_nombre: string;
  programado_para: string | null;
  estado: 'Programado' | 'Enviando' | 'Completado' | 'Cancelado';
  creado_por_nombre: string | null;
  creado_en: string;
  total_destinatarios: number;
  total_enviados: number;
  total_fallidos: number;
}

/** Cliente a quien ya se le envió una plantilla (uno por cliente y plantilla). */
export interface ClienteEnviado {
  plantilla_id: number;
  plantilla_nombre: string;
  cliente_id: number;
  nombre_empresa: string;
  nombre_contacto: string;
  correo: string | null;
  ultimo_envio: string;
  veces: number;
}

export interface DestinatarioDisponible {
  id: number;
  nombreEmpresa: string;
  correo: string | null;
  yaRecibio: boolean;
}