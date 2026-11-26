import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AccionesReversionComponent } from './acciones-reversion.component';
import { AuthService } from '../../core/auth.service';

describe('AccionesReversionComponent (cancelar permisos e incapacidades aprobados)', () => {
  let cancelar: jasmine.Spy;

  async function crear(opciones: { modulo?: 'permisos' | 'incapacidades'; etiqueta?: 'permiso' | 'incapacidad'; estado?: string; permisos?: string[]; usuarioId?: number; creadoPor?: number } = {}) {
    cancelar = jasmine.createSpy('cancelar').and.returnValue(of({ mensaje: 'Permiso cancelado: se conserva en el historial como Cancelada' }));
    await TestBed.configureTestingModule({
      imports: [AccionesReversionComponent],
      providers: [{ provide: AuthService, useValue: { tienePermiso: (c: string) => (opciones.permisos ?? [`${opciones.modulo ?? 'permisos'}.cancelar`]).includes(c), getUsuario: () => ({ id: opciones.usuarioId ?? 9 }) } }]
    }).compileComponents();
    const fixture = TestBed.createComponent(AccionesReversionComponent);
    const comp = fixture.componentInstance;
    comp.modulo = opciones.modulo ?? 'permisos';
    comp.etiqueta = opciones.etiqueta ?? 'permiso';
    comp.estado = opciones.estado ?? 'Aprobado';
    comp.creadoPorUsuarioId = opciones.creadoPor ?? 8;
    comp.nombre = 'Ana';
    comp.fechaInicio = '2026-11-10T00:00:00.000Z';
    comp.fechaFin = '2026-11-12T00:00:00.000Z';
    comp.cancelar = cancelar as any;
    const cancelada = jasmine.createSpy('cancelada');
    comp.cancelada.subscribe(cancelada);
    fixture.detectChanges();
    return { fixture, comp, el: fixture.nativeElement as HTMLElement, cancelada };
  }

  it('permiso aprobado con permiso y no propio: aparece la caja con "Cancelar permiso" y explica que no devuelve días', async () => {
    const { el } = await crear();
    const caja = el.querySelector('.reversion-caja')!;
    expect(caja).not.toBeNull();
    expect(caja.textContent).toContain('Permiso aprobado');
    expect(caja.textContent).toContain('no devuelve días');
    expect(caja.querySelector('button')!.textContent).toContain('Cancelar permiso');
  });

  it('si fue ASIGNADO por quien lo ve (jefe), sí puede cancelarlo aunque lo haya creado él; sin asignación, lo propio no se cancela', async () => {
    const asignado = await crear({ usuarioId: 8, creadoPor: 8 });
    asignado.comp.asignadoPorUsuarioId = 8;
    expect(asignado.comp.esPropia).toBeFalse();
    expect(asignado.comp.visible).toBeTrue();
    TestBed.resetTestingModule();
    const propio = await crear({ usuarioId: 8, creadoPor: 8 });
    expect(propio.comp.esPropia).toBeTrue();
    expect(propio.comp.visible).toBeFalse();
  });

  it('incapacidad: textos en femenino y botón "Cancelar incapacidad"', async () => {
    const { el } = await crear({ modulo: 'incapacidades', etiqueta: 'incapacidad' });
    const caja = el.querySelector('.reversion-caja')!;
    expect(caja.textContent).toContain('Incapacidad aprobada');
    expect(caja.textContent).toContain('la incapacidad ya no se usó');
    expect(caja.textContent).toContain('cancelarla');
    expect(caja.querySelector('button')!.textContent).toContain('Cancelar incapacidad');
  });

  it('aparece aunque la fecha ya haya pasado (equivocación de fecha): no depende de las fechas', async () => {
    const { el, comp } = await crear();
    comp.fechaInicio = '2020-01-01T00:00:00.000Z'; comp.fechaFin = '2020-01-02T00:00:00.000Z';
    expect(comp.visible).toBeTrue();
    expect(el.querySelector('.reversion-caja')).not.toBeNull();
  });

  it('no aparece si no está aprobada, si no tiene el permiso del módulo o si la solicitud es propia', async () => {
    for (const estado of ['Pendiente', 'Rechazado', 'Cancelada']) {
      TestBed.resetTestingModule();
      expect((await crear({ estado })).el.querySelector('.reversion-caja')).toBeNull();
    }
    TestBed.resetTestingModule();
    expect((await crear({ permisos: ['permisos.aprobar'] })).el.querySelector('.reversion-caja')).toBeNull();
    TestBed.resetTestingModule();
    // el permiso de incapacidades no habilita la cancelación de permisos (y viceversa)
    expect((await crear({ modulo: 'permisos', permisos: ['incapacidades.cancelar'] })).el.querySelector('.reversion-caja')).toBeNull();
    TestBed.resetTestingModule();
    expect((await crear({ modulo: 'incapacidades', etiqueta: 'incapacidad', permisos: ['permisos.cancelar'] })).el.querySelector('.reversion-caja')).toBeNull();
    TestBed.resetTestingModule();
    expect((await crear({ usuarioId: 8, creadoPor: 8 })).el.querySelector('.reversion-caja')).toBeNull();     // es suya
  });

  it('el motivo es obligatorio: sin motivo no se envía nada', async () => {
    const { el, comp, fixture } = await crear();
    (el.querySelector('.btn-cancelar-rev') as HTMLButtonElement).click(); fixture.detectChanges();
    expect(el.querySelector('.modal-box')!.textContent).toContain('Permiso de Ana, del 10/11/2026 al 12/11/2026');
    comp.motivo = '   '; comp.confirmar(); fixture.detectChanges();
    expect(el.querySelector('.modal-box .alert-danger')!.textContent).toContain('El motivo es obligatorio');
    expect(cancelar).not.toHaveBeenCalled();
  });

  it('confirmar: envía el motivo sin espacios sobrantes, cierra la ventana, avisa y emite para recargar', async () => {
    const { el, comp, fixture, cancelada } = await crear();
    comp.abrir(); comp.motivo = '  Ya no necesitó el permiso  '; comp.confirmar(); fixture.detectChanges();
    expect(cancelar).toHaveBeenCalledOnceWith('Ya no necesitó el permiso');
    expect(comp.modalAbierto).toBeFalse();
    expect(cancelada).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.alert-success')!.textContent).toContain('Cancelada');
  });

  it('error del servidor: se muestra dentro de la ventana y no se cierra', async () => {
    const { el, comp, fixture, cancelada } = await crear();
    cancelar.and.returnValue(throwError(() => ({ error: { mensaje: 'Solo se pueden cancelar solicitudes que están aprobadas' } })));
    comp.abrir(); comp.motivo = 'x'; comp.confirmar(); fixture.detectChanges();
    expect(el.querySelector('.modal-box .alert-danger')!.textContent).toContain('que están aprobadas');
    expect(comp.modalAbierto).toBeTrue();
    expect(cancelada).not.toHaveBeenCalled();
  });
});
