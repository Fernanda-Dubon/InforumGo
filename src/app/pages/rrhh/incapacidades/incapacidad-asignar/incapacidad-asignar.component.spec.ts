import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { IncapacidadAsignarComponent } from './incapacidad-asignar.component';
import { IncapacidadesService } from '../../../../core/incapacidades.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';

const iso = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
function miercoles(minDias: number): string {
  const f = new Date(); f.setDate(f.getDate() + minDias); while (f.getDay() !== 3) f.setDate(f.getDate() + 1);
  return iso(f);
}
const EMPLEADOS: any[] = [
  { id: 1, codigo: 'EMP-001', nombre_completo: 'Ana Planilla', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Consultora' }
];

describe('IncapacidadAsignarComponent', () => {
  let asignar: jasmine.Spy;
  let confirmar: jasmine.Spy;
  let navegar: jasmine.Spy;

  async function crear(opciones: { empleados?: any[]; errorLista?: boolean; confirma?: boolean; errorAsignar?: boolean } = {}) {
    asignar = jasmine.createSpy('asignar').and.returnValue(opciones.errorAsignar
      ? throwError(() => ({ error: { mensaje: 'Ana Planilla ya tiene una incapacidad registrada con este número' } }))
      : of({ id: 9, mensaje: 'Incapacidad asignada a Ana Planilla: queda aprobada y registrada' }));
    confirmar = jasmine.createSpy('confirmar').and.returnValue(Promise.resolve(opciones.confirma ?? true));
    await TestBed.configureTestingModule({
      imports: [IncapacidadAsignarComponent],
      providers: [
        provideRouter([]),
        { provide: IncapacidadesService, useValue: { asignables: () => (opciones.errorLista ? throwError(() => ({ error: { mensaje: 'No tienes permiso para realizar esta acción' } })) : of(opciones.empleados ?? EMPLEADOS)), asignar } },
        { provide: FeriadosService, useValue: { listar: () => of([]) } },
        { provide: AlertDialogService, useValue: { alerta: () => Promise.resolve() } },
        { provide: ConfirmDialogService, useValue: { confirmar } }
      ]
    }).compileComponents();
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(IncapacidadAsignarComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }
  function llenar(comp: IncapacidadAsignarComponent, extra: Partial<IncapacidadAsignarComponent> = {}) {
    const m = miercoles(10);
    Object.assign(comp, { empleadoId: 1, tipoIncapacidad: 'Enfermedad', numeroIncapacidad: ' INC-1 ', fechaInicio: m, fechaFin: m, diagnostico: ' Gripe ', ...extra });
  }

  it('carga los empleados, avisa que no afecta vacaciones y que la evidencia es opcional', async () => {
    const { el, comp } = await crear();
    expect(comp.empleados.length).toBe(1);
    expect(el.textContent).toContain('no cuentan en los días de vacaciones');
    expect(el.textContent).toContain('La evidencia es opcional');
    expect(el.querySelector('#asignar-inc-evidencia')).not.toBeNull();
  });

  it('errores de carga y lista vacía', async () => {
    const a = await crear({ errorLista: true });
    expect(a.el.textContent).toContain('No tienes permiso');
    TestBed.resetTestingModule();
    const b = await crear({ empleados: [] });
    expect(b.el.textContent).toContain('No tienes empleados a quienes asignarles incapacidades');
    expect((b.el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('valida: empleado, tipo/fechas/diagnóstico obligatorios, "Otro" con texto, desde hoy, sin fin de semana', async () => {
    const { comp } = await crear();
    await comp.guardar(); expect(comp.errorMensaje).toBe('Selecciona al empleado');
    comp.empleadoId = 1; await comp.guardar(); expect(comp.errorMensaje).toContain('obligatorios');
    llenar(comp, { tipoIncapacidad: 'Otro', tipoOtro: '' });
    await comp.guardar(); expect(comp.errorMensaje).toBe('Especifica el tipo de incapacidad');
    llenar(comp, { fechaInicio: '2020-01-01', fechaFin: '2020-01-01' });
    await comp.guardar(); expect(comp.errorMensaje).toBe('La fecha de inicio no puede ser anterior a hoy');
    const finde = new Date(); finde.setDate(finde.getDate() + 20); while (finde.getDay() !== 6) finde.setDate(finde.getDate() + 1);
    llenar(comp, { fechaInicio: iso(finde), fechaFin: iso(finde) });
    await comp.guardar(); expect(comp.errorMensaje).toContain('sábado ni domingo');
    expect(asignar).not.toHaveBeenCalled();
  });

  it('asigna SIN evidencia (es opcional): confirma, envía los datos con evidencia vacía y vuelve a la lista', async () => {
    const { comp } = await crear();
    llenar(comp);
    await comp.guardar();
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('No afecta su saldo de vacaciones');
    expect(asignar).toHaveBeenCalledOnceWith({
      empleadoId: 1, tipoIncapacidad: 'Enfermedad', tipoOtro: undefined, numeroIncapacidad: 'INC-1',
      fechaInicio: comp.fechaInicio, fechaFin: comp.fechaFin, diagnostico: 'Gripe', evidencia: null
    });
    expect(navegar).toHaveBeenCalledWith(['/rrhh/incapacidades']);
  });

  it('con evidencia: acepta PDF/JPG/PNG de hasta 5 MB y rechaza otros tipos o muy grandes', async () => {
    const { comp } = await crear();
    const evento = (archivo: File) => ({ target: { files: [archivo], value: 'x' } } as any as Event);
    comp.onArchivoSeleccionado(evento(new File(['x'], 'constancia.pdf', { type: 'application/pdf' })));
    expect(comp.archivoSeleccionado?.name).toBe('constancia.pdf'); expect(comp.errorMensaje).toBe('');
    comp.onArchivoSeleccionado(evento(new File(['x'], 'virus.exe', { type: 'application/x-msdownload' })));
    expect(comp.archivoSeleccionado).toBeNull(); expect(comp.errorMensaje).toContain('PDF, JPG o PNG');
    const grande = new File(['x'], 'grande.pdf', { type: 'application/pdf' });
    Object.defineProperty(grande, 'size', { value: 6 * 1024 * 1024 });
    comp.onArchivoSeleccionado(evento(grande));
    expect(comp.errorMensaje).toContain('5 MB');
  });

  it('"Otro" envía el texto; sin confirmar no se asigna; si el servidor rechaza, se muestra el motivo', async () => {
    const a = await crear();
    llenar(a.comp, { tipoIncapacidad: 'Otro', tipoOtro: ' Cirugía ' });
    await a.comp.guardar();
    expect(asignar.calls.mostRecent().args[0].tipoOtro).toBe('Cirugía');
    TestBed.resetTestingModule();
    const b = await crear({ confirma: false });
    llenar(b.comp); await b.comp.guardar();
    expect(asignar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const c = await crear({ errorAsignar: true });
    llenar(c.comp); await c.comp.guardar();
    expect(c.comp.errorMensaje).toContain('con este número');
  });
});
