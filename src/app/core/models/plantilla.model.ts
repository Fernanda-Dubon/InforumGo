export interface Plantilla {
  id: number;
  nombre: string;
  asunto: string;
  cuerpo: string;
  activa: number;
  creado_por_nombre: string | null;
  creado_en: string;
}