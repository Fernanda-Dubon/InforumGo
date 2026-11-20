import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { DiasCompensatoriosService } from '../../../core/dias-compensatorios.service';
import { CalendarioAusenciasService } from '../../../core/calendario-ausencias.service';
import { FeriadosService } from '../../../core/feriados.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AuthService } from '../../../core/auth.service';
import { DiaCompensatorio } from '../../../core/models/dia-compensatorio.model';
import { EmpleadoDisponible } from '../../../core/models/calendario-ausencia.model';
import { Feriado } from '../../../core/models/feriado.model';
import { fechaCorta } from '../../../core/formato-fecha';

@Component({
  selector: 'app-dias-compensatorios',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTablesModule],
  templateUrl: './dias-compensatorios.component.html',
  styleUrl: './dias-compensatorios.component.scss'
})
export class DiasCompensatoriosComponent extends TablaBaseComponent implements OnInit {
  registros: DiaCompensatorio[] = [];
  cargando = true;

  empleados: EmpleadoDisponible[] = [];
  feriados: Feriado[] = [];

  // Modal: registrar que trabajó un feriado
  modalRegistrarAbierto = false;
  empleadoIdSeleccionado: number | null = null;
  feriadoSeleccionado = '';
  nota = '';
  guardando = false;
  errorModal = '';

  // Modal: canjear (elegir fecha de descanso)
  modalCanjearAbierto = false;
  registroACanjear: DiaCompensatorio | null = null;
  fechaUso = '';
  canjeando = false;
  errorCanje = '';
  hoy = new Date().toISOString().substring(0, 10);

  constructor(
    private diasCompensatoriosService: DiasCompensatoriosService,
    private calendarioService: CalendarioAusenciasService,
    private feriadosService: FeriadosService,
    private confirmDialog: ConfirmDialogService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {
    super();
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('compensatorios.crear'); }
  get puedeCanjear(): boolean { return this.auth.tienePermiso('compensatorios.canjear'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('compensatorios.eliminar'); }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Días Compensatorios' });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.diasCompensatoriosService.listar().subscribe({
      next: (data) => {
        this.registros = data;
        this.cargando = false;
        this.renderizarTabla();
      },
      error: () => { this.cargando = false; }
    });
  }

  badgeClass(estado: string): string {
    return estado === 'Usado' ? 'success' : 'warning';
  }

  // ---- Modal registrar ----

  abrirModalRegistrar(): void {
    this.errorModal = '';
    this.empleadoIdSeleccionado = null;
    this.feriadoSeleccionado = '';
    this.nota = '';
    this.modalRegistrarAbierto = true;

    if (this.empleados.length === 0) {
      this.calendarioService.empleadosDisponibles().subscribe({
        next: (data) => { this.empleados = data; },
        error: () => {}
      });
    }
    if (this.feriados.length === 0) {
      this.feriadosService.listar().subscribe({
        next: (data) => { this.feriados = data; },
        error: () => {}
      });
    }
  }

  cerrarModalRegistrar(): void {
    this.modalRegistrarAbierto = false;
  }

  guardarRegistro(): void {
    this.errorModal = '';
    if (!this.empleadoIdSeleccionado || !this.feriadoSeleccionado) {
      this.errorModal = 'El empleado y el feriado trabajado son obligatorios';
      return;
    }

    this.guardando = true;
    this.diasCompensatoriosService.registrar(this.empleadoIdSeleccionado, this.feriadoSeleccionado, this.nota.trim() || undefined)
      .subscribe({
        next: () => {
          this.guardando = false;
          this.modalRegistrarAbierto = false;
          this.cargar();
        },
        error: (err) => {
          this.guardando = false;
          this.errorModal = err?.error?.mensaje || 'No se pudo registrar el día compensatorio';
        }
      });
  }

  // ---- Modal canjear ----

  abrirModalCanjear(registro: DiaCompensatorio): void {
    this.errorCanje = '';
    this.registroACanjear = registro;
    this.fechaUso = '';
    this.modalCanjearAbierto = true;
  }

  cerrarModalCanjear(): void {
    this.modalCanjearAbierto = false;
    this.registroACanjear = null;
  }

  confirmarCanje(): void {
    this.errorCanje = '';
    if (!this.registroACanjear || !this.fechaUso) {
      this.errorCanje = 'Debes indicar la fecha en que se usará el día';
      return;
    }

    if (this.fechaUso < this.hoy) {
      this.errorCanje = 'La fecha de canje no puede ser anterior a hoy';
      return;
    }

    // No se puede canjear en la misma fecha del feriado trabajado — ese día
    // se pagó/trabajó, no se puede "descansar" en él a la vez.
    const fechaFeriado = this.registroACanjear.fecha_feriado_trabajado.substring(0, 10);
    if (fechaFeriado === this.fechaUso) {
      this.errorCanje = 'No puedes canjear el día compensatorio en la misma fecha del feriado trabajado';
      return;
    }

    this.canjeando = true;
    this.diasCompensatoriosService.canjear(this.registroACanjear.id, this.fechaUso).subscribe({
      next: () => {
        this.canjeando = false;
        this.modalCanjearAbierto = false;
        this.registroACanjear = null;
        this.cargar();
      },
      error: (err) => {
        this.canjeando = false;
        this.errorCanje = err?.error?.mensaje || 'No se pudo canjear el día';
      }
    });
  }

  async eliminar(registro: DiaCompensatorio): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el registro de "${registro.nombre_completo}" (feriado del ${fechaCorta(registro.fecha_feriado_trabajado)})?`
    });
    if (!confirmado) return;

    this.diasCompensatoriosService.eliminar(registro.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar el registro')
    });
  }
}