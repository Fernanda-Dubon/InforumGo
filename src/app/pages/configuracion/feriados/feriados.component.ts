import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { FeriadosService } from '../../../core/feriados.service';
import { Feriado } from '../../../core/models/feriado.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

@Component({
  selector: 'app-feriados',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule],
  templateUrl: './feriados.component.html',
  styleUrl: './feriados.component.scss'
})
export class FeriadosComponent extends TablaBaseComponent implements OnInit {
  feriados: Feriado[] = [];
  cargando = true;

  nuevaFecha = '';
  nuevoNombre = '';
  guardando = false;
  errorMensaje = '';

  constructor(
    private feriadosService: FeriadosService, 
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('feriados.crear'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('feriados.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Feriados' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.feriadosService.listar().subscribe({
      next: (data) => { this.feriados = data; this.cargando = false; this.renderizarTabla(); },
      error: () => { this.cargando = false; }
    });
  }

  agregar(): void {
    this.errorMensaje = '';
    if (!this.nuevaFecha || !this.nuevoNombre.trim()) {
      this.errorMensaje = 'La fecha y el nombre son obligatorios';
      return;
    }

    this.guardando = true;
    this.feriadosService.crear(this.nuevaFecha, this.nuevoNombre.trim()).subscribe({
      next: () => {
        this.guardando = false;
        this.nuevaFecha = '';
        this.nuevoNombre = '';
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo agregar el feriado';
      }
    });
  }

  async eliminar(f: Feriado): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el feriado "${f.nombre}"?`
    });
    if (!confirmado) return;

    this.feriadosService.eliminar(f.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo eliminar')
    });
  }
}