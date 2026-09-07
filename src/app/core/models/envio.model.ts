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

export interface DestinatarioDisponible {
  id: number;
  nombreEmpresa: string;
  correo: string | null;
  yaRecibio: boolean;
}