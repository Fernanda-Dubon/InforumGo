import { ConOtroPipe } from '../../../../core/con-otro.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { Incapacidad } from '../../../../core/models/incapacidad.model';
import { AccionesRevisionComponent } from '../../../../shared/acciones-revision/acciones-revision.component';

@Component({
  selector: 'app-incapacidad-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, ConOtroPipe, AccionesRevisionComponent],
  templateUrl: './incapacidad-detalle.component.html',
  styleUrl: './incapacidad-detalle.component.scss'
})
export class IncapacidadDetalleComponent implements OnInit {
  incapacidad: Incapacidad | null = null;
  cargando = true;

  constructor(private route: ActivatedRoute, private incapacidadesService: IncapacidadesService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.incapacidadesService.obtener(id).subscribe({
      next: (data) => { this.incapacidad = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  // Aprobar / rechazar desde esta misma pantalla (la guarda el componente de revisión)
  revisar = (estado: 'Aprobado' | 'Rechazado', comentario?: string) =>
    this.incapacidadesService.actualizarEstado(this.incapacidad!.id, estado, comentario);

  badgeClass(estado: string): string {
    if (estado === 'Aprobado') return 'success';
    if (estado === 'Rechazado') return 'danger';
    return 'warning';
  }

  verArchivo(): void {
    if (this.incapacidad) this.incapacidadesService.verArchivo(this.incapacidad.id);
  }
}