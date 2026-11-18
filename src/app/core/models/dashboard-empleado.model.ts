export interface AnuncioResumen {
  id: number;
  titulo: string;
  contenido: string;
  fecha_publicacion: string;
}

export interface CumpleanosSemana {
  nombre_completo: string;
  fecha_nacimiento: string;
}

export interface ProximoFeriado {
  nombre: string;
  fecha: string;
  dias_faltan: number;
}

export interface DashboardEmpleado {
  saldoVacaciones: number | null;
  totalPendientes: number;
  ultimosAnuncios: AnuncioResumen[];
  cumpleanosSemana: CumpleanosSemana[];
  proximoFeriado: ProximoFeriado | null;
}