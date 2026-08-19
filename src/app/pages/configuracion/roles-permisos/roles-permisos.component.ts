import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { RolesService } from '../../../core/roles.service';
import { Rol } from '../../../core/models/rol.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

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

  constructor(private rolesService: RolesService) {
    super();
  }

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

  eliminar(rol: Rol): void {
    const confirmado = confirm(`¿Eliminar el rol "${rol.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmado) return;

    this.rolesService.eliminar(rol.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el rol')
    });
  }
}
