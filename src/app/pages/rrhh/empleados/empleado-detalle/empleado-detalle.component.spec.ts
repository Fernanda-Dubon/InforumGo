import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EmpleadoDetalleComponent } from './empleado-detalle.component';
import { EmpleadosService } from '../../../../core/empleados.service';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { CuentaVacacionesService } from '../../../../core/cuenta-vacaciones.service';
import { DiasCompensatoriosService } from '../../../../core/dias-compensatorios.service';
import { AuthService } from '../../../../core/auth.service';

const EMPLEADO: any = {
  id: 50, codigo: 'EMP-005', nombre_completo: 'Yoni Antonio Moreles', identidad: '0801-1990-12345', pais: 'Honduras', correo: null, telefono: null,
  fecha_nacimiento: null, genero: 'Masculino', estado_civil: 'Soltero', fecha_ingreso: '2024-01-24T06:00:00.000Z', direccion: null, activo: 1,
  creado_en: '2024-01-24T06:00:00.000Z', departamento_id: 1, departamento_nombre: 'Consultoría', puesto_id: 1, puesto_nombre: 'Consultor', tipo_empleado: 'servicio'
};

const SALDO: any = {
  aniversariosCumplidos: 2, diasCorrespondientes: 15, diasTomados: 0, diasRebajados: 6, diasDisponibles: 9,
  fechaProximoAniversario: '2027-01-24', diasQueGanaraProximoAniversario: 15, proyeccionDisponiblesProximoAniversario: 15
};

const REBAJAS: any[] = [
  { id: 2, lote: 'b', empleado_id: 50, nombre_completo: 'Yoni', codigo: 'EMP-005', departamento_nombre: 'Consultoría', dias: 0.5, comentario: 'Medio día de Semana Santa', periodo_inicio: '2026-01-24', creado_en: '2026-11-20T10:00:00.000Z', registrado_por_usuario_id: 9, registrado_por_nombre: 'Admin RRHH', anulado: 0, anulado_en: null, anulado_por_nombre: null },
  { id: 1, lote: 'a', empleado_id: 50, nombre_completo: 'Yoni', codigo: 'EMP-005', departamento_nombre: 'Consultoría', dias: 6, comentario: '23 de marzo; 30 y 31 de marzo', periodo_inicio: '2026-01-24', creado_en: '2026-11-10T10:00:00.000Z', registrado_por_usuario_id: 9, registrado_por_nombre: 'Admin RRHH', anulado: 1, anulado_en: '2026-11-11T10:00:00.000Z', anulado_por_nombre: 'Otra Persona' }
];

const COMPENSATORIOS: any[] = [
  { id: 1, empleado_id: 50, nombre_completo: 'Yoni', departamento_id: 1, departamento_nombre: 'Consultoría', fecha_feriado_trabajado: '2026-10-12T06:00:00.000Z', fecha_uso: null, estado: 'Disponible', nota: 'Soporte en feriado', registrado_por_nombre: 'Admin RRHH', canjeado_por_nombre: null, creado_en: '2026-10-13T10:00:00.000Z' },
  { id: 2, empleado_id: 50, nombre_completo: 'Yoni', departamento_id: 1, departamento_nombre: 'Consultoría', fecha_feriado_trabajado: '2026-09-15T06:00:00.000Z', fecha_uso: '2026-11-02T06:00:00.000Z', estado: 'Usado', nota: null, registrado_por_nombre: 'Admin RRHH', canjeado_por_nombre: 'Jefe Consultoría', creado_en: '2026-09-16T10:00:00.000Z' },
  { id: 3, empleado_id: 50, nombre_completo: 'Yoni', departamento_id: 1, departamento_nombre: 'Consultoría', fecha_feriado_trabajado: '2026-04-02T06:00:00.000Z', fecha_uso: null, estado: 'Disponible', nota: null, registrado_por_nombre: null, canjeado_por_nombre: null, creado_en: '2026-04-03T10:00:00.000Z' }
];

describe('EmpleadoDetalleComponent: rebajas y días compensatorios en la ficha', () => {
  let historial: jasmine.Spy;
  let compensatoriosListar: jasmine.Spy;

  async function crear(permisos: string[], opciones: { errorRebajas?: boolean; errorCompensatorios?: boolean; sinRebajas?: boolean; compensatorios?: any[] } = {}) {
    historial = jasmine.createSpy('historial').and.returnValue(
      opciones.errorRebajas ? throwError(() => ({ error: { mensaje: 'Sin acceso a rebajas' } })) : of(opciones.sinRebajas ? [] : REBAJAS));
    compensatoriosListar = jasmine.createSpy('listarPorEmpleado').and.returnValue(
      opciones.errorCompensatorios ? throwError(() => ({ error: { mensaje: 'Sin acceso a compensatorios' } })) : of(opciones.compensatorios ?? COMPENSATORIOS));
    await TestBed.configureTestingModule({
      imports: [EmpleadoDetalleComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '50' } } } },
        { provide: AuthService, useValue: { tienePermiso: (c: string) => permisos.includes(c) } },
        { provide: EmpleadosService, useValue: { obtener: () => of(EMPLEADO) } },
        { provide: SolicitudesPermisoService, useValue: { listarPorEmpleado: () => of([]) } },
        { provide: IncapacidadesService, useValue: { listarPorEmpleado: () => of([]) } },
        { provide: VacacionesService, useValue: { listarPorEmpleado: () => of([]), saldoDeEmpleado: () => of(SALDO) } },
        { provide: CuentaVacacionesService, useValue: { historial } },
        { provide: DiasCompensatoriosService, useValue: { listarPorEmpleado: compensatoriosListar } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(EmpleadoDetalleComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, comp: fixture.componentInstance };
  }

  it('sin el permiso de Cuenta de Vacaciones: no se piden ni se muestran las rebajas, pero el total rebajado sí aparece en el saldo', async () => {
    const { el } = await crear(['vacaciones.ver']);
    expect(historial).not.toHaveBeenCalled();
    expect(el.querySelector('#rebajas-vacaciones')).toBeNull();
    expect(el.textContent).not.toContain('Medio día de Semana Santa');   // el comentario interno no se ve
    expect(el.textContent).toContain('Rebajados por RRHH');
    expect(el.textContent).toContain('Solicitudes de vacaciones');
  });

  it('con el permiso de Cuenta de Vacaciones: pide solo las rebajas de ese empleado y las muestra en una tabla aparte dentro de Vacaciones', async () => {
    const { el } = await crear(['vacaciones.ver', 'cuenta_vacaciones.gestionar']);
    expect(historial).toHaveBeenCalledOnceWith(50);
    const seccion = el.querySelector('#rebajas-vacaciones')!;
    expect(seccion).not.toBeNull();
    expect(seccion.textContent).toContain('Rebajas de la Cuenta de Vacaciones');
    const filas = Array.from(seccion.querySelectorAll('tbody tr'));
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('−0.5');                        // medio día rebajado
    expect(filas[0].textContent).toContain('Medio día de Semana Santa');
    expect(filas[0].textContent).toContain('Vigente');
    expect(filas[1].textContent).toContain('−6');
    expect(filas[1].textContent).toContain('Anulada');
    expect(filas[1].textContent).toContain('Otra Persona');
    expect(filas[1].classList).toContain('fila-anulada');                  // la anulada se ve atenuada
    expect(filas[0].classList).not.toContain('fila-anulada');
    // está dentro de la tarjeta de Vacaciones
    expect(seccion.closest('.tz-card')!.textContent).toContain('Vacaciones');
  });

  it('las rebajas viven dentro de la tarjeta de Vacaciones: sin vacaciones.ver no se muestran aunque tenga el permiso de la cuenta', async () => {
    const { el } = await crear(['cuenta_vacaciones.gestionar']);
    expect(historial).not.toHaveBeenCalled();
    expect(el.querySelector('#rebajas-vacaciones')).toBeNull();
  });

  it('si no hay rebajas lo dice', async () => {
    const { el } = await crear(['vacaciones.ver', 'cuenta_vacaciones.gestionar'], { sinRebajas: true });
    const seccion = el.querySelector('#rebajas-vacaciones')!;
    expect(seccion.textContent).toContain('no se le ha rebajado ningún día');
    expect(seccion.querySelector('table')).toBeNull();
  });

  it('error al cargar las rebajas: muestra el mensaje del servidor', async () => {
    const { el } = await crear(['vacaciones.ver', 'cuenta_vacaciones.gestionar'], { errorRebajas: true });
    expect(el.querySelector('#rebajas-vacaciones')!.textContent).toContain('Sin acceso a rebajas');
  });

  it('sin el permiso de compensatorios no hay tarjeta ni se piden los datos', async () => {
    const { el } = await crear(['vacaciones.ver']);
    expect(compensatoriosListar).not.toHaveBeenCalled();
    expect(el.querySelector('#compensatorios-ficha')).toBeNull();
  });

  it('con el permiso de compensatorios: tarjeta aparte con el contador de disponibles y todos los registros con su estado', async () => {
    const { el, comp } = await crear(['compensatorios.ver']);
    expect(compensatoriosListar).toHaveBeenCalledOnceWith(50);
    const tarjeta = el.querySelector('#compensatorios-ficha')!;
    expect(tarjeta.textContent).toContain('Días Compensatorios');
    expect(comp.compensatoriosDisponibles).toBe(2);
    expect(tarjeta.textContent).toContain('2 disponibles');
    const filas = Array.from(tarjeta.querySelectorAll('tbody tr'));
    expect(filas.length).toBe(3);                                          // disponibles y canjeados
    expect(filas[0].textContent).toContain('Disponible');
    expect(filas[0].textContent).toContain('Soporte en feriado');
    expect(filas[1].textContent).toContain('Canjeado');
    expect(filas[1].textContent).toContain('canjeado por Jefe Consultoría');
    expect(filas[1].textContent).toContain('02/11/2026');                  // fecha del descanso
    expect(filas[2].textContent).toContain('—');                           // sin nota ni descanso
  });

  it('el contador dice "1 disponible" en singular y la tarjeta avisa si no hay registros', async () => {
    let r = await crear(['compensatorios.ver'], { compensatorios: [COMPENSATORIOS[0], COMPENSATORIOS[1]] });
    expect(r.comp.compensatoriosDisponibles).toBe(1);
    expect(r.el.querySelector('#compensatorios-ficha')!.textContent).toContain('1 disponible');
    expect(r.el.querySelector('#compensatorios-ficha')!.textContent).not.toContain('1 disponibles');

    TestBed.resetTestingModule();
    r = await crear(['compensatorios.ver'], { compensatorios: [] });
    expect(r.comp.compensatoriosDisponibles).toBe(0);
    expect(r.el.querySelector('#compensatorios-ficha')!.textContent).toContain('no tiene días compensatorios registrados');
  });

  it('error al cargar los compensatorios: muestra el mensaje del servidor', async () => {
    const { el } = await crear(['compensatorios.ver'], { errorCompensatorios: true });
    expect(el.querySelector('#compensatorios-ficha')!.textContent).toContain('Sin acceso a compensatorios');
  });
});
