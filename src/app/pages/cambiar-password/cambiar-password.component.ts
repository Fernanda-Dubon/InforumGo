import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { rutaInterna } from '../../core/ruta-segura';

/**
 * Primer ingreso: quien entra con la contraseña temporal que le dio un administrador
 * debe elegir una contraseña nueva (escribiéndola dos veces) antes de usar la aplicación.
 */
@Component({
  selector: 'app-cambiar-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cambiar-password.component.html',
  styleUrl: './cambiar-password.component.scss'
})
export class CambiarPasswordComponent implements OnInit {
  passwordNueva = '';
  confirmarPassword = '';
  mostrar = false;
  guardando = false;
  errorMensaje = '';
  nombre = '';

  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    // Si no tiene una contraseña temporal pendiente, no hay nada que hacer aquí
    if (!this.auth.debeCambiarPassword()) {
      this.router.navigateByUrl('/dashboard');
      return;
    }
    this.nombre = this.auth.getUsuario()?.nombre || '';
  }

  onSubmit(): void {
    this.errorMensaje = '';

    if (this.passwordNueva.length < 8) {
      this.errorMensaje = 'La contraseña debe tener al menos 8 caracteres';
      return;
    }
    if (this.passwordNueva !== this.confirmarPassword) {
      this.errorMensaje = 'Las contraseñas no coinciden';
      return;
    }

    this.guardando = true;
    this.auth.cambiarPasswordInicial(this.passwordNueva, this.confirmarPassword).subscribe({
      next: () => {
        const destino = rutaInterna(this.route.snapshot.queryParamMap.get('redirigir')) || '/dashboard';
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo cambiar la contraseña';
      }
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
