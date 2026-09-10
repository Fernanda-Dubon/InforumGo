import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-restablecer-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './restablecer-password.component.html',
  styleUrl: './restablecer-password.component.scss'
})
export class RestablecerPasswordComponent implements OnInit {
  token = '';
  passwordNueva = '';
  confirmarPassword = '';

  verificando = true;
  tokenValido = false;

  guardando = false;
  exito = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';

    if (!this.token) {
      this.verificando = false;
      this.tokenValido = false;
      return;
    }

    this.auth.verificarTokenReset(this.token).subscribe({
      next: (res) => {
        this.tokenValido = res.valido;
        this.verificando = false;
      },
      error: () => {
        this.tokenValido = false;
        this.verificando = false;
      }
    });
  }

  onSubmit(): void {
    this.errorMensaje = '';

    if (!this.passwordNueva || this.passwordNueva.length < 6) {
      this.errorMensaje = 'La contraseña debe tener al menos 6 caracteres';
      return;
    }
    if (this.passwordNueva !== this.confirmarPassword) {
      this.errorMensaje = 'Las contraseñas no coinciden';
      return;
    }

    this.guardando = true;

    this.auth.restablecerPassword(this.token, this.passwordNueva).subscribe({
      next: () => {
        this.guardando = false;
        this.exito = true;
      },
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'No se pudo restablecer la contraseña';
      }
    });
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }
}