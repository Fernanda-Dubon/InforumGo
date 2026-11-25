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
  departamento_ids: number[];          // departamentos destino; [] = "Todos los departamentos"
  departamento_nombre: string | null; // nombres separados por coma; null = "Todas las secciones"
  fecha_publicacion: string;
  fecha_edicion: string | null;
  autor_nombre: string;
  autor_rol: string;
  creado_por_usuario_id: number;
  creado_en: string;
  total_archivos?: number;   // viene en el listado
  archivos?: AnuncioArchivo[]; // viene en el detalle

  // ---- Eventos ----
  // Las fechas del evento son hora de Honduras sin zona horaria: 'AAAA-MM-DDTHH:mm:ss' (se muestran tal cual).
  es_evento: boolean;
  evento_inicio: string | null;
  evento_fin: string | null;
  evento_lugar: string | null;
  evento_enlace_virtual: string | null;   // solo se ve en la plataforma: no va en el correo ni en el enlace de Google Calendar
  enlace_google_calendar: string | null;  // abre Google Calendar con el evento ya lleno
  mi_asistencia?: RespuestaAsistencia | null; // respuesta de la persona que consulta (solo eventos)
}

export type RespuestaAsistencia = 'Si' | 'No';

export interface PersonaAsistencia {
  usuario_id: number;
  nombre: string;
  respondido_en?: string | null;
}

// Quién asistirá, quién no y quién no ha respondido (lo ven el creador del anuncio y quien administra anuncios)
export interface RespuestasAsistencia {
  resumen: { asistiran: number; no_asistiran: number; sin_responder: number; total: number };
  asistiran: PersonaAsistencia[];
  no_asistiran: PersonaAsistencia[];
  sin_responder: PersonaAsistencia[];
}