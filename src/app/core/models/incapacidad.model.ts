import { CopiadoSolicitud } from '../copias.service';

//Define los tipos
export type TipoIncapacidad = 'Enfermedad' | 'Accidente laboral' | 'Accidente externo' | 'Maternidad' | 'Otro';

//Define la estructura del objeto 
export interface Incapacidad {
  id: number;
  empleado_id: number;
  creado_por_usuario_id: number;
  nombre_completo: string;
  codigo: string;
  departamento_nombre: string;
  puesto_nombre: string;
  tipo_incapacidad: TipoIncapacidad;
  tipo_otro?: string | null; // texto cuando el tipo es "Otro"
  numero_incapacidad: string;
  fecha_inicio: string;
  fecha_fin: string;
  diagnostico: string;
  archivo_nombre: string;
  archivo_mime: string;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado';
  comentario_revision: string | null;
  revisado_por_nombre: string | null;
  creado_en: string;
  copiados?: CopiadoSolicitud[]; // personas copiadas (solo lectura); solo viene en el detalle
}

export interface IncapacidadPayload {
  tipoIncapacidad: TipoIncapacidad;
  tipoOtro?: string;
  numeroIncapacidad: string;
  fechaInicio: string;
  fechaFin: string;
  diagnostico: string;
  evidencia: File | null;
  copiarA?: number[]; // ids de usuario a copiar (solo al crear)
}