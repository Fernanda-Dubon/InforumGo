/**
 * Formato automático de campos mientras se escriben:
 *  - Teléfono:  +504 9999-8888      (se agrega "+504 " y el guion solos; solo se escriben los 8 dígitos)
 *               Honduras usa +504 y Guatemala usa +502; el formato es el mismo.
 *  - Identidad: 1111-2222-33333     (se agregan los guiones solos; solo se escriben los 13 dígitos; igual en ambos países)
 * Sin Angular, para poder probarlo por separado.
 */

export type TipoMascara = 'telefono' | 'identidad';

/** País del empleado: define el código del teléfono. */
export type Pais = 'Honduras' | 'Guatemala';
export const PAISES: Pais[] = ['Honduras', 'Guatemala'];
export const PAIS_POR_DEFECTO: Pais = 'Honduras';

const CODIGO_TELEFONO: Record<Pais, string> = {
  Honduras: '504',
  Guatemala: '502'
};

/** Prefijo con el que empieza el teléfono de ese país, p. ej. "+504 ". */
export function prefijoTelefono(pais: Pais = PAIS_POR_DEFECTO): string {
  return '+' + CODIGO_TELEFONO[pais] + ' ';
}

/** Ejemplo del formato del teléfono de ese país, p. ej. "+502 9999-8888". */
export function ejemploTelefono(pais: Pais = PAIS_POR_DEFECTO): string {
  return prefijoTelefono(pais) + '9999-8888';
}

/** Expresión regular con la que se valida el teléfono completo de ese país. */
export function regexTelefono(pais: Pais = PAIS_POR_DEFECTO): RegExp {
  return new RegExp('^\\+' + CODIGO_TELEFONO[pais] + ' \\d{4}-\\d{4}$');
}

const soloDigitos = (t: string): string => t.replace(/\D/g, '');

/**
 * Deja solo los dígitos "locales" del teléfono, quitando el código de país si viene escrito, pegado o a medio borrar.
 *  - Honduras: sus números nunca empiezan con 0, 4 ni 5, por eso un 504/50/5 al inicio siempre es el código de país.
 *  - Guatemala: sus números sí pueden empezar con 5, por eso el código solo se quita si viene con "+" o si, sin "+",
 *    el número trae más de 8 dígitos (código + número completo).
 */
export function digitosLocalesTelefono(texto: string, pais: Pais = PAIS_POR_DEFECTO): string {
  let t = texto.trimStart();
  if (pais === 'Guatemala') {
    if (t.startsWith('+')) return soloDigitos(t.replace(/^\+\s*(502|50|5)?/, ''));
    const d = soloDigitos(t);
    return d.startsWith('502') && d.length > 8 ? d.slice(3) : d;
  }
  if (t.startsWith('+')) t = t.replace(/^\+\s*(504|50|5)?/, '');
  else if (t.startsWith('504')) t = t.slice(3);
  return soloDigitos(t);
}

export function formatearTelefono(digitos: string, pais: Pais = PAIS_POR_DEFECTO): string {
  const d = digitos.slice(0, 8);
  if (!d) return '';
  return prefijoTelefono(pais) + d.slice(0, 4) + (d.length > 4 ? '-' + d.slice(4) : '');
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
 * `pais` solo cambia el código del teléfono (+504 / +502); la identidad se formatea igual en ambos países.
 */
export function aplicarMascara(tipo: TipoMascara, crudo: string, cursor: number, pais: Pais = PAIS_POR_DEFECTO): { valor: string; cursor: number } {
  if (tipo === 'telefono') {
    const digitos = digitosLocalesTelefono(crudo, pais).slice(0, 8);
    const valor = formatearTelefono(digitos, pais);
    const antes = Math.min(digitosLocalesTelefono(crudo.slice(0, cursor), pais).length, digitos.length);
    return { valor, cursor: posicionTrasDigitos(valor, antes, prefijoTelefono(pais).length) };
  }
  const digitos = soloDigitos(crudo).slice(0, 13);
  const valor = formatearIdentidad(digitos);
  const antes = Math.min(soloDigitos(crudo.slice(0, cursor)).length, digitos.length);
  return { valor, cursor: posicionTrasDigitos(valor, antes, 0) };
}

/**
 * Cambia el código del teléfono cuando se cambia de país, conservando los dígitos escritos
 * (p. ej. "+504 9999-8888" pasa a "+502 9999-8888").
 */
export function cambiarPaisTelefono(telefono: string, paisAnterior: Pais, paisNuevo: Pais): string {
  if (!telefono.trim()) return telefono;
  return formatearTelefono(digitosLocalesTelefono(telefono, paisAnterior), paisNuevo);
}
