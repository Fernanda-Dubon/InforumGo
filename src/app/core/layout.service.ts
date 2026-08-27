import { Injectable, signal } from '@angular/core';

// Controla si el sidebar (menú lateral) está abierto en pantallas angostas
// (menos de 1024px). En escritorio no se usa: el sidebar siempre está visible.
@Injectable({ providedIn: 'root' })
export class LayoutService {
  sidebarAbierto = signal(false);

  alternarSidebar(): void {
    this.sidebarAbierto.update(v => !v);
  }

  cerrarSidebar(): void {
    this.sidebarAbierto.set(false);
  }
}