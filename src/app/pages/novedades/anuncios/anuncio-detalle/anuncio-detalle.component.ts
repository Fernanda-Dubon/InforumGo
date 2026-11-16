import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AnunciosService } from '../../../../core/anuncios.service';
import { AuthService } from '../../../../core/auth.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { Anuncio, AnuncioArchivo } from '../../../../core/models/anuncio.model';

@Component({
  selector: 'app-anuncio-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './anuncio-detalle.component.html',
  styleUrl: './anuncio-detalle.component.scss'
})
export class AnuncioDetalleComponent implements OnInit {
  anuncio: Anuncio | null = null;
  cargando = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private anunciosService: AnunciosService,
    private auth: AuthService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.anunciosService.obtener(id).subscribe({
      next: (data) => { this.anuncio = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  // Igual que valida el backend: permiso de gestionar todos, ser el autor
  // original, o liderar todos los departamentos a los que va dirigido el anuncio.
  private puedeGestionarEsteAnuncio(): boolean {
    return !!this.anuncio && (
      this.auth.tienePermiso('anuncios.gestionar_todos')
      || this.anuncio.creado_por_usuario_id === this.auth.getUsuario()?.id
      || this.auth.lideraTodosLosDepartamentos(this.anuncio.departamento_ids)
    );
  }

  get puedeEditar(): boolean {
    return this.auth.tienePermiso('anuncios.editar') && this.puedeGestionarEsteAnuncio();
  }

  get puedeEliminar(): boolean {
    return this.auth.tienePermiso('anuncios.eliminar') && this.puedeGestionarEsteAnuncio();
  }

  get seccion(): string {
    return this.anuncio?.departamento_nombre || 'Todas las secciones';
  }

  get estaProgramado(): boolean {
    return !!this.anuncio && new Date(this.anuncio.fecha_publicacion) > new Date();
  }

  verArchivo(archivo: AnuncioArchivo): void {
    if (this.anuncio) this.anunciosService.verArchivo(this.anuncio.id, archivo);
  }

  iconoArchivo(mime: string): string {
    if (mime === 'application/pdf') return 'bi-file-earmark-pdf';
    if (mime.startsWith('image/')) return 'bi-file-earmark-image';
    if (mime.includes('sheet') || mime.includes('excel')) return 'bi-file-earmark-excel';
    return 'bi-file-earmark-word';
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }

  async eliminar(): Promise<void> {
    if (!this.anuncio) return;

    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar el anuncio "${this.anuncio.titulo}"?`
    });
    if (!confirmado) return;

    this.anunciosService.eliminar(this.anuncio.id).subscribe({
      next: () => this.router.navigate(['/novedades/anuncios']),
      error: (err) => this.alertDialog.alertaError(err, 'No se pudo eliminar el anuncio')
    });
  }
}