import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { DataTablesModule, DataTableDirective } from 'angular-datatables';
import { EmpleadosService } from '../../../core/empleados.service';
import { Empleado } from '../../../core/models/empleado.model';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent implements OnInit, OnDestroy {
  @ViewChild(DataTableDirective) dtElement!: DataTableDirective;

  empleadosActivos: Empleado[] = [];
  empleadosInactivos: Empleado[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;
  mostrarTabla = false;

  dtOptions: any = {};
  dtTrigger: Subject<any> = new Subject<any>();

  constructor(private empleadosService: EmpleadosService) {}

  ngOnInit(): void {
    this.dtOptions = {
      autoWidth: false,
      pagingType: 'full_numbers',
      pageLength: 10,
      lengthMenu: [5, 10, 25, 50],
      columnDefs: [
        { targets: 0, width: '50%' },
        { targets: 1, width: '18%' },
        { targets: 2, width: '14%' },
        { targets: 3, width: '18%' }
      ],
      language: {
        url: 'https://cdn.datatables.net/plug-ins/2.3.8/i18n/es-ES.json'
      },
      dom: '<"d-flex justify-content-between align-items-center mb-3"Bf>rt<"d-flex justify-content-between align-items-center mt-3"lip>',
      buttons: [
        { extend: 'copyHtml5', text: '<i class="bi bi-clipboard"></i> Copiar', className: 'btn-tz-ghost btn-sm' },
        { extend: 'pdfHtml5', text: '<i class="bi bi-file-earmark-pdf"></i> PDF', className: 'btn-tz-ghost btn-sm',
          orientation: 'landscape', title: 'Listado de Empleados' }
      ]
    };

    this.cargar();
  }

  ngOnDestroy(): void {
    this.dtTrigger.unsubscribe();
  }

  private mostrarTablaConDatos(): void {
    this.mostrarTabla = false;

    setTimeout(() => {
      this.mostrarTabla = true;

      setTimeout(() => {
        this.dtTrigger.next(null);
        
        setTimeout(() => {
          if (this.dtElement) {
            this.dtElement.dtInstance.then((dtInstance: any) => {
              dtInstance.columns.adjust().draw(false);
            });
          }
        }, 100);
      });
    });
  }

  cargar(): void {
    this.cargando = true;
    this.empleadosService.listar().subscribe({
      next: (data) => {
        this.empleadosActivos = data.filter(e => e.activo === 1);
        this.empleadosInactivos = data.filter(e => e.activo === 0);
        this.cargando = false;
        this.mostrarTablaConDatos();
      },
      error: () => { this.cargando = false; }
    });
  }

  cambiarVista(vista: 'activos' | 'inactivos'): void {
    this.vistaActual = vista;
    this.mostrarTablaConDatos();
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