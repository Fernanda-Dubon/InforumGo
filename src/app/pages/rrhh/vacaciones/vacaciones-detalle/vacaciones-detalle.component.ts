import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { SolicitudVacacion } from '../../../../core/models/vacaciones.model';
import { CopiadosInfoComponent } from '../../../../shared/copiados-info/copiados-info.component';
import { AccionesRevisionComponent } from '../../../../shared/acciones-revision/acciones-revision.component';
import { AccionesCancelacionComponent } from '../../../../shared/acciones-cancelacion/acciones-cancelacion.component';

@Component({
  selector: 'app-vacacion-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, AccionesRevisionComponent, AccionesCancelacionComponent, CopiadosInfoComponent],
  templateUrl: './vacaciones-detalle.component.html',
  styleUrl: './vacaciones-detalle.component.scss'
})
export class VacacionDetalleComponent implements OnInit {
  solicitud: SolicitudVacacion | null = null;
  cargando = true;
  errorMensaje = '';

  constructor(private route: ActivatedRoute, private vacacionesService: VacacionesService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.vacacionesService.obtener(id).subscribe({
      next: (data) => { this.solicitud = data; this.cargando = false; },
      error: (err) => { this.cargando = false; this.errorMensaje = err?.error?.mensaje || 'No se pudo cargar la solicitud'; }
    });
  }

  // Aprobar / rechazar desde esta misma pantalla (la guarda el componente de revisión)
  revisar = (estado: 'Aprobado' | 'Rechazado', comentario?: string) =>
    this.vacacionesService.actualizarEstado(this.solicitud!.id, estado, comentario);

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    if (estado === 'Cancelada') return 'neutral';
    return 'warning';
  }
}