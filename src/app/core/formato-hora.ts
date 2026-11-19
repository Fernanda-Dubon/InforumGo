/** Las horas de la plataforma se muestran siempre en formato de 12 horas con AM/PM (ej. 8:00 AM, 5:30 PM). */

/** Hora de una fecha en 12 horas: "2:05 PM". */
export function horaAmPm(d: Date): string {
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
