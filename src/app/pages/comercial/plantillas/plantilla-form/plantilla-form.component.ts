import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PlantillasService } from '../../../../core/plantillas.service';
import { PlantillaArchivo } from '../../../../core/models/plantilla.model';
import { MAX_ARCHIVOS_ANUNCIO, MAX_TAMANO_ARCHIVO_MB, EXTENSIONES_ARCHIVO_ANUNCIO } from '../../../../core/anuncios.service';

@Component({
  selector: 'app-plantilla-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './plantilla-form.component.html',
  styleUrl: './plantilla-form.component.scss'
})
export class PlantillaFormComponent implements OnInit {
  esEdicion = false;
  plantillaId: number | null = null;

  nombre = '';
  asunto = '';
  cuerpo = '';

  // ---- Archivos adjuntos (hasta 5 en total por plantilla): se envían con cada correo ----
  readonly maxArchivos = MAX_ARCHIVOS_ANUNCIO;
  readonly maxMb = MAX_TAMANO_ARCHIVO_MB;
  readonly extensionesPermitidas = EXTENSIONES_ARCHIVO_ANUNCIO;
  archivosExistentes: PlantillaArchivo[] = []; // ya guardados en la plantilla (al editar)
  archivosAEliminar: number[] = [];            // ids de los existentes que se quitarán al guardar
  archivosNuevos: File[] = [];                 // seleccionados y aún sin subir

  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private plantillasService: PlantillasService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.plantillaId = idParam ? Number(idParam) : null;

    if (this.esEdicion && this.plantillaId) {
      this.plantillasService.obtener(this.plantillaId).subscribe({
        next: (p) => {
          this.nombre = p.nombre;
          this.asunto = p.asunto;
          this.cuerpo = p.cuerpo;
          this.archivosExistentes = p.archivos || [];
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar la plantilla'; }
      });
    } else {
      this.cargando = false;
    }
  }

  // Cuántos adjuntos tendrá la plantilla si se guarda ahora
  get totalArchivos(): number {
    return this.archivosExistentes.length - this.archivosAEliminar.length + this.archivosNuevos.length;
  }

  get archivosExistentesVisibles(): PlantillaArchivo[] {
    return this.archivosExistentes.filter(a => !this.archivosAEliminar.includes(a.id));
  }

  onArchivosSeleccionados(event: Event): void {
    const input = event.target as HTMLInputElement;
    const elegidos = Array.from(input.files || []);
    input.value = ''; // permite volver a elegir el mismo archivo
    this.errorMensaje = '';

    const extensiones = this.extensionesPermitidas.split(',');
    for (const f of elegidos) {
      const ext = '.' + (f.name.split('.').pop() || '').toLowerCase();
      if (!extensiones.includes(ext)) {
        this.errorMensaje = `"${f.name}": solo se permiten archivos PDF, JPG, PNG, Word o Excel`;
        return;
      }
      if (f.size > this.maxMb * 1024 * 1024) {
        this.errorMensaje = `"${f.name}" supera el máximo de ${this.maxMb} MB por archivo`;
        return;
      }
    }

    if (this.totalArchivos + elegidos.length > this.maxArchivos) {
      this.errorMensaje = `Una plantilla puede tener como máximo ${this.maxArchivos} archivos adjuntos`;
      return;
    }

    this.archivosNuevos = [...this.archivosNuevos, ...elegidos];
  }

  quitarArchivoNuevo(indice: number): void {
    this.archivosNuevos = this.archivosNuevos.filter((_, i) => i !== indice);
  }

  quitarArchivoExistente(id: number): void {
    this.archivosAEliminar = [...this.archivosAEliminar, id];
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.nombre.trim() || !this.asunto.trim() || !this.cuerpo.trim()) {
      this.errorMensaje = 'Todos los campos son obligatorios';
      return;
    }

    this.guardando = true;
    const payload = {
      nombre: this.nombre.trim(), asunto: this.asunto.trim(), cuerpo: this.cuerpo.trim(),
      archivosNuevos: this.archivosNuevos, archivosAEliminar: this.archivosAEliminar
    };

    const peticion = this.esEdicion && this.plantillaId
      ? this.plantillasService.actualizar(this.plantillaId, payload)
      : this.plantillasService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/comercial/plantillas']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar';
      }
    });
  }
}