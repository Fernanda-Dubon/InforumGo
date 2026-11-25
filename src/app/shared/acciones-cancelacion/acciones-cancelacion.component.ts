import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { VacacionesService } from '../../core/vacaciones.service';
import { FeriadosService } from '../../core/feriados.service';
import { SolicitudVacacion } from '../../core/models/vacaciones.model';
import { contarDiasLaborables, esFinDeSemana, FeriadosPorFecha, mapaFeriados } from '../../core/dia-laboral';

export const MAX_MOTIVO = 500;

/**
 * Cancelar o acortar unas vacaciones YA APROBADAS (por ejemplo, si el empleado tuvo un inconveniente y no las toma).
 * Los días se devuelven solos al saldo. Solo la ve quien tenga el permiso "vacaciones.cancelar", nunca sobre lo propio,
 * y solo mientras las vacaciones no hayan terminado:
 *  - Cancelar (completas): solo si todavía no empiezan.
 *  - Acortar: se elige el último día que sí se toma; el resto se devuelve (no aplica a medio día).
 * El servidor repite todas las reglas; esto solo evita ofrecer lo que no se puede.
 */
@Component({
  selector: 'app-acciones-cancelacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './acciones-cancelacion.component.html',
  styleUrl: './acciones-cancelacion.component.scss'
})
export class AccionesCancelacionComponent implements OnInit {
  readonly MAX_MOTIVO = MAX_MOTIVO;

  @Input() solicitud!: SolicitudVacacion;
  /** Se emite cuando el cambio se guardó, para que la página recargue la solicitud. */
  @Output() cambiada = new EventEmitter<void>();

  modo: 'cancelar' | 'acortar' | null = null;
  motivo = '';
  nuevaFechaFin = '';
  guardando = false;
  errorModal = '';
  mensajeExito = '';
  private feriados: FeriadosPorFecha = new Map();

  constructor(
    private auth: AuthService,
    private vacacionesService: VacacionesService,
    private feriadosService: FeriadosService
  ) {}

  ngOnInit(): void {
    this.feriadosService.listar().subscribe({
      next: (data) => { this.feriados = mapaFeriados(data); },
      error: () => {}
    });
  }

  // ---- Fechas (AAAA-MM-DD, como las entrega el servidor) ----
  get hoy(): string {
    const f = new Date();
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  }
  get inicio(): string { return this.solicitud.fecha_inicio.substring(0, 10); }
  get fin(): string { return this.solicitud.fecha_fin.substring(0, 10); }

  /** Último día que se puede elegir al acortar: el día anterior al fin actual. */
  get maxNuevaFin(): string {
    const [a, m, d] = this.fin.split('-').map(Number);
    const f = new Date(a, m - 1, d - 1);
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  }

  // ---- Qué se ofrece ----
  get tienePermiso(): boolean { return this.auth.tienePermiso('vacaciones.cancelar'); }
  /** Si la pidió el empleado, "propia" es quien la creó. Si la ASIGNÓ otra persona, quien la asignó sí puede corregirla (el servidor impide que el propio empleado gestione las suyas). */
  get esPropia(): boolean { return !this.solicitud.asignado_por_usuario_id && this.solicitud.creado_por_usuario_id === this.auth.getUsuario()?.id; }

  /** La caja aparece solo si está aprobada, no terminó, no es suya y se tiene el permiso. */
  get visible(): boolean {
    return !!this.solicitud && this.solicitud.estado === 'Aprobado' && this.tienePermiso && !this.esPropia && this.fin >= this.hoy;
  }
  /** Cancelar completa: solo si todavía no empieza (empieza hoy o después). */
  get puedeCancelar(): boolean { return this.inicio >= this.hoy; }
  /** Acortar: no aplica a medio día, y debe haber al menos un día para quitar. */
  get puedeAcortar(): boolean { return !this.solicitud.medio_dia && this.fin > this.inicio; }

  // ---- Vista previa al acortar ----
  /** Mensaje si la fecha elegida no sirve; '' si está bien o aún no se elige. */
  get errorFecha(): string {
    const f = this.nuevaFechaFin;
    if (!f) return '';
    if (f < this.inicio || f > this.maxNuevaFin) return 'Elige un día entre el inicio y el día anterior al fin actual.';
    if (esFinDeSemana(f)) return 'El último día que se toma no puede ser sábado ni domingo.';
    const feriado = this.feriados.get(f);
    if (feriado) return `Ese día es feriado nacional (${feriado}).`;
    return '';
  }
  get diasQueSeTomaran(): number {
    return this.nuevaFechaFin && !this.errorFecha ? contarDiasLaborables(this.inicio, this.nuevaFechaFin, this.feriados) : 0;
  }
  get diasADevolver(): number {
    return this.diasQueSeTomaran > 0 ? Number(this.solicitud.dias_solicitados) - this.diasQueSeTomaran : 0;
  }

  // ---- Ventana ----
  abrir(modo: 'cancelar' | 'acortar'): void {
    this.modo = modo;
    this.motivo = '';
    this.nuevaFechaFin = '';
    this.errorModal = '';
    this.mensajeExito = '';
  }

  cerrar(): void {
    this.modo = null;
  }

  confirmar(): void {
    this.errorModal = '';
    const motivo = this.motivo.trim();
    if (!motivo) { this.errorModal = 'El motivo es obligatorio'; return; }
    if (this.modo === 'acortar') {
      if (!this.nuevaFechaFin) { this.errorModal = 'Indica el último día que sí se toma'; return; }
      if (this.errorFecha) { this.errorModal = this.errorFecha; return; }
      if (this.diasADevolver <= 0) { this.errorModal = 'Con esa fecha no se devuelve ningún día'; return; }
    }

    this.guardando = true;
    const peticion = this.modo === 'cancelar'
      ? this.vacacionesService.cancelar(this.solicitud.id, motivo)
      : this.vacacionesService.acortar(this.solicitud.id, this.nuevaFechaFin, motivo);

    peticion.subscribe({
      next: (res) => {
        this.guardando = false;
        this.modo = null;
        this.mensajeExito = res.mensaje;
        this.cambiada.emit();
      },
      error: (err) => {
        this.guardando = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo guardar el cambio';
      }
    });
  }
}
