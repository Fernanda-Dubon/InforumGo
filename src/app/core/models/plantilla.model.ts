/** Archivo adjunto de una plantilla (la ruta interna de Cloudinary no se expone). */
export interface PlantillaArchivo {
  id: number;
  nombre: string;
  mime: string;
}

export interface Plantilla {
  id: number;
  nombre: string;
  asunto: string;
  cuerpo: string;
  activa: number;
  creado_por_nombre: string | null;
  creado_en: string;
  total_archivos?: number;        // viene en el listado
  archivos?: PlantillaArchivo[]; // viene en el detalle
}