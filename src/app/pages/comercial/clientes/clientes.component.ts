import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { ClientesService, ResultadoImportacion } from '../../../core/clientes.service';
import { Cliente } from '../../../core/models/cliente.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';

// Nombre con el que se descarga la plantilla; el archivo que se sube debe llamarse igual
const NOMBRE_PLANTILLA = 'plantilla_clientes.xlsx';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DataTablesModule],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.scss']
})
export class ClientesComponent extends TablaBaseComponent implements OnInit {
  clientesActivos: Cliente[] = [];
  clientesInactivos: Cliente[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;

  // ---- Importación masiva ----
  modalImportarAbierto = false;
  archivoSeleccionado: File | null = null;
  importando = false;
  resultadoImportacion: ResultadoImportacion | null = null;
  errorImportar = '';
  mostrarInstrucciones= false;

  constructor(
    private clientesService: ClientesService, 
    private confirmDialog: ConfirmDialogService, 
    private alertDialog: AlertDialogService,
    private auth: AuthService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('clientes.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('clientes.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('clientes.eliminar'); }


  ngOnInit(): void {
    this.dtOptions = crearDtOptions({
      titulo: 'Listado de Clientes',
      columnDefs: [
        { targets: 0, width: '35%' },
        { targets: 1, width: '25%' },
        { targets: 2, width: '20%' }
      ]
    });

    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.clientesService.listar().subscribe({
      next: (data) => {
        this.clientesActivos = data.filter(c => c.activo === 1);
        this.clientesInactivos = data.filter(c => c.activo === 0);
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  badgeClaseEstado(estado: string): string {
    switch (estado) {
      case 'Nuevo': return 'neutral';
      case 'Contactado': return 'info';
      case 'Interesado': return 'success';
      case 'Reunión Agendada': return 'info';
      case 'Seguimiento Pendiente': return 'warning';
      case 'No Interesado': return 'danger';
      default: return 'neutral';
    }
  }

  cambiarVista(vista: 'activos' | 'inactivos'): void {
    if (this.vistaActual === vista) return;
    this.vistaActual = vista;
    this.renderizarTabla();
  }

    async eliminar(cliente: Cliente): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar al cliente "${cliente.nombre_empresa}"? Esta acción no se puede deshacer.`
    });
    if (!confirmado) return;

    this.clientesService.eliminar(cliente.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo eliminar el cliente')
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
    this.clientesService.descargarPlantilla().subscribe({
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

    this.clientesService.importar(this.archivoSeleccionado).subscribe({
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