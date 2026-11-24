import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { VacacionesEquipoComponent } from './vacaciones-equipo.component';
import { VacacionesService } from '../../../core/vacaciones.service';
import { EmpleadoEquipoVacaciones } from '../../../core/models/vacaciones.model';

function emp(extra: Partial<EmpleadoEquipoVacaciones>): EmpleadoEquipoVacaciones {
  return {
    id: 1, codigo: 'EMP-001', nombre_completo: 'Ana', departamento_id: 10, departamento_nombre: 'Consultoría', puesto_nombre: 'Consultora',
    tipo_empleado: 'planilla', fecha_ingreso: '2024-03-10T00:00:00.000Z', aniversariosCumplidos: 2, diasCorrespondientes: 22, diasAcumulados: 10,
    diasTomados: 0, diasRebajados: 0, diasDisponibles: 22, diasPorVencer: 0, fechaVencimiento: '2099-01-01', ...extra
  };
}

describe('VacacionesEquipoComponent', () => {
  let fixture: ComponentFixture<VacacionesEquipoComponent>;
  let comp: VacacionesEquipoComponent;

  async function crear(data: EmpleadoEquipoVacaciones[] | Error) {
    await TestBed.configureTestingModule({
      imports: [VacacionesEquipoComponent],
      providers: [{ provide: VacacionesService, useValue: { equipo: () => (data instanceof Error ? throwError(() => ({ error: { mensaje: data.message } })) : of(data)) } }]
    }).compileComponents();
    fixture = TestBed.createComponent(VacacionesEquipoComponent);
    comp = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('carga y muestra la lista del equipo', async () => {
    await crear([emp({ id: 1, nombre_completo: 'Ana' }), emp({ id: 2, nombre_completo: 'Beto', codigo: 'EMP-002' })]);
    expect(comp.cargando).toBeFalse();
    expect(comp.visibles.map(e => e.nombre_completo)).toEqual(['Ana', 'Beto']);
    expect(fixture.nativeElement.textContent).toContain('Beto');
  });

  it('muestra el mensaje del servidor si no se puede cargar', async () => {
    await crear(new Error('No tienes permiso para realizar esta acción'));
    expect(comp.errorCarga).toBe('No tienes permiso para realizar esta acción');
    expect(fixture.nativeElement.textContent).toContain('No tienes permiso');
  });

  it('lista vacía: dice que no tiene empleados a su cargo', async () => {
    await crear([]);
    expect(fixture.nativeElement.textContent).toContain('No tienes empleados a tu cargo');
  });

  it('busca por nombre, código, puesto o departamento sin importar tildes ni mayúsculas', async () => {
    await crear([emp({ id: 1, nombre_completo: 'María Pérez' }), emp({ id: 2, nombre_completo: 'Luis', codigo: 'EMP-099', puesto_nombre: 'Técnico' })]);
    comp.busqueda = 'maria'; expect(comp.visibles.map(e => e.id)).toEqual([1]);
    comp.busqueda = 'emp-099'; expect(comp.visibles.map(e => e.id)).toEqual([2]);
    comp.busqueda = 'TECNICO'; expect(comp.visibles.map(e => e.id)).toEqual([2]);
    comp.busqueda = 'consultoria'; expect(comp.visibles.length).toBe(2);
  });

  it('el filtro por departamento solo aparece si hay más de uno, y filtra', async () => {
    await crear([emp({ id: 1, departamento_id: 10 }), emp({ id: 2, departamento_id: 20, departamento_nombre: 'Comercial' })]);
    expect(comp.departamentos.length).toBe(2);
    comp.departamentoId = 20;
    expect(comp.visibles.map(e => e.id)).toEqual([2]);
  });

  it('ordena por nombre, por días disponibles y por días por vencer', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Beto', diasDisponibles: 5, diasPorVencer: 5 }),
      emp({ id: 2, nombre_completo: 'Ana', diasDisponibles: 22, diasPorVencer: 0 }),
      emp({ id: 3, nombre_completo: 'Carla', diasDisponibles: 15, diasPorVencer: 15 })
    ]);
    comp.orden = 'nombre'; expect(comp.visibles.map(e => e.nombre_completo)).toEqual(['Ana', 'Beto', 'Carla']);
    comp.orden = 'disponibles'; expect(comp.visibles.map(e => e.nombre_completo)).toEqual(['Ana', 'Carla', 'Beto']);
    comp.orden = 'porVencer'; expect(comp.visibles.map(e => e.nombre_completo)).toEqual(['Carla', 'Beto', 'Ana']);
  });

  it('días para vencer: cuenta desde hoy hasta la fecha del aniversario', async () => {
    await crear([]);
    const hoy = new Date(2026, 10, 24); // 24/11/2026
    expect(comp.diasParaVencer(emp({ fechaVencimiento: '2026-11-24' }), hoy)).toBe(0);
    expect(comp.diasParaVencer(emp({ fechaVencimiento: '2026-12-24' }), hoy)).toBe(30);
    expect(comp.diasParaVencer(emp({ fechaVencimiento: '2027-03-10' }), hoy)).toBe(106);
  });

  it('estado: "Días por vencer" si pierde días en 60 días o menos; "Sin días"; "Pocos días"; nada si está bien', async () => {
    await crear([]);
    const en = (dias: number) => {
      const f = new Date(); f.setDate(f.getDate() + dias);
      return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    };
    expect(comp.estado(emp({ diasDisponibles: 12, diasPorVencer: 5, fechaVencimiento: en(30) }))?.texto).toBe('Días por vencer');
    expect(comp.estado(emp({ diasDisponibles: 12, diasPorVencer: 5, fechaVencimiento: en(200) }))).toBeNull();   // vence lejos
    expect(comp.estado(emp({ diasDisponibles: 12, diasPorVencer: 0, fechaVencimiento: en(10) }))).toBeNull();    // nada por vencer
    expect(comp.estado(emp({ diasDisponibles: 0, diasPorVencer: 0 }))?.texto).toBe('Sin días');
    expect(comp.estado(emp({ diasDisponibles: 3, diasPorVencer: 0 }))?.texto).toBe('Pocos días');
    expect(comp.estado(emp({ diasDisponibles: 4, diasPorVencer: 0 }))).toBeNull();
  });

  it('resumen: cuántos hay, cuántos pierden días pronto y cuántos no tienen días', async () => {
    const f = new Date(); f.setDate(f.getDate() + 10);
    const pronto = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    await crear([
      emp({ id: 1, diasDisponibles: 8, diasPorVencer: 8, fechaVencimiento: pronto }),
      emp({ id: 2, diasDisponibles: 0, diasPorVencer: 0 }),
      emp({ id: 3, diasDisponibles: 20, diasPorVencer: 0 })
    ]);
    expect(comp.resumen).toEqual({ total: 3, conPorVencerPronto: 1, sinDias: 1 });
  });
});
