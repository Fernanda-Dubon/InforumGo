import { ConOtroPipe } from '../../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { SolicitudPermiso } from '../../../../core/models/solicitud-permiso.model';

@Component({
  selector: 'app-permiso-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, ConOtroPipe],
  templateUrl: './permiso-detalle.component.html',
  styleUrl: './permiso-detalle.component.scss'
})
export class PermisoDetalleComponent implements OnInit {
  solicitud: SolicitudPermiso | null = null;
  cargando = true;

  constructor(private route: ActivatedRoute, private solicitudesService: SolicitudesPermisoService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.solicitudesService.obtener(id).subscribe({
      next: (data) => { this.solicitud = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }
}