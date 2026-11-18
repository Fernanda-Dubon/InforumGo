import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PlantillasService } from '../../../../core/plantillas.service';
import { AuthService } from '../../../../core/auth.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { Plantilla, PlantillaArchivo } from '../../../../core/models/plantilla.model';
import { descargarPlantillaPdf } from '../../../../core/plantilla-pdf';

@Component({
  selector: 'app-plantilla-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './plantilla-detalle.component.html',
  styleUrl: './plantilla-detalle.component.scss'
})
export class PlantillaDetalleComponent implements OnInit {
  plantilla: Plantilla | null = null;
  cargando = true;

  constructor(
    private route: ActivatedRoute,
    private plantillasService: PlantillasService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {}

  get puedeEditar(): boolean { return this.auth.tienePermiso('plantillas.editar'); }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.plantillasService.obtener(id).subscribe({
      next: (p) => { this.plantilla = p; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  verArchivo(archivo: PlantillaArchivo): void {
    if (this.plantilla) this.plantillasService.verArchivo(this.plantilla.id, archivo);
  }

  iconoArchivo(mime: string): string {
    if (mime === 'application/pdf') return 'bi-file-earmark-pdf';
    if (mime.startsWith('image/')) return 'bi-file-earmark-image';
    if (mime.includes('sheet') || mime.includes('excel')) return 'bi-file-earmark-excel';
    return 'bi-file-earmark-word';
  }

  /** Descarga la plantilla como PDF: nombre, asunto, cuerpo, estado y adjuntos. */
  descargarPdf(): void {
    if (!this.plantilla) return;
    try {
      descargarPlantillaPdf(this.plantilla, this.auth.getUsuario()?.nombre);
    } catch (err) {
      console.error(err);
      this.alertDialog.alerta('No se pudo generar el PDF. Inténtalo de nuevo.');
    }
  }
}
