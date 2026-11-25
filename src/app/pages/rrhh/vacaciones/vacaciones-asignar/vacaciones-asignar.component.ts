import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { EmpleadoAsignable, MedioDia } from '../../../../core/models/vacaciones.model';
import { contarDiasLaborables, errorFeriado, esFinDeSemana, FeriadosPorFecha, mapaFeriados, MENSAJE_FIN_DE_SEMANA } from '../../../../core/dia-laboral';

/**
 * Asignar vacaciones a un empleado: quien tiene el permiso "vacaciones.asignar" elige a alguien de su equipo (o a cualquiera,
 * si ve toda la empresa) y le asigna vacaciones. Se crean ya aprobadas, sin la antelación de 2 días (pero no en fechas pasadas),
 * y se rebajan de su saldo; queda registrado quién las asignó. El servidor repite todas las reglas.
 * Se pueden asignar MÁS días de los que el empleado tiene disponibles: el saldo queda en negativo y esos días pendientes se
 * descuentan al iniciar su siguiente período de vacaciones (por ejemplo, si le corresponden 15, le quedan 14).
 */
@Component({
  selector: 'app-vacaciones-asignar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './vacaciones-asignar.component.html',
  styleUrl: './vacaciones-asignar.component.scss'
})
export class VacacionesAsignarComponent implements OnInit {
  readonly MOSTRAR_BUSCADOR_DESDE = 8;

  empleados: EmpleadoAsignable[] = [];
  cargando = true;
  errorCarga = '';

  busqueda = '';
  empleadoId: number | null = null;
  fechaInicio = '';
  fechaFin = '';
  medioDia: MedioDia | null = null;
  motivo = '';

  feriados: FeriadosPorFecha = new Map();
  guardando = false;
  errorMensaje = '';

  constructor(
    private vacacionesService: VacacionesService,
    private feriadosService: FeriadosService,
    private alertDialog: AlertDialogService,
    private confirmDialog: ConfirmDialogService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.vacacionesService.asignables().subscribe({
      next: (data) => { this.empleados = data; this.cargando = false; },
      error: (err) => { this.cargando = false; this.errorCarga = err?.error?.mensaje || 'No se pudo cargar la lista de empleados'; }
    });
    this.feriadosService.listar().subscribe({
      next: (data) => { this.feriados = mapaFeriados(data); },
      error: () => {}
    });
  }

  /** Hoy (AAAA-MM-DD): las vacaciones se pueden asignar desde hoy (sin la antelación de 2 días), no en fechas pasadas. */
  get hoy(): string {
    const f = new Date();
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  }

  // ---- Empleado ----
  get empleadosVisibles(): EmpleadoAsignable[] {
    const t = this.normalizar(this.busqueda);
    if (!t) return this.empleados;
    return this.empleados.filter(e => this.normalizar(`${e.nombre_completo} ${e.codigo} ${e.departamento_nombre} ${e.puesto_nombre}`).includes(t));
  }

  get empleado(): EmpleadoAsignable | null {
    return this.empleados.find(e => e.id === this.empleadoId) ?? null;
  }

  // ---- Fechas y días ----
  /** El medio día solo se puede para UN día laborable: inicio = fin, ni fin de semana ni feriado. */
  get puedeMedioDia(): boolean {
    return !!this.fechaInicio && this.fechaInicio === this.fechaFin && !esFinDeSemana(this.fechaInicio) && !this.feriados.has(this.fechaInicio);
  }

  alternarMedioDia(valor: MedioDia): void {
    this.medioDia = this.medioDia === valor ? null : valor;
  }

  cuandoCambianLasFechas(): void {
    if (!this.puedeMedioDia) this.medioDia = null;
  }

  get diasCalculados(): number {
    if (!this.fechaInicio || !this.fechaFin || this.fechaFin < this.fechaInicio) return 0;
    if (this.medioDia && this.puedeMedioDia) return 0.5;
    return contarDiasLaborables(this.fechaInicio, this.fechaFin, this.feriados);
  }

  /** Se asignan más días de los que el empleado tiene disponibles (se permite: el saldo queda en negativo). */
  get excedeSaldo(): boolean {
    return !!this.empleado && this.diasCalculados > this.empleado.diasDisponibles;
  }

  /** Cómo quedaría el saldo del empleado después de asignar (puede ser negativo). */
  get saldoDespues(): number | null {
    return this.empleado && this.diasCalculados > 0 ? this.empleado.diasDisponibles - this.diasCalculados : null;
  }

  /** Días que quedarían pendientes (en negativo) y se descontarán al iniciar su siguiente período. */
  get diasPendientes(): number {
    const despues = this.saldoDespues;
    return despues !== null && despues < 0 ? -despues : 0;
  }

  // ---- Guardar ----
  async guardar(): Promise<void> {
    this.errorMensaje = '';
    const emp = this.empleado;
    if (!emp) { this.errorMensaje = 'Selecciona al empleado'; return; }
    if (!this.fechaInicio || !this.fechaFin) { this.errorMensaje = 'Las fechas de inicio y fin son obligatorias'; return; }
    if (this.fechaInicio < this.hoy) { this.errorMensaje = 'La fecha de inicio no puede ser anterior a hoy'; return; }
    if (this.fechaFin < this.fechaInicio) { this.errorMensaje = 'La fecha fin no puede ser anterior a la fecha inicio'; return; }
    if (esFinDeSemana(this.fechaInicio) || esFinDeSemana(this.fechaFin)) { this.errorMensaje = MENSAJE_FIN_DE_SEMANA; return; }
    const feriado = errorFeriado(this.fechaInicio, this.fechaFin, this.feriados);
    if (feriado) { this.errorMensaje = feriado; return; }
    if (this.diasCalculados <= 0) { this.errorMensaje = 'No hay días laborables en ese rango'; return; }

    const pendientes = this.diasPendientes;
    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Asignar vacaciones',
      mensaje: `Se asignarán ${this.diasCalculados} día(s) de vacaciones a ${emp.nombre_completo}. Quedarán aprobadas y se rebajarán de su saldo (le quedarán ${emp.diasDisponibles - this.diasCalculados}).`
        + (pendientes > 0 ? ` Como tiene ${emp.diasDisponibles} día(s) disponibles, su saldo quedará en negativo y esos ${pendientes} día(s) se descontarán al iniciar su siguiente período de vacaciones.` : '')
        + ' ¿Continuar?',
      textoConfirmar: 'Asignar',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.guardando = true;
    this.vacacionesService.asignar({
      empleadoId: emp.id, fechaInicio: this.fechaInicio, fechaFin: this.fechaFin,
      medioDia: this.medioDia ?? undefined, motivo: this.motivo.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.guardando = false;
        this.alertDialog.alerta({ titulo: 'Listo', variante: 'exito', textoAceptar: 'Aceptar', mensaje: res.mensaje });
        this.router.navigate(['/rrhh/vacaciones']);
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudieron asignar las vacaciones';
      }
    });
  }

  private normalizar(t: string): string {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
