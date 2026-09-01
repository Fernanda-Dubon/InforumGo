//Define la estructura del objeto 
export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  activo: number; // 1 = Activo o 0 = Inactivo
  creado_en: string;
  rol_id: number | null;
  rol_nombre: string | null;
}

export interface UsuarioCrearPayload {
  nombre: string;
  email: string;
  password: string;
  rolId: number;
}

export interface UsuarioEditarPayload {
  nombre: string;
  email: string;
  rolId: number;
}