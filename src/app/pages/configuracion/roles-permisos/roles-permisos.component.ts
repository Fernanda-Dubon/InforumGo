import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { RolesService } from '../../../core/roles.service';
import { Rol } from '../../../core/models/rol.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-roles-permisos',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './roles-permisos.component.html',
  styleUrls: ['./roles-permisos.component.scss']
})
export class RolesPermisosComponent extends TablaBaseComponent implements OnInit {
  roles: Rol[] = [];
  cargando = true;

  constructor(
    private rolesService: RolesService,
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('roles.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('roles.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('roles.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Roles del Sistema',
      columnDefs: [
        { targets: 0, width: '25%' },
        { targets: 1, width: '20%' },
        { targets: 2, width: '40%' }
      ]
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.rolesService.listar().subscribe({
      next: (data) => {
        this.roles = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  async eliminar(rol: Rol): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el rol "${rol.nombre}"? Esta acción no se puede deshacer.`
    });
    if (!confirmado) return;

    this.rolesService.eliminar(rol.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar el rol')
    });
  }
}