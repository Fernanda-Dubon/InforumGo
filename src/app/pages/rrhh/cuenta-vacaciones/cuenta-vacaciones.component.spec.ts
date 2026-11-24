import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CuentaVacacionesComponent } from './cuenta-vacaciones.component';
import { CuentaVacacionesService } from '../../../core/cuenta-vacaciones.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { AjusteVacaciones, EmpleadoCuenta } from '../../../core/models/cuenta-vacaciones.model';

const emp = (id: number, nombre: string, disponibles: number): EmpleadoCuenta => ({
  id, codigo: `EMP-00${id}`, nombre_completo: nombre, departamento_nombre: 'Consultoría', puesto_nombre: 'Configurador',
  tipo_empleado: 'planilla', diasCorrespondientes: 15, diasTomados: 0, diasRebajados: 0, diasDisponibles: disponibles
});

const aj = (id: number, anulado = 0): AjusteVacaciones => ({
  id, lote: 'L', empleado_id: 1, nombre_completo: 'Fernanda', codigo: 'EMP-001', departamento_nombre: 'Consultoría', dias: 3,
  comentario: 'Semana Santa', periodo_inicio: '2026-01-01', creado_en: '2026-04-05T15:00:00.000Z', registrado_por_usuario_id: 1,
  registrado_por_nombre: 'Admin', anulado, anulado_en: anulado ? '2026-04-06T15:00:00.000Z' : null, anulado_por_nombre: anulado ? 'Admin' : null
});

describe('CuentaVacacionesComponent', () => {
  let fixture: ComponentFixture<CuentaVacacionesComponent>;
  let c: CuentaVacacionesComponent;
  let servicio: jasmine.SpyObj<CuentaVacacionesService>;
  let confirmar: jasmine.Spy;
  let alerta: jasmine.Spy;

  beforeEach(async () => {
    servicio = jasmine.createSpyObj('CuentaVacacionesService', ['empleados', 'rebajar', 'historial', 'anular']);
    servicio.empleados.and.returnValue(of([emp(1, 'Fernanda', 15), emp(2, 'Daniel', 12), emp(3, 'Erick', 2), emp(4, 'Yoni', 0)]));
    servicio.historial.and.returnValue(of([aj(10), aj(11, 1)]));
    servicio.rebajar.and.returnValue(of({ lote: 'x', aplicados: 2, mensaje: 'Se rebajaron 3 día(s) de vacaciones a 2 empleado(s).' }));
    servicio.anular.and.returnValue(of({ mensaje: 'ok' }));
    confirmar = jasmine.createSpy('confirmar').and.resolveTo(true);
    alerta = jasmine.createSpy('alerta').and.resolveTo();

    await TestBed.configureTestingModule({
      imports: [CuentaVacacionesComponent],
      providers: [
        { provide: CuentaVacacionesService, useValue: servicio },
        { provide: ConfirmDialogService, useValue: { confirmar } },
        { provide: AlertDialogService, useValue: { alerta, alertaError: alerta } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(CuentaVacacionesComponent);
    c = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const texto = () => (fixture.nativeElement as HTMLElement).textContent || '';

  it('muestra a los empleados con sus días disponibles y el historial', () => {
    expect(c.empleados.length).toBe(4);
    expect(texto()).toContain('Fernanda');
    expect(texto()).toContain('Semana Santa');
    expect(texto()).toContain('Anulada');
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBeGreaterThanOrEqual(6);
  });

  it('"Seleccionar todos" solo marca a quienes les alcanza el saldo', () => {
    c.dias = 3; c.cuandoCambianLosDias();
    c.alternarTodos();
    expect([...c.seleccionados].sort()).toEqual([1, 2]);        // Erick (2 días) y Yoni (0) no alcanzan para 3
    expect(c.todosSeleccionados).toBeTrue();
    expect(c.sinSaldoVisibles).toBe(2);
    c.alternarTodos();                                             // segundo clic: desmarca
    expect(c.seleccionados.size).toBe(0);
  });

  it('sin indicar días, "todos" marca a quienes tienen al menos 1 día', () => {
    c.alternarTodos();
    expect([...c.seleccionados].sort()).toEqual([1, 2, 3]);
  });

  it('no se puede marcar a quien no le alcanza, y al subir los días se desmarca a quien ya no alcanza', () => {
    c.dias = 1; c.cuandoCambianLosDias();
    c.alternar(c.empleados[2]);                                    // Erick, 2 días: alcanza para 1
    expect(c.seleccionados.has(3)).toBeTrue();
    c.dias = 3; c.cuandoCambianLosDias();
    expect(c.seleccionados.has(3)).toBeFalse();                    // ya no alcanza
    c.alternar(c.empleados[3]);                                    // Yoni, 0 días
    expect(c.seleccionados.has(4)).toBeFalse();
  });

  it('muestra con cuántos días quedaría cada empleado seleccionado (15 - 3 = 12)', () => {
    c.dias = 3; c.cuandoCambianLosDias();
    c.alternar(c.empleados[0]);
    expect(c.quedaria(c.empleados[0])).toBe(12);
    expect(c.quedaria(c.empleados[1])).toBeNull();
  });

  it('los días solo son válidos si son 0.5 o más, enteros o con medio día (pasos de 0.5)', () => {
    for (const malo of [0, -1, -0.5, 0.3, 1.25, 2.7, null]) { c.dias = malo as any; expect(c.diasValidos).toBeNull(); }
    for (const bueno of [0.5, 1, 1.5, 3, 10.5]) { c.dias = bueno; expect(c.diasValidos).toBe(bueno); }
  });

  it('se puede rebajar medio día: queda con 14.5 y alcanza si hay al menos 0.5', () => {
    c.dias = 0.5; c.cuandoCambianLosDias();
    c.alternar(c.empleados[0]);
    expect(c.quedaria(c.empleados[0])).toBe(14.5);
    c.empleados[1].diasDisponibles = 0.5;
    expect(c.alcanza(c.empleados[1])).toBeTrue();
    c.empleados[1].diasDisponibles = 0;
    expect(c.alcanza(c.empleados[1])).toBeFalse();
  });

  it('la búsqueda filtra por nombre sin importar tildes ni mayúsculas', () => {
    c.busqueda = 'DANIEL';
    expect(c.visibles.map(e => e.id)).toEqual([2]);
    c.busqueda = 'zzz';
    expect(c.visibles.length).toBe(0);
  });

  it('valida que haya empleados, días y comentario antes de rebajar', async () => {
    await c.rebajar(); expect(c.errorMensaje).toContain('al menos un empleado');
    c.alternar(c.empleados[0]); await c.rebajar(); expect(c.errorMensaje).toContain('días a rebajar');
    c.dias = 3; await c.rebajar(); expect(c.errorMensaje).toContain('comentario');
    expect(servicio.rebajar).not.toHaveBeenCalled();
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('rebaja: pide confirmación, envía los datos, avisa y limpia el formulario', async () => {
    c.dias = 3; c.cuandoCambianLosDias();
    c.comentario = '  Los días se los tomó en Semana Santa  ';
    c.alternarTodos();                                             // Fernanda y Daniel
    await c.rebajar();
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('3 día(s)');
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('2 empleado(s)');
    expect(servicio.rebajar).toHaveBeenCalledWith([1, 2], 3, 'Los días se los tomó en Semana Santa');
    expect(alerta).toHaveBeenCalled();
    expect(c.seleccionados.size).toBe(0);
    expect(c.dias).toBeNull();
    expect(c.comentario).toBe('');
    expect(servicio.empleados).toHaveBeenCalledTimes(2);           // se recargó la lista con los saldos nuevos
    expect(servicio.historial).toHaveBeenCalledTimes(2);           // y el historial
  });

  it('si se cancela la confirmación no se rebaja nada', async () => {
    confirmar.and.resolveTo(false);
    c.dias = 1; c.comentario = 'x'; c.alternar(c.empleados[0]);
    await c.rebajar();
    expect(servicio.rebajar).not.toHaveBeenCalled();
    expect(c.seleccionados.size).toBe(1);
  });

  it('si el servidor rechaza la rebaja, muestra el motivo y conserva lo escrito', async () => {
    servicio.rebajar.and.returnValue(throwError(() => ({ error: { mensaje: 'No se rebajó a nadie. Faltan días.' } })));
    c.dias = 1; c.comentario = 'x'; c.alternar(c.empleados[0]);
    await c.rebajar();
    expect(alerta).toHaveBeenCalledWith('No se rebajó a nadie. Faltan días.');
    expect(c.comentario).toBe('x');
    expect(c.seleccionados.size).toBe(1);
    expect(c.guardando).toBeFalse();
  });

  it('anular: confirma, anula y recarga saldos e historial', async () => {
    await c.anular(aj(10));
    expect(confirmar).toHaveBeenCalled();
    expect(servicio.anular).toHaveBeenCalledWith(10);
    expect(servicio.empleados).toHaveBeenCalledTimes(2);
    expect(servicio.historial).toHaveBeenCalledTimes(2);
  });

  it('el botón de anular solo aparece en las rebajas vigentes', () => {
    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('button[title="Anular rebaja"]');
    expect(botones.length).toBe(1);
  });

  it('el filtro del historial busca por empleado y comentario', () => {
    c.busquedaHistorial = 'semana santa';
    expect(c.historialVisible.length).toBe(2);
    c.busquedaHistorial = 'nadie';
    expect(c.historialVisible.length).toBe(0);
  });
});
