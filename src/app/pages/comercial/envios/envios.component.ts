import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { EnviosService } from '../../../core/envios.service';
import { Envio, ClienteEnviado } from '../../../core/models/envio.model';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { Reporte, descargarExcel, descargarPdf } from '../../../core/reporte-exportar';
import { horaAmPm } from '../../../core/formato-hora';

@Component({
  selector: 'app-envios',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DataTablesModule],
  templateUrl: './envios.component.html',
  styleUrl: './envios.component.scss'
})
export class EnviosComponent extends TablaBaseComponent implements OnInit {
  envios: Envio[] = [];
  cargando = true;

  // Descarga del listado de clientes a quienes ya se envió una plantilla
  plantillaDescarga: number | null = null; // null = todas las plantillas
  descargando = false;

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

  /** Plantillas que ya tienen al menos un correo enviado (las únicas que tienen algo que descargar). */
  get plantillasConEnvios(): { id: number; nombre: string }[] {
    const vistas = new Map<number, string>();
    for (const e of this.envios) {
      if (Number(e.total_enviados) > 0) vistas.set(e.plantilla_id, e.plantilla_nombre);
    }
    return [...vistas.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** Descarga el listado de clientes a quienes ya se les envió la plantilla elegida (o todas). */
  descargarListado(formato: 'pdf' | 'excel'): void {
    this.descargando = true;
    this.enviosService.clientesEnviados(this.plantillaDescarga).subscribe({
      next: async (filas) => {
        this.descargando = false;
        if (filas.length === 0) {
          this.alertDialog.alerta({
            titulo: 'Sin envíos',
            variante: 'info',
            mensaje: 'Todavía no se ha enviado esta plantilla a ningún cliente.'
          });
          return;
        }

        const plantilla = this.plantillasConEnvios.find(p => p.id === this.plantillaDescarga)?.nombre;
        const reporte = this.armarReporte(filas, plantilla);
        const meta = { usuario: this.auth.getUsuario()?.nombre, generado: this.fmtFechaHora(new Date()) };
        const nombre = `InforumGo - Envíos realizados - ${(plantilla ?? 'Todas las plantillas').replace(/[\\/:*?"<>|]/g, ' ')} - ${this.fmtFechaArchivo(new Date())}`;

        try {
          if (formato === 'pdf') descargarPdf(reporte, meta, nombre);
          else await descargarExcel(reporte, meta, nombre);
        } catch (err) {
          console.error(err);
          this.alertDialog.alerta('No se pudo generar el archivo. Inténtalo de nuevo.');
        }
      },
      error: (err) => {
        this.descargando = false;
        this.alertDialog.alertaError(err, 'No se pudo obtener el listado');
      }
    });
  }

  /** Un bloque por plantilla (en Excel, una hoja por plantilla). */
  private armarReporte(filas: ClienteEnviado[], plantilla?: string): Reporte {
    const porPlantilla = new Map<number, ClienteEnviado[]>();
    for (const f of filas) porPlantilla.set(f.plantilla_id, [...(porPlantilla.get(f.plantilla_id) ?? []), f]);

    return {
      titulo: 'Clientes a quienes ya se envió la plantilla',
      subtitulo: plantilla ? `Plantilla: ${plantilla}` : 'Todas las plantillas',
      bloques: [...porPlantilla.values()].map(grupo => ({
        nombre: grupo[0].plantilla_nombre,
        columnas: ['Empresa', 'Contacto', 'Correo', 'Último envío', 'Veces enviado'],
        filas: grupo.map(c => [c.nombre_empresa, c.nombre_contacto, c.correo ?? '', this.fmtFechaHora(new Date(c.ultimo_envio)), Number(c.veces)])
      }))
    };
  }

  private dos(n: number): string { return String(n).padStart(2, '0'); }

  private fmtFechaHora(d: Date): string {
    if (isNaN(d.getTime())) return '';
    return `${this.dos(d.getDate())}/${this.dos(d.getMonth() + 1)}/${d.getFullYear()} ${horaAmPm(d)}`;
  }

  private fmtFechaArchivo(d: Date): string {
    return `${d.getFullYear()}-${this.dos(d.getMonth() + 1)}-${this.dos(d.getDate())}`;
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