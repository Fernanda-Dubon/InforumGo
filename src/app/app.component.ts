import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';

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
  constructor(_tema: ThemeService) {}
}