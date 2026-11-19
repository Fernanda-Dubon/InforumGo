import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';

/**
 * Botones "Aprobar" y "Rechazar" para la página de detalle de una solicitud (permiso, incapacidad o vacaciones).
 * Solo aparecen si la solicitud está Pendiente, no es del propio usuario y su rol tiene el permiso correspondiente
 * (las mismas reglas que en las listas). Pide un comentario opcional antes de confirmar.
 */
@Component({
  selector: 'app-acciones-revision',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './acciones-revision.component.html',
  styleUrl: './acciones-revision.component.scss'
})
export class AccionesRevisionComponent {
  /** Módulo: define los permisos `<modulo>.aprobar` y `<modulo>.rechazar`. */
  @Input() modulo: 'permisos' | 'incapacidades' | 'vacaciones' = 'permisos';
  @Input() estado = '';
  @Input() creadoPorUsuarioId: number | null = null;
  @Input() etiqueta = 'solicitud'; // "solicitud" o "incapacidad", para los textos
  @Input() nombre = '';
  @Input() fechaInicio = '';
  @Input() fechaFin = '';
  /** Hace la revisión en el backend (devuelve el Observable de la petición). */
  @Input() revisar!: (estado: 'Aprobado' | 'Rechazado', comentario?: string) => Observable<unknown>;
  /** Se emite cuando la revisión se guardó, para que la página recargue la solicitud. */
  @Output() revisada = new EventEmitter<void>();

  modalAbierto = false;
  estadoSeleccionado: 'Aprobado' | 'Rechazado' | null = null;
  comentario = '';
  guardando = false;
  errorModal = '';
  mensajeExito = '';

  constructor(private auth: AuthService) {}

  get puedeAprobar(): boolean { return this.auth.tienePermiso(`${this.modulo}.aprobar`); }
  get puedeRechazar(): boolean { return this.auth.tienePermiso(`${this.modulo}.rechazar`); }

  // Nadie puede aprobar/rechazar lo suyo, sin importar el rol.
  get esPropia(): boolean { return this.creadoPorUsuarioId === this.auth.getUsuario()?.id; }

  get visible(): boolean {
    return this.estado === 'Pendiente' && !this.esPropia && (this.puedeAprobar || this.puedeRechazar);
  }

  get rango(): string {
    return `del ${this.fecha(this.fechaInicio)} al ${this.fecha(this.fechaFin)}`;
  }

  private fecha(valor: string): string {
    const d = new Date(valor);
    if (!valor || isNaN(d.getTime())) return '';
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${dos(d.getUTCDate())}/${dos(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  }

  abrir(estado: 'Aprobado' | 'Rechazado'): void {
    this.estadoSeleccionado = estado;
    this.comentario = '';
    this.errorModal = '';
    this.mensajeExito = '';
    this.modalAbierto = true;
  }

  cerrar(): void {
    this.modalAbierto = false;
    this.estadoSeleccionado = null;
  }

  confirmar(): void {
    if (!this.estadoSeleccionado) return;
    const estado = this.estadoSeleccionado;

    this.errorModal = '';
    this.guardando = true;

    this.revisar(estado, this.comentario.trim() || undefined).subscribe({
      next: () => {
        this.guardando = false;
        this.cerrar();
        this.mensajeExito = `La ${this.etiqueta} fue ${estado === 'Aprobado' ? 'aprobada' : 'rechazada'} correctamente.`;
        this.revisada.emit();
      },
      error: (err) => {
        this.guardando = false;
        this.errorModal = err?.error?.mensaje || `No se pudo actualizar la ${this.etiqueta}`;
      }
    });
  }
}
