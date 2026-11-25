import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VacacionesAsignarComponent } from './vacaciones-asignar.component';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';

const iso = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
/** Próximo miércoles al menos `minDias` días adelante, sumando `semanas`. */
function miercoles(minDias: number, semanas = 0): string {
  const f = new Date(); f.setDate(f.getDate() + minDias); while (f.getDay() !== 3) f.setDate(f.getDate() + 1); f.setDate(f.getDate() + 7 * semanas);
  return iso(f);
}
const sumar = (fecha: string, dias: number) => { const [a, m, d] = fecha.split('-').map(Number); return iso(new Date(a, m - 1, d + dias)); };

const EMPLEADOS: any[] = [
  { id: 1, codigo: 'EMP-001', nombre_completo: 'Ana Planilla', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Consultora', tipo_empleado: 'planilla', diasDisponibles: 22 },
  { id: 2, codigo: 'EMP-002', nombre_completo: 'Carla Nueva', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Consultora', tipo_empleado: 'servicio', diasDisponibles: 5 }
];

describe('VacacionesAsignarComponent', () => {
  let asignar: jasmine.Spy;
  let confirmar: jasmine.Spy;
  let navegar: jasmine.Spy;
  let alerta: jasmine.Spy;

  async function crear(opciones: { empleados?: any[]; errorLista?: boolean; confirma?: boolean; feriados?: any[]; errorAsignar?: boolean } = {}) {
    asignar = jasmine.createSpy('asignar').and.returnValue(opciones.errorAsignar ? throwError(() => ({ error: { mensaje: 'Ana ya tiene un(a) Permiso registrado(a)' } })) : of({ id: 9, diasSolicitados: 3, mensaje: 'Vacaciones asignadas a Ana Planilla: 3 día(s), rebajadas de su saldo' }));
    confirmar = jasmine.createSpy('confirmar').and.returnValue(Promise.resolve(opciones.confirma ?? true));
    alerta = jasmine.createSpy('alerta').and.returnValue(Promise.resolve());
    await TestBed.configureTestingModule({
      imports: [VacacionesAsignarComponent],
      providers: [
        provideRouter([]),
        { provide: VacacionesService, useValue: { asignables: () => (opciones.errorLista ? throwError(() => ({ error: { mensaje: 'No tienes permiso para realizar esta acción' } })) : of(opciones.empleados ?? EMPLEADOS)), asignar } },
        { provide: FeriadosService, useValue: { listar: () => of(opciones.feriados ?? []) } },
        { provide: AlertDialogService, useValue: { alerta } },
        { provide: ConfirmDialogService, useValue: { confirmar } }
      ]
    }).compileComponents();
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(VacacionesAsignarComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp, el: fixture.nativeElement as HTMLElement };
  }

  it('carga solo los empleados que el servidor permite y muestra su saldo en cada opción', async () => {
    const { el, comp } = await crear();
    expect(comp.empleados.length).toBe(2);
    const opciones = Array.from(el.querySelectorAll('select option')).map(o => o.textContent!.trim());
    expect(opciones.some(t => t.includes('Ana Planilla') && t.includes('22 días disponibles'))).toBeTrue();
    expect(opciones.some(t => t.includes('Carla Nueva') && t.includes('5 días disponibles'))).toBeTrue();
  });

  it('si el servidor rechaza la lista (sin permiso) se muestra el mensaje', async () => {
    const { el } = await crear({ errorLista: true });
    expect(el.textContent).toContain('No tienes permiso');
  });

  it('sin empleados a cargo: avisa y no permite asignar', async () => {
    const { el } = await crear({ empleados: [] });
    expect(el.textContent).toContain('No tienes empleados a quienes asignarles vacaciones');
    expect((el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('permite fechas desde HOY (sin la antelación de 2 días) pero no pasadas', async () => {
    const { comp } = await crear();
    const f = new Date(); const hoy = iso(f);
    expect(comp.hoy).toBe(hoy);
    // el formulario normal exige 2 días de antelación; aquí la fecha mínima es hoy
    comp.empleadoId = 1; comp.fechaInicio = sumar(hoy, -1); comp.fechaFin = sumar(hoy, -1);
    comp.guardar();
    expect(comp.errorMensaje).toBe('La fecha de inicio no puede ser anterior a hoy');
    expect(asignar).not.toHaveBeenCalled();
  });

  it('calcula los días laborables y cómo quedaría el saldo; si excede el saldo AVISA pero deja asignar (queda en negativo)', async () => {
    const { comp, fixture, el } = await crear();
    const m = miercoles(10);
    comp.empleadoId = 2; comp.fechaInicio = m; comp.fechaFin = sumar(m, 6);            // mié a mar: 5 laborables
    comp.cuandoCambianLasFechas(); fixture.detectChanges();
    expect(comp.diasCalculados).toBe(5);
    expect(comp.excedeSaldo).toBeFalse();
    expect(comp.saldoDespues).toBe(0);                                                  // Carla tiene 5
    expect(comp.diasPendientes).toBe(0);
    expect(el.querySelector('#aviso-saldo')).toBeNull();
    comp.fechaFin = sumar(m, 13); comp.cuandoCambianLasFechas(); fixture.detectChanges();   // 10 laborables
    expect(comp.excedeSaldo).toBeTrue();
    expect(comp.saldoDespues).toBe(-5);
    expect(comp.diasPendientes).toBe(5);
    const aviso = el.querySelector('#aviso-saldo')!.textContent!.replace(/\s+/g, ' ');
    expect(aviso).toContain('tiene 5 días disponibles y se le están asignando 10');
    expect(aviso).toContain('su saldo quedará en -5');
    expect(aviso).toContain('se descontarán al iniciar su siguiente período');
    expect((el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBeFalse();    // ya no se bloquea
    expect(el.querySelector('#saldo-despues')!.textContent).toContain('-5');
  });

  it('asignar de más: la confirmación advierte que el saldo queda en negativo y se descuenta del siguiente período, y se envía', async () => {
    const { comp } = await crear();
    const m = miercoles(10);
    comp.empleadoId = 2; comp.fechaInicio = m; comp.fechaFin = sumar(m, 7);            // mié a mié siguiente: 6 laborables; Carla tiene 5
    comp.cuandoCambianLasFechas();
    expect(comp.diasCalculados).toBe(6);
    await comp.guardar();
    expect(comp.errorMensaje).toBe('');
    const mensaje = confirmar.calls.mostRecent().args[0].mensaje;
    expect(mensaje).toContain('le quedarán -1');
    expect(mensaje).toContain('su saldo quedará en negativo y esos 1 día(s) se descontarán al iniciar su siguiente período de vacaciones');
    expect(asignar).toHaveBeenCalledTimes(1);
  });

  it('si el empleado ya está en negativo, asignar más sigue permitido y avisa el nuevo saldo', async () => {
    const { comp } = await crear({ empleados: [{ ...EMPLEADOS[0], diasDisponibles: -2 }] });
    const m = miercoles(10);
    comp.empleadoId = 1; comp.fechaInicio = m; comp.fechaFin = m; comp.cuandoCambianLasFechas();
    expect(comp.saldoDespues).toBe(-3);
    expect(comp.diasPendientes).toBe(3);
    await comp.guardar();
    expect(asignar).toHaveBeenCalledTimes(1);
  });

  it('medio día: aparece solo con un día laborable; AM y PM son excluyentes y cuentan 0.5', async () => {
    const { comp } = await crear();
    const m = miercoles(10);
    comp.fechaInicio = m; comp.fechaFin = m; comp.cuandoCambianLasFechas();
    expect(comp.puedeMedioDia).toBeTrue();
    comp.alternarMedioDia('AM'); expect(comp.diasCalculados).toBe(0.5);
    comp.alternarMedioDia('PM'); expect(comp.medioDia).toBe('PM');
    comp.alternarMedioDia('PM'); expect(comp.medioDia).toBeNull(); expect(comp.diasCalculados).toBe(1);
    comp.alternarMedioDia('AM'); comp.fechaFin = sumar(m, 7); comp.cuandoCambianLasFechas();   // pasa a rango: se quita
    expect(comp.medioDia).toBeNull();
  });

  it('no deja asignar sin empleado, ni en fin de semana, ni en feriado', async () => {
    const m = miercoles(10);
    const { comp } = await crear({ feriados: [{ fecha: `${m}T00:00:00.000Z`, nombre: 'Feriado X' }] });
    comp.fechaInicio = m; comp.fechaFin = m;
    comp.guardar(); expect(comp.errorMensaje).toBe('Selecciona al empleado');
    comp.empleadoId = 1; comp.guardar();
    expect(comp.errorMensaje).toContain('feriado nacional (Feriado X)');
    const sabado = sumar(m, 3);
    comp.fechaInicio = sabado; comp.fechaFin = sabado; comp.guardar();
    expect(comp.errorMensaje).toContain('sábado ni domingo');
    expect(asignar).not.toHaveBeenCalled();
  });

  it('asigna: pide confirmación, envía los datos (incluido el medio día y el motivo), avisa y vuelve a la lista', async () => {
    const { comp } = await crear();
    const m = miercoles(10);
    comp.empleadoId = 1; comp.fechaInicio = m; comp.fechaFin = m; comp.cuandoCambianLasFechas(); comp.alternarMedioDia('PM'); comp.motivo = '  Cierre de año  ';
    await comp.guardar();
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('0.5 día(s) de vacaciones a Ana Planilla');
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('le quedarán 21.5');
    expect(asignar).toHaveBeenCalledOnceWith({ empleadoId: 1, fechaInicio: m, fechaFin: m, medioDia: 'PM', motivo: 'Cierre de año' });
    expect(alerta).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(['/rrhh/vacaciones']);
  });

  it('si no se confirma, no se asigna nada', async () => {
    const { comp } = await crear({ confirma: false });
    const m = miercoles(10);
    comp.empleadoId = 1; comp.fechaInicio = m; comp.fechaFin = m;
    await comp.guardar();
    expect(asignar).not.toHaveBeenCalled(); expect(navegar).not.toHaveBeenCalled();
  });

  it('error del servidor (por ejemplo, traslape): se muestra y no se sale de la pantalla', async () => {
    const { comp, fixture, el } = await crear({ errorAsignar: true });
    const m = miercoles(10);
    comp.empleadoId = 1; comp.fechaInicio = m; comp.fechaFin = m;
    await comp.guardar(); fixture.detectChanges();
    expect(comp.errorMensaje).toContain('ya tiene un(a) Permiso');
    expect(el.querySelector('.alert-danger')!.textContent).toContain('ya tiene un(a) Permiso');
    expect(navegar).not.toHaveBeenCalled();
  });
});
