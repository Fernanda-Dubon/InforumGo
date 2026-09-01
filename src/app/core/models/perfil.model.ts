//Define la estructura del objeto 
export interface MiPerfil {
  id: number;
  nombre: string;
  email: string;
  foto_perfil: string | null;
  creado_en: string;
  rol_nombre: string;
  empleado_id: number | null;
  empleado_codigo: string | null;
  empleado_nombre: string | null;
  departamento_nombre: string | null;
  puesto_nombre: string | null;
}