import { ConOtroPipe } from '../../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { DetallePendientesComponent } from '../../../../shared/detalle-pendientes/detalle-pendientes.component';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../../core/empleados.service';
import { Empleado } from '../../../../core/models/empleado.model';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { SolicitudPermiso } from '../../../../core/models/solicitud-permiso.model';
import { Incapacidad } from '../../../../core/models/incapacidad.model';
import { SolicitudVacacion, SaldoVacaciones } from '../../../../core/models/vacaciones.model';
import { AuthService } from '../../../../core/auth.service';
import { CuentaVacacionesService } from '../../../../core/cuenta-vacaciones.service';
import { DiasCompensatoriosService } from '../../../../core/dias-compensatorios.service';
import { AjusteVacaciones } from '../../../../core/models/cuenta-vacaciones.model';
import { DiaCompensatorio } from '../../../../core/models/dia-compensatorio.model';

@Component({
  selector: 'app-empleado-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, ConOtroPipe, DetallePendientesComponent],
  templateUrl: './empleado-detalle.component.html',
  styleUrl: './empleado-detalle.component.scss'
})
export class EmpleadoDetalleComponent implements OnInit {
  empleado: Empleado | null = null;
  cargando = true;

  permisos: SolicitudPermiso[] = [];
  cargandoPermisos = true;
  errorPermisos = '';

  incapacidades: Incapacidad[] = [];
  cargandoIncapacidades = true;
  errorIncapacidades = '';

  vacaciones: SolicitudVacacion[] = [];
  cargandoVacaciones = true;
  errorVacaciones = '';
  saldoVacaciones: SaldoVacaciones | null = null;
  cargandoSaldoVacaciones = true;

  // Rebajas de la Cuenta de Vacaciones (solo las ve quien tiene el permiso de esa cuenta)
  rebajas: AjusteVacaciones[] = [];
  cargandoRebajas = true;
  errorRebajas = '';

  // Días compensatorios (solo los ve quien tiene el permiso de compensatorios)
  compensatorios: DiaCompensatorio[] = [];
  cargandoCompensatorios = true;
  errorCompensatorios = '';

  constructor(
    private route: ActivatedRoute,
    private empleadosService: EmpleadosService,
    private solicitudesService: SolicitudesPermisoService,
    private incapacidadesService: IncapacidadesService,
    private vacacionesService: VacacionesService,
    private cuentaVacacionesService: CuentaVacacionesService,
    private compensatoriosService: DiasCompensatoriosService,
    private auth: AuthService
  ) {}

  get puedeVerPermisos(): boolean { return this.auth.tienePermiso('permisos.ver'); }
  get puedeVerIncapacidades(): boolean { return this.auth.tienePermiso('incapacidades.ver'); }
  get puedeVerVacaciones(): boolean { return this.auth.tienePermiso('vacaciones.ver'); }
  /** Las rebajas llevan un comentario interno de RR. HH.: solo las ve quien gestiona la Cuenta de Vacaciones (dentro de la tarjeta de Vacaciones). */
  get puedeVerRebajas(): boolean { return this.puedeVerVacaciones && this.auth.tienePermiso('cuenta_vacaciones.gestionar'); }
  get puedeVerCompensatorios(): boolean { return this.auth.tienePermiso('compensatorios.ver'); }

  /** Días compensatorios que el empleado todavía tiene disponibles (no canjeados). */
  get compensatoriosDisponibles(): number {
    return this.compensatorios.filter(c => c.estado === 'Disponible').length;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.empleadosService.obtener(id).subscribe({
      next: (data) => { this.empleado = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });

    if (this.puedeVerPermisos) {
      this.solicitudesService.listarPorEmpleado(id).subscribe({
        next: (data) => { this.permisos = data; this.cargandoPermisos = false; },
        error: (err) => {
          this.cargandoPermisos = false;
          this.errorPermisos = err?.error?.mensaje || 'No se pudo cargar el historial de permisos';
        }
      });
    } else {
      this.cargandoPermisos = false;
    }

        if (this.puedeVerIncapacidades) {
      this.incapacidadesService.listarPorEmpleado(id).subscribe({
        next: (data) => { this.incapacidades = data; this.cargandoIncapacidades = false; },
        error: (err) => {
          this.cargandoIncapacidades = false;
          this.errorIncapacidades = err?.error?.mensaje || 'No se pudo cargar el historial de incapacidades';
        }
      });
    } else {
      this.cargandoIncapacidades = false;
    }

    if (this.puedeVerVacaciones) {
      this.vacacionesService.listarPorEmpleado(id).subscribe({
        next: (data) => { this.vacaciones = data; this.cargandoVacaciones = false; },
        error: (err) => {
          this.cargandoVacaciones = false;
          this.errorVacaciones = err?.error?.mensaje || 'No se pudo cargar el historial de vacaciones';
        }
      });
      this.vacacionesService.saldoDeEmpleado(id).subscribe({
        next: (data) => { this.saldoVacaciones = data; this.cargandoSaldoVacaciones = false; },
        error: () => { this.cargandoSaldoVacaciones = false; }
      });
    } else {
      this.cargandoVacaciones = false;
      this.cargandoSaldoVacaciones = false;
    }

    if (this.puedeVerRebajas) {
      this.cuentaVacacionesService.historial(id).subscribe({
        next: (data) => { this.rebajas = data; this.cargandoRebajas = false; },
        error: (err) => {
          this.cargandoRebajas = false;
          this.errorRebajas = err?.error?.mensaje || 'No se pudo cargar el historial de rebajas';
        }
      });
    } else {
      this.cargandoRebajas = false;
    }

    if (this.puedeVerCompensatorios) {
      this.compensatoriosService.listarPorEmpleado(id).subscribe({
        next: (data) => { this.compensatorios = data; this.cargandoCompensatorios = false; },
        error: (err) => {
          this.cargandoCompensatorios = false;
          this.errorCompensatorios = err?.error?.mensaje || 'No se pudo cargar los días compensatorios';
        }
      });
    } else {
      this.cargandoCompensatorios = false;
    }
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    if (estado === 'Cancelada') return 'neutral';
    return 'warning';
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }
}