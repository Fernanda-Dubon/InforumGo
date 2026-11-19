import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { PerfilEmpleado } from '../../../../core/models/solicitud-permiso.model';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { CopiarAComponent } from '../../../../shared/copiar-a/copiar-a.component';

@Component({
  selector: 'app-permiso-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CopiarAComponent],
  templateUrl: './permiso-form.component.html',
  styleUrl: './permiso-form.component.scss'
})
export class PermisoFormComponent implements OnInit {
  perfil: PerfilEmpleado | null = null;

  fechaInicio = '';
  fechaFin = '';
  horario = '';
  motivo = '';
  motivoOtro = '';   // se escribe cuando el motivo es "Otro"
  comentario = '';
  copiarA: number[] = [];   // personas a copiar en el correo (solo al crear)

  readonly MOTIVOS = ['Enfermedad', 'Familiar o Personal', 'Home Office', 'Especial', 'Sin Justificación', 'Sin goce de sueldo', 'Otro'];

  // Fecha mínima seleccionable en los inputs type="date" (hoy, formato YYYY-MM-DD)
  hoy = new Date().toISOString().substring(0, 10);

  cargando = true;
  guardando = false;
  errorMensaje = '';

  esEdicion = false;
  solicitudId: number | null = null;

  constructor(
    private solicitudesService: SolicitudesPermisoService,
    private router: Router,
    private route: ActivatedRoute,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.solicitudId = idParam ? Number(idParam) : null;

    if (this.esEdicion && this.solicitudId) {
      this.solicitudesService.obtener(this.solicitudId).subscribe({
        next: (s) => {
          this.perfil = {
            id: s.empleado_id, nombre_completo: s.nombre_completo, codigo: s.codigo,
            departamento_id: 0, departamento_nombre: s.departamento_nombre,
            puesto_id: 0, puesto_nombre: s.puesto_nombre
          };
          this.fechaInicio = s.fecha_inicio.substring(0, 10);
          this.fechaFin = s.fecha_fin.substring(0, 10);
          this.horario = s.horario;
          this.motivo = s.motivo;
          this.motivoOtro = s.motivo_otro || '';
          this.comentario = s.comentario || '';
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar la solicitud'; }
      });
    } else {
      this.solicitudesService.miPerfilEmpleado().subscribe({
        next: (perfil) => { this.perfil = perfil; this.cargando = false; },
        error: (err) => {
          this.cargando = false;
          this.errorMensaje = err?.error?.mensaje || 'No se pudo cargar tu perfil de empleado';
        }
      });
    }
  }

  onMotivoChange(): void {
    if (this.motivo !== 'Otro') this.motivoOtro = ''; // el texto solo aplica con "Otro"
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.fechaInicio || !this.fechaFin || !this.horario.trim() || !this.motivo) {
      this.errorMensaje = 'Todos los campos son obligatorios';
      return;
    }
    if (this.motivo === 'Otro' && !this.motivoOtro.trim()) {
      this.errorMensaje = 'Especifica el motivo del permiso';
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

    this.guardando = true;
    const payload = {
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      horario: this.horario.trim(),
      motivo: this.motivo,
      motivoOtro: this.motivo === 'Otro' ? this.motivoOtro.trim() : undefined,
      comentario: this.comentario.trim() || undefined,
      copiarA: !this.esEdicion && this.copiarA.length > 0 ? this.copiarA : undefined
    };

    const peticion = this.esEdicion && this.solicitudId
      ? this.solicitudesService.actualizar(this.solicitudId, payload)
      : this.solicitudesService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/rrhh/permisos']),
      error: (err) => {
        this.guardando = false;
        this.alertDialog.alerta(err?.error?.mensaje || 'Ocurrió un error al guardar');
      }
    });
  }
}