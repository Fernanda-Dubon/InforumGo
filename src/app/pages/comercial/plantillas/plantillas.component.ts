import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { PlantillasService } from '../../../core/plantillas.service';
import { Plantilla } from '../../../core/models/plantilla.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-plantillas',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './plantillas.component.html',
  styleUrl: './plantillas.component.scss'
})
export class PlantillasComponent extends TablaBaseComponent implements OnInit {
  plantillas: Plantilla[] = [];
  cargando = true;

  constructor(
    private plantillasService: PlantillasService,
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('plantillas.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('plantillas.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('plantillas.eliminar'); }
  get puedeCambiarEstado(): boolean { return this.auth.tienePermiso('plantillas.cambiar_estado'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Plantillas de Correo' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.plantillasService.listar().subscribe({
      next: (data) => { this.plantillas = data; this.cargando = false; this.renderizarTabla(); },
      error: () => { this.cargando = false; }
    });
  }

  alternarEstado(p: Plantilla): void {
    this.plantillasService.actualizarEstado(p.id, !p.activa).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo cambiar el estado de la plantilla')
    });
  }

  async eliminar(p: Plantilla): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la plantilla "${p.nombre}"? Esto no borra los correos ya enviados con ella, solo evita que se use de nuevo.`
    });
    if (!confirmado) return;

    this.plantillasService.eliminar(p.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo eliminar la plantilla')
    });
  }
}