/*-----DICIONARIO DE ICONOS--*/
export interface ModuloConfig {
  label: string;
  icon: string;
}

export const MODULO_CONFIG: Record<string, ModuloConfig> = {
  empleados: { label: 'Empleados', icon: 'bi-people' },
  departamentos: { label: 'Departamentos', icon: 'bi-diagram-3' },
  puestos: { label: 'Puestos', icon: 'bi-briefcase' },
  permisos: { label: 'Permisos (solicitudes)', icon: 'bi-file-earmark-text' },
  incapacidades: { label: 'Incapacidades', icon: 'bi-file-medical' },
  vacaciones: { label: 'Vacaciones', icon: 'bi-sun' },
  cuenta_vacaciones: { label: 'Cuenta de Vacaciones', icon: 'bi-wallet2' },
  destinatarios_solicitudes: { label: 'Destinatarios de Solicitudes', icon: 'bi-envelope-check' },
  clientes: { label: 'Clientes', icon: 'bi-building' },
  canal_msj: { label: 'Canal de Mensajería', icon: 'bi-signpost-split' },
  mensajes: { label: 'Mensajería', icon: 'bi-chat-dots' },
  historial: { label: 'Historial de Cliente', icon: 'bi-clock-history' },
  anuncios: { label: 'Anuncios', icon: 'bi-megaphone' },
  calendario: { label: 'Calendario de Ausencias', icon: 'bi-calendar3' },
  usuarios: { label: 'Usuarios', icon: 'bi-person-gear' },
  roles: { label: 'Roles', icon: 'bi-shield-lock' },
  permisos_rol: { label: 'Permisos del Rol', icon: 'bi-key' },
  dashboard: { label: 'Dashboard', icon: 'bi-speedometer2' },
  perfil: { label: 'Perfil', icon: 'bi-person-circle' }
};

export function obtenerConfigModulo(modulo: string): ModuloConfig {
  return MODULO_CONFIG[modulo] || { label: modulo, icon: 'bi-collection' };
}