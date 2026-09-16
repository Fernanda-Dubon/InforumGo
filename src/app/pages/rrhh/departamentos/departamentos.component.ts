import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { DepartamentosService } from '../../../core/departamentos.service';
import { Departamento } from '../../../core/models/empleado.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-departamentos',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './departamentos.component.html',
  styleUrls: ['./departamentos.component.scss']
})
export class DepartamentosComponent extends TablaBaseComponent implements OnInit {
  departamentos: Departamento[] = [];
  cargando = true;
  errorEliminar = '';

  constructor(
    private departamentosService: DepartamentosService, 
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('departamentos.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('departamentos.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('departamentos.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Listado de Departamentos',
      columnDefs: [
        { targets: 0, width: '30%' },
        { targets: 1, width: '55%' }
      ]
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.departamentosService.listar().subscribe({
      next: (data) => {
        this.departamentos = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  async eliminar(d: Departamento): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el departamento "${d.nombre}"?`
    });
    if (!confirmado) return;

    this.errorEliminar = '';
    this.departamentosService.eliminar(d.id).subscribe({
      next: () => this.cargar(),
      error: (err) => {
        this.errorEliminar = err?.error?.mensaje || 'No se pudo eliminar el departamento';
      }
    });
  }
}