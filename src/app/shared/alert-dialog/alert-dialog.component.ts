import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccionAlerta, AlertDialogService } from '../../core/alert-dialog.service';

@Component({
  selector: 'app-alert-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './alert-dialog.component.html',
  styleUrl: './alert-dialog.component.scss'
})
export class AlertDialogComponent {
  /** Posición del botón extra que acaba de funcionar (muestra "¡Listo!" un momento). */
  hecha = signal<number | null>(null);

  constructor(public dialog: AlertDialogService) {}

  async ejecutar(accion: AccionAlerta, i: number): Promise<void> {
    const resultado = await accion.ejecutar();
    if (resultado === true) {
      this.hecha.set(i);
      setTimeout(() => this.hecha.set(null), 2000);
    }
  }

  get icono(): string {
    switch (this.dialog.opciones().variante) {
      case 'exito': return 'bi-check-lg';
      case 'info': return 'bi-info-lg';
      default: return 'bi-exclamation-lg';
    }
  }
}