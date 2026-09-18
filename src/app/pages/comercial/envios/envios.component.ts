import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { EnviosService } from '../../../core/envios.service';
import { Envio } from '../../../core/models/envio.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-envios',
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule],
  templateUrl: './envios.component.html',
  styleUrl: './envios.component.scss'
})
export class EnviosComponent extends TablaBaseComponent implements OnInit {
  envios: Envio[] = [];
  cargando = true;

  constructor(
    private enviosService: EnviosService,
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('envios.crear'); }
  get puedeCancelar(): boolean { return this.auth.tienePermiso('envios.cancelar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Historial de Envíos' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.enviosService.listar().subscribe({
      next: (data) => { this.envios = data; this.cargando = false; this.renderizarTabla(); },
      error: () => { this.cargando = false; }
    });
  }

  badgeClaseEstado(estado: string): string {
    switch (estado) {
      case 'Programado': return 'info';
      case 'Enviando': return 'warning';
      case 'Completado': return 'success';
      case 'Cancelado': return 'neutral';
      default: return 'neutral';
    }
  }

  async cancelar(e: Envio): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea cancelar el envío programado de "${e.plantilla_nombre}"?`
    });
    if (!confirmado) return;

    this.enviosService.cancelar(e.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo cancelar el envío')
    });
  }
}