import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnunciosService } from '../../../core/anuncios.service';
import { AuthService } from '../../../core/auth.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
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
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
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

  // No basta con tener el permiso de editar/eliminar: además debe cumplir
  // alguna de estas condiciones (igual que valida el backend):
  // tener el permiso de gestionar todos, ser el autor original, o liderar
  // todos los departamentos a los que va dirigido el anuncio.
  puedeGestionar(a: Anuncio): boolean {
    return this.auth.tienePermiso('anuncios.gestionar_todos')
      || a.creado_por_usuario_id === this.auth.getUsuario()?.id
      || this.auth.lideraTodosLosDepartamentos(a.departamento_ids);
  }

  puedeEditarEste(a: Anuncio): boolean {
    return this.auth.tienePermiso('anuncios.editar') && this.puedeGestionar(a);
  }

  puedeEliminarEste(a: Anuncio): boolean {
    return this.auth.tienePermiso('anuncios.eliminar') && this.puedeGestionar(a);
  }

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

  async eliminar(a: Anuncio, event: Event): Promise<void> {
    event.stopPropagation();
    event.preventDefault();

    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el anuncio "${a.titulo}"?`
    });
    if (!confirmado) return;

    this.anunciosService.eliminar(a.id).subscribe({
      next: () => this.cargar(),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar el anuncio')
    });
  }
}