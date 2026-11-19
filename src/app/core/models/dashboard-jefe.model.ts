export interface AusenteHoy {
  nombre_completo: string;
  tipo: 'Permiso' | 'Incapacidad' | 'Vacaciones';
  hasta: string;
}

export interface ProximoRegreso {
  nombre_completo: string;
  fecha_fin: string;
}

export interface DashboardRrhhExtra {
  ausentesHoy: AusenteHoy[];
  totalPendientes: number;
  /** Pendientes por aprobar separados por tipo (opcional: un servidor anterior a este cambio no lo envía). */
  pendientesPorTipo?: { permisos: number; incapacidades: number; vacaciones: number };
  incapacidadesPorTipo: { tipo: string; total: number }[];
  proximosRegresos: ProximoRegreso[];
  permisosPorMes: { mes: string; total: number }[];
}