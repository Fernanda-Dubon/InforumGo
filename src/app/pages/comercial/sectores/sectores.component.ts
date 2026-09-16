import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { SectoresService } from '../../../core/sectores.service';
import { Sector } from '../../../core/models/sector.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-sectores',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule],
  templateUrl: './sectores.component.html',
  styleUrl: './sectores.component.scss'
})
export class SectoresComponent extends TablaBaseComponent implements OnInit {
  sectores: Sector[] = [];
  cargando = true;

  nuevoNombre = '';
  guardando = false;
  errorMensaje = '';

  constructor(
    private sectoresService: SectoresService, 
    private confirmDialog: ConfirmDialogService, 
    private alertDialog: AlertDialogService,
    private auth: AuthService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('sectores.crear'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('sectores.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Sectores' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.sectoresService.listar().subscribe({
      next: (data) => { this.sectores = data; this.cargando = false; this.renderizarTabla(); },
      error: () => { this.cargando = false; }
    });
  }

  agregar(): void {
    this.errorMensaje = '';
    if (!this.nuevoNombre.trim()) {
      this.errorMensaje = 'El nombre es obligatorio';
      return;
    }

    this.guardando = true;
    this.sectoresService.crear(this.nuevoNombre.trim()).subscribe({
      next: () => {
        this.guardando = false;
        this.nuevoNombre = '';
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo agregar el sector';
      }
    });
  }

    async eliminar(s: Sector): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el sector "${s.nombre}"?`
    });
    if (!confirmado) return;

    this.sectoresService.eliminar(s.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo eliminar')
    });
  }
}