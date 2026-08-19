import { Empleado, Departamento, Puesto } from '../models/empleado.model';
import { Usuario } from '../models/usuario.model';
import { Rol, Permiso, PermisosAgrupados } from '../models/rol.model';
import { MODULO_CONFIG } from '../modulo-config';

/* ---------- Permisos ---------- */

const ACCIONES = ['ver', 'crear', 'editar', 'eliminar'] as const;

export const MOCK_PERMISOS: Permiso[] = Object.keys(MODULO_CONFIG).flatMap((modulo, i) =>
  ACCIONES.map((accion, j) => ({
    id: i * ACCIONES.length + j + 1,
    codigo: `${modulo}.${accion}`,
    modulo,
    descripcion: `${accion} ${MODULO_CONFIG[modulo].label}`
  }))
);

export const MOCK_PERMISOS_AGRUPADOS: PermisosAgrupados = MOCK_PERMISOS.reduce((acc, p) => {
  (acc[p.modulo] ||= []).push(p);
  return acc;
}, {} as PermisosAgrupados);

/** Todos los códigos, para que el usuario demo vea el sistema completo. */
export const MOCK_TODOS_LOS_CODIGOS = MOCK_PERMISOS.map(p => p.codigo);

/* ---------- Sesión ---------- */

export const MOCK_USUARIO_SESION = {
  id: 1,
  nombre: 'Usuario Demo',
  email: 'demo@inforumgo.com',
  rolId: 1,
  permisos: MOCK_TODOS_LOS_CODIGOS
};

export const MOCK_TOKEN = 'mock.token.sin-backend';

/* ---------- Catálogos ---------- */

export const MOCK_DEPARTAMENTOS: Departamento[] = [
  { id: 1, nombre: 'Recursos Humanos', descripcion: 'Gestión del personal' },
  { id: 2, nombre: 'Tecnología',       descripcion: 'Desarrollo y soporte' },
  { id: 3, nombre: 'Comercial',        descripcion: 'Ventas y clientes' },
  { id: 4, nombre: 'Contabilidad',     descripcion: 'Finanzas y planilla' },
  { id: 5, nombre: 'Operaciones',      descripcion: 'Logística interna' }
];

export const MOCK_PUESTOS: Puesto[] = [
  { id: 1, nombre: 'Gerente de RRHH',       descripcion: null, departamento_id: 1, departamento_nombre: 'Recursos Humanos' },
  { id: 2, nombre: 'Analista de Personal',  descripcion: null, departamento_id: 1, departamento_nombre: 'Recursos Humanos' },
  { id: 3, nombre: 'Desarrollador Senior',  descripcion: null, departamento_id: 2, departamento_nombre: 'Tecnología' },
  { id: 4, nombre: 'Soporte Técnico',       descripcion: null, departamento_id: 2, departamento_nombre: 'Tecnología' },
  { id: 5, nombre: 'Ejecutivo de Ventas',   descripcion: null, departamento_id: 3, departamento_nombre: 'Comercial' },
  { id: 6, nombre: 'Contador General',      descripcion: null, departamento_id: 4, departamento_nombre: 'Contabilidad' },
  { id: 7, nombre: 'Coordinador Logístico', descripcion: null, departamento_id: 5, departamento_nombre: 'Operaciones' }
];

/* ---------- Empleados ---------- */

interface SemillaEmpleado {
  nombre: string;
  identidad: string;
  correo: string | null;
  ingreso: string;
  puestoId: number;
  activo: number;
}

const SEMILLA: SemillaEmpleado[] = [
  { nombre: 'Ana Lucía Martínez',    identidad: '0801199012345', correo: 'ana.martinez@inforumgo.com',    ingreso: '2019-03-11', puestoId: 1, activo: 1 },
  { nombre: 'Carlos Eduardo Reyes',  identidad: '0801198854321', correo: 'carlos.reyes@inforumgo.com',    ingreso: '2020-07-01', puestoId: 3, activo: 1 },
  { nombre: 'María José Fuentes',    identidad: '0501199523456', correo: 'maria.fuentes@inforumgo.com',   ingreso: '2021-01-18', puestoId: 2, activo: 1 },
  { nombre: 'Jorge Alberto Zelaya',  identidad: '0601199234567', correo: null,                            ingreso: '2018-09-24', puestoId: 5, activo: 1 },
  { nombre: 'Sofía Nicolle Padilla', identidad: '0801199745678', correo: 'sofia.padilla@inforumgo.com',   ingreso: '2022-05-02', puestoId: 4, activo: 1 },
  { nombre: 'Luis Fernando Cruz',    identidad: '0703198956789', correo: 'luis.cruz@inforumgo.com',       ingreso: '2017-11-13', puestoId: 6, activo: 1 },
  { nombre: 'Daniela Isabel Rivera', identidad: '0801199667890', correo: 'daniela.rivera@inforumgo.com',  ingreso: '2023-02-06', puestoId: 5, activo: 1 },
  { nombre: 'Roberto Antonio Mejía', identidad: '0401199178901', correo: 'roberto.mejia@inforumgo.com',   ingreso: '2020-10-19', puestoId: 7, activo: 1 },
  { nombre: 'Gabriela Paz Andino',   identidad: '0801199889012', correo: 'gabriela.andino@inforumgo.com', ingreso: '2023-08-14', puestoId: 3, activo: 1 },
  { nombre: 'Héctor Manuel Bonilla', identidad: '0502198790123', correo: null,                            ingreso: '2016-04-04', puestoId: 7, activo: 1 },
  { nombre: 'Karla Vanessa López',   identidad: '0801199401234', correo: 'karla.lopez@inforumgo.com',     ingreso: '2021-06-21', puestoId: 2, activo: 1 },
  { nombre: 'Óscar René Discua',     identidad: '0601199312345', correo: 'oscar.discua@inforumgo.com',    ingreso: '2024-01-08', puestoId: 4, activo: 1 },
  { nombre: 'Patricia Elena Núñez',  identidad: '0801198623456', correo: 'patricia.nunez@inforumgo.com',  ingreso: '2015-02-16', puestoId: 1, activo: 0 },
  { nombre: 'Marvin Josué Cáceres',  identidad: '0703199034567', correo: null,                            ingreso: '2019-08-05', puestoId: 5, activo: 0 },
  { nombre: 'Alejandra Saraí Ortiz', identidad: '0801199545678', correo: 'ale.ortiz@inforumgo.com',       ingreso: '2018-03-26', puestoId: 6, activo: 0 }
];

const ESTADOS_CIVILES = ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Unión libre'] as const;

export const MOCK_EMPLEADOS: Empleado[] = SEMILLA.map((s, i) => {
  const puesto = MOCK_PUESTOS.find(p => p.id === s.puestoId)!;
  return {
    id: i + 1,
    codigo: `EMP-${String(i + 1).padStart(3, '0')}`,
    nombre_completo: s.nombre,
    identidad: s.identidad,
    correo: s.correo,
    telefono: `+504 9${String(1000000 + i * 13457).slice(0, 7)}`,
    fecha_nacimiento: `199${i % 10}-0${(i % 9) + 1}-1${i % 10}`,
    genero: i % 2 === 0 ? 'Femenino' : 'Masculino',
    estado_civil: ESTADOS_CIVILES[i % ESTADOS_CIVILES.length],
    fecha_ingreso: s.ingreso,
    direccion: 'Tegucigalpa, Honduras',
    activo: s.activo,
    creado_en: `${s.ingreso}T08:00:00.000Z`,
    departamento_id: puesto.departamento_id,
    departamento_nombre: puesto.departamento_nombre!,
    puesto_id: puesto.id,
    puesto_nombre: puesto.nombre
  };
});

/* ---------- Roles y usuarios ---------- */

export const MOCK_ROLES: Rol[] = [
  {
    id: 1, nombre: 'Administrador', descripcion: 'Acceso total al sistema',
    creado_en: '2024-01-01T00:00:00.000Z', permisos: MOCK_PERMISOS
  },
  {
    id: 2, nombre: 'Recursos Humanos', descripcion: 'Gestión de personal',
    creado_en: '2024-01-01T00:00:00.000Z',
    permisos: MOCK_PERMISOS.filter(p => ['empleados', 'departamentos', 'puestos', 'vacaciones'].includes(p.modulo))
  },
  {
    id: 3, nombre: 'Comercial', descripcion: 'Clientes y mensajería',
    creado_en: '2024-01-01T00:00:00.000Z',
    permisos: MOCK_PERMISOS.filter(p => ['clientes', 'mensajes', 'historial'].includes(p.modulo))
  }
];

export const MOCK_USUARIOS: Usuario[] = [
  { id: 1, nombre: 'Usuario Demo',         email: 'demo@inforumgo.com',          activo: 1, creado_en: '2024-01-01T00:00:00.000Z', rol_id: 1, rol_nombre: 'Administrador' },
  { id: 2, nombre: 'Ana Lucía Martínez',   email: 'ana.martinez@inforumgo.com',  activo: 1, creado_en: '2024-02-10T00:00:00.000Z', rol_id: 2, rol_nombre: 'Recursos Humanos' },
  { id: 3, nombre: 'Jorge Alberto Zelaya', email: 'jorge.zelaya@inforumgo.com',  activo: 0, creado_en: '2024-03-05T00:00:00.000Z', rol_id: 3, rol_nombre: 'Comercial' }
];
