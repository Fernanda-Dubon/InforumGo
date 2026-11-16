//Archivo adjunto de un anuncio (la ruta interna de Cloudinary no se expone)
export interface AnuncioArchivo {
  id: number;
  nombre: string;
  mime: string;
}

//Define la estructura del objeto Anuncio
//Export permite usarlo en otros archivos
export interface Anuncio { 
  id: number;
  titulo: string;
  contenido: string;
  departamento_id: number | null;
  departamento_nombre: string | null; // null = "Todas las secciones"
  fecha_publicacion: string;
  fecha_edicion: string | null;
  autor_nombre: string;
  autor_rol: string;
  creado_por_usuario_id: number;
  creado_en: string;
  total_archivos?: number;   // viene en el listado
  archivos?: AnuncioArchivo[]; // viene en el detalle
}