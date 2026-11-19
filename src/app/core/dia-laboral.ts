/** Los sábados y domingos no son laborables: no se pueden pedir vacaciones, permisos ni incapacidades en esas fechas. */

/** ¿La fecha (AAAA-MM-DD) es sábado o domingo? Se arma con la fecha local para que no se corra un día por la zona horaria. */
export function esFinDeSemana(fechaISO: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaISO || '')) return false;
  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  const diaSemana = new Date(anio, mes - 1, dia).getDay();
  return diaSemana === 0 || diaSemana === 6;
}

export const MENSAJE_FIN_DE_SEMANA = 'Las fechas de inicio y fin no pueden ser sábado ni domingo, porque no son días laborables.';

/** Horario laboral (formato 24 h, como lo entrega un input type="time"). */
export const HORA_LABORAL_INICIO = '07:00';
export const HORA_LABORAL_FIN = '18:00';
