/** Las fechas de la plataforma se muestran como DD/MM/AAAA. */

/** AAAA-MM-DD (o AAAA-MM-DDTHH:mm...) -> DD/MM/AAAA. Si no es una fecha reconocible, devuelve el mismo texto. */
export function fechaCorta(valor: string | null | undefined): string {
  if (!valor) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : valor;
}
