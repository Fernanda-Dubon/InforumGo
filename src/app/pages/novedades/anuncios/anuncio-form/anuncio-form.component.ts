import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AnunciosService, MAX_ARCHIVOS_ANUNCIO, MAX_TAMANO_ARCHIVO_MB, EXTENSIONES_ARCHIVO_ANUNCIO } from '../../../../core/anuncios.service';
import { AnuncioArchivo } from '../../../../core/models/anuncio.model';
import { CalendarioAusenciasService } from '../../../../core/calendario-ausencias.service';
import { AuthService } from '../../../../core/auth.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { DepartamentoVisible } from '../../../../core/models/calendario-ausencia.model';
import { FechaHora12Component } from '../../../../shared/fecha-hora-12/fecha-hora-12.component';

@Component({
  selector: 'app-anuncio-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FechaHora12Component],
  templateUrl: './anuncio-form.component.html',
  styleUrl: './anuncio-form.component.scss'
})
export class AnuncioFormComponent implements OnInit {
  titulo = '';
  contenido = '';
  // Destinatarios: "Todos los departamentos" (solo Admin/RRHH) o una combinación de departamentos
  paraTodos = false;
  departamentoIds: number[] = [];
  listaAbierta = false; // lista desplegable de departamentos
  fechaPublicacion = ''; // datetime-local

  departamentos: DepartamentoVisible[] = [];
  hoy = '';
  cargando = true;
  guardando = false;
  errorMensaje = '';

  esEdicion = false;
  anuncioId: number | null = null;

  // ---- Archivos adjuntos (hasta 5 en total por anuncio) ----
  readonly maxArchivos = MAX_ARCHIVOS_ANUNCIO;
  readonly maxMb = MAX_TAMANO_ARCHIVO_MB;
  readonly extensionesPermitidas = EXTENSIONES_ARCHIVO_ANUNCIO;
  archivosExistentes: AnuncioArchivo[] = []; // ya guardados en el anuncio (al editar)
  archivosAEliminar: number[] = [];          // ids de los existentes que se quitarán al guardar
  archivosNuevos: File[] = [];               // seleccionados y aún sin subir

  constructor(
    private anunciosService: AnunciosService,
    private calendarioService: CalendarioAusenciasService,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private alertDialog: AlertDialogService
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
          this.departamentoIds = [data[0].id];
        }
      },
      error: () => {}
    });

    if (this.esEdicion && this.anuncioId) {
      this.anunciosService.obtener(this.anuncioId).subscribe({
        next: (a) => {
          this.titulo = a.titulo;
          this.contenido = a.contenido;
          this.departamentoIds = [...(a.departamento_ids || [])];
          this.paraTodos = this.departamentoIds.length === 0;
          this.fechaPublicacion = this.aDatetimeLocal(a.fecha_publicacion);
          this.archivosExistentes = a.archivos || [];
          if (new Date(a.fecha_publicacion) < new Date()) {
            this.hoy = this.fechaPublicacion;
          }
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el anuncio'; }
      });
    } else {
      this.paraTodos = this.veTodaLaEmpresa; // por defecto, como antes: "Todas las secciones"
      this.fechaPublicacion = this.aDatetimeLocal(new Date().toISOString());
      this.cargando = false;
    }
  }

  // Texto que se ve en el botón de la lista desplegable
  get resumenDestinatarios(): string {
    if (this.paraTodos) return 'Todos los departamentos';
    const nombres = this.departamentos.filter(d => this.departamentoIds.includes(d.id)).map(d => d.nombre);
    return nombres.length > 0 ? nombres.join(', ') : 'Selecciona uno o más departamentos';
  }

  alternarLista(): void {
    this.listaAbierta = !this.listaAbierta;
  }

  // Cierra la lista al hacer clic fuera de ella o al presionar Escape
  @HostListener('document:click', ['$event'])
  cerrarListaAlHacerClicFuera(event: Event): void {
    if (this.listaAbierta && !(event.target as HTMLElement).closest('.destinatarios')) {
      this.listaAbierta = false;
    }
  }

  @HostListener('document:keydown.escape')
  cerrarListaConEscape(): void {
    this.listaAbierta = false;
  }

  // Quienes no tienen usuario no ven el anuncio ni reciben el correo: se avisa quiénes son.
  private async avisarEmpleadosSinUsuario(mensaje: string, nombres: string[]): Promise<void> {
    if (nombres.length === 0) return;

    const maximo = 8;
    const lista = nombres.slice(0, maximo).join(', ') + (nombres.length > maximo ? ` y ${nombres.length - maximo} más` : '');
    await this.alertDialog.alerta({
      titulo: mensaje,
      variante: 'info',
      mensaje: `Estos empleados de los departamentos seleccionados no tienen usuario en la plataforma, por lo que no recibirán el correo ni podrán ver el anuncio: ${lista}.`
    });
  }

  estaSeleccionado(id: number): boolean {
    return this.departamentoIds.includes(id);
  }

  alternarDepartamento(id: number, marcado: boolean): void {
    this.departamentoIds = marcado
      ? [...this.departamentoIds, id]
      : this.departamentoIds.filter(d => d !== id);
  }

  // Al marcar "Todos los departamentos" se descartan las selecciones individuales
  alternarTodos(marcado: boolean): void {
    this.paraTodos = marcado;
    if (marcado) this.departamentoIds = [];
  }

  private aDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // Cuántos adjuntos tendrá el anuncio si se guarda ahora
  get totalArchivos(): number {
    return this.archivosExistentes.length - this.archivosAEliminar.length + this.archivosNuevos.length;
  }

  get archivosExistentesVisibles(): AnuncioArchivo[] {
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
      this.errorMensaje = `Un anuncio puede tener como máximo ${this.maxArchivos} archivos adjuntos`;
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

    if (!this.titulo.trim() || !this.contenido.trim()) {
      this.errorMensaje = 'El título y el contenido son obligatorios';
      return;
    }
    if (!this.paraTodos && this.departamentoIds.length === 0) {
      this.errorMensaje = this.veTodaLaEmpresa
        ? 'Selecciona al menos un departamento o marca "Todos los departamentos"'
        : 'Debes seleccionar al menos un departamento';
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
      departamentoIds: this.paraTodos ? [] : this.departamentoIds,
      fechaPublicacion: new Date(this.fechaPublicacion).toISOString(),
      archivosNuevos: this.archivosNuevos,
      archivosAEliminar: this.archivosAEliminar
    };

    const peticion = this.esEdicion && this.anuncioId
      ? this.anunciosService.actualizar(this.anuncioId, payload)
      : this.anunciosService.crear(payload);

    peticion.subscribe({
      next: async (res) => {
        await this.avisarEmpleadosSinUsuario(res.mensaje, res.sinUsuario || []);
        this.router.navigate(['/novedades/anuncios']);
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar';
      }
    });
  }
}