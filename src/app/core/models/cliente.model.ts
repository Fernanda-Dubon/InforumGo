//Define la estructura del objeto 
export interface Cliente {
  id: number;
  nombre_empresa: string;
  rubro_id: number | null;
  rubro_nombre: string | null;
  direccion: string | null;
  nombre_contacto: string;
  cargo_contacto: string | null;
  telefono: string | null;
  correo: string | null;
  producto_ofrecido: string | null;
  activo: number; // 1 = Activo o 0 = Inactivo
  estado: 'Nuevo' | 'Contactado' | 'Interesado' | 'Reunión Agendada' | 'Seguimiento Pendiente' | 'No Interesado';
  creado_en: string;
}