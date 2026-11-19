import { Component, Input, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { Hora12Component } from '../hora-12/hora-12.component';

/**
 * Fecha + hora con la hora SIEMPRE en formato de 12 horas (AM/PM). Reemplaza a <input type="datetime-local">.
 * Valor del control: "AAAA-MM-DDTHH:mm" (igual que datetime-local), o "" si falta la fecha o la hora. Se usa con [(ngModel)].
 */
@Component({
  selector: 'app-fecha-hora-12',
  standalone: true,
  imports: [CommonModule, FormsModule, Hora12Component],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FechaHora12Component), multi: true }],
  template: `
    <div class="row g-2">
      <div class="col-12 col-sm-6">
        <input type="date" class="form-control" [id]="inputId" [min]="min.substring(0, 10)" aria-label="Fecha"
               [ngModel]="fecha" (ngModelChange)="cambiarFecha($event)" [ngModelOptions]="{ standalone: true }" [disabled]="deshabilitado">
      </div>
      <div class="col-12 col-sm-6">
        <app-hora-12 [ngModel]="hora" (ngModelChange)="cambiarHora($event)" [ngModelOptions]="{ standalone: true }" [disabled]="deshabilitado"></app-hora-12>
      </div>
    </div>
  `
})
export class FechaHora12Component implements ControlValueAccessor {
  /** id del campo de fecha (para que funcione el <label for="...">). */
  @Input() inputId = '';
  /** Fecha/hora mínima "AAAA-MM-DDTHH:mm": limita el selector de fecha (la hora la valida el formulario). */
  @Input() min = '';

  fecha = '';
  hora = '';
  deshabilitado = false;

  private onChange: (valor: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(valor: string | null): void {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(valor || '');
    this.fecha = m ? m[1] : '';
    this.hora = m ? m[2] : '';
  }

  registerOnChange(fn: (valor: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(deshabilitado: boolean): void { this.deshabilitado = deshabilitado; }

  cambiarFecha(f: string): void { this.fecha = f; this.emitir(); }
  cambiarHora(h: string): void { this.hora = h; this.emitir(); }

  private emitir(): void {
    this.onTouched();
    this.onChange(this.fecha && this.hora ? `${this.fecha}T${this.hora}` : '');
  }
}
