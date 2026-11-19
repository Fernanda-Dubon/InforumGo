import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CopiadoSolicitud } from '../../core/copias.service';

/** "Con copia a": muestra, en el detalle de una solicitud, a quiénes se copió. No muestra nada si no hay copiados. */
@Component({
  selector: 'app-copiados-info',
  standalone: true,
  imports: [CommonModule],
  template: `
    <ng-container *ngIf="copiados && copiados.length > 0">
      <span class="form-label d-block">Con copia a (solo lectura)</span>
      <span class="badge-tz info me-1 mb-1 d-inline-block" *ngFor="let c of copiados">{{ c.nombre }}</span>
    </ng-container>
  `
})
export class CopiadosInfoComponent {
  @Input() copiados: CopiadoSolicitud[] | null | undefined = [];
}
