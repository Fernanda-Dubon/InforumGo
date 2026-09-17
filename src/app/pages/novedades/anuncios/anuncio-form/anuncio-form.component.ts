import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AnunciosService } from '../../../../core/anuncios.service';
import { CalendarioAusenciasService } from '../../../../core/calendario-ausencias.service';
import { AuthService } from '../../../../core/auth.service';
import { DepartamentoVisible } from '../../../../core/models/calendario-ausencia.model';

@Component({
  selector: 'app-anuncio-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './anuncio-form.component.html',
  styleUrl: './anuncio-form.component.scss'
})
export class AnuncioFormComponent implements OnInit {
  titulo = '';
  contenido = '';
  departamentoId: number | null = null; // null = "Todos" (solo disponible para Admin/RRHH)
  fechaPublicacion = ''; // datetime-local

  departamentos: DepartamentoVisible[] = [];
  hoy = '';
  cargando = true;
  guardando = false;
  errorMensaje = '';

  esEdicion = false;
  anuncioId: number | null = null;

  constructor(
    private anunciosService: AnunciosService,
    private calendarioService: CalendarioAusenciasService,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  // Mismo permiso que usa el backend para decidir si puede enviar a "Todas
  // las secciones" o si está limitado a su(s) propio(s) departamento(s).
  get veTodaLaEmpresa(): boolean {
    return this.auth.tienePermiso('general.ver_toda_empresa');
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.anuncioId = idParam ? Number(idParam) : null;
    this.hoy = this.aDatetimeLocal(new Date().toISOString());

    this.calendarioService.departamentosVisibles().subscribe({
      next: (data) => {
        this.departamentos = data;
        // Si es Jefe de área y solo lidera un departamento, lo preselecciona.
        if (!this.veTodaLaEmpresa && data.length === 1 && !this.esEdicion) {
          this.departamentoId = data[0].id;
        }
      },
      error: () => {}
    });

    if (this.esEdicion && this.anuncioId) {
      this.anunciosService.obtener(this.anuncioId).subscribe({
        next: (a) => {
          this.titulo = a.titulo;
          this.contenido = a.contenido;
          this.departamentoId = a.departamento_id;
          this.fechaPublicacion = this.aDatetimeLocal(a.fecha_publicacion);
          if (new Date(a.fecha_publicacion) < new Date()) {
            this.hoy = this.fechaPublicacion;
          }
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el anuncio'; }
      });
    } else {
      this.fechaPublicacion = this.aDatetimeLocal(new Date().toISOString());
      this.cargando = false;
    }
  }

  private aDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  guardar(): void {
    this.errorMensaje = '';

    if (!this.titulo.trim() || !this.contenido.trim()) {
      this.errorMensaje = 'El título y el contenido son obligatorios';
      return;
    }
    if (!this.veTodaLaEmpresa && !this.departamentoId) {
      this.errorMensaje = 'Debes seleccionar tu departamento';
      return;
    }
    if (!this.fechaPublicacion) {
      this.errorMensaje = 'Debes indicar la fecha de publicación';
      return;
    }
    if (this.hoy && this.fechaPublicacion < this.hoy) {
      this.errorMensaje = 'La fecha de publicación no puede ser anterior a hoy';
      return;
    }

    this.guardando = true;
    const payload = {
      titulo: this.titulo.trim(),
      contenido: this.contenido.trim(),
      departamentoId: this.departamentoId,
      fechaPublicacion: new Date(this.fechaPublicacion).toISOString()
    };

    const peticion = this.esEdicion && this.anuncioId
      ? this.anunciosService.actualizar(this.anuncioId, payload)
      : this.anunciosService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/novedades/anuncios']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar';
      }
    });
  }
}