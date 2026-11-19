import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UsuariosService } from '../../../../core/usuarios.service';
import { RolesService } from '../../../../core/roles.service';
import { Rol } from '../../../../core/models/rol.model';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { copiarTexto, enlaceWhatsApp, enlaceCorreo } from '../../../../core/compartir';

@Component({
  selector: 'app-usuario-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './usuario-form.component.html',
  styleUrl: './usuario-form.component.scss'
})
export class UsuarioFormComponent implements OnInit {
  esEdicion = false;
  usuarioId: number | null = null;

  nombre = '';
  email = '';
  password = '';   // contraseña TEMPORAL: la persona la cambia en su primer ingreso (no se pide confirmación)
  rolId: number | null = null;
  empleadoId: number | null = null;
  activo = true;

  roles: Rol[] = [];
  empleadosDisponibles: { id: number; nombre_completo: string; codigo: string }[] = [];
  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private usuariosService: UsuariosService,
    private rolesService: RolesService,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.usuarioId = idParam ? Number(idParam) : null;

    this.rolesService.listar().subscribe({
      next: (roles) => {
        this.roles = roles;
        if (this.esEdicion && this.usuarioId) {
          this.cargarUsuarioExistente(this.usuarioId);
        } else {
          this.generarPassword(); // propuesta de contraseña temporal (se puede cambiar)
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudieron cargar los roles'; }
    });

    this.usuariosService.listarEmpleadosDisponibles(this.usuarioId || undefined).subscribe({
      next: (data) => { this.empleadosDisponibles = data; }
    });
  }

  cargarUsuarioExistente(id: number): void {
    this.usuariosService.obtener(id).subscribe({
      next: (usuario: any) => {
        this.nombre = usuario.nombre;
        this.email = usuario.email;
        this.rolId = usuario.rol_id;
        this.empleadoId = usuario.empleado_id;
        this.activo = !!usuario.activo;
        this.cargando = false;
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el usuario'; }
    });
  }

    guardar(): void {
    this.errorMensaje = '';

    if (!this.nombre.trim() || !this.email.trim() || !this.rolId) {
      this.errorMensaje = 'Nombre, correo y rol son obligatorios';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.errorMensaje = 'El correo electrónico no es válido';
      return;
    }

    const quiereCambiarPassword = this.password.trim().length > 0;
    
    if (!this.esEdicion && !quiereCambiarPassword) {
      this.errorMensaje = 'La contraseña es obligatoria';
      return;
    }

    if (quiereCambiarPassword) {
      if (this.password.length < 8) {
        this.errorMensaje = 'La contraseña debe tener al menos 8 caracteres';
        return;
      }
    }

    this.guardando = true;

    if (this.esEdicion && this.usuarioId) {
      this.guardarEdicion(this.usuarioId, quiereCambiarPassword);
    } else {
      this.guardarCreacion();
    }
  }

  private guardarCreacion(): void {
    this.usuariosService.crear({
      nombre: this.nombre.trim(),
      email: this.email.trim().toLowerCase(),
      password: this.password,
      rolId: this.rolId!,
      empleadoId: this.empleadoId
    } as any).subscribe({
      next: () => this.avisarContrasenaTemporal('Usuario creado correctamente.')
        .then(() => this.router.navigate(['/configuracion/usuarios'])),
      error: (err) => this.manejarError(err)
    });
  }

  /** Muestra la contraseña temporal para compartirla con la persona (después ya no se puede ver). */
  private avisarContrasenaTemporal(inicio: string): Promise<void> {
    // Mensaje listo para pegar o enviar a la persona
    const correo = this.email.trim().toLowerCase();
    const mensajeParaEnviar = `Hola ${this.nombre.trim()}, ya tienes acceso a InforumGo.\n\n`
      + `Ingresa en: ${window.location.origin}/login\nCorreo: ${correo}\nContraseña temporal: ${this.password}\n\n`
      + 'La primera vez que ingreses te pedirá crear una contraseña nueva.';

    return this.alertDialog.alerta({
      titulo: 'Comparte estos datos de acceso',
      variante: 'exito',
      textoAceptar: 'Listo',
      acciones: [
        { texto: 'Copiar', icono: 'bi-clipboard', ejecutar: () => copiarTexto(mensajeParaEnviar) },
        { texto: 'WhatsApp', icono: 'bi-whatsapp', ejecutar: () => { window.open(enlaceWhatsApp(mensajeParaEnviar), '_blank'); } },
        { texto: 'Correo', icono: 'bi-envelope', ejecutar: () => { window.location.href = enlaceCorreo(correo, 'Tu acceso a InforumGo', mensajeParaEnviar); } }
      ],
      mensaje: `${inicio}\n\nCorreo: ${this.email.trim().toLowerCase()}\nContraseña temporal: ${this.password}\n\n`
        + 'La persona deberá cambiarla por una nueva la primera vez que ingrese.'
    });
  }

  /** Propone una contraseña temporal fácil de dictar: "Inforum" + 4 números (ej. Inforum4821). */
  generarPassword(): void {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
    this.password = 'Inforum' + String(n).padStart(4, '0');
  }

  private guardarEdicion(id: number, quiereCambiarPassword: boolean): void {
    this.usuariosService.actualizar(id, {
      nombre: this.nombre.trim(),
      email: this.email.trim().toLowerCase(),
      rolId: this.rolId!,
      empleadoId: this.empleadoId
    } as any).subscribe({
      next: () => {
        this.usuariosService.actualizarEstado(id, this.activo).subscribe();

        if (quiereCambiarPassword) {
          this.usuariosService.actualizarPassword(id, this.password).subscribe({
            next: () => this.avisarContrasenaTemporal('Contraseña actualizada.')
              .then(() => this.router.navigate(['/configuracion/usuarios'])),
            error: (err) => this.manejarError(err)
          });
        } else {
          this.router.navigate(['/configuracion/usuarios']);
        }
      },
      error: (err) => this.manejarError(err)
    });
  }

  private manejarError(err: any): void {
    this.guardando = false;
    this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar el usuario';
  }
}