import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from './core/theme.service';
import { AuthService } from './core/auth.service';
import { InactividadService } from './core/inactividad.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'InforumGo';

  // Solo se inyecta para que el tema guardado se aplique desde el primer momento (también en el login)
  constructor(_tema: ThemeService, router: Router, auth: AuthService, inactividad: InactividadService) {
    // Con sesión iniciada se vigila la inactividad (15 min); sin sesión (login, recuperar contraseña) no.
    const vigilar = () => auth.estaAutenticado() ? inactividad.iniciar() : inactividad.detener();
    vigilar();
    router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(vigilar);
  }
}