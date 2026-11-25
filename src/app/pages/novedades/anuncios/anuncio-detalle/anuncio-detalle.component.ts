import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AnunciosService } from '../../../../core/anuncios.service';
import { AuthService } from '../../../../core/auth.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { Anuncio, AnuncioArchivo, RespuestaAsistencia, RespuestasAsistencia } from '../../../../core/models/anuncio.model';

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

  // ---- Evento ----
  guardandoRespuesta = false;
  mensajeAsistencia = '';
  respuestas: RespuestasAsistencia | null = null; // solo lo ven el creador del anuncio y quien administra anuncios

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
      next: (data) => { this.anuncio = data; this.cargando = false; this.cargarRespuestas(); },
      error: () => { this.cargando = false; }
    });
  }

  // ----- Evento: asistencia -----
  get esEvento(): boolean { return !!this.anuncio?.es_evento; }

  // Las fechas del evento son hora de Honduras sin zona horaria: se interpretan como hora local (igual que se escribieron).
  private get inicioEvento(): Date | null { return this.anuncio?.evento_inicio ? new Date(this.anuncio.evento_inicio) : null; }
  private get finEvento(): Date | null { return this.anuncio?.evento_fin ? new Date(this.anuncio.evento_fin) : null; }

  /** La persona que creó el anuncio: también tiene su invitación para agregarlo a su calendario. */
  get esCreador(): boolean {
    return !!this.anuncio && this.anuncio.creado_por_usuario_id === this.auth.getUsuario()?.id;
  }

  get eventoTerminado(): boolean {
    const fin = this.finEvento;
    return !!fin && fin <= new Date();
  }

  // El evento empieza (o ya empezó) dentro de menos de 24 horas: ya no habrá recordatorio por correo
  get sinTiempoParaRecordatorio(): boolean {
    const inicio = this.inicioEvento;
    return !!inicio && inicio.getTime() - Date.now() < 24 * 3600 * 1000;
  }

  get eventoMismoDia(): boolean {
    return !!this.anuncio?.evento_inicio && !!this.anuncio?.evento_fin
      && this.anuncio.evento_inicio.substring(0, 10) === this.anuncio.evento_fin.substring(0, 10);
  }

  get puedeResponder(): boolean {
    return this.esEvento && !this.estaProgramado && !this.eventoTerminado;
  }

  // Igual que valida el backend: el creador del anuncio o quien administra anuncios
  get puedeVerRespuestas(): boolean {
    return this.esEvento && !!this.anuncio && (
      this.auth.tienePermiso('anuncios.gestionar_todos') || this.anuncio.creado_por_usuario_id === this.auth.getUsuario()?.id
    );
  }

  get textoMiRespuesta(): string {
    return this.anuncio?.mi_asistencia === 'Si' ? 'Asistiré' : this.anuncio?.mi_asistencia === 'No' ? 'No podré asistir' : '';
  }

  private cargarRespuestas(): void {
    if (!this.anuncio || !this.puedeVerRespuestas) return;
    this.anunciosService.respuestas(this.anuncio.id).subscribe({
      next: (r) => { this.respuestas = r; },
      error: () => { this.respuestas = null; }
    });
  }

  responder(respuesta: RespuestaAsistencia): void {
    if (!this.anuncio || this.guardandoRespuesta) return;
    this.guardandoRespuesta = true;
    this.mensajeAsistencia = '';
    this.anunciosService.responderAsistencia(this.anuncio.id, respuesta).subscribe({
      next: (res) => {
        if (this.anuncio) this.anuncio = { ...this.anuncio, mi_asistencia: res.mi_asistencia };
        this.mensajeAsistencia = res.mensaje;
        this.guardandoRespuesta = false;
        this.cargarRespuestas();
      },
      error: (err) => { this.guardandoRespuesta = false; this.alertDialog.alertaError(err, 'No se pudo guardar tu respuesta'); }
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