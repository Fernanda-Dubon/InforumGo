import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { EmpleadoParaAsignar } from '../../../../core/models/solicitud-permiso.model';
import { esFinDeSemana, MENSAJE_FIN_DE_SEMANA, HORA_LABORAL_INICIO, HORA_LABORAL_FIN, errorFeriado, mapaFeriados, FeriadosPorFecha } from '../../../../core/dia-laboral';
import { Hora12Component } from '../../../../shared/hora-12/hora-12.component';

/**
 * Asignar un permiso a un empleado: quien tiene el permiso "permisos.asignar" elige a alguien de su equipo (o a cualquiera, si ve
 * toda la empresa) y le asigna un permiso. Se crea ya aprobado, desde hoy en adelante (no en fechas pasadas), queda registrado
 * quién lo asignó y NO afecta el saldo de vacaciones. El servidor repite todas las reglas.
 */
@Component({
  selector: 'app-permiso-asignar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, Hora12Component],
  templateUrl: './permiso-asignar.component.html'
})
export class PermisoAsignarComponent implements OnInit {
  readonly MOSTRAR_BUSCADOR_DESDE = 8;
  readonly MOTIVOS = ['Enfermedad', 'Familiar o Personal', 'Home Office', 'Especial', 'Sin Justificación', 'Sin goce de sueldo', 'Otro'];
  readonly HORA_MIN = HORA_LABORAL_INICIO;
  readonly HORA_MAX = HORA_LABORAL_FIN;
  readonly esFinDeSemana = esFinDeSemana;

  empleados: EmpleadoParaAsignar[] = [];
  cargando = true;
  errorCarga = '';

  busqueda = '';
  empleadoId: number | null = null;
  fechaInicio = '';
  fechaFin = '';
  horaInicio = '';   // "HH:MM" (24 h)
  horaFin = '';
  motivo = '';
  motivoOtro = '';
  comentario = '';

  feriados: FeriadosPorFecha = new Map();
  guardando = false;
  errorMensaje = '';

  constructor(
    private solicitudesService: SolicitudesPermisoService,
    private feriadosService: FeriadosService,
    private alertDialog: AlertDialogService,
    private confirmDialog: ConfirmDialogService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.solicitudesService.asignables().subscribe({
      next: (data) => { this.empleados = data; this.cargando = false; },
      error: (err) => { this.cargando = false; this.errorCarga = err?.error?.mensaje || 'No se pudo cargar la lista de empleados'; }
    });
    this.feriadosService.listar().subscribe({ next: (d) => { this.feriados = mapaFeriados(d); }, error: () => {} });
  }

  /** Hoy (AAAA-MM-DD): se pueden asignar desde hoy, no en fechas pasadas. */
  get hoy(): string {
    const f = new Date();
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  }

  get empleadosVisibles(): EmpleadoParaAsignar[] {
    const t = this.normalizar(this.busqueda);
    if (!t) return this.empleados;
    return this.empleados.filter(e => this.normalizar(`${e.nombre_completo} ${e.codigo} ${e.departamento_nombre} ${e.puesto_nombre}`).includes(t));
  }

  get empleado(): EmpleadoParaAsignar | null {
    return this.empleados.find(e => e.id === this.empleadoId) ?? null;
  }

  onMotivoChange(): void {
    if (this.motivo !== 'Otro') this.motivoOtro = '';
  }

  async guardar(): Promise<void> {
    this.errorMensaje = '';
    const emp = this.empleado;
    if (!emp) { this.errorMensaje = 'Selecciona al empleado'; return; }
    if (!this.fechaInicio || !this.fechaFin || !this.horaInicio || !this.horaFin || !this.motivo) {
      this.errorMensaje = 'Las fechas, el horario y el motivo son obligatorios';
      return;
    }
    if (this.motivo === 'Otro' && !this.motivoOtro.trim()) { this.errorMensaje = 'Especifica el motivo del permiso'; return; }
    if (this.fechaInicio < this.hoy) { this.errorMensaje = 'La fecha de inicio no puede ser anterior a hoy'; return; }
    if (this.fechaFin < this.fechaInicio) { this.errorMensaje = 'La fecha fin no puede ser anterior a la fecha inicio'; return; }
    if (esFinDeSemana(this.fechaInicio) || esFinDeSemana(this.fechaFin)) { this.errorMensaje = MENSAJE_FIN_DE_SEMANA; return; }
    const feriado = errorFeriado(this.fechaInicio, this.fechaFin, this.feriados);
    if (feriado) { this.errorMensaje = feriado; return; }
    if (this.horaInicio < this.HORA_MIN || this.horaFin > this.HORA_MAX) {
      this.errorMensaje = 'El horario del permiso debe estar dentro del horario laboral (de 7:00 a. m. a 6:00 p. m.)';
      return;
    }
    if (this.horaFin <= this.horaInicio) { this.errorMensaje = 'La hora de fin debe ser posterior a la hora de inicio'; return; }

    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Asignar permiso',
      mensaje: `Se asignará un permiso a ${emp.nombre_completo} del ${this.fecha(this.fechaInicio)} al ${this.fecha(this.fechaFin)}. Quedará aprobado y registrado que lo asignaste tú. No afecta su saldo de vacaciones. ¿Continuar?`,
      textoConfirmar: 'Asignar',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.guardando = true;
    this.solicitudesService.asignar({
      empleadoId: emp.id, fechaInicio: this.fechaInicio, fechaFin: this.fechaFin, horaInicio: this.horaInicio, horaFin: this.horaFin,
      motivo: this.motivo, motivoOtro: this.motivo === 'Otro' ? this.motivoOtro.trim() : undefined, comentario: this.comentario.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.guardando = false;
        this.alertDialog.alerta({ titulo: 'Listo', variante: 'exito', textoAceptar: 'Aceptar', mensaje: res.mensaje });
        this.router.navigate(['/rrhh/permisos']);
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo asignar el permiso';
      }
    });
  }

  private fecha(iso: string): string {
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }

  private normalizar(t: string): string {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
