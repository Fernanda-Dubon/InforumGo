export interface DashboardComercial {
  tarjetas: {
    empresasContactadas: number;
    llamadasRealizadas: number;
    reunionesAgendadas: number;
    clientesInteresados: number;
  };
  graficos: {
    porMes: { mes: string; total: number }[];
    porEstado: { estado: string; total: number }[];
    porSector: { sector: string; total: number }[];
  };
}