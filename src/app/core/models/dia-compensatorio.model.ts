export interface DiaCompensatorio {
  id: number;
  empleado_id: number;
  nombre_completo: string;
  departamento_id: number;
  departamento_nombre: string;
  fecha_feriado_trabajado: string;
  fecha_uso: string | null;
  estado: 'Disponible' | 'Usado';
  nota: string | null;
  registrado_por_nombre: string | null;
  canjeado_por_nombre: string | null;
  creado_en: string;
}