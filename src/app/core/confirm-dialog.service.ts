import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  titulo?: string;
  mensaje: string;
  textoConfirmar?: string;
  textoCancelar?: string; 
  variante?: 'peligro' | 'normal';
}

// Servicio global: cualquier componente pide confirmar() y espera la
// respuesta como si fuera el confirm() del navegador, pero con el diseño
// propio de la app. El componente visual (ConfirmDialogComponent) vive una
// sola vez en el layout principal y lee el estado de aquí.
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  visible = signal(false);
  opciones = signal<ConfirmOptions>({ mensaje: '' });

  private resolver: ((valor: boolean) => void) | null = null;

  confirmar(opciones: ConfirmOptions): Promise<boolean> {
    this.opciones.set({
      titulo: 'Confirmar',
      textoConfirmar: 'Confirmar',
      textoCancelar: 'Cancelar',
      variante: 'peligro',
      ...opciones
    });
    this.visible.set(true);

    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  responder(valor: boolean): void {
    this.visible.set(false);
    this.resolver?.(valor);
    this.resolver = null;
  }
}