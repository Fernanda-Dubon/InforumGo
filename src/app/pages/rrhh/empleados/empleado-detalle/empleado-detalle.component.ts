import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../../core/empleados.service';
import { Empleado } from '../../../../core/models/empleado.model';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { SolicitudPermiso } from '../../../../core/models/solicitud-permiso.model';
import { Incapacidad } from '../../../../core/models/incapacidad.model';
import { AuthService } from '../../../../core/auth.service';

@Component({
  selector: 'app-empleado-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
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

  constructor(
    private route: ActivatedRoute,
    private empleadosService: EmpleadosService,
    private solicitudesService: SolicitudesPermisoService,
    private incapacidadesService: IncapacidadesService,
    private auth: AuthService
  ) {}

  get puedeVerPermisos(): boolean { return this.auth.tienePermiso('permisos.ver'); }
  get puedeVerIncapacidades(): boolean { return this.auth.tienePermiso('incapacidades.ver'); }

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
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }
}