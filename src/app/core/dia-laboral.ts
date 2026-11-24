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

/** Feriados registrados: fecha (AAAA-MM-DD) -> nombre. */
export type FeriadosPorFecha = Map<string, string>;

/** Arma el mapa de feriados a partir de la lista que entrega el servidor. */
export function mapaFeriados(lista: { fecha: string; nombre: string }[]): FeriadosPorFecha {
  return new Map(lista.map(f => [f.fecha.substring(0, 10), f.nombre]));
}

/** No se puede solicitar para un feriado: mensaje de error si el inicio o el fin cae en uno; '' si está bien. */
export function errorFeriado(fechaInicio: string, fechaFin: string, feriados: FeriadosPorFecha): string {
  for (const [fecha, cual] of [[fechaInicio, 'inicio'], [fechaFin, 'fin']]) {
    const nombre = feriados.get(fecha);
    if (nombre) {
      return `La fecha de ${cual} (${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}) es un feriado nacional (${nombre}). `
        + 'No se pueden hacer solicitudes para un día feriado.';
    }
  }
  return '';
}

/** Días laborables (lunes a viernes, sin feriados) entre dos fechas AAAA-MM-DD, ambas incluidas. Es solo una vista previa: el servidor calcula el valor real. */
export function contarDiasLaborables(fechaInicio: string, fechaFin: string, feriados: FeriadosPorFecha = new Map()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaInicio || '') || !/^\d{4}-\d{2}-\d{2}$/.test(fechaFin || '') || fechaFin < fechaInicio) return 0;
  let total = 0;
  const [a, m, d] = fechaInicio.split('-').map(Number);
  const cursor = new Date(a, m - 1, d);
  const [fa, fm, fd] = fechaFin.split('-').map(Number);
  const fin = new Date(fa, fm - 1, fd);
  while (cursor <= fin) {
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    const dia = cursor.getDay();
    if (dia !== 0 && dia !== 6 && !feriados.has(iso)) total++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return total;
}
