import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SeguimientosService } from '../../../core/seguimientos.service';
import { AuthService } from '../../../core/auth.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { Seguimiento, AlertaCliente } from '../../../core/models/seguimiento.model';

@Component({
  selector: 'app-agenda-seguimientos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agenda-seguimientos.component.html',
  styleUrl: './agenda-seguimientos.component.scss'
})
export class AgendaSeguimientosComponent implements OnInit {
  seguimientos: Seguimiento[] = [];
  cargando = true;

  alertas: AlertaCliente[] = [];
  diasUmbral = 15;
  cargandoAlertas = true;

  // ---- Modal: completar ----
  modalAbierto = false;
  seguimientoSeleccionado: Seguimiento | null = null;
  notaCompletar = '';
  estadoCompletar = '';
  guardando = false;
  errorModal = '';

  readonly ESTADOS = ['Nuevo', 'Contactado', 'Interesado', 'Reunión Agendada', 'Seguimiento Pendiente', 'No Interesado'];

  constructor(
    private seguimientosService: SeguimientosService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {}

  get puedeCompletar(): boolean { return this.auth.tienePermiso('seguimientos.completar'); }
  get puedeCancelar(): boolean { return this.auth.tienePermiso('seguimientos.cancelar'); }

  ngOnInit(): void {
    this.cargar();
    this.cargarAlertas();
  }

  cargar(): void {
    this.cargando = true;
    this.seguimientosService.listarPendientes().subscribe({
      next: (data) => { this.seguimientos = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  cargarAlertas(): void {
    this.cargandoAlertas = true;
    this.seguimientosService.listarAlertas().subscribe({
      next: (data) => {
        this.alertas = data.alertas;
        this.diasUmbral = data.diasUmbral;
        this.cargandoAlertas = false;
      },
      error: () => { this.cargandoAlertas = false; }
    });
  }

  iconoTipo(tipo: string): string {
    switch (tipo) {
      case 'Llamada': return 'bi-telephone';
      case 'WhatsApp': return 'bi-whatsapp';
      case 'Correo': return 'bi-envelope';
      case 'Reunión': return 'bi-people';
      default: return 'bi-chat-dots';
    }
  }

  // Un seguimiento vencido (la fecha ya pasó y sigue Pendiente) se resalta distinto.
  estaVencido(s: Seguimiento): boolean {
    return new Date(s.fecha_programada) < new Date();
  }

  // ---- Modal: completar ----

  abrirModalCompletar(s: Seguimiento): void {
    this.errorModal = '';
    this.seguimientoSeleccionado = s;
    this.notaCompletar = '';
    this.estadoCompletar = '';
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
    this.seguimientoSeleccionado = null;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalAbierto) this.cerrarModal();
  }

  confirmarCompletar(): void {
    if (!this.seguimientoSeleccionado) return;
    this.errorModal = '';
    this.guardando = true;

    this.seguimientosService.completar(
      this.seguimientoSeleccionado.id,
      this.notaCompletar.trim() || undefined,
      this.estadoCompletar || undefined
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.modalAbierto = false;
        this.seguimientoSeleccionado = null;
        this.cargar();
        this.cargarAlertas();
      },
      error: (err) => {
        this.guardando = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo completar el seguimiento';
      }
    });
  }

  // ---- Cancelar ----

  async cancelar(s: Seguimiento): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea cancelar el seguimiento de "${s.nombre_empresa}"?`
    });
    if (!confirmado) return;

    this.seguimientosService.cancelar(s.id).subscribe({
      next: () => { this.cargar(); this.cargarAlertas(); },
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo cancelar el seguimiento')
    });
  }
}