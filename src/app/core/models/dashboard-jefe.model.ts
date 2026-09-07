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
  incapacidadesPorTipo: { tipo: string; total: number }[];
  proximosRegresos: ProximoRegreso[];
  permisosPorMes: { mes: string; total: number }[];
}