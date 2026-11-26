import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';

export const MAX_MOTIVO_REVERSION = 500;

/**
 * Cancelar (revertir) un permiso o una incapacidad YA APROBADOS, solo para dejar historial: no devuelve días.
 * Sirve, por ejemplo, si el permiso ya no se tomó o si la incapacidad se registró con un error en la fecha.
 * Se puede hacer aunque la fecha ya haya pasado. Solo la ve quien tenga el permiso "<modulo>.cancelar"
 * y nunca sobre una solicitud propia. Queda como "Cancelada" con el motivo, y las fechas se liberan.
 */
@Component({
  selector: 'app-acciones-reversion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './acciones-reversion.component.html',
  styleUrl: './acciones-reversion.component.scss'
})
export class AccionesReversionComponent {
  readonly MAX_MOTIVO = MAX_MOTIVO_REVERSION;

  /** Módulo: define el permiso `<modulo>.cancelar`. */
  @Input() modulo: 'permisos' | 'incapacidades' = 'permisos';
  /** "permiso" o "incapacidad", para los textos. */
  @Input() etiqueta: 'permiso' | 'incapacidad' = 'permiso';
  @Input() estado = '';
  @Input() creadoPorUsuarioId: number | null = null;
  /** Si lo ASIGNÓ otra persona, quien lo asignó sí puede corregirlo (el servidor impide que el propio empleado gestione lo suyo). */
  @Input() asignadoPorUsuarioId: number | null = null;
  @Input() nombre = '';
  @Input() fechaInicio = '';
  @Input() fechaFin = '';
  /** Hace la cancelación en el backend (devuelve el Observable de la petición). */
  @Input() cancelar!: (motivo: string) => Observable<{ mensaje: string }>;
  /** Se emite cuando la cancelación se guardó, para que la página recargue la solicitud. */
  @Output() cancelada = new EventEmitter<void>();

  modalAbierto = false;
  motivo = '';
  guardando = false;
  errorModal = '';
  mensajeExito = '';

  constructor(private auth: AuthService) {}

  get femenino(): boolean { return this.etiqueta === 'incapacidad'; }
  get tienePermiso(): boolean { return this.auth.tienePermiso(`${this.modulo}.cancelar`); }
  /** Nadie cancela lo suyo, sin importar el rol. */
  get esPropia(): boolean { return !this.asignadoPorUsuarioId && this.creadoPorUsuarioId === this.auth.getUsuario()?.id; }
  get visible(): boolean { return this.estado === 'Aprobado' && this.tienePermiso && !this.esPropia; }

  get rango(): string {
    return `del ${this.fecha(this.fechaInicio)} al ${this.fecha(this.fechaFin)}`;
  }

  private fecha(valor: string): string {
    const d = new Date(valor);
    if (!valor || isNaN(d.getTime())) return '';
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${dos(d.getUTCDate())}/${dos(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  }

  abrir(): void {
    this.motivo = '';
    this.errorModal = '';
    this.mensajeExito = '';
    this.modalAbierto = true;
  }

  cerrar(): void {
    this.modalAbierto = false;
  }

  confirmar(): void {
    this.errorModal = '';
    const motivo = this.motivo.trim();
    if (!motivo) { this.errorModal = 'El motivo es obligatorio'; return; }

    this.guardando = true;
    this.cancelar(motivo).subscribe({
      next: (res) => {
        this.guardando = false;
        this.modalAbierto = false;
        this.mensajeExito = res.mensaje;
        this.cancelada.emit();
      },
      error: (err) => {
        this.guardando = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo cancelar';
      }
    });
  }
}
