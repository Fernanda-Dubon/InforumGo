import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { AuthService } from '../../core/auth.service';
import { EmpleadosService } from '../../core/empleados.service';
import { DepartamentosService } from '../../core/departamentos.service';
import { PuestosService } from '../../core/puestos.service';
import { UsuariosService } from '../../core/usuarios.service';
import { DashboardComercialService } from '../../core/dashboard-comercial.service';
import { DashboardRrhhExtraService } from '../../core/dashboard-jefe.service';
import { DashboardEmpleadoService } from '../../core/dashboard-empleado.service';
import { Empleado, Departamento, Puesto } from '../../core/models/empleado.model';
import { Usuario } from '../../core/models/usuario.model';
import { DashboardComercial } from '../../core/models/dashboard-comercial.model';
import { DashboardRrhhExtra, AusenteHoy, ProximoRegreso } from '../../core/models/dashboard-jefe.model';
import { DashboardEmpleado, AnuncioResumen, CumpleanosSemana } from '../../core/models/dashboard-empleado.model';
import { AlertDialogService } from '../../core/alert-dialog.service';
import { Celda, Reporte, descargarExcel, descargarPdf } from '../../core/reporte-exportar';
import { horaAmPm } from '../../core/formato-hora';

/** Los cuatro paneles del dashboard; cada uno se descarga por separado. */
export type PanelDashboard = 'mi-espacio' | 'rrhh' | 'jefe' | 'comercial';

interface Kpi {
  label: string;
  value: string;
  icon: string;
  detalle?: string;
  acento?: boolean;
  /** Pantalla de donde sale el dato: al pulsar la tarjeta se navega ahí. */
  ruta?: string;
  /** Permiso que exige esa pantalla (si falta, la tarjeta no es clicable). */
  permiso?: string;
}

/** Un bloque completo de "Ausencias y Solicitudes" ya listo para pintar —
 *  se arma dos veces por separado (uno para dashboard.ver_rrhh, otro para
 *  dashboard.ver_rrhh_jefe), cada uno con los datos de su propio alcance. */
interface BloqueRrhhExtra {
  kpis: Kpi[];
  ausentesHoy: AusenteHoy[];
  proximosRegresos: ProximoRegreso[];
  incapacidadesPorTipo: Segmento[];
  permisosPorMes: PuntoMes[];
  areaLineaPermisos: string;
  areaRellenoPermisos: string;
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

/** Punto del area de clientes contactados por mes (Comercial), o de
 *  permisos por mes (RRHH extra) — misma forma, distinto origen de datos. */
interface PuntoMes {
  mes: string;
  total: number;
  x: number;
  y: number;
}

const COLORES_DONA = ['#1B4E85', '#F59F11', '#2FAE6E', '#E15B5B', '#8A94A6'];

const COLORES_ESTADO_CLIENTE: Record<string, string> = {
  'Nuevo': '#88e271',
  'Contactado': '#2563EB',
  'Interesado': '#2FAE6E',
  'Reunión Agendada': '#1B4E85',
  'Seguimiento Pendiente': '#F59F11',
  'No Interesado': '#b82c2cc2'
};

const COLORES_TIPO_INCAPACIDAD: Record<string, string> = {
  'Enfermedad': '#082A49',
  'Accidente laboral': '#F59F11',
  'Accidente externo': '#E76F51',
  'Maternidad': '#E88BAA'
};

const COLORES_TIPO_AUSENCIA: Record<string, string> = {
  'Permiso': '#2563EB',
  'Incapacidad': '#E15B5B',
  'Vacaciones': '#2FAE6E'
};

const NOMBRES_MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// Lienzo del grafico de area: coordenadas del viewBox del SVG.
const AREA_W = 560;
const AREA_H = 180;
const AREA_PAD = 26;

const DASHBOARD_COMERCIAL_VACIO: DashboardComercial = {
  tarjetas: { empresasContactadas: 0, llamadasRealizadas: 0, reunionesAgendadas: 0, clientesInteresados: 0 },
  graficos: { porMes: [], porEstado: [], porSector: [] }
};

const DASHBOARD_RRHH_EXTRA_VACIO: DashboardRrhhExtra = {
  ausentesHoy: [],
  totalPendientes: 0,
  pendientesPorTipo: { permisos: 0, incapacidades: 0, vacaciones: 0 },
  incapacidadesPorTipo: [],
  proximosRegresos: [],
  permisosPorMes: []
};

const DASHBOARD_EMPLEADO_VACIO: DashboardEmpleado = {
  saldoVacaciones: null,
  totalPendientes: 0,
  ultimosAnuncios: [],
  cumpleanosSemana: [],
  proximoFeriado: null
};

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

  // ---- RRHH (bloques originales, solo Admin/RRHH) ----
  kpis: Kpi[] = [];
  porDepartamento: Barra[] = [];
  porPuesto: Barra[] = [];
  estadoPlantilla: Segmento[] = [];
  generoPlantilla: Segmento[] = [];
  contrataciones: PuntoAnio[] = [];
  ultimasContrataciones: Empleado[] = [];

  areaLinea = '';
  areaRelleno = '';
  areaAlto = AREA_H;
  areaAncho = AREA_W;

  // ---- Ausencias y Solicitudes: exclusivo de dashboard.ver_rrhh_jefe ----
  rrhhJefe: BloqueRrhhExtra | null = null;

  // ---- Mi Espacio (cualquier usuario logueado) ----
  saldoVacaciones: number | null = null;
  misPendientes = 0;
  ultimosAnuncios: AnuncioResumen[] = [];
  cumpleanosSemana: CumpleanosSemana[] = [];
  proximoFeriadoNombre = '';
  proximoFeriadoDias = 0;

  // ---- Comercial ----
  kpisComercial: Kpi[] = [];
  clientesPorMes: PuntoMes[] = [];
  clientesPorEstado: Segmento[] = [];
  clientesPorSector: Barra[] = [];

  areaLineaComercial = '';
  areaRellenoComercial = '';

  /** Los bloques de plantilla (los "viejos") solo se muestran a Admin/RRHH. */
  get puedeVerPlantilla(): boolean {
    return this.auth.tienePermiso('empleados.ver') && this.auth.tienePermiso('dashboard.ver_rrhh');
  }

  get puedeVerUsuarios(): boolean {
    return this.auth.tienePermiso('usuarios.ver');
  }

  /** "Ausencias y Solicitudes" es exclusivo de este permiso — dashboard.ver_rrhh
   *  no lo activa (ese controla, aparte, el bloque de plantilla arriba). */
  get puedeVerRrhhJefe(): boolean {
    return this.auth.tienePermiso('dashboard.ver_rrhh_jefe');
  }

  get puedeVerComercial(): boolean {
    return this.auth.tienePermiso('dashboard.ver_comercial');
  }

  /** ¿Puede entrar a la pantalla de destino? Sin permiso, la tarjeta no se vuelve clicable. */
  puedeIr(permiso?: string): boolean {
    return !permiso || this.auth.tienePermiso(permiso);
  }

  /** Navega a la pantalla de donde sale el dato (los gráficos usan esto al pulsarlos). */
  irA(ruta: string, permiso?: string): void {
    if (this.puedeIr(permiso)) this.router.navigateByUrl(ruta);
  }

  constructor(
    private auth: AuthService,
    private empleadosService: EmpleadosService,
    private departamentosService: DepartamentosService,
    private puestosService: PuestosService,
    private usuariosService: UsuariosService,
    private dashboardComercialService: DashboardComercialService,
    private dashboardRrhhExtraService: DashboardRrhhExtraService,
    private dashboardEmpleadoService: DashboardEmpleadoService,
    private router: Router,
    private alertDialog: AlertDialogService
  ) {}

  ngOnInit(): void {
    this.nombreUsuario = this.auth.getUsuario()?.nombre ?? '';

    // Si un modulo falla (o el rol no tiene permiso) se sigue con lista vacia
    // en vez de dejar el dashboard entero en blanco.
    forkJoin({
      empleados: this.empleadosService.listar().pipe(catchError(() => of([] as Empleado[]))),
      departamentos: this.departamentosService.listar().pipe(catchError(() => of([] as Departamento[]))),
      puestos: this.puestosService.listar().pipe(catchError(() => of([] as Puesto[]))),
      usuarios: this.usuariosService.listar().pipe(catchError(() => of([] as Usuario[]))),
      comercial: this.dashboardComercialService.obtener().pipe(catchError(() => of(DASHBOARD_COMERCIAL_VACIO))),
      rrhhExtra: this.dashboardRrhhExtraService.obtener().pipe(catchError(() => of(DASHBOARD_RRHH_EXTRA_VACIO))),
      miEspacio: this.dashboardEmpleadoService.obtener().pipe(catchError(() => of(DASHBOARD_EMPLEADO_VACIO)))
    }).subscribe({
      next: ({ empleados, departamentos, puestos, usuarios, comercial, rrhhExtra, miEspacio }) => {
        this.construir(empleados, departamentos, puestos, usuarios);
        this.construirMiEspacio(miEspacio);
        if (this.puedeVerComercial) this.construirComercial(comercial);
        if (this.puedeVerRrhhJefe) this.rrhhJefe = this.construirBloqueExtra(rrhhExtra);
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
        detalle: `${empleados.length} en total`,
        ruta: '/rrhh/empleados',
        permiso: 'empleados.ver'
      },
      {
        label: 'Departamentos',
        value: String(departamentos.length),
        icon: 'bi-diagram-3',
        detalle: `${puestos.length} puestos definidos`,
        ruta: '/rrhh/departamentos',
        permiso: 'departamentos.ver'
      },
      {
        label: 'Antigüedad promedio',
        value: this.antiguedadPromedio(activos),
        icon: 'bi-hourglass-split',
        detalle: 'de la plantilla activa',
        ruta: '/rrhh/empleados',
        permiso: 'empleados.ver'
      },
      ...(this.puedeVerUsuarios ? [{
        label: 'Usuarios del sistema',
        value: String(usuarios.length),
        icon: 'bi-person-gear',
        detalle: `${usuarios.filter(u => u.activo === 1).length} con acceso activo`,
        acento: true,
        ruta: '/configuracion/usuarios',
        permiso: 'usuarios.ver'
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
    ], ['#F59F11', '#082A49']);

    this.calcularContrataciones(empleados);

    this.ultimasContrataciones = [...empleados]
      .filter(e => !!e.fecha_ingreso)
      .sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso))
      .slice(0, 5);
  }

  private construirMiEspacio(data: DashboardEmpleado): void {
    this.saldoVacaciones = data.saldoVacaciones;
    this.misPendientes = data.totalPendientes;
    this.ultimosAnuncios = data.ultimosAnuncios;
    this.cumpleanosSemana = data.cumpleanosSemana;
    this.proximoFeriadoNombre = data.proximoFeriado?.nombre ?? '';
    this.proximoFeriadoDias = data.proximoFeriado?.dias_faltan ?? 0;
  }

  private construirComercial(data: DashboardComercial): void {
    const t = data.tarjetas;

    this.kpisComercial = [
      { label: 'Empresas contactadas', value: String(t.empresasContactadas), icon: 'bi-building', ruta: '/comercial/clientes', permiso: 'clientes.ver' },
      { label: 'Llamadas realizadas', value: String(t.llamadasRealizadas), icon: 'bi-telephone', ruta: '/comercial/clientes', permiso: 'clientes.ver' },
      { label: 'Reuniones agendadas', value: String(t.reunionesAgendadas), icon: 'bi-calendar-check', ruta: '/comercial/agenda', permiso: 'seguimientos.ver' },
      { label: 'Clientes interesados', value: String(t.clientesInteresados), icon: 'bi-star', acento: true, ruta: '/comercial/clientes', permiso: 'clientes.ver' }
    ];

    this.clientesPorEstado = this.aSegmentos(
      data.graficos.porEstado.map(e => ({ etiqueta: e.estado, valor: e.total })),
      data.graficos.porEstado.map(e => COLORES_ESTADO_CLIENTE[e.estado] ?? '#8A94A6')
    );

    const maximoSector = Math.max(1, ...data.graficos.porSector.map(s => s.total));
    this.clientesPorSector = data.graficos.porSector
      .map(s => ({ etiqueta: s.sector, valor: s.total, pct: Math.round((s.total / maximoSector) * 100) }))
      .sort((a, b) => b.valor - a.valor);

    this.calcularClientesPorMes(data.graficos.porMes);
  }

  private construirBloqueExtra(data: DashboardRrhhExtra): BloqueRrhhExtra {
    const { linea, relleno } = this.trazarArea(this.calcularSerieMensual(data.permisosPorMes));
    // Si el servidor aún no envía el desglose por tipo, se muestra "—" en vez de un 0 engañoso
    const pendientes = data.pendientesPorTipo;
    const cantidad = (n?: number) => (pendientes ? String(n ?? 0) : '—');

    return {
      kpis: [
        { label: 'Ausentes hoy', value: String(data.ausentesHoy.length), icon: 'bi-person-dash', acento: true, ruta: '/novedades/calendario-ausencias', permiso: 'calendario.ver' },
        { label: 'Permisos pendientes de aprobar', value: cantidad(pendientes?.permisos), icon: 'bi-clipboard-check', ruta: '/rrhh/permisos', permiso: 'permisos.ver' },
        { label: 'Incapacidades pendientes de aprobar', value: cantidad(pendientes?.incapacidades), icon: 'bi-bandaid', ruta: '/rrhh/incapacidades', permiso: 'incapacidades.ver' },
        { label: 'Vacaciones pendientes de aprobar', value: cantidad(pendientes?.vacaciones), icon: 'bi-airplane', ruta: '/rrhh/vacaciones', permiso: 'vacaciones.ver' }
      ],
      ausentesHoy: data.ausentesHoy,
      proximosRegresos: data.proximosRegresos,
      incapacidadesPorTipo: this.aSegmentos(
        data.incapacidadesPorTipo.map(i => ({ etiqueta: i.tipo, valor: i.total })),
        data.incapacidadesPorTipo.map(i => COLORES_TIPO_INCAPACIDAD[i.tipo] ?? '#8A94A6')
      ),
      permisosPorMes: this.calcularSerieMensual(data.permisosPorMes),
      areaLineaPermisos: linea,
      areaRellenoPermisos: relleno
    };
  }

  // ====================== Descarga de cada panel (PDF / Excel) ======================

  /** Descarga el panel indicado con los mismos datos que se ven en pantalla. */
  async descargar(panel: PanelDashboard, formato: 'pdf' | 'excel'): Promise<void> {
    try {
      const reporte = this.armarReporte(panel);
      const meta = { usuario: this.nombreUsuario || undefined, generado: this.fmtFechaHora(new Date()) };
      const nombre = `InforumGo - ${reporte.titulo} - ${this.fmtFechaArchivo(new Date())}`;

      if (formato === 'pdf') descargarPdf(reporte, meta, nombre);
      else await descargarExcel(reporte, meta, nombre);
    } catch (err) {
      console.error(err);
      this.alertDialog.alerta('No se pudo generar el archivo. Inténtalo de nuevo.');
    }
  }

  private armarReporte(panel: PanelDashboard): Reporte {
    switch (panel) {
      case 'mi-espacio':
        return {
          titulo: 'Mi espacio',
          subtitulo: 'Panel Principal',
          bloques: [
            {
              nombre: 'Indicadores',
              columnas: ['Indicador', 'Valor'],
              filas: [
                ['Días de vacaciones disponibles', this.saldoVacaciones ?? '—'],
                ['Mis solicitudes pendientes', this.misPendientes],
                ...(this.proximoFeriadoNombre ? [[`Días para ${this.proximoFeriadoNombre}`, this.proximoFeriadoDias] as Celda[]] : [])
              ]
            },
            {
              nombre: 'Últimos anuncios',
              columnas: ['Título', 'Publicado', 'Contenido'],
              filas: this.ultimosAnuncios.map(a => [a.titulo, this.fmtFecha(a.fecha_publicacion, false), this.resumirTexto(a.contenido)])
            },
            {
              nombre: 'Cumpleaños de la semana',
              columnas: ['Colaborador', 'Fecha'],
              filas: this.cumpleanosSemana.map(c => [c.nombre_completo, this.fmtDiaMes(c.fecha_nacimiento)])
            }
          ]
        };

      case 'rrhh':
        return {
          titulo: 'Recursos Humanos',
          subtitulo: 'Resumen actual de RRHH',
          bloques: [
            this.bloqueKpis(this.kpis),
            { nombre: 'Contrataciones por año', columnas: ['Año', 'Contrataciones'], filas: this.contrataciones.map(p => [p.anio, p.total]) },
            this.bloqueSegmentos('Estado de los empleados', 'Estado', 'Cantidad', this.estadoPlantilla),
            { nombre: 'Colaboradores por departamento', columnas: ['Departamento', 'Colaboradores'], filas: this.porDepartamento.map(b => [b.etiqueta, b.valor]) },
            { nombre: 'Puestos con más personal', columnas: ['Puesto', 'Colaboradores'], filas: this.porPuesto.map(b => [b.etiqueta, b.valor]) },
            {
              nombre: 'Últimas contrataciones',
              columnas: ['Colaborador', 'Puesto', 'Departamento', 'Ingreso'],
              filas: this.ultimasContrataciones.map(e => [e.nombre_completo, e.puesto_nombre, e.departamento_nombre, this.fmtFecha(e.fecha_ingreso, true)])
            },
            this.bloqueSegmentos('Composición por género', 'Género', 'Cantidad', this.generoPlantilla)
          ]
        };

      case 'jefe': {
        const b = this.rrhhJefe;
        return {
          titulo: 'Ausencias y Solicitudes',
          subtitulo: 'Jefes de área',
          bloques: [
            this.bloqueKpis(b?.kpis ?? []),
            { nombre: 'Solicitudes de permiso por mes', columnas: ['Mes', 'Solicitudes'], filas: (b?.permisosPorMes ?? []).map(p => [this.etiquetaMes(p.mes), p.total]) },
            this.bloqueSegmentos('Incapacidades por tipo', 'Tipo', 'Cantidad', b?.incapacidadesPorTipo ?? []),
            {
              nombre: 'Ausentes hoy',
              columnas: ['Colaborador', 'Tipo', 'Hasta'],
              filas: (b?.ausentesHoy ?? []).map(a => [a.nombre_completo, a.tipo, this.fmtFecha(a.hasta, true)])
            },
            {
              nombre: 'Próximos regresos de vacaciones',
              columnas: ['Colaborador', 'Regresa'],
              filas: (b?.proximosRegresos ?? []).map(r => [r.nombre_completo, this.fmtFecha(r.fecha_fin, true)])
            }
          ]
        };
      }

      case 'comercial':
        return {
          titulo: 'Comercial',
          subtitulo: 'Resumen de ventas y clientes',
          bloques: [
            this.bloqueKpis(this.kpisComercial),
            { nombre: 'Clientes contactados por mes', columnas: ['Mes', 'Clientes'], filas: this.clientesPorMes.map(p => [this.etiquetaMes(p.mes), p.total]) },
            this.bloqueSegmentos('Clientes por estado', 'Estado', 'Clientes', this.clientesPorEstado),
            { nombre: 'Clientes por sector', columnas: ['Sector', 'Clientes'], filas: this.clientesPorSector.map(b => [b.etiqueta, b.valor]) }
          ]
        };
    }
  }

  /** Indicadores: el valor numérico se guarda como número; "Detalle" solo si algún indicador lo trae. */
  private bloqueKpis(kpis: Kpi[]) {
    const conDetalle = kpis.some(k => !!k.detalle);
    return {
      nombre: 'Indicadores',
      columnas: conDetalle ? ['Indicador', 'Valor', 'Detalle'] : ['Indicador', 'Valor'],
      filas: kpis.map(k => {
        const valor: Celda = /^\d+$/.test(k.value) ? Number(k.value) : k.value;
        return conDetalle ? [k.label, valor, k.detalle ?? ''] : [k.label, valor];
      })
    };
  }

  /** Datos de una dona: etiqueta, cantidad y porcentaje. */
  private bloqueSegmentos(nombre: string, columnaEtiqueta: string, columnaValor: string, segmentos: Segmento[]) {
    return {
      nombre,
      columnas: [columnaEtiqueta, columnaValor, 'Porcentaje'],
      filas: segmentos.map(s => [s.etiqueta, s.valor, `${s.pct}%`] as Celda[])
    };
  }

  private resumirTexto(texto: string, max = 160): string {
    const limpio = (texto || '').replace(/\s+/g, ' ').trim();
    return limpio.length > max ? limpio.slice(0, max - 1) + '…' : limpio;
  }

  private dos(n: number): string {
    return String(n).padStart(2, '0');
  }

  /** dd/MM/yyyy. `utc` para las fechas "solo día" (se muestran en UTC en las tablas). */
  private fmtFecha(valor: string | null | undefined, utc: boolean): string {
    if (!valor) return '';
    const d = new Date(valor);
    if (isNaN(d.getTime())) return String(valor);
    return utc
      ? `${this.dos(d.getUTCDate())}/${this.dos(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
      : `${this.dos(d.getDate())}/${this.dos(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  private fmtDiaMes(valor: string | null | undefined): string {
    if (!valor) return '';
    const d = new Date(valor);
    return isNaN(d.getTime()) ? '' : `${this.dos(d.getUTCDate())}/${this.dos(d.getUTCMonth() + 1)}`;
  }

  private fmtFechaHora(d: Date): string {
    return `${this.fmtFecha(d.toISOString(), false)} ${horaAmPm(d)}`;
  }

  private fmtFechaArchivo(d: Date): string {
    return `${d.getFullYear()}-${this.dos(d.getMonth() + 1)}-${this.dos(d.getDate())}`;
  }

  colorTipoAusencia(tipo: string): string {
    return COLORES_TIPO_AUSENCIA[tipo] ?? '#8A94A6';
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

    // Solo se muestran los años en que hubo contrataciones (sin rellenar los años intermedios sin datos,
    // que llenaban el eje de números cuando hay ingresos de años muy distantes).
    const serie: { anio: number; total: number }[] = anios.map(anio => ({ anio, total: porAnio.get(anio) ?? 0 }));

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

  /** Genera los últimos 6 meses calendario (rellenando con 0 los que no
   *  tengan datos) y calcula las coordenadas del área — misma técnica que
   *  calcularContrataciones, reutilizada para 2 gráficos distintos. */
  private calcularSerieMensual(datos: { mes: string; total: number }[]): PuntoMes[] {
    const mapa = new Map(datos.map(d => [d.mes, d.total]));

    const serie: { mes: string; total: number }[] = [];
    const cursor = new Date();
    cursor.setDate(1);
    cursor.setMonth(cursor.getMonth() - 5);
    for (let i = 0; i < 6; i++) {
      const clave = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      serie.push({ mes: clave, total: mapa.get(clave) ?? 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    const maximo = Math.max(1, ...serie.map(s => s.total));
    const paso = serie.length > 1 ? (AREA_W - AREA_PAD * 2) / (serie.length - 1) : 0;

    return serie.map((s, i) => ({
      mes: s.mes,
      total: s.total,
      x: AREA_PAD + paso * i,
      y: AREA_H - AREA_PAD - ((s.total / maximo) * (AREA_H - AREA_PAD * 2))
    }));
  }

  private trazarArea(puntos: PuntoMes[]): { linea: string; relleno: string } {
    if (puntos.length === 0) return { linea: '', relleno: '' };

    const trazos = puntos.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    const linea = `M ${trazos.join(' L ')}`;

    const primero = puntos[0];
    const ultimo = puntos[puntos.length - 1];
    const base = AREA_H - AREA_PAD;
    const relleno = `${linea} L ${ultimo.x.toFixed(1)},${base} L ${primero.x.toFixed(1)},${base} Z`;

    return { linea, relleno };
  }

  private calcularClientesPorMes(datos: { mes: string; total: number }[]): void {
    this.clientesPorMes = this.calcularSerieMensual(datos);
    const { linea, relleno } = this.trazarArea(this.clientesPorMes);
    this.areaLineaComercial = linea;
    this.areaRellenoComercial = relleno;
  }

  etiquetaMes(mesISO: string): string {
    const [anio, mes] = mesISO.split('-');
    return `${NOMBRES_MES[Number(mes) - 1]} ${anio.slice(2)}`;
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