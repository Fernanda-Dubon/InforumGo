export interface Interaccion {
  id: number;
  cliente_id: number;
  tipo: 'Llamada' | 'WhatsApp' | 'Correo' | 'Reunión';
  fecha: string;
  nota: string | null;
  estado_resultante: string | null;
  seguimiento_id: number | null;
  registrado_por_usuario_id: number;
  registrado_por_nombre: string | null;
  creado_en: string;
}