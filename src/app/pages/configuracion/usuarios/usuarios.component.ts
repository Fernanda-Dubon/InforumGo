import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { UsuariosService } from '../../../core/usuarios.service';
import { Usuario } from '../../../core/models/usuario.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.scss']
})
export class UsuariosComponent extends TablaBaseComponent implements OnInit {
  usuarios: Usuario[] = [];
  cargando = true;

  constructor(
    private usuariosService: UsuariosService, 
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('usuarios.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('usuarios.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('usuarios.eliminar'); }
  get puedeCambiarEstado(): boolean {
  return this.auth.tienePermiso('usuarios.activar') || this.auth.tienePermiso('usuarios.inactivar');}

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Usuarios del Sistema',
      orientacionPdf: 'landscape'
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.usuariosService.listar().subscribe({
      next: (data) => {
        this.usuarios = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  alternarEstado(usuario: Usuario): void {
    const nuevoEstado = !usuario.activo;
    this.usuariosService.actualizarEstado(usuario.id, nuevoEstado).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo cambiar el estado del usuario')
    });
  }

  async eliminar(usuario: Usuario): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar al usuario "${usuario.nombre}"? Esta acción no se puede deshacer.`
    });
    if (!confirmado) return;

    this.usuariosService.eliminar(usuario.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar el usuario')
    });
  }
}