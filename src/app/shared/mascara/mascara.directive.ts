import { Directive, ElementRef, HostListener, Input, Optional, Self } from '@angular/core';
import { NgControl } from '@angular/forms';
import { aplicarMascara, Pais, PAIS_POR_DEFECTO, TipoMascara } from '../../core/formato-campos';

/**
 * Da formato automático a un campo de texto mientras se escribe.
 *   <input appMascara="telefono" [(ngModel)]="telefono">   ->  +504 9999-8888
 *   <input appMascara="telefono" [appMascaraPais]="pais" ...> ->  +504 (Honduras) o +502 (Guatemala)
 *   <input appMascara="identidad" [(ngModel)]="identidad"> ->  1111-2222-33333 (igual en ambos países)
 * El valor guardado en el formulario ya lleva el formato completo (el mismo que validan el formulario y el servidor).
 */
@Directive({
  selector: 'input[appMascara]',
  standalone: true
})
export class MascaraDirective {
  @Input('appMascara') tipo: TipoMascara = 'telefono';
  /** País del teléfono (por defecto Honduras, +504). No afecta a la identidad. */
  @Input() appMascaraPais: Pais = PAIS_POR_DEFECTO;

  constructor(
    private el: ElementRef<HTMLInputElement>,
    @Optional() @Self() private control: NgControl
  ) {}

  @HostListener('input')
  alEscribir(): void {
    const campo = this.el.nativeElement;
    const crudo = campo.value;
    const { valor, cursor } = aplicarMascara(this.tipo, crudo, campo.selectionStart ?? crudo.length, this.appMascaraPais);
    if (valor === crudo) return;

    campo.value = valor; // así el campo y el formulario ven el mismo texto, sin importar el orden de los eventos
    this.control?.control?.setValue(valor);
    campo.setSelectionRange(cursor, cursor);
  }
}
