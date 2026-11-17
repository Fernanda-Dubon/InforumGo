import { Injectable, signal } from '@angular/core';

export type Tema = 'claro' | 'oscuro';

// Modo claro / oscuro. La app siempre arranca en claro; solo pasa a oscuro si la persona
// lo activa con el interruptor del menú, y esa elección se recuerda en este navegador.
// El mismo valor lo lee el script de index.html antes de cargar la app para evitar un parpadeo.
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly clave = 'inforumgo-tema';

  oscuro = signal(false);

  constructor() {
    this.oscuro.set(this.leerGuardado() === 'oscuro');
    this.aplicar();
  }

  alternar(): void {
    this.establecer(this.oscuro() ? 'claro' : 'oscuro');
  }

  establecer(tema: Tema): void {
    this.oscuro.set(tema === 'oscuro');
    this.aplicar();
    try {
      localStorage.setItem(this.clave, tema);
    } catch {
      // Sin almacenamiento disponible (modo privado, etc.): el tema funciona igual en esta sesión
    }
  }

  private leerGuardado(): Tema | null {
    try {
      const valor = localStorage.getItem(this.clave);
      return valor === 'oscuro' || valor === 'claro' ? valor : null;
    } catch {
      return null;
    }
  }

  // data-bs-theme activa el modo oscuro de Bootstrap; los colores propios (--tz-*) lo siguen desde styles.scss
  private aplicar(): void {
    const raiz = document.documentElement;
    raiz.setAttribute('data-bs-theme', this.oscuro() ? 'dark' : 'light');
    raiz.style.colorScheme = this.oscuro() ? 'dark' : 'light'; // barras de scroll y controles nativos
  }
}
