import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AnuncioFormComponent } from './anuncio-form.component';
import { AnunciosService } from '../../../../core/anuncios.service';
import { CalendarioAusenciasService } from '../../../../core/calendario-ausencias.service';
import { AuthService } from '../../../../core/auth.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';

const dos = (n: number) => String(n).padStart(2, '0');
/** 'AAAA-MM-DDTHH:mm' a `dias` días y `horas` horas de ahora (hora local). */
function local(dias: number, horas = 0): string {
  const f = new Date(Date.now() + dias * 86400000 + horas * 3600000);
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}T${dos(f.getHours())}:${dos(f.getMinutes())}`;
}

describe('AnuncioFormComponent (eventos)', () => {
  let crearSpy: jasmine.Spy;
  let actualizarSpy: jasmine.Spy;
  let navegar: jasmine.Spy;

  async function montar(opciones: { editar?: any } = {}) {
    crearSpy = jasmine.createSpy('crear').and.returnValue(of({ id: 1, mensaje: 'Anuncio publicado correctamente', sinUsuario: [] }));
    actualizarSpy = jasmine.createSpy('actualizar').and.returnValue(of({ mensaje: 'Anuncio actualizado correctamente', sinUsuario: [] }));
    const id = opciones.editar ? String(opciones.editar.id) : null;
    await TestBed.configureTestingModule({
      imports: [AnuncioFormComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => id } } } },
        { provide: AnunciosService, useValue: { crear: crearSpy, actualizar: actualizarSpy, obtener: () => of(opciones.editar) } },
        { provide: CalendarioAusenciasService, useValue: { departamentosVisibles: () => of([{ id: 10, nombre: 'Consultoría' }]) } },
        { provide: AuthService, useValue: { tienePermiso: (p: string) => p === 'general.ver_toda_empresa' } },
        { provide: AlertDialogService, useValue: { alerta: () => Promise.resolve() } }
      ]
    }).compileComponents();
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(Promise.resolve(true));
    const fixture = TestBed.createComponent(AnuncioFormComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  function llenarBasico(comp: AnuncioFormComponent) {
    comp.titulo = 'Capacitación'; comp.contenido = 'Contenido del evento';
  }

  it('los campos del evento solo aparecen al activar "Es un evento"', async () => {
    const { fixture, comp, el } = await montar();
    expect(el.querySelector('#anuncio-evento-lugar')).toBeNull();
    comp.esEvento = true;
    fixture.detectChanges();
    expect(el.querySelector('#anuncio-evento-lugar')).toBeTruthy();
    expect(el.querySelector('#anuncio-evento-enlace')).toBeTruthy();
    expect(el.textContent).toContain('no se envía en el correo ni en el enlace de Google Calendar');
  });

  it('al crear un EVENTO, quien lo creó va directo al anuncio (donde está su enlace del calendario); un anuncio normal vuelve a la lista', async () => {
    const { comp } = await montar();
    llenarBasico(comp);
    comp.esEvento = true; comp.eventoInicio = local(3); comp.eventoFin = local(3, 2);
    comp.guardar(); await Promise.resolve(); await Promise.resolve();
    expect(navegar).toHaveBeenCalledWith(['/novedades/anuncios', 1]);
    navegar.calls.reset();
    comp.esEvento = false;
    comp.guardar(); await Promise.resolve(); await Promise.resolve();
    expect(navegar).toHaveBeenCalledWith(['/novedades/anuncios']);
  });

  it('un anuncio normal se guarda como siempre, sin datos de evento', async () => {
    const { comp } = await montar();
    llenarBasico(comp);
    comp.guardar();
    expect(crearSpy).toHaveBeenCalledTimes(1);
    const payload = crearSpy.calls.mostRecent().args[0];
    expect(payload.esEvento).toBeUndefined();
    expect(payload.eventoInicio).toBeUndefined();
  });

  it('un evento válido se envía con inicio, fin, lugar y enlace virtual', async () => {
    const { comp } = await montar();
    llenarBasico(comp);
    comp.esEvento = true;
    comp.eventoInicio = local(3); comp.eventoFin = local(3, 2);
    comp.eventoLugar = '  Sala 2  '; comp.eventoEnlaceVirtual = ' https://meet.google.com/abc-defg-hij ';
    comp.guardar();
    expect(comp.errorMensaje).toBe('');
    expect(crearSpy).toHaveBeenCalledTimes(1);
    const p = crearSpy.calls.mostRecent().args[0];
    expect(p.esEvento).toBeTrue();
    expect(p.eventoInicio).toBe(local(3)); expect(p.eventoFin).toBe(local(3, 2));
    expect(p.eventoLugar).toBe('Sala 2');
    expect(p.eventoEnlaceVirtual).toBe('https://meet.google.com/abc-defg-hij');
  });

  it('validaciones: faltan fechas, fin no posterior, inicio pasado, enlace sin http(s)', async () => {
    const { comp } = await montar();
    llenarBasico(comp);
    comp.esEvento = true;

    comp.eventoInicio = ''; comp.eventoFin = ''; comp.guardar();
    expect(comp.errorMensaje).toContain('fecha y hora de inicio y de fin');

    comp.eventoInicio = local(3); comp.eventoFin = local(3); comp.guardar();
    expect(comp.errorMensaje).toContain('posterior');
    comp.eventoFin = local(2); comp.guardar();
    expect(comp.errorMensaje).toContain('posterior');

    comp.eventoInicio = local(-1); comp.eventoFin = local(0, 1); comp.guardar();
    expect(comp.errorMensaje).toContain('futura');

    comp.eventoInicio = local(3); comp.eventoFin = local(3, 1); comp.eventoEnlaceVirtual = 'meet.google.com/abc'; comp.guardar();
    expect(comp.errorMensaje).toContain('http');
    comp.eventoEnlaceVirtual = 'javascript:alert(1)'; comp.guardar();
    expect(comp.errorMensaje).toContain('http');

    expect(crearSpy).not.toHaveBeenCalled();
  });

  it('el evento no puede empezar antes de la fecha de publicación', async () => {
    const { comp } = await montar();
    llenarBasico(comp);
    comp.esEvento = true;
    comp.fechaPublicacion = local(5);
    comp.eventoInicio = local(3); comp.eventoFin = local(3, 1);
    comp.guardar();
    expect(comp.errorMensaje).toContain('antes de la fecha de publicación');
    expect(crearSpy).not.toHaveBeenCalled();
  });

  it('al elegir el inicio se propone el fin una hora después (si está vacío o quedó antes)', async () => {
    const { comp } = await montar();
    comp.cambiarInicioEvento(local(3));
    expect(comp.eventoInicio).toBe(local(3));
    expect(comp.eventoFin).toBe(local(3, 1));
    comp.eventoFin = local(3, 5);                       // ya tiene un fin válido: no se toca
    comp.cambiarInicioEvento(local(3, 1));
    expect(comp.eventoFin).toBe(local(3, 5));
    comp.cambiarInicioEvento(local(3, 6));              // el fin quedaría antes del inicio: se corrige
    expect(comp.eventoFin).toBe(local(3, 7));
  });

  it('al editar un evento que ya empezó y NO se cambia el horario, se puede guardar; si se cambia, debe ser futuro', async () => {
    const existente: any = {
      id: 5, titulo: 'Evento', contenido: 'x', departamento_ids: [], fecha_publicacion: new Date(Date.now() - 5 * 86400000).toISOString(), archivos: [],
      es_evento: true, evento_inicio: local(-1) + ':00', evento_fin: local(-1, 2) + ':00', evento_lugar: 'Sala 1', evento_enlace_virtual: null
    };
    const { comp } = await montar({ editar: existente });
    expect(comp.esEvento).toBeTrue();
    expect(comp.eventoInicio).toBe(local(-1));
    comp.titulo = 'Evento corregido';
    comp.fechaPublicacion = comp.hoy;                   // la fecha de publicación pasada se respeta al editar
    comp.guardar();
    expect(comp.errorMensaje).toBe('');
    expect(actualizarSpy).toHaveBeenCalledTimes(1);
    expect(actualizarSpy.calls.mostRecent().args[1].esEvento).toBeTrue();

    actualizarSpy.calls.reset();
    comp.eventoInicio = local(-2); comp.eventoFin = local(-2, 1);
    comp.guardar();
    expect(comp.errorMensaje).toContain('futura');
    expect(actualizarSpy).not.toHaveBeenCalled();
  });
});
