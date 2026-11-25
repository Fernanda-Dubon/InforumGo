import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VacacionesService } from '../../../core/vacaciones.service';
import { EmpleadoEquipoVacaciones } from '../../../core/models/vacaciones.model';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { Reporte, descargarExcel, descargarPdf } from '../../../core/reporte-exportar';
import { horaAmPm } from '../../../core/formato-hora';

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

  exportando = false;
  /** Aviso breve junto a los botones ("Copiado: 12 empleados"). */
  avisoExportar = '';
  private temporizadorAviso: any;

  constructor(
    private vacacionesService: VacacionesService,
    private auth: AuthService,
    private alertDialog: AlertDialogService
  ) {}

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
    if (e.diasDisponibles < 0) return { texto: 'En negativo', clase: 'danger', icono: 'bi-dash-circle-fill' };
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
      sinDias: this.visibles.filter(e => e.diasDisponibles <= 0).length
    };
  }

  // ---- Exportar / copiar (lo que se ve en pantalla: respeta la búsqueda, el filtro y el orden) ----

  private readonly COLUMNAS_EXPORTAR = ['Código', 'Empleado', 'Departamento', 'Puesto', 'Tipo', 'Disponibles', 'Usados', 'Por vencer', 'Vence el'];

  private fmtFecha(iso: string): string {
    const [a, m, d] = (iso || '').substring(0, 10).split('-');
    return a && m && d ? `${d}/${m}/${a}` : '';
  }

  /** Una fila por empleado, con los mismos datos y reglas que la pantalla ("Por vencer" solo cuando se muestra). */
  filasParaExportar(): (string | number)[][] {
    return this.visibles.map(e => {
      const porVencer = this.mostrarPorVencer(e);
      return [
        e.codigo, e.nombre_completo, e.departamento_nombre, e.puesto_nombre,
        e.tipo_empleado === 'servicio' ? 'Servicio' : 'Planilla',
        e.diasDisponibles, this.usados(e),
        porVencer ? e.diasPorVencer : '—',
        porVencer ? this.fmtFecha(e.fechaVencimiento) : '—'
      ];
    });
  }

  /** Qué filtros están aplicados (para el subtítulo del archivo). */
  private descripcionFiltros(): string {
    const partes: string[] = [];
    if (this.departamentoId !== null) partes.push(`Departamento: ${this.departamentos.find(d => d.id === this.departamentoId)?.nombre ?? ''}`);
    if (this.busqueda.trim()) partes.push(`Búsqueda: "${this.busqueda.trim()}"`);
    return partes.length ? partes.join(' · ') : 'Todo el equipo';
  }

  armarReporte(): Reporte {
    return {
      titulo: 'Vacaciones del equipo',
      subtitulo: `${this.descripcionFiltros()} · ${this.visibles.length} empleado(s)`,
      bloques: [{ nombre: 'Vacaciones del equipo', columnas: this.COLUMNAS_EXPORTAR, filas: this.filasParaExportar() }]
    };
  }

  /** Texto separado por tabulaciones: al pegarlo en Excel, Word o un correo queda en columnas. */
  textoParaCopiar(): string {
    return [this.COLUMNAS_EXPORTAR, ...this.filasParaExportar()].map(f => f.join('\t')).join('\n');
  }

  async copiar(): Promise<void> {
    if (this.visibles.length === 0) { this.avisarSinDatos(); return; }
    const texto = this.textoParaCopiar();
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(texto);
      else this.copiarConTextarea(texto);
      this.mostrarAviso(`Copiado: ${this.visibles.length} empleado(s). Pégalo en Excel, Word o un correo.`);
    } catch {
      try {
        this.copiarConTextarea(texto);
        this.mostrarAviso(`Copiado: ${this.visibles.length} empleado(s). Pégalo en Excel, Word o un correo.`);
      } catch (err) {
        console.error(err);
        this.alertDialog.alerta('No se pudo copiar. Inténtalo de nuevo.');
      }
    }
  }

  async exportar(formato: 'pdf' | 'excel'): Promise<void> {
    if (this.visibles.length === 0) { this.avisarSinDatos(); return; }
    this.exportando = true;
    try {
      const ahora = new Date();
      const dos = (n: number) => String(n).padStart(2, '0');
      const meta = {
        usuario: this.auth.getUsuario()?.nombre,
        generado: `${dos(ahora.getDate())}/${dos(ahora.getMonth() + 1)}/${ahora.getFullYear()} ${horaAmPm(ahora)}`
      };
      const nombre = `InforumGo - Vacaciones del equipo - ${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
      const reporte = this.armarReporte();
      if (formato === 'pdf') descargarPdf(reporte, meta, nombre);
      else await descargarExcel(reporte, meta, nombre);
    } catch (err) {
      console.error(err);
      this.alertDialog.alerta('No se pudo generar el archivo. Inténtalo de nuevo.');
    } finally {
      this.exportando = false;
    }
  }

  private avisarSinDatos(): void {
    this.alertDialog.alerta({ titulo: 'Sin datos', variante: 'info', mensaje: 'No hay empleados en la lista para exportar o copiar.' });
  }

  private mostrarAviso(texto: string): void {
    this.avisoExportar = texto;
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = setTimeout(() => { this.avisoExportar = ''; }, 4000);
  }

  // Respaldo para navegadores o páginas sin acceso al portapapeles moderno
  private copiarConTextarea(texto: string): void {
    const area = document.createElement('textarea');
    area.value = texto;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw new Error('No se pudo copiar');
  }

  private normalizar(t: string): string {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
