import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PerfilService } from '../../core/perfil.service';
import { AuthService } from '../../core/auth.service';
import { MiPerfil } from '../../core/models/perfil.model';

const TIPOS_ACEPTADOS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const TAMANO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB, debe coincidir con el límite del backend

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss'
})
export class PerfilComponent implements OnInit {
  perfil: MiPerfil | null = null;
  cargando = true;

  // Editar nombre
  nombreEditado = '';
  guardandoNombre = false;
  errorNombre = '';
  exitoNombre = '';

  // Cambiar contraseña
  passwordActual = '';
  passwordNuevo = '';
  passwordConfirmar = '';
  guardandoPassword = false;
  errorPassword = '';
  exitoPassword = '';

  // Foto de perfil
  subiendoFoto = false;
  errorFoto = '';

  constructor(
    private perfilService: PerfilService,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.perfilService.obtener().subscribe({
      next: (data) => {
        this.perfil = data;
        this.nombreEditado = data.nombre;
        this.cargando = false;
      },
      error: () => { this.cargando = false; }
    });
  }

  get urlFoto(): string | null {
    return this.perfil ? this.perfilService.urlFoto(this.perfil.foto_perfil) : null;
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }

  guardarNombre(): void {
    this.errorNombre = '';
    this.exitoNombre = '';

    if (!this.nombreEditado.trim()) {
      this.errorNombre = 'El nombre es obligatorio';
      return;
    }

    this.guardandoNombre = true;
    this.perfilService.actualizarNombre(this.nombreEditado.trim()).subscribe({
      next: () => {
        this.guardandoNombre = false;
        this.exitoNombre = 'Nombre actualizado correctamente';
        if (this.perfil) this.perfil.nombre = this.nombreEditado.trim();
        this.auth.actualizarNombreEnSesion(this.nombreEditado.trim());
      },
      error: (err) => {
        this.guardandoNombre = false;
        this.errorNombre = err?.error?.mensaje || 'No se pudo actualizar el nombre';
      }
    });
  }

  cambiarPassword(): void {
    this.errorPassword = '';
    this.exitoPassword = '';

    if (!this.passwordActual || !this.passwordNuevo || !this.passwordConfirmar) {
      this.errorPassword = 'Todos los campos son obligatorios';
      return;
    }
    if (this.passwordNuevo.length < 8) {
      this.errorPassword = 'La nueva contraseña debe tener al menos 8 caracteres';
      return;
    }
    if (this.passwordNuevo !== this.passwordConfirmar) {
      this.errorPassword = 'La confirmación no coincide con la nueva contraseña';
      return;
    }

    this.guardandoPassword = true;
    this.perfilService.cambiarPassword(this.passwordActual, this.passwordNuevo).subscribe({
      next: () => {
        this.guardandoPassword = false;
        this.exitoPassword = 'Contraseña actualizada correctamente';
        this.passwordActual = '';
        this.passwordNuevo = '';
        this.passwordConfirmar = '';
      },
      error: (err) => {
        this.guardandoPassword = false;
        this.errorPassword = err?.error?.mensaje || 'No se pudo actualizar la contraseña';
      }
    });
  }

  onFotoSeleccionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.errorFoto = '';
    if (!archivo) return;

    if (!TIPOS_ACEPTADOS.includes(archivo.type)) {
      this.errorFoto = 'Solo se permiten imágenes JPG, PNG o WEBP';
      input.value = '';
      return;
    }
    if (archivo.size > TAMANO_MAX_BYTES) {
      this.errorFoto = 'La imagen no puede pesar más de 2 MB';
      input.value = '';
      return;
    }

    this.subiendoFoto = true;
    this.perfilService.subirFoto(archivo).subscribe({
      next: (res) => {
        this.subiendoFoto = false;
        if (this.perfil) this.perfil.foto_perfil = res.fotoPerfil;
        this.auth.actualizarFotoEnSesion(res.fotoPerfil);
        input.value = '';
      },
      error: (err) => {
        this.subiendoFoto = false;
        this.errorFoto = err?.error?.mensaje || 'No se pudo subir la foto';
        input.value = '';
      }
    });
  }
}