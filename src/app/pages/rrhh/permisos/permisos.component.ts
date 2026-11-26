import { ConOtroPipe } from '../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { SolicitudesPermisoService } from '../../../core/solicitudes-permiso.service';
import { AuthService } from '../../../core/auth.service';
import { SolicitudPermiso } from '../../../core/models/solicitud-permiso.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule, RouterLink, ConOtroPipe],
  templateUrl: './permisos.component.html',
  styleUrls: ['./permisos.component.scss']
})
export class PermisosComponent extends TablaBaseComponent implements OnInit {
  solicitudes: SolicitudPermiso[] = [];
  cargando = true;

  // ---- Modal: aprobar/rechazar ----
  modalAbierto = false;
  solicitudSeleccionada: SolicitudPermiso | null = null;
  estadoSeleccionado: 'Aprobado' | 'Rechazado' | null = null;
  comentarioModal = '';
  guardandoModal = false;
  errorModal = '';

  constructor(
    private solicitudesService: SolicitudesPermisoService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Solicitudes de Permisos' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.solicitudesService.listar().subscribe({
      next: (data) => {
        this.solicitudes = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  get puedeCrear(): boolean {return this.auth.tienePermiso('permisos.crear');}
  get puedeAsignar(): boolean { return this.auth.tienePermiso('permisos.asignar'); }
  get puedeVer(): boolean { return this.auth.tienePermiso('permisos.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('permisos.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('permisos.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('permisos.aprobar'); }
  get puedeRechazar(): boolean { return this.auth.tienePermiso('permisos.rechazar'); }

  // Nadie puede aprobar/rechazar su propia solicitud, sin importar el rol.
  esPropia(s: SolicitudPermiso): boolean {
    return s.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    if (estado === 'Cancelada') return 'neutral';
    return 'warning';
  }

  // ---- Modal: aprobar/rechazar ----

  abrirModalEstado(s: SolicitudPermiso, estado: 'Aprobado' | 'Rechazado'): void {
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

    this.solicitudesService.actualizarEstado(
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

  async eliminar(s: SolicitudPermiso): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la solicitud de "${s.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.solicitudesService.eliminar(s.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar la solicitud')
    });
  }
}