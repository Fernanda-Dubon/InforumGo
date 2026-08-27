export interface Cliente {
  id: number;
  nombre_empresa: string;
  rubro: string | null;
  direccion: string | null;
  nombre_contacto: string;
  cargo_contacto: string | null;
  telefono: string | null;
  correo: string | null;
  producto_ofrecido: string | null;
  activo: number; // 1 o 0
  creado_en: string;
}