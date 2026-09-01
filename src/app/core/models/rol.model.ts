//Define la estructura del objeto 
export interface Permiso {
  id: number;
  codigo: string;
  modulo: string;
  descripcion: string;
}

export interface PermisosAgrupados { //Objeto con arreglo 
  [modulo: string]: Permiso[]; //[nombre: tipo]: Arreglo de Permisos[];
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