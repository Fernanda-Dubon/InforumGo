import { Injectable, signal } from '@angular/core';

/** Botón extra del aviso (por ejemplo "Copiar"). Si `ejecutar` devuelve true, el botón muestra "¡Listo!" un momento. */
export interface AccionAlerta {
  texto: string;
  icono: string; // clase de Bootstrap Icons, ej. 'bi-clipboard'
  ejecutar: () => boolean | void | Promise<boolean | void>;
}

export interface AlertOptions {
  titulo?: string;
  mensaje: string;
  textoAceptar?: string;
  variante?: 'error' | 'exito' | 'info';
  acciones?: AccionAlerta[];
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
      acciones: [],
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

  // Muestra el motivo real que devolvió el backend (permiso denegado,
  // información asociada, etc.) en vez de un mensaje genérico fijo.
  // Soporta también las respuestas de error de peticiones con
  // responseType: 'blob' (descargas), donde Angular entrega el cuerpo del
  // error como Blob en vez de JSON ya parseado.
  async alertaError(err: unknown, fallback = 'Ocurrió un error inesperado'): Promise<void> {
    return this.alerta(await this.extraerMensaje(err, fallback));
  }

  private async extraerMensaje(err: unknown, fallback: string): Promise<string> {
    const cuerpo = (err as { error?: unknown })?.error;

    if (cuerpo instanceof Blob) {
      try {
        const data = JSON.parse(await cuerpo.text());
        return data?.mensaje || fallback;
      } catch {
        return fallback;
      }
    }

    return (cuerpo as { mensaje?: string })?.mensaje || fallback;
  }
}