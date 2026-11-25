import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DestinatariosSolicitudesComponent } from './destinatarios-solicitudes.component';
import { DestinatariosSolicitudesService } from '../../../core/destinatarios-solicitudes.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

const d = (extra: any = {}) => ({ usuario_id: 1, nombre: 'Fernanda', email: 'fernanda@x.com', activo: 1, rol_nombre: 'Admin', creado_en: '2026-11-25T10:00:00.000Z', ...extra });
const LISTA = [d(), d({ usuario_id: 2, nombre: 'Delmi', email: 'delmi@x.com', rol_nombre: 'Comercial' }), d({ usuario_id: 3, nombre: 'Karen', email: 'karen@x.com', rol_nombre: 'RRHH' })];
const CANDIDATOS = [{ id: 6, nombre: 'Nuevo', email: 'nuevo@x.com', rol_nombre: 'RRHH' }, { id: 7, nombre: 'Otro', email: 'otro@x.com', rol_nombre: null }];

describe('DestinatariosSolicitudesComponent', () => {
  let servicio: any;
  let confirmar: jasmine.Spy;
  let alerta: jasmine.Spy;

  async function crear(opciones: { lista?: any[]; candidatos?: any[]; errorLista?: boolean; confirma?: boolean } = {}) {
    servicio = {
      listar: jasmine.createSpy('listar').and.callFake(() => (opciones.errorLista ? throwError(() => ({ error: { mensaje: 'No tienes permiso para realizar esta acción' } })) : of(opciones.lista ?? LISTA))),
      candidatos: jasmine.createSpy('candidatos').and.returnValue(of(opciones.candidatos ?? CANDIDATOS)),
      agregar: jasmine.createSpy('agregar').and.returnValue(of({ mensaje: 'Nuevo ahora recibe los correos de solicitudes' })),
      quitar: jasmine.createSpy('quitar').and.returnValue(of({ mensaje: 'Esa persona ya no recibe los correos de solicitudes', advertencia: null }))
    };
    confirmar = jasmine.createSpy('confirmar').and.returnValue(Promise.resolve(opciones.confirma ?? true));
    alerta = jasmine.createSpy('alerta').and.returnValue(Promise.resolve());
    await TestBed.configureTestingModule({
      imports: [DestinatariosSolicitudesComponent],
      providers: [
        { provide: DestinatariosSolicitudesService, useValue: servicio },
        { provide: AlertDialogService, useValue: { alerta } },
        { provide: ConfirmDialogService, useValue: { confirmar } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(DestinatariosSolicitudesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('muestra las personas de la lista con su correo, rol y que sí reciben; sin límite de cantidad', async () => {
    const { el, comp } = await crear();
    const filas = Array.from(el.querySelectorAll('tbody tr'));
    expect(filas.length).toBe(3);
    expect(filas[1].textContent).toContain('Delmi');
    expect(filas[1].textContent).toContain('delmi@x.com');
    expect(filas[1].textContent).toContain('Comercial');
    expect(filas[1].textContent).toContain('Recibe');
    expect(comp.quienesRecibenAhora.length).toBe(3);
    expect(el.textContent).toContain('Reciben los correos (3)');
  });

  it('explica que el jefe de cada departamento siempre recibe y que se elige por cuenta (no por nombre, departamento ni rol)', async () => {
    const { el } = await crear();
    expect(el.textContent).toContain('el jefe de cada departamento siempre recibe');
    expect(el.textContent).toContain('si cambian de nombre, de departamento o de rol, siguen recibiendo');
  });

  it('agregar: solo ofrece a los candidatos, envía el usuario elegido, avisa y recarga la lista', async () => {
    const { comp, el, fixture } = await crear();
    const opciones = Array.from(el.querySelectorAll('select option')).map(o => o.textContent!.trim());
    expect(opciones.some(t => t.includes('Nuevo') && t.includes('nuevo@x.com') && t.includes('(RRHH)'))).toBeTrue();
    comp.agregar();
    expect(comp.errorMensaje).toBe('Selecciona a la persona que se va a agregar');
    expect(servicio.agregar).not.toHaveBeenCalled();

    comp.usuarioId = 6; comp.agregar(); fixture.detectChanges();
    expect(servicio.agregar).toHaveBeenCalledOnceWith(6);
    expect(el.querySelector('.alert-success')!.textContent).toContain('Nuevo ahora recibe');
    expect(servicio.listar).toHaveBeenCalledTimes(2);                      // recargó
    expect(comp.usuarioId).toBeNull();
  });

  it('agregar: el error del servidor (por ejemplo, duplicado) se muestra', async () => {
    const { comp, fixture, el } = await crear();
    servicio.agregar.and.returnValue(throwError(() => ({ error: { mensaje: 'Esa persona ya está en la lista' } })));
    comp.usuarioId = 6; comp.agregar(); fixture.detectChanges();
    expect(el.querySelector('.alert-danger')!.textContent).toContain('ya está en la lista');
  });

  it('quitar: pide confirmación, quita a esa persona y recarga; si no se confirma no hace nada', async () => {
    const { comp } = await crear();
    await comp.quitar(comp.destinatarios[1]);
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('Delmi dejará de recibir');
    expect(servicio.quitar).toHaveBeenCalledOnceWith(2);

    TestBed.resetTestingModule();
    const otra = await crear({ confirma: false });
    await otra.comp.quitar(otra.comp.destinatarios[0]);
    expect(servicio.quitar).not.toHaveBeenCalled();
  });

  it('quitar a la última persona: avisa antes y muestra la advertencia de que solo llegará a los jefes', async () => {
    const { comp, fixture, el } = await crear({ lista: [d()] });
    servicio.quitar.and.returnValue(of({ mensaje: 'Esa persona ya no recibe los correos de solicitudes', advertencia: 'Ya no queda nadie en la lista: los correos de solicitudes solo llegarán al jefe del departamento.' }));
    await comp.quitar(comp.destinatarios[0]);
    fixture.detectChanges();
    expect(confirmar.calls.mostRecent().args[0].mensaje).toContain('única persona de la lista');
    expect(el.textContent).toContain('Ya no queda nadie en la lista');
  });

  it('lista vacía: aviso claro de que nadie recibe (solo los jefes)', async () => {
    const { el } = await crear({ lista: [] });
    expect(el.querySelector('#aviso-vacia')!.textContent).toContain('Nadie está recibiendo estos correos');
    expect(el.textContent).toContain('Todavía no hay nadie en la lista');
  });

  it('personas que están en la lista pero no pueden recibir (inactivas o sin correo) se marcan', async () => {
    const { el, comp } = await crear({ lista: [d(), d({ usuario_id: 4, nombre: 'Inactiva', activo: 0 }), d({ usuario_id: 5, nombre: 'SinCorreo', email: null })] });
    expect(comp.quienesRecibenAhora.length).toBe(1);
    expect(el.querySelector('#aviso-sin-recibir')!.textContent).toContain('Inactiva (usuario inactivo)');
    expect(el.querySelector('#aviso-sin-recibir')!.textContent).toContain('SinCorreo (sin correo)');
    const filas = Array.from(el.querySelectorAll('tbody tr'));
    expect(filas[1].classList).toContain('fila-sin-recibir');
    expect(filas[1].textContent).toContain('Inactivo: no recibe');
    expect(el.querySelector('#aviso-vacia')).toBeNull();                  // hay al menos uno que sí recibe
  });

  it('si no se puede cargar (sin permiso) muestra el mensaje', async () => {
    const { el } = await crear({ errorLista: true });
    expect(el.textContent).toContain('No tienes permiso');
  });
});
