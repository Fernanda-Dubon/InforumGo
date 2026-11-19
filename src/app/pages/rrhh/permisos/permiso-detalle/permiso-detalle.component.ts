import { ConOtroPipe } from '../../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { SolicitudPermiso } from '../../../../core/models/solicitud-permiso.model';
import { CopiadosInfoComponent } from '../../../../shared/copiados-info/copiados-info.component';
import { AccionesRevisionComponent } from '../../../../shared/acciones-revision/acciones-revision.component';

@Component({
  selector: 'app-permiso-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, ConOtroPipe, AccionesRevisionComponent, CopiadosInfoComponent],
  templateUrl: './permiso-detalle.component.html',
  styleUrl: './permiso-detalle.component.scss'
})
export class PermisoDetalleComponent implements OnInit {
  solicitud: SolicitudPermiso | null = null;
  cargando = true;
  errorMensaje = '';

  constructor(private route: ActivatedRoute, private solicitudesService: SolicitudesPermisoService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.solicitudesService.obtener(id).subscribe({
      next: (data) => { this.solicitud = data; this.cargando = false; },
      error: (err) => { this.cargando = false; this.errorMensaje = err?.error?.mensaje || 'No se pudo cargar la solicitud'; }
    });
  }

  // Aprobar / rechazar desde esta misma pantalla (la guarda el componente de revisión)
  revisar = (estado: 'Aprobado' | 'Rechazado', comentario?: string) =>
    this.solicitudesService.actualizarEstado(this.solicitud!.id, estado, comentario);

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }
}