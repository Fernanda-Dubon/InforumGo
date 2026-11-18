import { Pipe, PipeTransform } from '@angular/core';

/**
 * Muestra el motivo de un permiso o el tipo de una incapacidad. Cuando es "Otro" y se escribió cuál,
 * muestra "Otro: <texto>"; en cualquier otro caso muestra el valor tal cual.
 */
@Pipe({ name: 'conOtro', standalone: true })
export class ConOtroPipe implements PipeTransform {
  transform(valor: string | null | undefined, otro?: string | null): string {
    if (!valor) return '';
    return valor === 'Otro' && otro ? `Otro: ${otro}` : valor;
  }
}
