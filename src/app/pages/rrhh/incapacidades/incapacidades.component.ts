import { ConOtroPipe } from '../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { IncapacidadesService } from '../../../core/incapacidades.service';
import { AuthService } from '../../../core/auth.service';
import { Incapacidad } from '../../../core/models/incapacidad.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-incapacidades',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule, RouterLink, ConOtroPipe],
  templateUrl: './incapacidades.component.html',
  styleUrls: ['./incapacidades.component.scss']
})
export class IncapacidadesComponent extends TablaBaseComponent implements OnInit {
  incapacidades: Incapacidad[] = [];
  cargando = true;

  // ---- Modal: aprobar/rechazar ----
  modalAbierto = false;
  incapacidadSeleccionada: Incapacidad | null = null;
  estadoSeleccionado: 'Aprobado' | 'Rechazado' | null = null;
  comentarioModal = '';
  guardandoModal = false;
  errorModal = '';

  constructor(
    private incapacidadesService: IncapacidadesService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Incapacidades' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.incapacidadesService.listar().subscribe({
      next: (data) => {
        this.incapacidades = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  get puedeCrear(): boolean {return this.auth.tienePermiso('incapacidades.crear');}
  get puedeAsignar(): boolean { return this.auth.tienePermiso('incapacidades.asignar'); }
  get puedeVer(): boolean { return this.auth.tienePermiso('incapacidades.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('incapacidades.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('incapacidades.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('incapacidades.aprobar'); }
  get puedeRechazar(): boolean { return this.auth.tienePermiso('incapacidades.rechazar'); }

  // Nadie puede aprobar/rechazar su propia incapacidad, sin importar el rol.
  esPropia(i: Incapacidad): boolean {
    return i.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    if (estado === 'Cancelada') return 'neutral';
    return 'warning';
  }

  verArchivo(i: Incapacidad): void {
    this.incapacidadesService.verArchivo(i.id, i.archivo_nombre, i.archivo_mime);
  }

  // ---- Modal: aprobar/rechazar ----

  abrirModalEstado(i: Incapacidad, estado: 'Aprobado' | 'Rechazado'): void {
    this.incapacidadSeleccionada = i;
    this.estadoSeleccionado = estado;
    this.comentarioModal = '';
    this.errorModal = '';
    this.modalAbierto = true;
  }

  cerrarModal(): void {
    this.modalAbierto = false;
    this.incapacidadSeleccionada = null;
    this.estadoSeleccionado = null;
  }

  confirmarCambioEstado(): void {
    if (!this.incapacidadSeleccionada || !this.estadoSeleccionado) return;

    this.errorModal = '';
    this.guardandoModal = true;

    this.incapacidadesService.actualizarEstado(
      this.incapacidadSeleccionada.id,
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
        this.errorModal = err?.error?.mensaje || 'No se pudo actualizar la incapacidad';
      }
    });
  }

  async eliminar(i: Incapacidad): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la incapacidad de "${i.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.incapacidadesService.eliminar(i.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar la incapacidad')
    });
  }
}