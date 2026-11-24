import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VacacionesService } from '../../../core/vacaciones.service';
import { EmpleadoEquipoVacaciones } from '../../../core/models/vacaciones.model';

/** Días de aviso: se marca "vence pronto" si el aniversario (cuando se pierden los días por vencer) está a este plazo o menos. */
export const DIAS_AVISO_VENCIMIENTO = 60;
/** Con este saldo o menos se marca "pocos días". */
export const DIAS_POCOS = 3;

export type OrdenEquipo = 'nombre' | 'disponibles' | 'porVencer';

/**
 * Vacaciones del equipo: lista de solo lectura con los días de vacaciones disponibles de los empleados que ve la persona
 * (los de los departamentos que lidera, o toda la empresa si tiene "ver toda la empresa"). Requiere el permiso
 * "vacaciones.ver_equipo"; el servidor es quien decide a qué empleados puede ver.
 */
@Component({
  selector: 'app-vacaciones-equipo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vacaciones-equipo.component.html',
  styleUrl: './vacaciones-equipo.component.scss'
})
export class VacacionesEquipoComponent implements OnInit {
  readonly DIAS_AVISO_VENCIMIENTO = DIAS_AVISO_VENCIMIENTO;
  readonly DIAS_POCOS = DIAS_POCOS;

  empleados: EmpleadoEquipoVacaciones[] = [];
  cargando = true;
  errorCarga = '';

  busqueda = '';
  departamentoId: number | null = null; // filtro, solo si se ven varios departamentos
  orden: OrdenEquipo = 'nombre';

  constructor(private vacacionesService: VacacionesService) {}

  ngOnInit(): void {
    this.vacacionesService.equipo().subscribe({
      next: (data) => { this.empleados = data; this.cargando = false; },
      error: (err) => { this.cargando = false; this.errorCarga = err?.error?.mensaje || 'No se pudo cargar el equipo'; }
    });
  }

  /** Departamentos distintos que aparecen en la lista (para el filtro). */
  get departamentos(): { id: number; nombre: string }[] {
    const mapa = new Map<number, string>();
    for (const e of this.empleados) mapa.set(e.departamento_id, e.departamento_nombre);
    return [...mapa].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  get visibles(): EmpleadoEquipoVacaciones[] {
    const t = this.normalizar(this.busqueda);
    const filtrados = this.empleados.filter(e =>
      (this.departamentoId === null || e.departamento_id === this.departamentoId) &&
      (!t || this.normalizar(`${e.nombre_completo} ${e.codigo} ${e.puesto_nombre} ${e.departamento_nombre}`).includes(t))
    );
    return [...filtrados].sort((a, b) => {
      if (this.orden === 'disponibles') return b.diasDisponibles - a.diasDisponibles || a.nombre_completo.localeCompare(b.nombre_completo, 'es');
      if (this.orden === 'porVencer') return b.diasPorVencer - a.diasPorVencer || a.nombre_completo.localeCompare(b.nombre_completo, 'es');
      return a.nombre_completo.localeCompare(b.nombre_completo, 'es');
    });
  }

  // ---- Estado de cada empleado ----

  /** Días que faltan para el aniversario en que se pierden los días por vencer. */
  diasParaVencer(e: EmpleadoEquipoVacaciones, hoy: Date = new Date()): number {
    const [a, m, d] = e.fechaVencimiento.substring(0, 10).split('-').map(Number);
    const vence = Date.UTC(a, m - 1, d);
    const hoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    return Math.round((vence - hoyUtc) / 86400000);
  }

  /** Tiene días que se perderán pronto si no se toman. */
  venceProntoLaPerdida(e: EmpleadoEquipoVacaciones): boolean {
    return e.diasPorVencer > 0 && this.diasParaVencer(e) <= DIAS_AVISO_VENCIMIENTO;
  }

  /**
   * Aviso bajo los días disponibles: "Sin días" (rojo) o "Pocos días" (ámbar), con un ícono para que se entienda
   * de un vistazo; ninguno si tiene días suficientes. El mismo color se usa en el número de días.
   */
  estado(e: EmpleadoEquipoVacaciones): { texto: string; clase: 'danger' | 'warning'; icono: string } | null {
    if (e.diasDisponibles === 0) return { texto: 'Sin días', clase: 'danger', icono: 'bi-x-circle-fill' };
    if (e.diasDisponibles <= DIAS_POCOS) return { texto: 'Pocos días', clase: 'warning', icono: 'bi-exclamation-triangle-fill' };
    return null;
  }

  /** Días ya usados: las vacaciones tomadas más las rebajas de Recursos Humanos. */
  usados(e: EmpleadoEquipoVacaciones): number {
    return e.diasTomados + e.diasRebajados;
  }

  /**
   * Cuándo mostrar "Por vencer":
   *  - planilla: siempre que tenga días del período anterior en riesgo;
   *  - servicio: solo cuando se pierden pronto (en servicio todo lo disponible vence en el aniversario y siempre sería igual a "Disponibles").
   */
  mostrarPorVencer(e: EmpleadoEquipoVacaciones): boolean {
    if (e.diasPorVencer <= 0) return false;
    return e.tipo_empleado === 'planilla' || this.venceProntoLaPerdida(e);
  }

  /** La columna Departamento solo se muestra si se ven empleados de varios departamentos. */
  get mostrarDepartamento(): boolean {
    return this.departamentos.length > 1;
  }

  /** Cantidad de columnas de la tabla (para la fila de "sin resultados"). */
  get columnas(): number {
    return this.mostrarDepartamento ? 5 : 4;
  }

  // ---- Resumen ----

  get resumen(): { total: number; conPorVencerPronto: number; sinDias: number } {
    return {
      total: this.visibles.length,
      conPorVencerPronto: this.visibles.filter(e => this.venceProntoLaPerdida(e)).length,
      sinDias: this.visibles.filter(e => e.diasDisponibles === 0).length
    };
  }

  private normalizar(t: string): string {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
