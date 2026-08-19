import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { EmpleadosService } from '../../../core/empleados.service';
import { Empleado } from '../../../core/models/empleado.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent extends TablaBaseComponent implements OnInit {
  empleadosActivos: Empleado[] = [];
  empleadosInactivos: Empleado[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;

  constructor(private empleadosService: EmpleadosService) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Listado de Empleados',
      orientacionPdf: 'landscape',
      columnDefs: [
        { targets: 0, width: '50%' },
        { targets: 1, width: '18%' },
        { targets: 2, width: '14%' },
        { targets: 3, width: '18%' }
      ]
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.empleadosService.listar().subscribe({
      next: (data) => {
        this.empleadosActivos = data.filter(e => e.activo === 1);
        this.empleadosInactivos = data.filter(e => e.activo === 0);
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  cambiarVista(vista: 'activos' | 'inactivos'): void {
    if (this.vistaActual === vista) return;
    this.vistaActual = vista;
    this.renderizarTabla();
  }

  eliminar(empleado: Empleado): void {
    const confirmado = confirm(`¿Eliminar a "${empleado.nombre_completo}"? Esta acción no se puede deshacer.`);
    if (!confirmado) return;

    this.empleadosService.eliminar(empleado.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el empleado')
    });
  }
}
