import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { EmpleadoParaAsignar } from '../../../../core/models/solicitud-permiso.model';
import { TipoIncapacidad } from '../../../../core/models/incapacidad.model';
import { esFinDeSemana, MENSAJE_FIN_DE_SEMANA, errorFeriado, mapaFeriados, FeriadosPorFecha } from '../../../../core/dia-laboral';

const TIPOS_ACEPTADOS = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const TAMANO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB, debe coincidir con el límite del backend

/**
 * Asignar una incapacidad a un empleado: quien tiene el permiso "incapacidades.asignar" elige a alguien de su equipo (o a
 * cualquiera, si ve toda la empresa) y le asigna una incapacidad. Se crea ya aprobada, desde hoy en adelante, queda registrado
 * quién la asignó y NO afecta el saldo de vacaciones. La evidencia (PDF o imagen) es opcional al asignar. El servidor repite las reglas.
 */
@Component({
  selector: 'app-incapacidad-asignar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './incapacidad-asignar.component.html'
})
export class IncapacidadAsignarComponent implements OnInit {
  readonly MOSTRAR_BUSCADOR_DESDE = 8;
  readonly tiposIncapacidad: TipoIncapacidad[] = ['Enfermedad', 'Accidente laboral', 'Accidente externo', 'Maternidad', 'Otro'];
  readonly esFinDeSemana = esFinDeSemana;

  empleados: EmpleadoParaAsignar[] = [];
  cargando = true;
  errorCarga = '';

  busqueda = '';
  empleadoId: number | null = null;
  tipoIncapacidad: TipoIncapacidad | '' = '';
  tipoOtro = '';
  numeroIncapacidad = '';
  fechaInicio = '';
  fechaFin = '';
  diagnostico = '';
  archivoSeleccionado: File | null = null;

  feriados: FeriadosPorFecha = new Map();
  guardando = false;
  errorMensaje = '';

  constructor(
    private incapacidadesService: IncapacidadesService,
    private feriadosService: FeriadosService,
    private alertDialog: AlertDialogService,
    private confirmDialog: ConfirmDialogService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.incapacidadesService.asignables().subscribe({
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

  onTipoChange(): void {
    if (this.tipoIncapacidad !== 'Otro') this.tipoOtro = '';
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.errorMensaje = '';
    if (archivo) {
      if (!TIPOS_ACEPTADOS.includes(archivo.type)) {
        this.errorMensaje = 'Solo se permiten archivos PDF, JPG o PNG';
        input.value = '';
        this.archivoSeleccionado = null;
        return;
      }
      if (archivo.size > TAMANO_MAX_BYTES) {
        this.errorMensaje = 'El archivo no puede pesar más de 5 MB';
        input.value = '';
        this.archivoSeleccionado = null;
        return;
      }
    }
    this.archivoSeleccionado = archivo;
  }

  async guardar(): Promise<void> {
    this.errorMensaje = '';
    const emp = this.empleado;
    if (!emp) { this.errorMensaje = 'Selecciona al empleado'; return; }
    if (!this.tipoIncapacidad || !this.fechaInicio || !this.fechaFin || !this.diagnostico.trim()) {
      this.errorMensaje = 'El tipo, las fechas y el diagnóstico son obligatorios';
      return;
    }
    if (this.tipoIncapacidad === 'Otro' && !this.tipoOtro.trim()) { this.errorMensaje = 'Especifica el tipo de incapacidad'; return; }
    if (this.fechaInicio < this.hoy) { this.errorMensaje = 'La fecha de inicio no puede ser anterior a hoy'; return; }
    if (this.fechaFin < this.fechaInicio) { this.errorMensaje = 'La fecha fin no puede ser anterior a la fecha inicio'; return; }
    if (esFinDeSemana(this.fechaInicio) || esFinDeSemana(this.fechaFin)) { this.errorMensaje = MENSAJE_FIN_DE_SEMANA; return; }
    const feriado = errorFeriado(this.fechaInicio, this.fechaFin, this.feriados);
    if (feriado) { this.errorMensaje = feriado; return; }

    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Asignar incapacidad',
      mensaje: `Se asignará una incapacidad a ${emp.nombre_completo} del ${this.fecha(this.fechaInicio)} al ${this.fecha(this.fechaFin)}. Quedará aprobada y registrado que la asignaste tú. No afecta su saldo de vacaciones. ¿Continuar?`,
      textoConfirmar: 'Asignar',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.guardando = true;
    this.incapacidadesService.asignar({
      empleadoId: emp.id, tipoIncapacidad: this.tipoIncapacidad,
      tipoOtro: this.tipoIncapacidad === 'Otro' ? this.tipoOtro.trim() : undefined,
      numeroIncapacidad: this.numeroIncapacidad.trim(), fechaInicio: this.fechaInicio, fechaFin: this.fechaFin,
      diagnostico: this.diagnostico.trim(), evidencia: this.archivoSeleccionado
    }).subscribe({
      next: (res) => {
        this.guardando = false;
        this.alertDialog.alerta({ titulo: 'Listo', variante: 'exito', textoAceptar: 'Aceptar', mensaje: res.mensaje });
        this.router.navigate(['/rrhh/incapacidades']);
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo asignar la incapacidad';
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
