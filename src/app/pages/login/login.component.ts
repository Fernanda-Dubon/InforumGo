import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  email = '';
  password = '';
  recuerdame = false;
  showPassword = false;
  anio = new Date().getFullYear(); // año del copyright
  errorMensaje = '';
  cargando = false;

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit(): void {
    this.errorMensaje = '';
    this.cargando = true;

    this.auth.login(this.email, this.password, this.recuerdame).subscribe({
      next: () => {
        this.cargando = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.cargando = false;
        this.errorMensaje = err?.error?.mensaje || 'Correo o contraseña incorrectos';
      }
    });
  }
}