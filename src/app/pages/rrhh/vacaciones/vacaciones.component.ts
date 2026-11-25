import { Component, OnInit } from '@angular/core';
import { DetallePendientesComponent } from '../../../shared/detalle-pendientes/detalle-pendientes.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { VacacionesService } from '../../../core/vacaciones.service';
import { AuthService } from '../../../core/auth.service';
import { SolicitudVacacion, SaldoVacaciones } from '../../../core/models/vacaciones.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-vacaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule, RouterLink, DetallePendientesComponent],
  templateUrl: './vacaciones.component.html',
  styleUrls: ['./vacaciones.component.scss']
})
export class VacacionesComponent extends TablaBaseComponent implements OnInit {
  solicitudes: SolicitudVacacion[] = [];
  cargando = true;

  miSaldo: SaldoVacaciones | null = null;
  cargandoSaldo = true;

  // ---- Modal: aprobar/rechazar ----
  modalAbierto = false;
  solicitudSeleccionada: SolicitudVacacion | null = null;
  estadoSeleccionado: 'Aprobado' | 'Rechazado' | null = null;
  comentarioModal = '';
  guardandoModal = false;
  errorModal = '';

  constructor(
    private vacacionesService: VacacionesService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Vacaciones' });
    this.cargar();
    this.cargarMiSaldo();
  }

  cargar(): void {
    this.cargando = true;
    this.vacacionesService.listar().subscribe({
      next: (data) => {
        this.solicitudes = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  // Si el usuario no tiene un empleado vinculado (ej. algunos Admin), simplemente no se muestra la tarjeta de saldo.
  cargarMiSaldo(): void {
    this.vacacionesService.miSaldo().subscribe({
      next: (data) => { this.miSaldo = data; this.cargandoSaldo = false; },
      error: () => { this.cargandoSaldo = false; }
    });
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('vacaciones.crear'); }
  get puedeAsignar(): boolean { return this.auth.tienePermiso('vacaciones.asignar'); }
  get puedeVer(): boolean { return this.auth.tienePermiso('vacaciones.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('vacaciones.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('vacaciones.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('vacaciones.aprobar'); }
  get puedeRechazar(): boolean { return this.auth.tienePermiso('vacaciones.rechazar'); }
  

  esPropia(s: SolicitudVacacion): boolean {
    return s.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    if (estado === 'Cancelada') return 'neutral'; // aprobada que se canceló: los días se devolvieron
    return 'warning';
  }

  // ---- Modal: aprobar/rechazar ----

  abrirModalEstado(s: SolicitudVacacion, estado: 'Aprobado' | 'Rechazado'): void {
    this.solicitudSeleccionada = s;
    this.estadoSeleccionado = estado;
    this.comentarioModal = '';
    this.errorModal = '';
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
    this.solicitudSeleccionada = null;
    this.estadoSeleccionado = null;
  }

  confirmarCambioEstado(): void {
    if (!this.solicitudSeleccionada || !this.estadoSeleccionado) return;

    this.errorModal = '';
    this.guardandoModal = true;

    this.vacacionesService.actualizarEstado(
      this.solicitudSeleccionada.id,
      this.estadoSeleccionado,
      this.comentarioModal.trim() || undefined
    ).subscribe({
      next: () => {
        this.guardandoModal = false;
        this.cerrarModal();
        this.cargar();
      },
      error: (err) => {
        this.guardandoModal = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo actualizar la solicitud';
      }
    });
  }

  async eliminar(s: SolicitudVacacion): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la solicitud de vacaciones de "${s.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.vacacionesService.eliminar(s.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar la solicitud')
    });
  }
}