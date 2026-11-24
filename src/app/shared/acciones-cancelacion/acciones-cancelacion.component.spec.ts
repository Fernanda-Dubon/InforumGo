import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AccionesCancelacionComponent } from './acciones-cancelacion.component';
import { AuthService } from '../../core/auth.service';
import { VacacionesService } from '../../core/vacaciones.service';
import { FeriadosService } from '../../core/feriados.service';

const iso = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const enDias = (n: number) => { const f = new Date(); f.setDate(f.getDate() + n); return iso(f); };
/** Próximo lunes (a partir de mañana) y el viernes de esa misma semana. */
function lunesYViernes(minDias: number): { lunes: string; viernes: string } {
  const f = new Date(); f.setDate(f.getDate() + minDias); while (f.getDay() !== 1) f.setDate(f.getDate() + 1);
  const l = iso(f); f.setDate(f.getDate() + 4);
  return { lunes: l, viernes: iso(f) };
}

function solicitud(extra: any = {}): any {
  return {
    id: 5, empleado_id: 1, creado_por_usuario_id: 8, nombre_completo: 'Ana', codigo: 'EMP-001', departamento_nombre: 'D', puesto_nombre: 'P',
    fecha_inicio: `${enDias(10)}T00:00:00.000Z`, fecha_fin: `${enDias(14)}T00:00:00.000Z`, dias_solicitados: 5, medio_dia: null,
    estado: 'Aprobado', motivo: null, comentario_revision: null, revisado_por_nombre: null, creado_en: '2026-01-01T00:00:00.000Z', ...extra
  };
}

describe('AccionesCancelacionComponent', () => {
  let cancelar: jasmine.Spy;
  let acortar: jasmine.Spy;

  async function crear(sol: any, opciones: { permisos?: string[]; usuarioId?: number; feriados?: any[] } = {}) {
    cancelar = jasmine.createSpy('cancelar').and.returnValue(of({ mensaje: 'Vacaciones canceladas: los días se devolvieron al saldo del empleado', diasDevueltos: 5 }));
    acortar = jasmine.createSpy('acortar').and.returnValue(of({ mensaje: 'Vacaciones acortadas: se devolvieron 3 día(s)', diasDevueltos: 3, diasTomados: 2, fechaFin: '2026-12-08' }));
    await TestBed.configureTestingModule({
      imports: [AccionesCancelacionComponent],
      providers: [
        { provide: AuthService, useValue: { tienePermiso: (c: string) => (opciones.permisos ?? ['vacaciones.cancelar']).includes(c), getUsuario: () => ({ id: opciones.usuarioId ?? 9 }) } },
        { provide: VacacionesService, useValue: { cancelar, acortar } },
        { provide: FeriadosService, useValue: { listar: () => of(opciones.feriados ?? []) } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(AccionesCancelacionComponent);
    const comp = fixture.componentInstance;
    comp.solicitud = sol;
    const cambiada = jasmine.createSpy('cambiada');
    comp.cambiada.subscribe(cambiada);
    fixture.detectChanges();
    return { fixture, comp, el: fixture.nativeElement as HTMLElement, cambiada };
  }

  const botones = (el: HTMLElement) => Array.from(el.querySelectorAll('.gestion-botones button')).map(b => b.textContent!.trim());

  // ---------- Cuándo aparece ----------
  it('aprobada que todavía no empieza: se ofrece Cancelar y Acortar', async () => {
    const { el } = await crear(solicitud());
    expect(botones(el)).toEqual(['Cancelar vacaciones', 'Acortar vacaciones']);
  });

  it('aprobada que ya empezó: solo Acortar (no se cancela completa)', async () => {
    const { el } = await crear(solicitud({ fecha_inicio: `${enDias(-2)}T00:00:00.000Z`, fecha_fin: `${enDias(2)}T00:00:00.000Z` }));
    expect(botones(el)).toEqual(['Acortar vacaciones']);
    expect(el.querySelector('.gestion-nota')!.textContent).toContain('usa "Acortar"');
  });

  it('la que empieza hoy todavía se puede cancelar', async () => {
    const { el } = await crear(solicitud({ fecha_inicio: `${enDias(0)}T00:00:00.000Z`, fecha_fin: `${enDias(3)}T00:00:00.000Z` }));
    expect(botones(el)).toContain('Cancelar vacaciones');
  });

  it('una que ya terminó no ofrece nada', async () => {
    const { el } = await crear(solicitud({ fecha_inicio: `${enDias(-9)}T00:00:00.000Z`, fecha_fin: `${enDias(-5)}T00:00:00.000Z` }));
    expect(el.querySelector('.gestion-caja')).toBeNull();
  });

  it('no aparece si no está aprobada, no hay permiso o es una solicitud propia', async () => {
    for (const estado of ['Pendiente', 'Rechazado', 'Cancelada']) {
      TestBed.resetTestingModule();
      expect((await crear(solicitud({ estado }))).el.querySelector('.gestion-caja')).toBeNull();
    }
    TestBed.resetTestingModule();
    expect((await crear(solicitud(), { permisos: ['vacaciones.aprobar'] })).el.querySelector('.gestion-caja')).toBeNull();
    TestBed.resetTestingModule();
    expect((await crear(solicitud(), { usuarioId: 8 })).el.querySelector('.gestion-caja')).toBeNull();      // 8 = quien la creó
  });

  it('medio día: se puede cancelar pero no acortar; un solo día tampoco se acorta', async () => {
    const f = enDias(10);
    const { el } = await crear(solicitud({ fecha_inicio: `${f}T00:00:00.000Z`, fecha_fin: `${f}T00:00:00.000Z`, dias_solicitados: 0.5, medio_dia: 'AM' }));
    expect(botones(el)).toEqual(['Cancelar vacaciones']);
  });

  // ---------- Cancelar ----------
  it('cancelar: pide un motivo obligatorio y avisa cuántos días se devuelven', async () => {
    const { el, comp, fixture, cambiada } = await crear(solicitud());
    (el.querySelector('.btn-cancelar-vac') as HTMLButtonElement).click(); fixture.detectChanges();
    expect(el.querySelector('.modal-box')!.textContent).toContain('Se devolverán 5 días');

    comp.confirmar(); fixture.detectChanges();                                     // sin motivo
    expect(el.querySelector('.alert-danger')!.textContent).toContain('El motivo es obligatorio');
    expect(cancelar).not.toHaveBeenCalled();

    comp.motivo = '  Inconveniente familiar  '; comp.confirmar(); fixture.detectChanges();
    expect(cancelar).toHaveBeenCalledOnceWith(5, 'Inconveniente familiar');
    expect(comp.modo).toBeNull();
    expect(cambiada).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.alert-success')!.textContent).toContain('los días se devolvieron');
  });

  it('error del servidor: se muestra en la ventana y no se cierra', async () => {
    const { comp, fixture, el } = await crear(solicitud());
    cancelar.and.returnValue(throwError(() => ({ error: { mensaje: 'Estas vacaciones ya empezaron' } })));
    comp.abrir('cancelar'); comp.motivo = 'x'; comp.confirmar(); fixture.detectChanges();
    expect(el.querySelector('.modal-box .alert-danger')!.textContent).toContain('ya empezaron');
    expect(comp.modo).toBe('cancelar');
  });

  // ---------- Acortar ----------
  it('acortar: vista previa de los días que se toman y los que se devuelven', async () => {
    const { lunes, viernes } = lunesYViernes(10);
    const martes = (() => { const [a, m, d] = lunes.split('-').map(Number); return iso(new Date(a, m - 1, d + 1)); })();
    const { comp, fixture, el } = await crear(solicitud({ fecha_inicio: `${lunes}T00:00:00.000Z`, fecha_fin: `${viernes}T00:00:00.000Z`, dias_solicitados: 5 }));
    comp.abrir('acortar'); fixture.detectChanges();
    expect(comp.maxNuevaFin).toBe(iso(new Date(+viernes.slice(0, 4), +viernes.slice(5, 7) - 1, +viernes.slice(8, 10) - 1)));   // el jueves
    comp.nuevaFechaFin = martes; fixture.detectChanges();
    expect(comp.diasQueSeTomaran).toBe(2); expect(comp.diasADevolver).toBe(3);
    expect(el.querySelector('#vista-previa')!.textContent).toContain('Se tomarán 2 días y se devolverán 3 días');
  });

  it('acortar: rechaza fechas fuera del rango, fines de semana y feriados', async () => {
    const { lunes, viernes } = lunesYViernes(10);
    const [a, m, d] = lunes.split('-').map(Number);
    const martes = iso(new Date(a, m - 1, d + 1));
    const { comp } = await crear(solicitud({ fecha_inicio: `${lunes}T00:00:00.000Z`, fecha_fin: `${viernes}T00:00:00.000Z` }), { feriados: [{ fecha: `${martes}T00:00:00.000Z`, nombre: 'Feriado X' }] });
    comp.abrir('acortar');
    comp.nuevaFechaFin = viernes; expect(comp.errorFecha).toContain('Elige un día entre');                 // no acorta nada
    comp.nuevaFechaFin = iso(new Date(a, m - 1, d - 1)); expect(comp.errorFecha).toContain('Elige un día entre');   // antes del inicio
    comp.nuevaFechaFin = martes; expect(comp.errorFecha).toContain('feriado nacional (Feriado X)');
    comp.nuevaFechaFin = ''; expect(comp.errorFecha).toBe('');
  });

  it('acortar: envía el último día que sí se toma y el motivo; con fecha mala no envía nada', async () => {
    const { lunes, viernes } = lunesYViernes(10);
    const [a, m, d] = lunes.split('-').map(Number);
    const miercoles = iso(new Date(a, m - 1, d + 2));
    const { comp, fixture, cambiada, el } = await crear(solicitud({ fecha_inicio: `${lunes}T00:00:00.000Z`, fecha_fin: `${viernes}T00:00:00.000Z` }));
    comp.abrir('acortar'); comp.motivo = 'Lo llamaron del trabajo';
    comp.confirmar(); expect(comp.errorModal).toContain('último día que sí se toma'); expect(acortar).not.toHaveBeenCalled();
    comp.nuevaFechaFin = viernes; comp.confirmar(); expect(acortar).not.toHaveBeenCalled();
    comp.nuevaFechaFin = miercoles; comp.confirmar(); fixture.detectChanges();
    expect(acortar).toHaveBeenCalledOnceWith(5, miercoles, 'Lo llamaron del trabajo');
    expect(cambiada).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.alert-success')!.textContent).toContain('Vacaciones acortadas');
  });
});
