export interface Permiso {
  id: number;
  codigo: string;
  modulo: string;
  descripcion: string;
}

export interface PermisosAgrupados {
  [modulo: string]: Permiso[];
}

export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  creado_en: string;
  permisos?: Permiso[];
}

export interface RolPayload {
  nombre: string;
  descripcion?: string;
  permisoIds: number[];
}