import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-olvide-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './olvide-password.component.html',
  styleUrl: './olvide-password.component.scss'
})
export class OlvidePasswordComponent {
  email = '';
  enviando = false;
  enviado = false;
  mensaje = '';
  errorMensaje = '';

  constructor(private auth: AuthService) {}

  onSubmit(): void {
    if (!this.email.trim()) return;

    this.errorMensaje = '';
    this.enviando = true;

    this.auth.olvidePassword(this.email.trim()).subscribe({
      next: (res) => {
        this.enviando = false;
        this.enviado = true;
        this.mensaje = res.mensaje;
      },
      error: (err) => {
        this.enviando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error, intenta de nuevo';
      }
    });
  }
}