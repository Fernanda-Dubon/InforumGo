import { Injectable, signal } from '@angular/core';

export interface AlertOptions {
  titulo?: string;
  mensaje: string;
  textoAceptar?: string;
  variante?: 'error' | 'exito' | 'info';
}

// Servicio global: cualquier componente pide alerta() y espera la respuesta
// como si fuera el alert() del navegador, pero con el diseño propio de la
// app. El componente visual (AlertDialogComponent) vive una sola vez en el
// layout principal y lee el estado de aquí.
@Injectable({ providedIn: 'root' })
export class AlertDialogService {
  visible = signal(false);
  opciones = signal<AlertOptions>({ mensaje: '' });

  private resolver: (() => void) | null = null;

  alerta(opciones: AlertOptions | string): Promise<void> {
    const normalizado: AlertOptions = typeof opciones === 'string' ? { mensaje: opciones } : opciones;

    this.opciones.set({
      titulo: 'Aviso',
      textoAceptar: 'Entendido',
      variante: 'error',
      ...normalizado
    });
    this.visible.set(true);

    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  cerrar(): void {
    this.visible.set(false);
    this.resolver?.();
    this.resolver = null;
  }
}