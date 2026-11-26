import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PermisoAsignarComponent } from './permiso-asignar.component';
import { SolicitudesPermisoService } from '../../../../core/solicitudes-permiso.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';

const iso = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
/** Próximo miércoles al menos `minDias` días adelante. */
function miercoles(minDias: number): string {
  const f = new Date(); f.setDate(f.getDate() + minDias); while (f.getDay() !== 3) f.setDate(f.getDate() + 1);
  return iso(f);
}
const EMPLEADOS: any[] = [
  { id: 1, codigo: 'EMP-001', nombre_completo: 'Ana Planilla', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Consultora' },
  { id: 2, codigo: 'EMP-002', nombre_completo: 'Carla Nueva', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Analista' }
];

describe('PermisoAsignarComponent', () => {
  let asignar: jasmine.Spy;
  let confirmar: jasmine.Spy;
  let navegar: jasmine.Spy;
  let alerta: jasmine.Spy;

  async function crear(opciones: { empleados?: any[]; errorLista?: boolean; confirma?: boolean; errorAsignar?: boolean; feriados?: any[] } = {}) {
    asignar = jasmine.createSpy('asignar').and.returnValue(opciones.errorAsignar
      ? throwError(() => ({ error: { mensaje: 'Ana Planilla ya tiene un(a) Vacaciones registrado(a)' } }))
      : of({ id: 9, mensaje: 'Permiso asignado a Ana Planilla: queda aprobado y registrado' }));
    confirmar = jasmine.createSpy('confirmar').and.returnValue(Promise.resolve(opciones.confirma ?? true));
    alerta = jasmine.createSpy('alerta').and.returnValue(Promise.resolve());
    await TestBed.configureTestingModule({
      imports: [PermisoAsignarComponent],
      providers: [
        provideRouter([]),
        { provide: SolicitudesPermisoService, useValue: { asignables: () => (opciones.errorLista ? throwError(() => ({ error: { mensaje: 'No tienes permiso para realizar esta acción' } })) : of(opciones.empleados ?? EMPLEADOS)), asignar } },
        { provide: FeriadosService, useValue: { listar: () => of(opciones.feriados ?? []) } },
        { provide: AlertDialogService, useValue: { alerta } },
        { provide: ConfirmDialogService, useValue: { confirmar } }
      ]
    }).compileComponents();
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(PermisoAsignarComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }
  function llenar(comp: PermisoAsignarComponent, extra: Partial<PermisoAsignarComponent> = {}) {
    const m = miercoles(10);
    Object.assign(comp, { empleadoId: 1, fechaInicio: m, fechaFin: m, horaInicio: '08:00', horaFin: '12:00', motivo: 'Familiar o Personal', comentario: '  Trámite  ', ...extra });
  }

  it('carga los empleados que el servidor permite y avisa que no afecta el saldo de vacaciones', async () => {
    const { el, comp } = await crear();
    expect(comp.empleados.length).toBe(2);
    expect(Array.from(el.querySelectorAll('select option')).map(o => o.textContent!.trim()).some(t => t.includes('Ana Planilla'))).toBeTrue();
    expect(el.textContent).toContain('no cuentan en los días de vacaciones');
  });

  it('si el servidor rechaza la lista (sin permiso) se muestra el mensaje; sin empleados, avisa y no deja asignar', async () => {
    const a = await crear({ errorLista: true });
    expect(a.el.textContent).toContain('No tienes permiso');
    TestBed.resetTestingModule();
    const b = await crear({ empleados: [] });
    expect(b.el.textContent).toContain('No tienes empleados a quienes asignarles permisos');
    expect((b.el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('valida: empleado, datos obligatorios, "Otro" con texto, fechas desde hoy, sin fin de semana ni feriado, horario laboral', async () => {
    const m = miercoles(10);
    const { comp } = await crear({ feriados: [{ fecha: `${m}T00:00:00.000Z`, nombre: 'Feriado X' }] });
    await comp.guardar(); expect(comp.errorMensaje).toBe('Selecciona al empleado');
    comp.empleadoId = 1; await comp.guardar(); expect(comp.errorMensaje).toContain('obligatorios');
    llenar(comp, { motivo: 'Otro', motivoOtro: '', fechaInicio: miercoles(18), fechaFin: miercoles(18) });
    await comp.guardar(); expect(comp.errorMensaje).toBe('Especifica el motivo del permiso');
    llenar(comp, { fechaInicio: '2020-01-01', fechaFin: '2020-01-01' });
    await comp.guardar(); expect(comp.errorMensaje).toBe('La fecha de inicio no puede ser anterior a hoy');
    llenar(comp, { fechaInicio: miercoles(18) });
    const finde = new Date(); finde.setDate(finde.getDate() + 20); while (finde.getDay() !== 6) finde.setDate(finde.getDate() + 1);
    llenar(comp, { fechaInicio: iso(finde), fechaFin: iso(finde) });
    await comp.guardar(); expect(comp.errorMensaje).toContain('sábado ni domingo');
    llenar(comp);
    await comp.guardar(); expect(comp.errorMensaje).toContain('feriado nacional (Feriado X)');
    llenar(comp, { fechaInicio: miercoles(18), fechaFin: miercoles(18), horaInicio: '05:00', horaFin: '09:00' });
    await comp.guardar(); expect(comp.errorMensaje).toContain('horario laboral');
    llenar(comp, { fechaInicio: miercoles(18), fechaFin: miercoles(18), horaInicio: '10:00', horaFin: '09:00' });
    await comp.guardar(); expect(comp.errorMensaje).toContain('posterior');
    expect(asignar).not.toHaveBeenCalled();
  });

  it('asigna: pide confirmación (con la nota de que no afecta vacaciones), envía los datos, avisa y vuelve a la lista', async () => {
    const { comp } = await crear();
    llenar(comp);
    await comp.guardar();
    expect(confirmar).toHaveBeenCalledTimes(1);
    const mensaje = confirmar.calls.mostRecent().args[0].mensaje;
    expect(mensaje).toContain('Ana Planilla'); expect(mensaje).toContain('No afecta su saldo de vacaciones');
    expect(asignar).toHaveBeenCalledOnceWith({
      empleadoId: 1, fechaInicio: comp.fechaInicio, fechaFin: comp.fechaFin, horaInicio: '08:00', horaFin: '12:00',
      motivo: 'Familiar o Personal', motivoOtro: undefined, comentario: 'Trámite'
    });
    expect(alerta).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(['/rrhh/permisos']);
  });

  it('con "Otro" envía el texto; si no se confirma, no se asigna; si el servidor rechaza, se muestra el motivo', async () => {
    const a = await crear();
    llenar(a.comp, { motivo: 'Otro', motivoOtro: ' Mudanza ' });
    await a.comp.guardar();
    expect(asignar.calls.mostRecent().args[0].motivoOtro).toBe('Mudanza');
    TestBed.resetTestingModule();
    const b = await crear({ confirma: false });
    llenar(b.comp);
    await b.comp.guardar();
    expect(asignar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const c = await crear({ errorAsignar: true });
    llenar(c.comp);
    await c.comp.guardar();
    expect(c.comp.errorMensaje).toContain('ya tiene un(a) Vacaciones');
    expect(navegar).not.toHaveBeenCalled();
  });
});
