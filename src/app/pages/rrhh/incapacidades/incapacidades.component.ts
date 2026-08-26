import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { IncapacidadesService } from '../../../core/incapacidades.service';
import { AuthService } from '../../../core/auth.service';
import { Incapacidad } from '../../../core/models/incapacidad.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

@Component({
  selector: 'app-incapacidades',
  standalone: true,
  imports: [CommonModule, DataTablesModule, RouterLink],
  templateUrl: './incapacidades.component.html',
  styleUrls: ['./incapacidades.component.scss']
})
export class IncapacidadesComponent extends TablaBaseComponent implements OnInit {
  incapacidades: Incapacidad[] = [];
  cargando = true;

  constructor(
    private incapacidadesService: IncapacidadesService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService
  ) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Incapacidades' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.incapacidadesService.listar().subscribe({
      next: (data) => {
        this.incapacidades = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  get puedeVer(): boolean { return this.auth.tienePermiso('incapacidades.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('incapacidades.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('incapacidades.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('incapacidades.aprobar'); }

  // Nadie puede aprobar/rechazar su propia incapacidad, sin importar el rol.
  esPropia(i: Incapacidad): boolean {
    return i.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }

  verArchivo(i: Incapacidad): void {
    this.incapacidadesService.verArchivo(i.id);
  }

  aprobar(i: Incapacidad): void { this.cambiarEstado(i, 'Aprobado'); }
  rechazar(i: Incapacidad): void { this.cambiarEstado(i, 'Rechazado'); }

  private cambiarEstado(i: Incapacidad, estado: 'Aprobado' | 'Rechazado'): void {
    const comentario = prompt(`Comentario (opcional) para ${estado.toLowerCase()} esta incapacidad:`) || undefined;
    this.incapacidadesService.actualizarEstado(i.id, estado, comentario).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo actualizar la incapacidad')
    });
  }

  async eliminar(i: Incapacidad): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la incapacidad de "${i.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.incapacidadesService.eliminar(i.id).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo eliminar la incapacidad')
    });
  }
}