import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { EmpleadosService, ResultadoImportacion } from '../../../core/empleados.service';
import { Empleado } from '../../../core/models/empleado.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

// Nombre con el que se descarga la plantilla; el archivo que se sube debe llamarse igual
const NOMBRE_PLANTILLA = 'plantilla_empleados.xlsx';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DataTablesModule],
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent extends TablaBaseComponent implements OnInit {
  empleadosActivos: Empleado[] = [];
  empleadosInactivos: Empleado[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;

  // ---- Importación masiva ----
  modalImportarAbierto = false;
  archivoSeleccionado: File | null = null;
  importando = false;
  resultadoImportacion: ResultadoImportacion | null = null;
  errorImportar = '';
  mostrarInstrucciones = false;

  constructor(
    private empleadosService: EmpleadosService,
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('empleados.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('empleados.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('empleados.eliminar'); }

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

  async eliminar(empleado: Empleado): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar a "${empleado.nombre_completo}"? Esta acción no se puede deshacer.`
    });
    if (!confirmado) return;

    this.empleadosService.eliminar(empleado.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo eliminar el empleado')
    });
  }

  // ---- Importación masiva ----

  abrirModalImportar(): void {
    this.archivoSeleccionado = null;
    this.resultadoImportacion = null;
    this.errorImportar = '';
    this.modalImportarAbierto = true;
  }

  cerrarModalImportar(): void {
    this.modalImportarAbierto = false;
  }

  descargarPlantilla(): void {
    this.mostrarInstrucciones = true;
    this.empleadosService.descargarPlantilla().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = NOMBRE_PLANTILLA;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo descargar la plantilla')
    });
  }

  cerrarInstrucciones(): void {
    this.mostrarInstrucciones = false;
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivoSeleccionado = input.files?.[0] || null;
    this.errorImportar = this.archivoSeleccionado ? this.errorNombreArchivo(this.archivoSeleccionado) : '';
  }

  /** El archivo debe llamarse igual que la plantilla descargada; devuelve el mensaje de error o '' si el nombre está bien. */
  private errorNombreArchivo(archivo: File): string {
    return archivo.name.toLowerCase() === NOMBRE_PLANTILLA
      ? ''
      : `El archivo debe llamarse "${NOMBRE_PLANTILLA}", igual que la plantilla descargada. Descarga la plantilla, llénala y súbela sin cambiarle el nombre.`;
  }

  subirArchivo(): void {
    if (!this.archivoSeleccionado) {
      this.errorImportar = 'Debes seleccionar un archivo';
      return;
    }
    const errorNombre = this.errorNombreArchivo(this.archivoSeleccionado);
    if (errorNombre) {
      this.errorImportar = errorNombre;
      return;
    }

    this.errorImportar = '';
    this.importando = true;

    this.empleadosService.importar(this.archivoSeleccionado).subscribe({
      next: (res) => {
        this.importando = false;
        this.resultadoImportacion = res;
        this.cargar();
      },
      error: (err) => {
        this.importando = false;
        this.errorImportar = err?.error?.mensaje || 'No se pudo importar el archivo';
      }
    });
  }
}