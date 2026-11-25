import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { VacacionFormComponent } from './vacaciones-form.component';
import { VacacionesService } from '../../../../core/vacaciones.service';
import { FeriadosService } from '../../../../core/feriados.service';
import { AlertDialogService } from '../../../../core/alert-dialog.service';

/** Próximo miércoles que quede al menos `minDias` días adelante (cumple la antelación y es laborable), en AAAA-MM-DD. */
function miercolesFuturo(minDias: number, saltarSemanas = 0): string {
  const f = new Date();
  f.setDate(f.getDate() + minDias);
  while (f.getDay() !== 3) f.setDate(f.getDate() + 1);
  f.setDate(f.getDate() + 7 * saltarSemanas);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}

describe('VacacionFormComponent: medio día', () => {
  let comp: VacacionFormComponent;
  let crear: jasmine.Spy;
  let actualizar: jasmine.Spy;

  async function crearComponente(opciones: { solicitud?: any; feriados?: { fecha: string; nombre: string }[] } = {}) {
    crear = jasmine.createSpy('crear').and.returnValue(of({ id: 1, diasSolicitados: 0.5, mensaje: 'ok' }));
    actualizar = jasmine.createSpy('actualizar').and.returnValue(of({ mensaje: 'ok' }));
    const servicio = {
      miPerfilEmpleado: () => of({ id: 1, nombre_completo: 'Ana', codigo: 'EMP-001', departamento_id: 1, departamento_nombre: 'D', puesto_id: 1, puesto_nombre: 'P', fecha_nacimiento: '1990-01-01' }),
      miSaldo: () => of({ aniversariosCumplidos: 2, diasCorrespondientes: 15, diasTomados: 0, diasDisponibles: 15, fechaProximoAniversario: '2027-01-01', diasQueGanaraProximoAniversario: 15, proyeccionDisponiblesProximoAniversario: 15 }),
      obtener: () => of(opciones.solicitud),
      crear, actualizar
    };
    await TestBed.configureTestingModule({
      imports: [VacacionFormComponent],
      providers: [
        { provide: VacacionesService, useValue: servicio },
        { provide: FeriadosService, useValue: { listar: () => of(opciones.feriados ?? []) } },
        { provide: AlertDialogService, useValue: { alerta: jasmine.createSpy('alerta') } },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => (opciones.solicitud ? '7' : null) } } } }
      ]
    }).overrideComponent(VacacionFormComponent, { set: { template: '', imports: [] } }).compileComponents();
    const fixture = TestBed.createComponent(VacacionFormComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('el medio día solo aparece cuando inicio = fin y es un día laborable', async () => {
    await crearComponente();
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    expect(comp.puedeMedioDia).toBeTrue();

    comp.fechaFin = miercolesFuturo(10, 1); comp.recalcularDias();          // varios días: no aplica
    expect(comp.puedeMedioDia).toBeFalse();

    const sabado = new Date(`${dia}T00:00:00`); sabado.setDate(sabado.getDate() + 3);
    const s = `${sabado.getFullYear()}-${String(sabado.getMonth() + 1).padStart(2, '0')}-${String(sabado.getDate()).padStart(2, '0')}`;
    comp.fechaInicio = s; comp.fechaFin = s; comp.recalcularDias();          // sábado: no es laborable
    expect(comp.puedeMedioDia).toBeFalse();
  });

  it('un feriado no admite medio día', async () => {
    const dia = miercolesFuturo(10);
    await crearComponente({ feriados: [{ fecha: `${dia}T00:00:00.000Z`, nombre: 'Feriado de prueba' }] });
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    expect(comp.puedeMedioDia).toBeFalse();
  });

  it('AM y PM son excluyentes y el día cuenta 0.5; al desmarcar vuelve a 1 día', async () => {
    await crearComponente();
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    expect(comp.diasCalculados).toBe(1);

    comp.alternarMedioDia('AM');
    expect(comp.medioDia).toBe('AM'); expect(comp.diasCalculados).toBe(0.5);
    comp.alternarMedioDia('PM');                                               // marcar PM desmarca AM
    expect(comp.medioDia).toBe('PM'); expect(comp.diasCalculados).toBe(0.5);
    comp.alternarMedioDia('PM');                                               // desmarcar
    expect(comp.medioDia).toBeNull(); expect(comp.diasCalculados).toBe(1);
  });

  it('si se cambian las fechas a un rango, el medio día se quita solo', async () => {
    await crearComponente();
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.alternarMedioDia('AM');
    comp.fechaFin = miercolesFuturo(10, 1); comp.recalcularDias();
    expect(comp.medioDia).toBeNull();
    expect(comp.diasCalculados).toBeGreaterThan(1);
  });

  it('al guardar envía el medio día elegido (AM) al servidor', async () => {
    await crearComponente();
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.alternarMedioDia('AM');
    comp.guardar();
    expect(crear).toHaveBeenCalledTimes(1);
    expect(crear.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ fechaInicio: dia, fechaFin: dia, medioDia: 'AM' }));
  });

  it('sin marcar AM ni PM no envía medioDia (día completo)', async () => {
    await crearComponente();
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    comp.guardar();
    expect(crear.calls.mostRecent().args[0].medioDia).toBeUndefined();
  });

  it('el medio día cuenta contra el saldo: con 0.5 días disponibles se puede pedir medio día pero no un día', async () => {
    await crearComponente();
    comp.saldo = { ...comp.saldo!, diasDisponibles: 0.5 };
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    expect(comp.excedeSaldo).toBeTrue();                                       // 1 día > 0.5
    comp.alternarMedioDia('PM');
    expect(comp.excedeSaldo).toBeFalse();                                      // 0.5 <= 0.5
  });

  it('con el saldo en negativo (le asignaron de más) el empleado no puede pedir días y el mensaje no dice "solo tienes -1"', async () => {
    await crearComponente();
    comp.saldo = { ...comp.saldo!, diasDisponibles: -1 };
    const dia = miercolesFuturo(10);
    comp.fechaInicio = dia; comp.fechaFin = dia; comp.recalcularDias();
    expect(comp.excedeSaldo).toBeTrue();
    expect(comp.diasParaMensaje).toBe(0);
    comp.guardar();
    expect(comp.errorMensaje).toBe('Solo tienes 0 días disponibles y estás solicitando 1');
    expect(crear).not.toHaveBeenCalled();
  });

  it('al editar una solicitud de medio día se carga la mitad elegida y se envía al guardar', async () => {
    const dia = miercolesFuturo(10);
    await crearComponente({ solicitud: {
      id: 7, empleado_id: 1, nombre_completo: 'Ana', codigo: 'EMP-001', departamento_nombre: 'D', puesto_nombre: 'P',
      fecha_inicio: `${dia}T00:00:00.000Z`, fecha_fin: `${dia}T00:00:00.000Z`, dias_solicitados: 0.5, medio_dia: 'PM', motivo: 'Cita'
    } });
    expect(comp.medioDia).toBe('PM');
    expect(comp.diasCalculados).toBe(0.5);
    comp.guardar();
    expect(actualizar.calls.mostRecent().args[1]).toEqual(jasmine.objectContaining({ medioDia: 'PM' }));
  });
});
