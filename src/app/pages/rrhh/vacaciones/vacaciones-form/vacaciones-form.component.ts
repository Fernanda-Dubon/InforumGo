import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { PerfilEmpleado } from '../../../../core/models/solicitud-permiso.model';
import { MedioDia, SaldoVacaciones } from '../../../../core/models/vacaciones.model';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { CopiarAComponent } from '../../../../shared/copiar-a/copiar-a.component';
import { esFinDeSemana, MENSAJE_FIN_DE_SEMANA , errorFeriado, mapaFeriados, FeriadosPorFecha } from '../../../../core/dia-laboral';
import { DIAS_ANTELACION_VACACIONES, errorAntelacionVacaciones, fechaCorta, fechaMinimaInicioVacaciones } from '../../../../core/antelacion-vacaciones';

@Component({
  selector: 'app-vacacion-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CopiarAComponent],
  templateUrl: './vacaciones-form.component.html',
  styleUrl: './vacaciones-form.component.scss'
})
export class VacacionFormComponent implements OnInit {
  perfil: PerfilEmpleado | null = null;
  saldo: SaldoVacaciones | null = null;

  fechaInicio = '';
  fechaFin = '';
  medioDia: MedioDia | null = null; // solo si es UN día: 'AM' (mañana) o 'PM' (tarde), cuenta 0.5 día
  motivo = '';
  copiarA: number[] = [];   // personas a copiar en el correo (solo al crear)

  hoy = new Date().toISOString().substring(0, 10);
  // Antelación mínima: la fecha de inicio debe ser 2 días después de hoy o más
  readonly diasAntelacion = DIAS_ANTELACION_VACACIONES;
  readonly fechaMinima = fechaMinimaInicioVacaciones();
  readonly fechaMinimaTexto = fechaCorta(this.fechaMinima);
  fechaInicioOriginal = ''; // al editar: la antelación solo se exige si se cambia la fecha de inicio
  diasCalculados = 0;
  feriados = new Set<string>();
  feriadosPorFecha: FeriadosPorFecha = new Map(); // con nombre: no se puede solicitar para un feriado

  cargando = true;
  guardando = false;
  errorMensaje = '';
  readonly esFinDeSemana = esFinDeSemana; // para marcar las fechas de fin de semana en el formulario

  esEdicion = false;
  solicitudId: number | null = null;

  constructor(
    private vacacionesService: VacacionesService,
    private feriadosService: FeriadosService,
    private router: Router,
    private route: ActivatedRoute,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.solicitudId = idParam ? Number(idParam) : null;

    if (this.esEdicion && this.solicitudId) {
      this.vacacionesService.obtener(this.solicitudId).subscribe({
        next: (s) => {
          this.perfil = {
            id: s.empleado_id, nombre_completo: s.nombre_completo, codigo: s.codigo,
            departamento_id: 0, departamento_nombre: s.departamento_nombre,
            puesto_id: 0, puesto_nombre: s.puesto_nombre,
            fecha_nacimiento: (s as any).fecha_nacimiento
          };
          this.fechaInicio = s.fecha_inicio.substring(0, 10);
          this.fechaInicioOriginal = this.fechaInicio;
          this.fechaFin = s.fecha_fin.substring(0, 10);
          this.medioDia = s.medio_dia ?? null;
          this.motivo = s.motivo || '';
          this.recalcularDias();
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar la solicitud'; }
      });
    } else {
      this.vacacionesService.miPerfilEmpleado().subscribe({
        next: (perfil) => { this.perfil = perfil; this.cargando = false; },
        error: (err) => {
          this.cargando = false;
          this.errorMensaje = err?.error?.mensaje || 'No se pudo cargar tu perfil de empleado';
        }
      });
    }

    this.vacacionesService.miSaldo().subscribe({
      next: (data) => { this.saldo = data; },
      error: () => {}
    });

    this.feriadosService.listar().subscribe({
      next: (data) => {
        this.feriados = new Set(data.map(f => f.fecha.substring(0, 10)));
        this.feriadosPorFecha = mapaFeriados(data);
        this.recalcularDias();
      },
      error: () => {}
    });
  }

  // Recalcula los días laborables (lunes a viernes) del rango elegido, solo para
  // mostrarle al usuario una vista previa antes de enviar (el backend hace el cálculo real).
  recalcularDias(): void {
    // El medio día solo existe para un día laborable suelto; si las fechas cambian y ya no aplica, se quita
    if (!this.puedeMedioDia) this.medioDia = null;

    if (!this.fechaInicio || !this.fechaFin || this.fechaFin < this.fechaInicio) {
      this.diasCalculados = 0;
      return;
    }
    if (this.medioDia) {
      this.diasCalculados = 0.5;
      return;
    }
    let total = 0;
    const cursor = new Date(`${this.fechaInicio}T00:00:00`);
    const fin = new Date(`${this.fechaFin}T00:00:00`);
    while (cursor <= fin) {
      const dia = cursor.getDay();
      const fechaISO = cursor.toISOString().substring(0, 10);
      if (dia !== 0 && dia !== 6 && !this.feriados.has(fechaISO)) total++;
      cursor.setDate(cursor.getDate() + 1);
    }
    this.diasCalculados = total;
  }

  /** El medio día solo se puede pedir para UN día: inicio = fin, y que sea laborable (no fin de semana ni feriado). */
  get puedeMedioDia(): boolean {
    return !!this.fechaInicio && this.fechaInicio === this.fechaFin
      && !esFinDeSemana(this.fechaInicio) && !this.feriadosPorFecha.has(this.fechaInicio);
  }

  /** AM y PM son excluyentes: al marcar uno se desmarca el otro; al desmarcarlo vuelve a día completo (1 día). */
  alternarMedioDia(valor: MedioDia): void {
    this.medioDia = this.medioDia === valor ? null : valor;
    this.recalcularDias();
  }

  get excedeSaldo(): boolean {
    return !!this.saldo && this.diasCalculados > this.saldo.diasDisponibles;
  }

    // Detecta si el cumpleaños del empleado cae dentro del rango de fechas
  // elegido, para mostrarle el aviso de que ese día no se descuenta aparte.
  get cumpleanosEnRango(): boolean {
    const nacimiento = this.perfil?.fecha_nacimiento;
    if (!nacimiento || !this.fechaInicio || !this.fechaFin || this.fechaFin < this.fechaInicio) return false;

    const cumple = new Date(`${nacimiento.substring(0, 10)}T00:00:00`);
    const cursor = new Date(`${this.fechaInicio}T00:00:00`);
    const fin = new Date(`${this.fechaFin}T00:00:00`);

    while (cursor <= fin) {
      if (cursor.getMonth() === cumple.getMonth() && cursor.getDate() === cumple.getDate()) return true;
      cursor.setDate(cursor.getDate() + 1);
    }
    return false;
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.fechaInicio || !this.fechaFin) {
      this.errorMensaje = 'Las fechas de inicio y fin son obligatorias';
      return;
    }
    if (this.fechaInicio < this.hoy) {
      this.errorMensaje = 'La fecha de inicio no puede ser anterior a hoy';
      return;
    }
    if (this.fechaFin < this.fechaInicio) {
      this.errorMensaje = 'La fecha fin no puede ser anterior a la fecha inicio';
      return;
    }
    if (esFinDeSemana(this.fechaInicio) || esFinDeSemana(this.fechaFin)) {
      this.errorMensaje = MENSAJE_FIN_DE_SEMANA;
      return;
    }
    const errorDeFeriado = errorFeriado(this.fechaInicio, this.fechaFin, this.feriadosPorFecha);
    if (errorDeFeriado) {
      this.errorMensaje = errorDeFeriado;
      return;
    }
    // Antelación mínima de 2 días (al editar, solo si se cambió la fecha de inicio)
    if (!this.esEdicion || this.fechaInicio !== this.fechaInicioOriginal) {
      const errorAntelacion = errorAntelacionVacaciones(this.fechaInicio);
      if (errorAntelacion) {
        this.alertDialog.alerta(errorAntelacion);
        return;
      }
    }
    if (this.excedeSaldo) {
      this.errorMensaje = `Solo tienes ${this.saldo?.diasDisponibles} días disponibles y estás solicitando ${this.diasCalculados}`;
      return;
    }

    this.guardando = true;
    const payload = {
      fechaInicio: this.fechaInicio, fechaFin: this.fechaFin, medioDia: this.medioDia ?? undefined, motivo: this.motivo.trim() || undefined,
      copiarA: !this.esEdicion && this.copiarA.length > 0 ? this.copiarA : undefined
    };

    const peticion = this.esEdicion && this.solicitudId
      ? this.vacacionesService.actualizar(this.solicitudId, payload)
      : this.vacacionesService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/rrhh/vacaciones']),
      error: (err) => {
        this.guardando = false;
        this.alertDialog.alerta(err?.error?.mensaje || 'Ocurrió un error al guardar');
      }
    });
  }
}