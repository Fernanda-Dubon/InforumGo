import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { rutaInterna } from '../../core/ruta-segura';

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

  // Solo se guarda el correo (no es secreto). La contraseña NUNCA se guarda en la aplicación: la recuerda el
  // administrador de contraseñas del navegador (ver recordarCredenciales).
  private readonly CLAVE_EMAIL = 'recordarEmail';

  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute) {
    try {
      const guardado = localStorage.getItem(this.CLAVE_EMAIL);
      if (guardado) { this.email = guardado; this.recuerdame = true; }
    } catch { /* sin almacenamiento: no se recuerda nada */ }
    this.cerradaPorInactividad = this.route.snapshot.queryParamMap.get('motivo') === 'inactividad';
  }

  /** Pantalla a la que quería entrar antes de iniciar sesión (solo rutas internas de la aplicación). */
  private destinoDespuesDeLogin(): string {
    return rutaInterna(this.route.snapshot.queryParamMap.get('redirigir')) || '/dashboard';
  }

  /**
   * "Recuérdame" marcado: se recuerda el correo para la próxima vez y se le pide al navegador que guarde la contraseña
   * en su administrador de contraseñas (cifrado por el navegador). Sin marcar: se olvida el correo.
   */
  private recordarCredenciales(): void {
    try {
      if (!this.recuerdame) { localStorage.removeItem(this.CLAVE_EMAIL); return; }
      localStorage.setItem(this.CLAVE_EMAIL, this.email.trim());

      // API de credenciales (Chrome y Edge). En Firefox y Safari el navegador ofrece guardarla por su cuenta al iniciar sesión.
      const w = window as unknown as { PasswordCredential?: new (datos: { id: string; password: string }) => Credential };
      if (w.PasswordCredential && navigator.credentials?.store) {
        navigator.credentials.store(new w.PasswordCredential({ id: this.email.trim(), password: this.password })).catch(() => {});
      }
    } catch { /* no es crítico: el inicio de sesión ya se hizo */ }
  }

  onSubmit(): void {
    this.errorMensaje = '';
    this.cargando = true;

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.cargando = false;
        this.recordarCredenciales();
        const destino = this.destinoDespuesDeLogin();
        if (this.auth.debeCambiarPassword()) {
          // Entró con la contraseña temporal: primero debe elegir una nueva
          this.router.navigate(['/cambiar-password'], destino !== '/dashboard' ? { queryParams: { redirigir: destino } } : {});
        } else {
          this.router.navigateByUrl(destino);
        }
      },
      error: (err) => {
        this.cargando = false;
        this.errorMensaje = err?.error?.mensaje || 'Correo o contraseña incorrectos';
      }
    });
  }
}