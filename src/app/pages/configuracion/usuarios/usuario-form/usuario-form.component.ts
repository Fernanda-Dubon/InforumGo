import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UsuariosService } from '../../../../core/usuarios.service';
import { RolesService } from '../../../../core/roles.service';
import { Rol } from '../../../../core/models/rol.model';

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
  password = '';
  confirmarPassword = '';
  rolId: number | null = null;
  activo = true; // true = Activo, false = Inactivo

  roles: Rol[] = [];
  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private usuariosService: UsuariosService,
    private rolesService: RolesService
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
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudieron cargar los roles'; }
    });
  }

  cargarUsuarioExistente(id: number): void {
    this.usuariosService.obtener(id).subscribe({
      next: (usuario) => {
        this.nombre = usuario.nombre;
        this.email = usuario.email;
        this.rolId = usuario.rol_id;
        this.activo = !!usuario.activo;
        this.cargando = false;
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el usuario'; }
    });
  }

  guardar(): void {
    this.errorMensaje = '';

    // ---- Validaciones ----
    if (!this.nombre.trim() || !this.email.trim() || !this.rolId) {
      this.errorMensaje = 'Nombre, correo y rol son obligatorios';
      return;
    }

    // En creación, la contraseña es obligatoria.
    // En edición, es opcional (solo si el admin quiere cambiarla).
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
      if (this.password !== this.confirmarPassword) {
        this.errorMensaje = 'Las contraseñas no coinciden';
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
      rolId: this.rolId!
    }).subscribe({
      next: () => this.router.navigate(['/configuracion/usuarios']),
      error: (err) => this.manejarError(err)
    });
  }

  private guardarEdicion(id: number, quiereCambiarPassword: boolean): void {
    this.usuariosService.actualizar(id, {
      nombre: this.nombre.trim(),
      email: this.email.trim().toLowerCase(),
      rolId: this.rolId!
    }).subscribe({
      next: () => {
        // El estado (activo/inactivo) se guarda con su propio endpoint
        this.usuariosService.actualizarEstado(id, this.activo).subscribe();

        if (quiereCambiarPassword) {
          this.usuariosService.actualizarPassword(id, this.password).subscribe({
            next: () => this.router.navigate(['/configuracion/usuarios']),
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