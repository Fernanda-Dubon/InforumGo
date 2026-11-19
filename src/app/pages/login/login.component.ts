import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  /** La sesión anterior se cerró sola por inactividad (el aviso llega en la URL: /login?motivo=inactividad). */
  cerradaPorInactividad = false;
  cargando = false;

  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute) {
    this.cerradaPorInactividad = this.route.snapshot.queryParamMap.get('motivo') === 'inactividad';
  }

  /** Pantalla a la que quería entrar antes de iniciar sesión (solo rutas internas de la aplicación). */
  private destinoDespuesDeLogin(): string {
    const pedido = this.route.snapshot.queryParamMap.get('redirigir');
    const esRutaInterna = !!pedido && pedido.startsWith('/') && !pedido.startsWith('//') && !pedido.includes('\\')
      && !pedido.startsWith('/login') && !pedido.includes('://');
    return esRutaInterna ? pedido! : '/dashboard';
  }

  onSubmit(): void {
    this.errorMensaje = '';
    this.cargando = true;

    this.auth.login(this.email, this.password, this.recuerdame).subscribe({
      next: () => {
        this.cargando = false;
        this.router.navigateByUrl(this.destinoDespuesDeLogin());
      },
      error: (err) => {
        this.cargando = false;
        this.errorMensaje = err?.error?.mensaje || 'Correo o contraseña incorrectos';
      }
    });
  }
}