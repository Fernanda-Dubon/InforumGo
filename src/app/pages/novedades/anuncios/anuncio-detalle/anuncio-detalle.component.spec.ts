import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnuncioDetalleComponent } from './anuncio-detalle.component';
import { AnunciosService } from '../../../../core/anuncios.service';
import { AuthService } from '../../../../core/auth.service';
import { ConfirmDialogService } from '../../../../core/confirm-dialog.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';

const dos = (n: number) => String(n).padStart(2, '0');
/** 'AAAA-MM-DDTHH:mm:ss' (hora local, como las manda el servidor) a `dias` días y `horas` horas de ahora. */
function local(dias: number, horas = 0): string {
  const f = new Date(Date.now() + dias * 86400000 + horas * 3600000);
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}T${dos(f.getHours())}:${dos(f.getMinutes())}:00`;
}
const EVENTO_VIRTUAL = 'https://meet.google.com/abc-defg-hij';
const EVENTO_CALENDAR = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Capacitaci%C3%B3n';

function anuncioBase(extra: any = {}): any {
  return {
    id: 7, titulo: 'Capacitación', contenido: 'Contenido', departamento_ids: [], departamento_nombre: null,
    fecha_publicacion: new Date(Date.now() - 3600000).toISOString(), fecha_edicion: null, autor_nombre: 'Delmi Guerra', autor_rol: 'RRHH',
    creado_por_usuario_id: 50, creado_en: new Date().toISOString(), archivos: [],
    es_evento: true, evento_inicio: local(3), evento_fin: local(3, 2), evento_lugar: 'Sala 2',
    evento_enlace_virtual: EVENTO_VIRTUAL, enlace_google_calendar: EVENTO_CALENDAR, mi_asistencia: null,
    ...extra
  };
}

describe('AnuncioDetalleComponent (eventos)', () => {
  let responder: jasmine.Spy;
  let respuestas: jasmine.Spy;
  let alertaError: jasmine.Spy;

  async function crear(anuncio: any, opciones: { permisos?: string[]; usuarioId?: number; errorResponder?: boolean } = {}) {
    responder = jasmine.createSpy('responder').and.callFake((_id: number, r: string) =>
      opciones.errorResponder
        ? throwError(() => ({ error: { mensaje: 'El evento ya terminó' } }))
        : of({ mi_asistencia: r, mensaje: r === 'Si' ? 'Asistencia confirmada' : 'Quedó registrado que no podrás asistir' }));
    respuestas = jasmine.createSpy('respuestas').and.returnValue(of({
      resumen: { asistiran: 1, no_asistiran: 1, sin_responder: 1, total: 3 },
      asistiran: [{ usuario_id: 1, nombre: 'Ana Pérez' }], no_asistiran: [{ usuario_id: 2, nombre: 'Beto Gómez' }], sin_responder: [{ usuario_id: 3, nombre: 'Carla Ruiz' }]
    }));
    alertaError = jasmine.createSpy('alertaError');
    const permisos = opciones.permisos ?? ['anuncios.ver'];
    await TestBed.configureTestingModule({
      imports: [AnuncioDetalleComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => String(anuncio.id) } } } },
        { provide: AnunciosService, useValue: { obtener: () => of(anuncio), responderAsistencia: responder, respuestas } },
        { provide: AuthService, useValue: { tienePermiso: (p: string) => permisos.includes(p), getUsuario: () => ({ id: opciones.usuarioId ?? 1 }), lideraTodosLosDepartamentos: () => false } },
        { provide: ConfirmDialogService, useValue: { confirmar: () => Promise.resolve(true) } },
        { provide: AlertDialogService, useValue: { alerta: () => Promise.resolve(), alertaError } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(AnuncioDetalleComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }
  const botones = (el: HTMLElement) => Array.from(el.querySelectorAll('.asistencia-botones button')) as HTMLButtonElement[];
  const texto = (el: HTMLElement) => (el.textContent || '').replace(/\s+/g, ' ');

  it('un anuncio normal no muestra nada de evento', async () => {
    const { el } = await crear(anuncioBase({ es_evento: false, evento_inicio: null, evento_fin: null, evento_lugar: null, evento_enlace_virtual: null, enlace_google_calendar: null }));
    expect(el.querySelector('.evento-bloque')).toBeNull();
    expect(respuestas).not.toHaveBeenCalled();
  });

  it('muestra cuándo y dónde, y los DOS enlaces separados y con su leyenda (reunión virtual / agregar a calendario)', async () => {
    const { el } = await crear(anuncioBase());
    const t = texto(el);
    expect(t).toContain('Cuándo'); expect(t).toContain('hora de Honduras'); expect(t).toContain('Dónde'); expect(t).toContain('Sala 2');

    const virtual = el.querySelector('.evento-enlace-virtual') as HTMLElement;
    const calendario = el.querySelector('.evento-enlace-calendario') as HTMLElement;
    expect(virtual).toBeTruthy(); expect(calendario).toBeTruthy();
    expect(virtual.textContent).toContain('Reunión virtual');
    expect(virtual.textContent).toContain('Unirme a la reunión');
    expect(calendario.textContent).toContain('Agregar a tu calendario');
    expect(calendario.textContent).toContain('no abre la reunión');
    expect((virtual.querySelector('a') as HTMLAnchorElement).getAttribute('href')).toBe(EVENTO_VIRTUAL);
    expect((calendario.querySelector('a') as HTMLAnchorElement).getAttribute('href')).toBe(EVENTO_CALENDAR);
    expect((virtual.querySelector('a') as HTMLAnchorElement).target).toBe('_blank');
    expect((virtual.querySelector('a') as HTMLAnchorElement).rel).toContain('noopener');
  });

  it('invitación: el bloque del calendario lo dice; y quien CREÓ el evento ve además su nota "agrégalo también a tu calendario"', async () => {
    const invitado = await crear(anuncioBase(), { usuarioId: 1 });
    expect(texto(invitado.el)).toContain('Tienes una invitación para agregar este evento a tu Google Calendar');
    expect(invitado.el.querySelector('#nota-creador')).toBeNull();
    TestBed.resetTestingModule();
    const creador = await crear(anuncioBase(), { usuarioId: 50 });
    expect(creador.el.querySelector('.evento-enlace-calendario a')!.getAttribute('href')).toBe(EVENTO_CALENDAR);   // el creador también tiene su enlace
    expect(creador.el.querySelector('#nota-creador')!.textContent).toContain('Tú creaste este evento');
  });

  it('sin enlace virtual solo aparece el bloque de Google Calendar', async () => {
    const { el } = await crear(anuncioBase({ evento_enlace_virtual: null }));
    expect(el.querySelector('.evento-enlace-virtual')).toBeNull();
    expect(el.querySelector('.evento-enlace-calendario')).toBeTruthy();
  });

  it('confirmar "Asistiré": llama al servidor y muestra la respuesta; se puede cambiar a "No podré"', async () => {
    const { fixture, el } = await crear(anuncioBase());
    expect(texto(el)).toContain('Todavía no has respondido');
    botones(el)[0].click();
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    expect(responder).toHaveBeenCalledWith(7, 'Si');
    expect(texto(el)).toContain('Tu respuesta: Asistiré');
    expect(botones(el)[0].disabled).toBeTrue();     // ya está marcada
    expect(botones(el)[1].disabled).toBeFalse();
    botones(el)[1].click();
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    expect(responder).toHaveBeenCalledWith(7, 'No');
    expect(texto(el)).toContain('Tu respuesta: No podré asistir');
  });

  it('si el servidor rechaza la respuesta, se muestra el error y la respuesta anterior no cambia', async () => {
    const { fixture, el } = await crear(anuncioBase({ mi_asistencia: 'No' }), { errorResponder: true });
    botones(el)[0].click();
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
    expect(alertaError).toHaveBeenCalled();
    expect(texto(el)).toContain('Tu respuesta: No podré asistir');
  });

  it('avisa del recordatorio de 24 horas; si el evento empieza en menos de 24 h, avisa que ya no habrá', async () => {
    const { el } = await crear(anuncioBase());
    expect(texto(el)).toContain('recordatorio por correo 24 horas antes');
    TestBed.resetTestingModule();
    const { el: el2 } = await crear(anuncioBase({ evento_inicio: local(0, 5), evento_fin: local(0, 6) }));
    expect(texto(el2)).toContain('menos de 24 horas');
  });

  it('evento terminado: no hay botones ni enlaces, y se indica la respuesta que se dio', async () => {
    const { el } = await crear(anuncioBase({ evento_inicio: local(-2), evento_fin: local(-2, 2), mi_asistencia: 'Si' }));
    expect(botones(el).length).toBe(0);
    expect(el.querySelector('.evento-enlaces')).toBeNull();
    expect(texto(el)).toContain('El evento ya terminó');
    expect(texto(el)).toContain('Tu respuesta fue: Asistiré');
  });

  it('anuncio programado (aún no publicado): no se puede confirmar todavía', async () => {
    const { el } = await crear(anuncioBase({ fecha_publicacion: new Date(Date.now() + 86400000).toISOString() }));
    expect(botones(el).length).toBe(0);
    expect(texto(el)).toContain('Podrás confirmar tu asistencia cuando se publique');
  });

  it('el listado de respuestas lo ve el creador y quien administra anuncios, pero no los demás', async () => {
    const creador = await crear(anuncioBase(), { usuarioId: 50 });
    expect(respuestas).toHaveBeenCalled();
    expect(texto(creador.el)).toContain('Asistirán: 1');
    expect(texto(creador.el)).toContain('No asistirán: 1');
    expect(texto(creador.el)).toContain('Sin responder: 1');
    expect(texto(creador.el)).toContain('Ana Pérez'); expect(texto(creador.el)).toContain('Beto Gómez'); expect(texto(creador.el)).toContain('Carla Ruiz');

    TestBed.resetTestingModule();
    const admin = await crear(anuncioBase(), { permisos: ['anuncios.ver', 'anuncios.gestionar_todos'] });
    expect(respuestas).toHaveBeenCalled();
    expect(admin.el.querySelector('.asistencia-respuestas')).toBeTruthy();

    TestBed.resetTestingModule();
    const otro = await crear(anuncioBase(), { usuarioId: 1 });
    expect(respuestas).not.toHaveBeenCalled();
    expect(otro.el.querySelector('.asistencia-respuestas')).toBeNull();
  });
});
