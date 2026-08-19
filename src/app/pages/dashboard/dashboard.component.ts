import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { AuthService } from '../../core/auth.service';
import { EmpleadosService } from '../../core/empleados.service';
import { DepartamentosService } from '../../core/departamentos.service';
import { PuestosService } from '../../core/puestos.service';
import { UsuariosService } from '../../core/usuarios.service';
import { Empleado, Departamento, Puesto } from '../../core/models/empleado.model';
import { Usuario } from '../../core/models/usuario.model';

interface Kpi {
  label: string;
  value: string;
  icon: string;
  detalle?: string;
  acento?: boolean;
}

/** Barra de un grafico horizontal: `pct` es el ancho relativo (0-100). */
interface Barra {
  etiqueta: string;
  valor: number;
  pct: number;
}

/** Segmento de la dona: se dibuja con stroke-dasharray sobre un circulo. */
interface Segmento {
  etiqueta: string;
  valor: number;
  pct: number;
  color: string;
  dash: string;
  offset: number;
}

/** Punto del area de contrataciones por anio. */
interface PuntoAnio {
  anio: number;
  total: number;
  x: number;
  y: number;
}

const COLORES_DONA = ['#1B4E85', '#F5B92E', '#2FAE6E', '#E15B5B', '#8A94A6'];

// Lienzo del grafico de area: coordenadas del viewBox del SVG.
const AREA_W = 560;
const AREA_H = 180;
const AREA_PAD = 26;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  cargando = true;
  error = '';

  nombreUsuario = '';

  kpis: Kpi[] = [];
  porDepartamento: Barra[] = [];
  porPuesto: Barra[] = [];
  estadoPlantilla: Segmento[] = [];
  generoPlantilla: Segmento[] = [];
  contrataciones: PuntoAnio[] = [];
  ultimasContrataciones: Empleado[] = [];

  // Trazos precalculados del grafico de area.
  areaLinea = '';
  areaRelleno = '';
  areaAlto = AREA_H;
  areaAncho = AREA_W;

  /** Los bloques de plantilla solo se muestran a quien puede ver empleados. */
  get puedeVerPlantilla(): boolean {
    return this.auth.tienePermiso('empleados.ver');
  }

  get puedeVerUsuarios(): boolean {
    return this.auth.tienePermiso('usuarios.ver');
  }

  constructor(
    private auth: AuthService,
    private empleadosService: EmpleadosService,
    private departamentosService: DepartamentosService,
    private puestosService: PuestosService,
    private usuariosService: UsuariosService
  ) {}

  ngOnInit(): void {
    this.nombreUsuario = this.auth.getUsuario()?.nombre ?? '';

    // Si un modulo falla (o el rol no tiene permiso) se sigue con lista vacia
    // en vez de dejar el dashboard entero en blanco.
    forkJoin({
      empleados: this.empleadosService.listar().pipe(catchError(() => of([] as Empleado[]))),
      departamentos: this.departamentosService.listar().pipe(catchError(() => of([] as Departamento[]))),
      puestos: this.puestosService.listar().pipe(catchError(() => of([] as Puesto[]))),
      usuarios: this.usuariosService.listar().pipe(catchError(() => of([] as Usuario[])))
    }).subscribe({
      next: ({ empleados, departamentos, puestos, usuarios }) => {
        this.construir(empleados, departamentos, puestos, usuarios);
        this.cargando = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar los indicadores del sistema.';
        this.cargando = false;
      }
    });
  }

  private construir(empleados: Empleado[], departamentos: Departamento[], puestos: Puesto[], usuarios: Usuario[]): void {
    const activos = empleados.filter(e => e.activo === 1);
    const inactivos = empleados.filter(e => e.activo !== 1);

    this.kpis = [
      {
        label: 'Colaboradores activos',
        value: String(activos.length),
        icon: 'bi-people',
        detalle: `${empleados.length} en total`
      },
      {
        label: 'Departamentos',
        value: String(departamentos.length),
        icon: 'bi-diagram-3',
        detalle: `${puestos.length} puestos definidos`
      },
      {
        label: 'Antigüedad promedio',
        value: this.antiguedadPromedio(activos),
        icon: 'bi-hourglass-split',
        detalle: 'de la plantilla activa'
      },
      ...(this.puedeVerUsuarios ? [{
        label: 'Usuarios del sistema',
        value: String(usuarios.length),
        icon: 'bi-person-gear',
        detalle: `${usuarios.filter(u => u.activo === 1).length} con acceso activo`,
        acento: true
      }] : [])
    ];

    this.porDepartamento = this.agrupar(activos, e => e.departamento_nombre);
    this.porPuesto = this.agrupar(activos, e => e.puesto_nombre).slice(0, 6);

    this.estadoPlantilla = this.aSegmentos([
      { etiqueta: 'Activos', valor: activos.length },
      { etiqueta: 'Inactivos', valor: inactivos.length }
    ], ['#2FAE6E', '#E15B5B']);

    this.generoPlantilla = this.aSegmentos([
      { etiqueta: 'Femenino', valor: activos.filter(e => e.genero === 'Femenino').length },
      { etiqueta: 'Masculino', valor: activos.filter(e => e.genero === 'Masculino').length }
    ], ['#F5B92E', '#1B4E85']);

    this.calcularContrataciones(empleados);

    this.ultimasContrataciones = [...empleados]
      .filter(e => !!e.fecha_ingreso)
      .sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso))
      .slice(0, 5);
  }

  /** Cuenta cuantos empleados hay por clave y los ordena de mayor a menor. */
  private agrupar(empleados: Empleado[], clave: (e: Empleado) => string): Barra[] {
    const conteo = new Map<string, number>();
    for (const e of empleados) {
      const k = clave(e) || 'Sin asignar';
      conteo.set(k, (conteo.get(k) ?? 0) + 1);
    }

    const maximo = Math.max(1, ...conteo.values());
    return [...conteo.entries()]
      .map(([etiqueta, valor]) => ({ etiqueta, valor, pct: Math.round((valor / maximo) * 100) }))
      .sort((a, b) => b.valor - a.valor);
  }

  /**
   * Convierte valores en segmentos de dona. El circulo del SVG tiene
   * circunferencia 100, asi que dash y offset se expresan en porcentaje.
   */
  private aSegmentos(datos: { etiqueta: string; valor: number }[], colores: string[]): Segmento[] {
    const total = datos.reduce((s, d) => s + d.valor, 0);
    if (total === 0) return [];

    let acumulado = 0;
    return datos.map((d, i) => {
      const pct = (d.valor / total) * 100;
      const seg: Segmento = {
        etiqueta: d.etiqueta,
        valor: d.valor,
        pct: Math.round(pct),
        color: colores[i] ?? COLORES_DONA[i % COLORES_DONA.length],
        dash: `${pct} ${100 - pct}`,
        offset: 25 - acumulado // 25 arranca el trazo arriba en vez de a la derecha
      };
      acumulado += pct;
      return seg;
    });
  }

  private calcularContrataciones(empleados: Empleado[]): void {
    const porAnio = new Map<number, number>();
    for (const e of empleados) {
      if (!e.fecha_ingreso) continue;
      const anio = Number(e.fecha_ingreso.slice(0, 4));
      if (!anio) continue;
      porAnio.set(anio, (porAnio.get(anio) ?? 0) + 1);
    }

    const anios = [...porAnio.keys()].sort((a, b) => a - b);
    if (anios.length === 0) {
      this.contrataciones = [];
      this.areaLinea = '';
      this.areaRelleno = '';
      return;
    }

    // Se rellenan los anios sin contrataciones para que la linea no dé saltos.
    const serie: { anio: number; total: number }[] = [];
    for (let a = anios[0]; a <= anios[anios.length - 1]; a++) {
      serie.push({ anio: a, total: porAnio.get(a) ?? 0 });
    }

    const maximo = Math.max(1, ...serie.map(s => s.total));
    const paso = serie.length > 1 ? (AREA_W - AREA_PAD * 2) / (serie.length - 1) : 0;

    this.contrataciones = serie.map((s, i) => ({
      anio: s.anio,
      total: s.total,
      x: AREA_PAD + paso * i,
      y: AREA_H - AREA_PAD - ((s.total / maximo) * (AREA_H - AREA_PAD * 2))
    }));

    const puntos = this.contrataciones.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    this.areaLinea = `M ${puntos.join(' L ')}`;

    const primero = this.contrataciones[0];
    const ultimo = this.contrataciones[this.contrataciones.length - 1];
    const base = AREA_H - AREA_PAD;
    this.areaRelleno = `${this.areaLinea} L ${ultimo.x.toFixed(1)},${base} L ${primero.x.toFixed(1)},${base} Z`;
  }

  private antiguedadPromedio(empleados: Empleado[]): string {
    const conFecha = empleados.filter(e => !!e.fecha_ingreso);
    if (conFecha.length === 0) return '—';

    const hoy = Date.now();
    const totalAnios = conFecha.reduce((suma, e) => {
      const ingreso = new Date(e.fecha_ingreso).getTime();
      return suma + (hoy - ingreso) / (1000 * 60 * 60 * 24 * 365.25);
    }, 0);

    return `${(totalAnios / conFecha.length).toFixed(1)} años`;
  }
}
