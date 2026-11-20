/**
 * Las vacaciones se deben solicitar con al menos 2 días de anticipación: la fecha de inicio debe ser
 * 2 días después de hoy o más (días calendario). "Hoy" se toma en hora de Honduras, igual que en el servidor.
 */
export const DIAS_ANTELACION_VACACIONES = 2;

const formatoFecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tegucigalpa' }); // AAAA-MM-DD

/** Primera fecha de inicio permitida (AAAA-MM-DD). */
export function fechaMinimaInicioVacaciones(ahora: Date = new Date()): string {
  const hoy = formatoFecha.format(ahora);
  const d = new Date(`${hoy}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + DIAS_ANTELACION_VACACIONES);
  return d.toISOString().substring(0, 10);
}

/** AAAA-MM-DD -> DD/MM/AAAA */
export function fechaCorta(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** Mensaje de error si la fecha de inicio no cumple la antelación; '' si está bien. */
export function errorAntelacionVacaciones(fechaInicio: string, ahora: Date = new Date()): string {
  const minima = fechaMinimaInicioVacaciones(ahora);
  if (fechaInicio >= minima) return '';
  return `Las vacaciones se deben solicitar con al menos ${DIAS_ANTELACION_VACACIONES} días de anticipación. `
    + `La fecha de inicio debe ser el ${fechaCorta(minima)} o posterior.`;
}
