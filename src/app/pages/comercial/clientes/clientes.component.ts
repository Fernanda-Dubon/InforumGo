import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { ClientesService } from '../../../core/clientes.service';
import { Cliente } from '../../../core/models/cliente.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.scss']
})
export class ClientesComponent extends TablaBaseComponent implements OnInit {
  clientesActivos: Cliente[] = [];
  clientesInactivos: Cliente[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;

  constructor(private clientesService: ClientesService, private confirmDialog: ConfirmDialogService) {
    super();
  }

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
      error: () => alert('No se pudo eliminar el cliente')
    });
  }
}