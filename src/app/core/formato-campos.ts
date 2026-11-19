/**
 * Formato automático de campos mientras se escriben:
 *  - Teléfono:  +504 9999-8888      (se agrega "+504 " y el guion solos; solo se escriben los 8 dígitos)
 *  - Identidad: 1111-2222-33333     (se agregan los guiones solos; solo se escriben los 13 dígitos)
 * Sin Angular, para poder probarlo por separado.
 */

export type TipoMascara = 'telefono' | 'identidad';

const PREFIJO_TELEFONO = '+504 ';

const soloDigitos = (t: string): string => t.replace(/\D/g, '');

/**
 * Deja solo los dígitos "locales" del teléfono, quitando el código de país (+504) si viene escrito, pegado o a medio borrar.
 * Los números de Honduras nunca empiezan con 0, 4 ni 5, por eso un 504/50/5 al inicio siempre es el código de país.
 */
function digitosLocalesTelefono(texto: string): string {
  let t = texto.trimStart();
  if (t.startsWith('+')) t = t.replace(/^\+\s*(504|50|5)?/, '');
  else if (t.startsWith('504')) t = t.slice(3);
  return soloDigitos(t);
}

export function formatearTelefono(digitos: string): string {
  const d = digitos.slice(0, 8);
  if (!d) return '';
  return PREFIJO_TELEFONO + d.slice(0, 4) + (d.length > 4 ? '-' + d.slice(4) : '');
}

export function formatearIdentidad(digitos: string): string {
  const d = digitos.slice(0, 13);
  let r = d.slice(0, 4);
  if (d.length > 4) r += '-' + d.slice(4, 8);
  if (d.length > 8) r += '-' + d.slice(8);
  return r;
}

/** Posición del cursor justo después del dígito número `n` (contando solo dígitos escritos por la persona). */
function posicionTrasDigitos(formateado: string, n: number, inicio: number): number {
  if (n <= 0) return formateado ? inicio : 0;
  let cuenta = 0;
  for (let i = inicio; i < formateado.length; i++) {
    if (/\d/.test(formateado[i]) && ++cuenta === n) return i + 1;
  }
  return formateado.length;
}

/**
 * Aplica la máscara al texto que hay en el campo. `cursor` es la posición del cursor antes de formatear;
 * se devuelve el texto formateado y dónde debe quedar el cursor, para poder corregir en medio del texto.
 */
export function aplicarMascara(tipo: TipoMascara, crudo: string, cursor: number): { valor: string; cursor: number } {
  if (tipo === 'telefono') {
    const digitos = digitosLocalesTelefono(crudo).slice(0, 8);
    const valor = formatearTelefono(digitos);
    const antes = Math.min(digitosLocalesTelefono(crudo.slice(0, cursor)).length, digitos.length);
    return { valor, cursor: posicionTrasDigitos(valor, antes, PREFIJO_TELEFONO.length) };
  }
  const digitos = soloDigitos(crudo).slice(0, 13);
  const valor = formatearIdentidad(digitos);
  const antes = Math.min(soloDigitos(crudo.slice(0, cursor)).length, digitos.length);
  return { valor, cursor: posicionTrasDigitos(valor, antes, 0) };
}
