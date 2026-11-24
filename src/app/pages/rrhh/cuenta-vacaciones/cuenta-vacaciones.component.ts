import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CuentaVacacionesService } from '../../../core/cuenta-vacaciones.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AjusteVacaciones, EmpleadoCuenta } from '../../../core/models/cuenta-vacaciones.model';

/**
 * Cuenta de vacaciones: quien tenga el permiso "cuenta_vacaciones.gestionar" elige a uno, varios o todos los
 * empleados y les rebaja una cantidad de días de su saldo disponible, dejando un comentario. Cada rebaja queda
 * registrada en el historial (quién, a quién, cuántos días y por qué) y se puede anular.
 */
@Component({
  selector: 'app-cuenta-vacaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cuenta-vacaciones.component.html',
  styleUrl: './cuenta-vacaciones.component.scss'
})
export class CuentaVacacionesComponent implements OnInit {
  readonly MAX_COMENTARIO = 500;

  empleados: EmpleadoCuenta[] = [];
  cargando = true;
  errorCarga = '';

  busqueda = '';
  seleccionados = new Set<number>();
  dias: number | null = null;
  comentario = '';
  guardando = false;
  errorMensaje = '';

  historial: AjusteVacaciones[] = [];
  cargandoHistorial = true;
  busquedaHistorial = '';

  constructor(
    private cuentaService: CuentaVacacionesService,
    private confirmDialog: ConfirmDialogService,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    this.cargarEmpleados();
    this.cargarHistorial();
  }

  cargarEmpleados(): void {
    this.cargando = true;
    this.cuentaService.empleados().subscribe({
      next: (data) => { this.empleados = data; this.cargando = false; this.errorCarga = ''; },
      error: (err) => { this.cargando = false; this.errorCarga = err?.error?.mensaje || 'No se pudieron cargar los empleados'; }
    });
  }

  cargarHistorial(): void {
    this.cargandoHistorial = true;
    this.cuentaService.historial().subscribe({
      next: (data) => { this.historial = data; this.cargandoHistorial = false; },
      error: () => { this.cargandoHistorial = false; }
    });
  }

  // ---- Días a rebajar y quiénes pueden recibirlos ----

  /** Días a rebajar si son válidos (0.5 o más, enteros o con medio día: 1, 1.5, 2...); si no, null. */
  get diasValidos(): number | null {
    const n = Number(this.dias);
    return this.dias !== null && Number.isFinite(n) && n >= 0.5 && Number.isInteger(n * 2) ? n : null;
  }

  /** Un empleado solo puede recibir la rebaja si le alcanza el saldo (nunca queda en negativo). */
  alcanza(e: EmpleadoCuenta): boolean {
    return e.diasDisponibles >= (this.diasValidos ?? 0.5);
  }

  cuandoCambianLosDias(): void {
    // Los empleados a quienes ya no les alcanza el saldo se quitan de la selección
    for (const e of this.empleados) {
      if (this.seleccionados.has(e.id) && !this.alcanza(e)) this.seleccionados.delete(e.id);
    }
  }

  // ---- Selección ----

  get visibles(): EmpleadoCuenta[] {
    const t = this.normalizar(this.busqueda);
    if (!t) return this.empleados;
    return this.empleados.filter(e => this.normalizar(`${e.nombre_completo} ${e.codigo} ${e.departamento_nombre} ${e.puesto_nombre}`).includes(t));
  }

  /** Visibles a los que sí se les puede rebajar. */
  get elegiblesVisibles(): EmpleadoCuenta[] { return this.visibles.filter(e => this.alcanza(e)); }

  get todosSeleccionados(): boolean {
    const el = this.elegiblesVisibles;
    return el.length > 0 && el.every(e => this.seleccionados.has(e.id));
  }

  get sinSaldoVisibles(): number { return this.visibles.length - this.elegiblesVisibles.length; }

  alternar(e: EmpleadoCuenta): void {
    if (!this.alcanza(e)) return;
    if (this.seleccionados.has(e.id)) this.seleccionados.delete(e.id);
    else this.seleccionados.add(e.id);
  }

  /** Marca o desmarca a todos los visibles que tienen saldo (con la búsqueda vacía: todos los empleados). */
  alternarTodos(): void {
    const el = this.elegiblesVisibles;
    if (this.todosSeleccionados) el.forEach(e => this.seleccionados.delete(e.id));
    else el.forEach(e => this.seleccionados.add(e.id));
  }

  /** Cómo quedaría el saldo de un empleado seleccionado. */
  quedaria(e: EmpleadoCuenta): number | null {
    return this.seleccionados.has(e.id) && this.diasValidos ? e.diasDisponibles - this.diasValidos : null;
  }

  // ---- Rebajar ----

  async rebajar(): Promise<void> {
    this.errorMensaje = '';

    if (this.seleccionados.size === 0) { this.errorMensaje = 'Selecciona al menos un empleado'; return; }
    const dias = this.diasValidos;
    if (!dias) { this.errorMensaje = 'Indica los días a rebajar: 0.5 o más, enteros o con medio día (por ejemplo 1 o 1.5)'; return; }
    const comentario = this.comentario.trim();
    if (!comentario) { this.errorMensaje = 'El comentario es obligatorio (por ejemplo: Semana Santa)'; return; }

    const n = this.seleccionados.size;
    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Rebajar días de vacaciones',
      mensaje: `Se rebajarán ${dias} día(s) de vacaciones a ${n} empleado(s). Quedará registrado con el comentario "${comentario}". ¿Continuar?`,
      textoConfirmar: 'Rebajar',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.guardando = true;
    this.cuentaService.rebajar([...this.seleccionados], dias, comentario).subscribe({
      next: (res) => {
        this.guardando = false;
        this.seleccionados.clear();
        this.dias = null;
        this.comentario = '';
        this.cargarEmpleados();
        this.cargarHistorial();
        this.alertDialog.alerta({ titulo: 'Listo', variante: 'exito', textoAceptar: 'Aceptar', mensaje: res.mensaje });
      },
      error: (err) => {
        this.guardando = false;
        this.alertDialog.alerta(err?.error?.mensaje || 'No se pudieron rebajar los días');
      }
    });
  }

  // ---- Historial ----

  get historialVisible(): AjusteVacaciones[] {
    const t = this.normalizar(this.busquedaHistorial);
    if (!t) return this.historial;
    return this.historial.filter(h => this.normalizar(`${h.nombre_completo} ${h.codigo} ${h.comentario} ${h.registrado_por_nombre}`).includes(t));
  }

  async anular(h: AjusteVacaciones): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Anular rebaja',
      mensaje: `Se anulará la rebaja de ${h.dias} día(s) a ${h.nombre_completo} ("${h.comentario}"). Los días volverán a su saldo y el registro se conserva como anulado. ¿Continuar?`,
      textoConfirmar: 'Anular rebaja',
      variante: 'peligro'
    });
    if (!confirmado) return;

    this.cuentaService.anular(h.id).subscribe({
      next: () => { this.cargarEmpleados(); this.cargarHistorial(); },
      error: (err) => this.alertDialog.alerta(err?.error?.mensaje || 'No se pudo anular la rebaja')
    });
  }

  private normalizar(t: string): string {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
