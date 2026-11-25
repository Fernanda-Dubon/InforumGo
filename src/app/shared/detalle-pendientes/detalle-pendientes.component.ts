import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AsignacionDetalle, ExplicacionPendientes, SaldoVacaciones } from '../../core/models/vacaciones.model';

/**
 * Explica por qué hay días pendientes (saldo en negativo) en el saldo de vacaciones de un empleado:
 *  - "aplicado": se descontaron al iniciar el período actual porque el anterior cerró debiendo días;
 *  - "por descontar": hoy está en negativo y se descontarán al iniciar el siguiente período.
 * Muestra el período, los días que tenía por derecho y los que usó, y las vacaciones que un jefe asignó (quién, cuándo y por qué).
 * Se usa en la ficha del empleado y en "Mi saldo". No muestra nada si no hay días pendientes.
 */
@Component({
  selector: 'app-detalle-pendientes',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="detalle-pendientes" *ngIf="aplicado || porDescontar">
      <div class="bloque" *ngIf="aplicado as a" id="detalle-aplicado">
        <span class="form-label d-block"><i class="bi bi-info-circle" aria-hidden="true"></i> Días pendientes descontados</span>
        <p class="mb-1">
          Se descontaron <strong>{{ a.dias }} día(s)</strong> al iniciar este período, porque el período anterior cerró en negativo.
        </p>
        <p class="mb-1 text-muted">{{ explicacion(a) }}</p>
        <ng-container *ngTemplateOutlet="listaAsignaciones; context: { $implicit: a }"></ng-container>
      </div>

      <div class="bloque" *ngIf="porDescontar as p" id="detalle-por-descontar">
        <span class="form-label d-block text-danger"><i class="bi bi-exclamation-triangle" aria-hidden="true"></i> Saldo en negativo</span>
        <p class="mb-1">
          Se asignaron <strong>{{ p.dias }} día(s)</strong> más de los disponibles. Se descontarán al iniciar el siguiente período de vacaciones.
        </p>
        <p class="mb-1 text-muted">{{ explicacion(p) }}</p>
        <ng-container *ngTemplateOutlet="listaAsignaciones; context: { $implicit: p }"></ng-container>
      </div>
    </div>

    <ng-template #listaAsignaciones let-x>
      <ng-container *ngIf="x.asignaciones.length > 0; else sinAsignaciones">
        <span class="small fw-semibold d-block mt-2">Vacaciones asignadas en ese período</span>
        <ul class="asignaciones mb-0">
          <li *ngFor="let v of x.asignaciones">
            {{ fecha(v.fecha_inicio) }}<ng-container *ngIf="v.fecha_fin !== v.fecha_inicio"> al {{ fecha(v.fecha_fin) }}</ng-container>
            ({{ textoDias(v) }})
            <span class="text-muted">
              · asignadas por <strong>{{ v.asignado_por || 'un jefe' }}</strong><ng-container *ngIf="v.asignado_en"> el {{ v.asignado_en | date:'dd/MM/yyyy' }}</ng-container>
              <ng-container *ngIf="v.motivo"> · Motivo: {{ v.motivo }}</ng-container>
              <ng-container *ngIf="!v.motivo"> · sin motivo indicado</ng-container>
            </span>
          </li>
        </ul>
      </ng-container>
      <ng-template #sinAsignaciones>
        <p class="small text-muted mb-0 mt-1">No hay vacaciones asignadas por un jefe en ese período: los días usados fueron vacaciones solicitadas o rebajas de Recursos Humanos.</p>
      </ng-template>
    </ng-template>
  `,
  styles: [`
    .detalle-pendientes { border: 1px solid var(--tz-gray-200, #e3e7ee); border-radius: 10px; background: var(--tz-gray-100, #f6f8fb); padding: 12px 16px; margin-top: 8px; }
    .bloque + .bloque { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--tz-gray-200, #e3e7ee); }
    .asignaciones { padding-left: 18px; font-size: .88rem; }
  `]
})
export class DetallePendientesComponent {
  @Input() saldo: SaldoVacaciones | null = null;

  get aplicado(): ExplicacionPendientes | null { return this.saldo?.detallePendientes?.aplicado ?? null; }
  get porDescontar(): ExplicacionPendientes | null { return this.saldo?.detallePendientes?.porDescontar ?? null; }

  /** 'AAAA-MM-DD' -> 'DD/MM/AAAA' */
  fecha(iso: string): string {
    const [a, m, d] = (iso || '').substring(0, 10).split('-');
    return a && m && d ? `${d}/${m}/${a}` : '';
  }

  /** Día anterior (para mostrar el fin del período como fecha inclusiva). */
  private diaAnterior(iso: string): string {
    const [a, m, d] = iso.substring(0, 10).split('-').map(Number);
    const f = new Date(a, m - 1, d - 1);
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  }

  explicacion(x: ExplicacionPendientes): string {
    const periodo = x.periodo_hasta
      ? `Del ${this.fecha(x.periodo_desde)} al ${this.fecha(this.diaAnterior(x.periodo_hasta))}`
      : `Desde el ${this.fecha(x.periodo_desde)} (período actual)`;
    const previos = x.pendientes_previos > 0 ? ` (incluye ${x.pendientes_previos} día(s) pendientes que ya traía de antes)` : '';
    return `${periodo} tenía ${x.derecho} día(s) por derecho y usó ${x.usados}${previos}.`;
  }

  textoDias(v: AsignacionDetalle): string {
    return v.medio_dia ? `medio día (${v.medio_dia === 'AM' ? 'mañana' : 'tarde'})` : `${v.dias} día(s)`;
  }
}
