import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { SolicitudesPermisoService } from '../../../core/solicitudes-permiso.service';
import { AuthService } from '../../../core/auth.service';
import { SolicitudPermiso } from '../../../core/models/solicitud-permiso.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, DataTablesModule, RouterLink],
  templateUrl: './permisos.component.html',
  styleUrls: ['./permisos.component.scss']
})
export class PermisosComponent extends TablaBaseComponent implements OnInit {
  solicitudes: SolicitudPermiso[] = [];
  cargando = true;

  constructor(
    private solicitudesService: SolicitudesPermisoService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService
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

  get puedeVer(): boolean { return this.auth.tienePermiso('permisos.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('permisos.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('permisos.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('permisos.aprobar'); }

  // Nadie puede aprobar/rechazar su propia solicitud, sin importar el rol.
  esPropia(s: SolicitudPermiso): boolean {
    return s.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }

  aprobar(s: SolicitudPermiso): void { this.cambiarEstado(s, 'Aprobado'); }
  rechazar(s: SolicitudPermiso): void { this.cambiarEstado(s, 'Rechazado'); }
  
  private cambiarEstado(s: SolicitudPermiso, estado: 'Aprobado' | 'Rechazado'): void {
    const comentario = prompt(`Comentario (opcional) para ${estado.toLowerCase()} esta solicitud:`) || undefined;
    this.solicitudesService.actualizarEstado(s.id, estado, comentario).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo actualizar la solicitud')
    });
  }

  async eliminar(s: SolicitudPermiso): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la solicitud de "${s.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.solicitudesService.eliminar(s.id).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo eliminar la solicitud')
    });
  }
}