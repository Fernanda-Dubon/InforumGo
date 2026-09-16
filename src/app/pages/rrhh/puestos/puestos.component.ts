import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { PuestosService } from '../../../core/puestos.service';
import { Puesto } from '../../../core/models/empleado.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-puestos',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './puestos.component.html',
  styleUrls: ['./puestos.component.scss']
})
export class PuestosComponent extends TablaBaseComponent implements OnInit {
  puestos: Puesto[] = [];
  cargando = true;
  errorEliminar = '';

  constructor(
    private puestosService: PuestosService, 
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('puestos.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('puestos.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('puestos.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Listado de Puestos',
      columnDefs: [
        { targets: 0, width: '40%' },
        { targets: 1, width: '40%' }
      ]
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.puestosService.listar().subscribe({
      next: (data) => {
        this.puestos = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  async eliminar(p: Puesto): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el puesto "${p.nombre}"?`
    });
    if (!confirmado) return;

    this.errorEliminar = '';
    this.puestosService.eliminar(p.id).subscribe({
      next: () => this.cargar(),
      error: (err) => {
        this.errorEliminar = err?.error?.mensaje || 'No se pudo eliminar el puesto';
      }
    });
  }
}