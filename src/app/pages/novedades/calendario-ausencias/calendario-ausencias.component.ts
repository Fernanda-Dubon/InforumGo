import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarioAusenciasService } from '../../../core/calendario-ausencias.service';
import { FeriadosService } from '../../../core/feriados.service';
import { AuthService } from '../../../core/auth.service';
import { AusenciaCalendario, EmpleadoDisponible, DepartamentoVisible } from '../../../core/models/calendario-ausencia.model';

interface DiaCalendario {
  numero: number | null;
  fechaISO: string | null;
  ausencias: { nombre: string; tipo: string }[];
  feriado: string | null;
  cumpleanos: string[];
}

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

@Component({
  selector: 'app-calendario-ausencias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './calendario-ausencias.component.html',
  styleUrl: './calendario-ausencias.component.scss'
})
export class CalendarioAusenciasComponent implements OnInit {
  diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  leyenda = [
    { tipo: 'Vacaciones', clase: 'warning' },
    { tipo: 'Permiso', clase: 'info' },
    { tipo: 'Incapacidad', clase: 'danger' },
    { tipo: 'Sin Justificación', clase: 'neutral' },
  ];

  fechaVista = new Date(); // controla qué mes se muestra
  semanas: DiaCalendario[][] = [];
  cargando = true;

  departamentos: DepartamentoVisible[] = [];
  departamentoSeleccionado: number | null = null;

  // Modal de registrar ausencia
  modalAbierto = false;
  empleados: EmpleadoDisponible[] = [];
  empleadoIdSeleccionado: number | null = null;
  fechaInicio = '';
  fechaFin = '';
  nota = '';
  guardando = false;
  errorModal = '';

  constructor(
    private calendarioService: CalendarioAusenciasService,
    private feriadosService: FeriadosService,
    private auth: AuthService
  ) {}

  get mesActual(): string {
    return `${MESES[this.fechaVista.getMonth()]} ${this.fechaVista.getFullYear()}`;
  }

  get puedeRegistrar(): boolean {
    return this.auth.tienePermiso('calendario.registrar');
  }

  ngOnInit(): void {
    this.calendarioService.departamentosVisibles().subscribe({
      next: (data) => { this.departamentos = data; },
      error: () => {}
    });
    this.cargarMes();
  }

  mesAnterior(): void {
    this.fechaVista = new Date(this.fechaVista.getFullYear(), this.fechaVista.getMonth() - 1, 1);
    this.cargarMes();
  }

  mesSiguiente(): void {
    this.fechaVista = new Date(this.fechaVista.getFullYear(), this.fechaVista.getMonth() + 1, 1);
    this.cargarMes();
  }

  onCambiarDepartamento(): void {
    this.cargarMes();
  }

  private aISO(d: Date): string {
    return d.toISOString().substring(0, 10);
  }

  cargarMes(): void {
    this.cargando = true;
    const year = this.fechaVista.getFullYear();
    const month = this.fechaVista.getMonth();

    const primerDia = new Date(year, month, 1);
    const ultimoDia = new Date(year, month + 1, 0);

    this.semanas = this.generarCuadricula(year, month);

    this.calendarioService.listarEnRango(this.aISO(primerDia), this.aISO(ultimoDia), this.departamentoSeleccionado)
      .subscribe({
        next: (ausencias) => {
          this.aplicarAusencias(ausencias);
          this.cargando = false;
        },
        error: () => { this.cargando = false; }
      });

    this.feriadosService.listar().subscribe({
      next: (feriados) => this.aplicarFeriados(feriados, this.aISO(primerDia), this.aISO(ultimoDia)),
      error: () => {}
    });

    this.calendarioService.cumpleanos(this.aISO(primerDia), this.departamentoSeleccionado).subscribe({
      next: (empleados) => this.aplicarCumpleanos(empleados),
      error: () => {}
    });
  }

  private generarCuadricula(year: number, month: number): DiaCalendario[][] {
    const primerDia = new Date(year, month, 1);
    const ultimoDia = new Date(year, month + 1, 0);
    const diasEnMes = ultimoDia.getDate();
    const primerDiaSemana = (primerDia.getDay() + 6) % 7; // 0 = lunes

    const celdas: DiaCalendario[] = [];
    for (let i = 0; i < primerDiaSemana; i++) {
      celdas.push({ numero: null, fechaISO: null, ausencias: [], feriado: null, cumpleanos: [] });
    }
    for (let d = 1; d <= diasEnMes; d++) {
      const fecha = new Date(year, month, d);
      celdas.push({ numero: d, fechaISO: this.aISO(fecha), ausencias: [], feriado: null, cumpleanos: [] });
    }
    while (celdas.length % 7 !== 0) {
      celdas.push({ numero: null, fechaISO: null, ausencias: [], feriado: null, cumpleanos: [] });
    }

    const semanas: DiaCalendario[][] = [];
    for (let i = 0; i < celdas.length; i += 7) {
      semanas.push(celdas.slice(i, i + 7));
    }
    return semanas;
  }

  private nombreCorto(nombreCompleto: string): string {
    const partes = nombreCompleto.trim().split(' ');
    if (partes.length === 1) return partes[0];
    return `${partes[0]} ${partes[1].charAt(0)}.`;
  }

  private aplicarAusencias(ausencias: AusenciaCalendario[]): void {
    for (const semana of this.semanas) {
      for (const dia of semana) {
        if (!dia.fechaISO) continue;
        dia.ausencias = ausencias
          .filter(a => dia.fechaISO! >= a.fecha_inicio.substring(0, 10) && dia.fechaISO! <= a.fecha_fin.substring(0, 10))
          .map(a => ({ nombre: this.nombreCorto(a.nombre_completo), tipo: a.tipo }));
      }
    }
  }

  private aplicarFeriados(feriados: { fecha: string; nombre: string }[], desde: string, hasta: string): void {
    const enRango = feriados.filter(f => {
      const fechaISO = f.fecha.substring(0, 10);
      return fechaISO >= desde && fechaISO <= hasta;
    });

    for (const semana of this.semanas) {
      for (const dia of semana) {
        if (!dia.fechaISO) continue;
        const feriado = enRango.find(f => f.fecha.substring(0, 10) === dia.fechaISO);
        dia.feriado = feriado ? feriado.nombre : null;
      }
    }
  }

  // El backend ya filtró por mes de nacimiento; aquí solo se ubica cada
  // empleado en el día exacto del mes visible que le corresponde.
  private aplicarCumpleanos(empleados: { nombre_completo: string; fecha_nacimiento: string }[]): void {
    for (const semana of this.semanas) {
      for (const dia of semana) {
        if (!dia.numero) continue;
        dia.cumpleanos = empleados
          .filter(e => new Date(e.fecha_nacimiento).getUTCDate() === dia.numero)
          .map(e => this.nombreCorto(e.nombre_completo));
      }
    }
  }

  claseTipo(tipo: string): string {
    if (tipo === 'Vacaciones') return 'warning';
    if (tipo === 'Permiso') return 'info';
    if (tipo === 'Incapacidad') return 'danger';
    return 'neutral'; // Sin Justificación
  }

  // ---- Modal de registrar ausencia ----

  abrirModal(): void {
    this.errorModal = '';
    this.empleadoIdSeleccionado = null;
    this.fechaInicio = '';
    this.fechaFin = '';
    this.nota = '';
    this.modalAbierto = true;

    if (this.empleados.length === 0) {
      this.calendarioService.empleadosDisponibles().subscribe({
        next: (data) => { this.empleados = data; },
        error: () => {}
      });
    }
  }

  cerrarModal(): void {
    this.modalAbierto = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalAbierto) this.cerrarModal();
  }

  guardarAusencia(): void {
    this.errorModal = '';

    if (!this.empleadoIdSeleccionado || !this.fechaInicio || !this.fechaFin) {
      this.errorModal = 'Empleado y fechas son obligatorios';
      return;
    }
    if (this.fechaFin < this.fechaInicio) {
      this.errorModal = 'La fecha fin no puede ser anterior a la fecha inicio';
      return;
    }

    this.guardando = true;
    this.calendarioService.registrarAusencia({
      empleadoId: this.empleadoIdSeleccionado,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      nota: this.nota.trim() || undefined
    }).subscribe({
      next: () => {
        this.guardando = false;
        this.modalAbierto = false;
        this.cargarMes();
      },
      error: (err) => {
        this.guardando = false;
        this.errorModal = err?.error?.mensaje || 'No se pudo registrar la ausencia';
      }
    });
  }
}