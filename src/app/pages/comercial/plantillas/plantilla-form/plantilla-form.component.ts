import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PlantillasService } from '../../../../core/plantillas.service';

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
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar la plantilla'; }
      });
    } else {
      this.cargando = false;
    }
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.nombre.trim() || !this.asunto.trim() || !this.cuerpo.trim()) {
      this.errorMensaje = 'Todos los campos son obligatorios';
      return;
    }

    this.guardando = true;
    const payload = { nombre: this.nombre.trim(), asunto: this.asunto.trim(), cuerpo: this.cuerpo.trim() };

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