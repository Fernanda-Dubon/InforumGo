import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { aplicarMascara, cambiarPaisTelefono, ejemploTelefono, Pais, regexTelefono } from '../../core/formato-campos';
import { MascaraDirective } from './mascara.directive';

describe('aplicarMascara con país (Guatemala +502)', () => {
  const telGt = (s: string) => aplicarMascara('telefono', s, s.length, 'Guatemala').valor;

  it('Guatemala: agrega +502 y el guion automáticamente', () => {
    expect(telGt('')).toBe('');
    expect(telGt('5')).toBe('+502 5');
    expect(telGt('5512')).toBe('+502 5512');
    expect(telGt('55123')).toBe('+502 5512-3');
    expect(telGt('55123456')).toBe('+502 5512-3456');
  });
  it('Guatemala: no duplica el código, acepta pegado con +502 o 502 y no confunde un número que empieza con 5', () => {
    expect(telGt('+502 5512-3456')).toBe('+502 5512-3456');
    expect(telGt('+50255123456')).toBe('+502 5512-3456');
    expect(telGt('50255123456')).toBe('+502 5512-3456');
    expect(telGt('50212345')).toBe('+502 5021-2345'); // 8 dígitos que empiezan con 502: es el número, no el código
    expect(telGt('+502 55123456789')).toBe('+502 5512-3456');
  });
  it('Guatemala: se puede borrar todo, incluso el prefijo', () => {
    expect(telGt('+502')).toBe('');
    expect(telGt('+502 ')).toBe('');
    expect(telGt('+50 5512')).toBe('+502 5512');
  });
  it('la identidad se formatea igual en ambos países', () => {
    for (const pais of ['Honduras', 'Guatemala'] as Pais[]) {
      expect(aplicarMascara('identidad', '1111222233333', 13, pais).valor).toBe('1111-2222-33333');
    }
  });
  it('Honduras sigue igual que antes (+504, y su 5.º dígito no se confunde con el código)', () => {
    expect(aplicarMascara('telefono', '99998888', 8, 'Honduras').valor).toBe('+504 9999-8888');
    expect(aplicarMascara('telefono', '99998888', 8).valor).toBe('+504 9999-8888'); // sin país = Honduras
  });
  it('el cursor queda después del dígito escrito también en Guatemala', () => {
    expect(aplicarMascara('telefono', '5', 1, 'Guatemala')).toEqual({ valor: '+502 5', cursor: 6 });
    expect(aplicarMascara('telefono', '+502 55123', 10, 'Guatemala')).toEqual({ valor: '+502 5512-3', cursor: 11 });
  });
  it('al cambiar de país el teléfono cambia de código y conserva los dígitos', () => {
    expect(cambiarPaisTelefono('+504 9999-8888', 'Honduras', 'Guatemala')).toBe('+502 9999-8888');
    expect(cambiarPaisTelefono('+502 5512-3456', 'Guatemala', 'Honduras')).toBe('+504 5512-3456');
    expect(cambiarPaisTelefono('+504 9999', 'Honduras', 'Guatemala')).toBe('+502 9999');
    expect(cambiarPaisTelefono('', 'Honduras', 'Guatemala')).toBe('');
  });
  it('las expresiones de validación y el ejemplo corresponden a cada país', () => {
    expect(regexTelefono('Honduras').test('+504 9999-8888')).toBeTrue();
    expect(regexTelefono('Honduras').test('+502 9999-8888')).toBeFalse();
    expect(regexTelefono('Guatemala').test('+502 5512-3456')).toBeTrue();
    expect(regexTelefono('Guatemala').test('+504 5512-3456')).toBeFalse();
    expect(ejemploTelefono('Guatemala')).toBe('+502 9999-8888');
    expect(ejemploTelefono('Honduras')).toBe('+504 9999-8888');
  });
});

describe('aplicarMascara (lógica)', () => {
  const tel = (s: string) => aplicarMascara('telefono', s, s.length).valor;
  const ide = (s: string) => aplicarMascara('identidad', s, s.length).valor;

  it('teléfono: agrega +504 y el guion automáticamente', () => {
    expect(tel('')).toBe('');
    expect(tel('9')).toBe('+504 9');
    expect(tel('9999')).toBe('+504 9999');
    expect(tel('99998')).toBe('+504 9999-8');
    expect(tel('99998888')).toBe('+504 9999-8888');
  });
  it('teléfono: no duplica el código de país ni acepta letras o más dígitos', () => {
    expect(tel('+504 9999-8888')).toBe('+504 9999-8888');
    expect(tel('50499998888')).toBe('+504 9999-8888');
    expect(tel('+50499998888')).toBe('+504 9999-8888');
    expect(tel('+504 9999-88889999')).toBe('+504 9999-8888');
    expect(tel('9a9-9 9.9')).toBe('+504 9999-9');
    expect(tel('abc')).toBe('');
  });
  it('teléfono: se puede borrar todo, incluso el prefijo', () => {
    expect(tel('+504')).toBe('');
    expect(tel('+504 ')).toBe('');
    expect(tel('+50')).toBe('');
    expect(tel('+504 9999-')).toBe('+504 9999');
    expect(tel('+50 9999')).toBe('+504 9999'); // se borró un carácter del prefijo: se rearma solo
  });
  it('identidad: agrega los guiones automáticamente', () => {
    expect(ide('1')).toBe('1');
    expect(ide('1111')).toBe('1111');
    expect(ide('11112')).toBe('1111-2');
    expect(ide('11112222')).toBe('1111-2222');
    expect(ide('111122223')).toBe('1111-2222-3');
    expect(ide('1111222233333')).toBe('1111-2222-33333');
  });
  it('identidad: acepta pegado con o sin guiones y recorta lo que sobra', () => {
    expect(ide('1111-2222-33333')).toBe('1111-2222-33333');
    expect(ide('11112222333334444')).toBe('1111-2222-33333');
    expect(ide('1a1b1c1')).toBe('1111');
    expect(ide('1111-')).toBe('1111');
  });
  it('el cursor queda después del dígito que se escribió, también en medio del texto', () => {
    // Se escribe el 5.º dígito al final: aparece el guion y el cursor queda al final
    expect(aplicarMascara('identidad', '11115', 5)).toEqual({ valor: '1111-5', cursor: 6 });
    // Se corrige un dígito en medio ("1111-2222" -> se borra el 2.º dígito del bloque, cursor tras el 5.º carácter)
    expect(aplicarMascara('identidad', '1111-222', 6)).toEqual({ valor: '1111-222', cursor: 6 });
    expect(aplicarMascara('telefono', '9', 1)).toEqual({ valor: '+504 9', cursor: 6 });
    expect(aplicarMascara('telefono', '+504 99998', 10)).toEqual({ valor: '+504 9999-8', cursor: 11 });
  });
});

@Component({
  standalone: true,
  imports: [FormsModule, MascaraDirective],
  template: `
    <input id="tel" appMascara="telefono" [appMascaraPais]="pais" [(ngModel)]="telefono" name="telefono">
    <input id="ide" appMascara="identidad" [(ngModel)]="identidad" name="identidad">
  `
})
class PruebaComponent {
  telefono = '';
  identidad = '';
  pais: Pais = 'Honduras';
}

describe('MascaraDirective (en el navegador)', () => {
  let fixture: ComponentFixture<PruebaComponent>;
  let comp: PruebaComponent;
  let tel: HTMLInputElement;
  let ide: HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PruebaComponent] }).compileComponents();
    fixture = TestBed.createComponent(PruebaComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    tel = fixture.nativeElement.querySelector('#tel');
    ide = fixture.nativeElement.querySelector('#ide');
  });

  // Simula que la persona escribe: cambia el texto del campo y dispara el evento "input", como hace el navegador
  async function escribir(campo: HTMLInputElement, texto: string, cursor = texto.length) {
    campo.value = texto;
    campo.setSelectionRange(cursor, cursor);
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('teléfono: escribiendo dígito por dígito queda +504 9999-8888 en el campo y en el modelo', async () => {
    let actual = '';
    for (const d of '99998888') {
      actual = tel.value + d;
      await escribir(tel, actual);
    }
    expect(tel.value).toBe('+504 9999-8888');
    expect(comp.telefono).toBe('+504 9999-8888');
  });

  it('teléfono con país Guatemala: escribiendo dígito por dígito queda +502 5512-3456 en el campo y en el modelo', async () => {
    comp.pais = 'Guatemala';
    fixture.detectChanges();
    for (const d of '55123456') {
      await escribir(tel, tel.value + d);
    }
    expect(tel.value).toBe('+502 5512-3456');
    expect(comp.telefono).toBe('+502 5512-3456');
    expect(/^\+502 \d{4}-\d{4}$/.test(comp.telefono)).toBeTrue();
  });

  it('teléfono con país Guatemala: la identidad se escribe igual', async () => {
    comp.pais = 'Guatemala';
    fixture.detectChanges();
    for (const d of '1111222233333') {
      await escribir(ide, ide.value + d);
    }
    expect(comp.identidad).toBe('1111-2222-33333');
  });

  it('teléfono: pegar un número sin formato lo formatea y actualiza el modelo', async () => {
    await escribir(tel, '50499998888');
    expect(tel.value).toBe('+504 9999-8888');
    expect(comp.telefono).toBe('+504 9999-8888');
  });

  it('teléfono: se puede borrar hasta dejarlo vacío', async () => {
    await escribir(tel, '99998888');
    expect(comp.telefono).toBe('+504 9999-8888');
    await escribir(tel, '+504 9');   // borrando de a un carácter
    await escribir(tel, '+504 ');
    expect(tel.value).toBe('');
    expect(comp.telefono).toBe('');
  });

  it('identidad: escribiendo solo números aparecen los guiones', async () => {
    for (const d of '1111222233333') {
      await escribir(ide, ide.value + d);
    }
    expect(ide.value).toBe('1111-2222-33333');
    expect(comp.identidad).toBe('1111-2222-33333');
  });

  it('identidad: un valor ya formateado no se altera (editar un registro existente)', async () => {
    await escribir(ide, '1111-2222-33333');
    expect(ide.value).toBe('1111-2222-33333');
    expect(comp.identidad).toBe('1111-2222-33333');
  });

  it('el modelo cumple las expresiones regulares que valida el formulario', async () => {
    await escribir(tel, '98887777');
    await escribir(ide, '0801199512345');
    expect(/^\+504 \d{4}-\d{4}$/.test(comp.telefono)).toBeTrue();
    expect(/^\d{4}-\d{4}-\d{5}$/.test(comp.identidad)).toBeTrue();
  });

  it('el cursor se conserva al corregir un dígito en medio del texto', async () => {
    await escribir(ide, '1111-2222-33333');
    // Se agrega un dígito en medio: "1111-2x222-33333" con el cursor justo después de la x (posición 7)
    await escribir(ide, '1111-29222-33333', 7);
    expect(ide.value).toBe('1111-2922-23333');
    expect(ide.selectionStart).toBe(7);
  });
});
