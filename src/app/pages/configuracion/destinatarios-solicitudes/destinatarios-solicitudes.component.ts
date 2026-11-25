import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DestinatariosSolicitudesService } from '../../../core/destinatarios-solicitudes.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { CandidatoDestinatario, DestinatarioSolicitud } from '../../../core/models/destinatario-solicitud.model';

/**
 * Configuración > Destinatarios de solicitudes: las personas (cuentas de usuario) que reciben SIEMPRE los correos de
 * solicitudes (permisos, incapacidades y vacaciones), además del jefe de cada departamento. Sin límite de cantidad.
 * Como se eligen por cuenta, no dependen del nombre, el departamento ni el rol. Solo quien tenga el permiso
 * "destinatarios_solicitudes.editar".
 */
@Component({
  selector: 'app-destinatarios-solicitudes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './destinatarios-solicitudes.component.html',
  styleUrl: './destinatarios-solicitudes.component.scss'
})
export class DestinatariosSolicitudesComponent implements OnInit {
  destinatarios: DestinatarioSolicitud[] = [];
  candidatos: CandidatoDestinatario[] = [];
  cargando = true;
  errorCarga = '';

  usuarioId: number | null = null;
  guardando = false;
  errorMensaje = '';
  mensajeExito = '';
  advertencia = '';

  constructor(
    private servicio: DestinatariosSolicitudesService,
    private alertDialog: AlertDialogService,
    private confirmDialog: ConfirmDialogService
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.listar().subscribe({
      next: (data) => { this.destinatarios = data; this.cargando = false; this.errorCarga = ''; },
      error: (err) => { this.cargando = false; this.errorCarga = err?.error?.mensaje || 'No se pudo cargar la lista'; }
    });
    this.servicio.candidatos().subscribe({
      next: (data) => { this.candidatos = data; },
      error: () => {}
    });
  }

  /** Cuántos recibirán realmente los correos: activos y con correo. */
  get quienesRecibenAhora(): DestinatarioSolicitud[] {
    return this.destinatarios.filter(d => !!d.activo && !!d.email);
  }

  /** En la lista pero sin poder recibir (inactivos o sin correo). */
  get sinPoderRecibir(): DestinatarioSolicitud[] {
    return this.destinatarios.filter(d => !d.activo || !d.email);
  }

  get listaVacia(): boolean {
    return !this.cargando && !this.errorCarga && this.quienesRecibenAhora.length === 0;
  }

  agregar(): void {
    this.errorMensaje = '';
    this.mensajeExito = '';
    if (!this.usuarioId) { this.errorMensaje = 'Selecciona a la persona que se va a agregar'; return; }

    this.guardando = true;
    this.servicio.agregar(this.usuarioId).subscribe({
      next: (res) => {
        this.guardando = false;
        this.usuarioId = null;
        this.mensajeExito = res.mensaje;
        this.advertencia = '';
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo agregar a la persona';
      }
    });
  }

  async quitar(d: DestinatarioSolicitud): Promise<void> {
    const ultimo = this.destinatarios.length === 1;
    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Quitar destinatario',
      mensaje: `${d.nombre} dejará de recibir por correo las solicitudes de permisos, incapacidades y vacaciones.`
        + (ultimo ? ' Es la única persona de la lista: después los correos solo llegarán a los jefes de departamento.' : '')
        + ' ¿Continuar?',
      textoConfirmar: 'Quitar',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.mensajeExito = '';
    this.errorMensaje = '';
    this.servicio.quitar(d.usuario_id).subscribe({
      next: (res) => {
        this.mensajeExito = res.mensaje;
        this.advertencia = res.advertencia || '';
        this.cargar();
      },
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo quitar a la persona')
    });
  }
}
