import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { RouterLink } from '@angular/router';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { VacacionesService } from '../../../core/vacaciones.service';
import { AuthService } from '../../../core/auth.service';
import { SolicitudVacacion, SaldoVacaciones } from '../../../core/models/vacaciones.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

@Component({
  selector: 'app-vacaciones',
  standalone: true,
  imports: [CommonModule, DataTablesModule, RouterLink],
  templateUrl: './vacaciones.component.html',
  styleUrls: ['./vacaciones.component.scss']
})
export class VacacionesComponent extends TablaBaseComponent implements OnInit {
  solicitudes: SolicitudVacacion[] = [];
  cargando = true;

  miSaldo: SaldoVacaciones | null = null;
  cargandoSaldo = true;

  constructor(
    private vacacionesService: VacacionesService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService
  ) {
    super();
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Vacaciones' });
    this.cargar();
    this.cargarMiSaldo();
  }

  cargar(): void {
    this.cargando = true;
    this.vacacionesService.listar().subscribe({
      next: (data) => {
        this.solicitudes = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  // Si el usuario no tiene un empleado vinculado (ej. algunos Admin), simplemente no se muestra la tarjeta de saldo.
  cargarMiSaldo(): void {
    this.vacacionesService.miSaldo().subscribe({
      next: (data) => { this.miSaldo = data; this.cargandoSaldo = false; },
      error: () => { this.cargandoSaldo = false; }
    });
  }

  get puedeVer(): boolean { return this.auth.tienePermiso('vacaciones.ver'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('vacaciones.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('vacaciones.eliminar'); }
  get puedeAprobar(): boolean { return this.auth.tienePermiso('vacaciones.aprobar'); }
  get puedeCrear(): boolean { return this.auth.tienePermiso('vacaciones.crear'); }

  esPropia(s: SolicitudVacacion): boolean {
    return s.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }

  aprobar(s: SolicitudVacacion): void { this.cambiarEstado(s, 'Aprobado'); }
  rechazar(s: SolicitudVacacion): void { this.cambiarEstado(s, 'Rechazado'); }

  private cambiarEstado(s: SolicitudVacacion, estado: 'Aprobado' | 'Rechazado'): void {
    const comentario = prompt(`Comentario (opcional) para ${estado.toLowerCase()} esta solicitud:`) || undefined;
    this.vacacionesService.actualizarEstado(s.id, estado, comentario).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo actualizar la solicitud')
    });
  }

  async eliminar(s: SolicitudVacacion): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar la solicitud de vacaciones de "${s.nombre_completo}"?`
    });
    if (!confirmado) return;

    this.vacacionesService.eliminar(s.id).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo eliminar la solicitud')
    });
  }
}