import { Component, Input, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';

/**
 * Selector de hora SIEMPRE en formato de 12 horas (hora, minutos y AM/PM), sin depender de la configuración regional
 * del dispositivo (un <input type="time"> se muestra según el sistema operativo y no se puede forzar).
 * Valor del control: "HH:mm" en 24 h (ej. "14:30"), o "" si falta algún dato. Se usa con [(ngModel)].
 */
@Component({
  selector: 'app-hora-12',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Hora12Component), multi: true }],
  template: `
    <div class="d-flex gap-1">
      <select class="form-select" [id]="inputId" aria-label="Hora" [ngModel]="hora" (ngModelChange)="cambiarHora($event)"
              [ngModelOptions]="{ standalone: true }" [disabled]="deshabilitado">
        <option value="" disabled>Hora</option>
        <option *ngFor="let h of horas" [value]="h">{{ h }}</option>
      </select>
      <select class="form-select" aria-label="Minutos" [ngModel]="minuto" (ngModelChange)="cambiarMinuto($event)"
              [ngModelOptions]="{ standalone: true }" [disabled]="deshabilitado">
        <option value="" disabled>Min</option>
        <option *ngFor="let m of minutos" [value]="m">{{ m }}</option>
      </select>
      <select class="form-select" aria-label="AM o PM" [ngModel]="periodo" (ngModelChange)="cambiarPeriodo($event)"
              [ngModelOptions]="{ standalone: true }" [disabled]="deshabilitado">
        <option value="" disabled>--</option>
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  `
})
export class Hora12Component implements ControlValueAccessor {
  /** id del primer selector (para que funcione el <label for="...">). */
  @Input() inputId = '';

  readonly horas = Array.from({ length: 12 }, (_, i) => String(i + 1));
  readonly minutos = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  hora = '';
  minuto = '';
  periodo: 'AM' | 'PM' | '' = '';
  deshabilitado = false;

  private onChange: (valor: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(valor: string | null): void {
    const m = /^(\d{1,2}):(\d{2})/.exec(valor || '');
    if (!m) { this.hora = ''; this.minuto = ''; this.periodo = ''; return; }
    const h24 = Number(m[1]);
    this.hora = String(h24 % 12 === 0 ? 12 : h24 % 12);
    this.minuto = m[2];
    this.periodo = h24 >= 12 ? 'PM' : 'AM';
  }

  registerOnChange(fn: (valor: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(deshabilitado: boolean): void { this.deshabilitado = deshabilitado; }

  cambiarHora(h: string): void {
    this.hora = h;
    if (!this.minuto) this.minuto = '00'; // al elegir la hora, los minutos arrancan en :00
    this.emitir();
  }
  cambiarMinuto(m: string): void { this.minuto = m; this.emitir(); }
  cambiarPeriodo(p: 'AM' | 'PM'): void { this.periodo = p; this.emitir(); }

  private emitir(): void {
    this.onTouched();
    if (!this.hora || !this.minuto || !this.periodo) { this.onChange(''); return; }
    const h24 = (Number(this.hora) % 12) + (this.periodo === 'PM' ? 12 : 0);
    this.onChange(`${String(h24).padStart(2, '0')}:${this.minuto}`);
  }
}
