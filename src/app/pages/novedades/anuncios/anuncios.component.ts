import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnunciosService } from '../../../core/anuncios.service';
import { AuthService } from '../../../core/auth.service';
import { Anuncio } from '../../../core/models/anuncio.model';

@Component({
  selector: 'app-anuncios',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './anuncios.component.html',
  styleUrls: ['./anuncios.component.scss']
})
export class AnunciosComponent implements OnInit {
  anuncios: Anuncio[] = [];
  cargando = true;

  constructor(
    private anunciosService: AnunciosService,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.anunciosService.listar().subscribe({
      next: (data) => { this.anuncios = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get puedeCrear(): boolean { return this.auth.tienePermiso('anuncios.crear'); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('anuncios.editar'); }
  get puedeEliminar(): boolean { return this.auth.tienePermiso('anuncios.eliminar'); }

  seccion(a: Anuncio): string {
    return a.departamento_nombre || 'Todas las secciones';
  }

  estaProgramado(a: Anuncio): boolean {
    return new Date(a.fecha_publicacion) > new Date();
  }

  previa(contenido: string): string {
    const texto = contenido.replace(/\n/g, ' ').trim();
    return texto.length > 140 ? texto.substring(0, 140) + '...' : texto;
  }

  eliminar(a: Anuncio, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (!confirm(`¿Eliminar el anuncio "${a.titulo}"?`)) return;

    this.anunciosService.eliminar(a.id).subscribe({
      next: () => this.cargar(),
      error: (err) => alert(err?.error?.mensaje || 'No se pudo eliminar el anuncio')
    });
  }
}