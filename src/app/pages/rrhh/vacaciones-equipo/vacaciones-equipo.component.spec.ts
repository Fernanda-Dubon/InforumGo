import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { VacacionesEquipoComponent } from './vacaciones-equipo.component';
import { VacacionesService } from '../../../core/vacaciones.service';
import { EmpleadoEquipoVacaciones } from '../../../core/models/vacaciones.model';
import { AuthService } from '../../../core/auth.service';
import { AlertDialogService } from '../../../core/alert-dialog.service';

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
  let alerta: jasmine.Spy;

  beforeEach(() => { alerta = jasmine.createSpy('alerta').and.returnValue(Promise.resolve()); });

  async function crear(data: EmpleadoEquipoVacaciones[] | Error) {
    await TestBed.configureTestingModule({
      imports: [VacacionesEquipoComponent],
      providers: [
        { provide: VacacionesService, useValue: { equipo: () => (data instanceof Error ? throwError(() => ({ error: { mensaje: data.message } })) : of(data)) } },
        { provide: AuthService, useValue: { getUsuario: () => ({ nombre: 'Delmi Guerra' }) } },
        { provide: AlertDialogService, useValue: { alerta } }
      ]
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

  const en = (dias: number) => {
    const f = new Date(); f.setDate(f.getDate() + dias);
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  };

  it('etiqueta junto a los disponibles: "Sin días", "Pocos días" o ninguna', async () => {
    await crear([]);
    expect(comp.estado(emp({ diasDisponibles: 0 }))?.texto).toBe('Sin días');
    expect(comp.estado(emp({ diasDisponibles: 3 }))?.texto).toBe('Pocos días');
    expect(comp.estado(emp({ diasDisponibles: 4 }))).toBeNull();
  });

  it('"Pocos días" va en ámbar con ícono de advertencia y "Sin días" en rojo; el número lleva el mismo color', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Ana', diasDisponibles: 3, diasCorrespondientes: 27 }),
      emp({ id: 2, nombre_completo: 'Beto', diasDisponibles: 0, diasCorrespondientes: 15, diasAcumulados: 0 }),
      emp({ id: 3, nombre_completo: 'Carla', diasDisponibles: 14, diasCorrespondientes: 15, diasAcumulados: 0 })
    ]);
    expect(comp.estado(emp({ diasDisponibles: 3 }))).toEqual({ texto: 'Pocos días', clase: 'warning', icono: 'bi-exclamation-triangle-fill' });
    expect(comp.estado(emp({ diasDisponibles: 0 }))).toEqual({ texto: 'Sin días', clase: 'danger', icono: 'bi-x-circle-fill' });
    const filas: HTMLTableRowElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    expect(filas[0].querySelector('.aviso-dias.warning')?.textContent).toContain('Pocos días');
    expect(filas[0].querySelector('.disponibles.disponibles-warning')).not.toBeNull();
    expect(filas[1].querySelector('.aviso-dias.danger')?.textContent).toContain('Sin días');
    expect(filas[1].querySelector('.disponibles.disponibles-danger')).not.toBeNull();
    expect(filas[2].querySelector('.aviso-dias')).toBeNull();                       // con días suficientes no hay aviso
    expect(filas[2].querySelector('.disponibles-warning, .disponibles-danger')).toBeNull();
  });

  it('las columnas Disponibles y Usados van centradas', async () => {
    await crear([emp({ id: 1 })]);
    const ths: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('thead th'));
    const centrados = ths.filter(th => th.classList.contains('text-center')).map(th => th.textContent!.trim());
    expect(centrados).toEqual(['Disponibles', 'Usados']);
    const celdas: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody td.text-center'));
    expect(celdas.length).toBe(2);
  });

  it('usados = tomados + rebajados', async () => {
    await crear([]);
    expect(comp.usados(emp({ diasTomados: 4, diasRebajados: 3 }))).toBe(7);
    expect(comp.usados(emp({ diasTomados: 0, diasRebajados: 0 }))).toBe(0);
  });

  it('"Por vencer": planilla lo muestra siempre que haya días en riesgo; servicio solo si se pierden en 60 días o menos', async () => {
    await crear([]);
    // planilla, vence lejos: se muestra
    expect(comp.mostrarPorVencer(emp({ tipo_empleado: 'planilla', diasPorVencer: 10, fechaVencimiento: en(200) }))).toBeTrue();
    // servicio, vence lejos: no se muestra (siempre sería igual a "Disponibles")
    expect(comp.mostrarPorVencer(emp({ tipo_empleado: 'servicio', diasPorVencer: 15, fechaVencimiento: en(200) }))).toBeFalse();
    // servicio, vence pronto: sí
    expect(comp.mostrarPorVencer(emp({ tipo_empleado: 'servicio', diasPorVencer: 15, fechaVencimiento: en(30) }))).toBeTrue();
    // sin días por vencer: nunca
    expect(comp.mostrarPorVencer(emp({ tipo_empleado: 'planilla', diasPorVencer: 0, fechaVencimiento: en(10) }))).toBeFalse();
    expect(comp.mostrarPorVencer(emp({ tipo_empleado: 'servicio', diasPorVencer: 0, fechaVencimiento: en(10) }))).toBeFalse();
  });

  it('la columna Departamento solo se muestra si hay varios departamentos', async () => {
    await crear([emp({ id: 1, departamento_id: 10 }), emp({ id: 2, departamento_id: 10 })]);
    expect(comp.mostrarDepartamento).toBeFalse();
    expect(comp.columnas).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(4);
    comp.empleados = [emp({ id: 1, departamento_id: 10 }), emp({ id: 2, departamento_id: 20, departamento_nombre: 'Comercial' })];
    fixture.detectChanges();
    expect(comp.mostrarDepartamento).toBeTrue();
    expect(comp.columnas).toBe(5);
    expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(5);
  });

  it('en la tabla: servicio con vencimiento lejano muestra "—" en Por vencer y planilla muestra los días y la fecha', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Beto', tipo_empleado: 'servicio', diasDisponibles: 14, diasCorrespondientes: 15, diasAcumulados: 0, diasPorVencer: 14, fechaVencimiento: en(300) }),
      emp({ id: 2, nombre_completo: 'Ana', tipo_empleado: 'planilla', diasDisponibles: 22, diasCorrespondientes: 22, diasAcumulados: 10, diasPorVencer: 10, fechaVencimiento: en(100) })
    ]);
    const filas: HTMLTableRowElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    const ultima = (f: HTMLTableRowElement) => f.querySelector('td:last-child')!.textContent!.trim();
    expect(ultima(filas[1])).toBe('—');          // Beto (orden alfabético: Ana, Beto)
    expect(ultima(filas[0])).toContain('10');    // Ana
    expect(filas[0].textContent).toContain('de 22');
    expect(filas[0].textContent).toContain('Incluye 10 del período anterior');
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

  // ---------- Copiar y exportar ----------

  const COLUMNAS = ['Código', 'Empleado', 'Departamento', 'Puesto', 'Tipo', 'Disponibles', 'Usados', 'Por vencer', 'Vence el'];

  it('las filas para exportar traen los mismos datos de la pantalla (Por vencer solo cuando se muestra)', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Beto', codigo: 'EMP-002', tipo_empleado: 'servicio', puesto_nombre: 'Analista', diasDisponibles: 14, diasTomados: 1, diasRebajados: 0, diasPorVencer: 14, fechaVencimiento: en(300) }),
      emp({ id: 2, nombre_completo: 'Ana', codigo: 'EMP-001', tipo_empleado: 'planilla', diasDisponibles: 22, diasTomados: 3, diasRebajados: 2, diasPorVencer: 10, fechaVencimiento: '2099-03-05' })
    ]);
    expect(comp.filasParaExportar()).toEqual([
      ['EMP-001', 'Ana', 'Consultoría', 'Consultora', 'Planilla', 22, 5, 10, '05/03/2099'],
      ['EMP-002', 'Beto', 'Consultoría', 'Analista', 'Servicio', 14, 1, '—', '—']
    ]);
  });

  it('exporta solo lo que se ve: respeta búsqueda, filtro de departamento y orden', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Beto', departamento_id: 20, departamento_nombre: 'Comercial', diasDisponibles: 5 }),
      emp({ id: 2, nombre_completo: 'Ana', departamento_id: 10, diasDisponibles: 22 }),
      emp({ id: 3, nombre_completo: 'Carla', departamento_id: 10, diasDisponibles: 15 })
    ]);
    comp.departamentoId = 10; comp.orden = 'disponibles';
    expect(comp.filasParaExportar().map(f => f[1])).toEqual(['Ana', 'Carla']);
    comp.busqueda = 'carla';
    expect(comp.filasParaExportar().map(f => f[1])).toEqual(['Carla']);
    const reporte = comp.armarReporte();
    expect(reporte.titulo).toBe('Vacaciones del equipo');
    expect(reporte.subtitulo).toContain('Departamento: Consultoría');
    expect(reporte.subtitulo).toContain('Búsqueda: "carla"');
    expect(reporte.subtitulo).toContain('1 empleado(s)');
    expect(reporte.bloques[0].columnas).toEqual(COLUMNAS);
    expect(reporte.bloques[0].filas.length).toBe(1);
  });

  it('sin filtros el subtítulo dice "Todo el equipo"', async () => {
    await crear([emp({ id: 1 })]);
    expect(comp.armarReporte().subtitulo).toBe('Todo el equipo · 1 empleado(s)');
  });

  it('el texto para copiar va separado por tabulaciones, con encabezado, listo para pegar en Excel', async () => {
    await crear([emp({ id: 1, nombre_completo: 'Ana', codigo: 'EMP-001', diasDisponibles: 22, diasTomados: 3, diasRebajados: 2, diasPorVencer: 0 })]);
    const lineas = comp.textoParaCopiar().split('\n');
    expect(lineas.length).toBe(2);
    expect(lineas[0]).toBe(COLUMNAS.join('\t'));
    expect(lineas[1]).toBe(['EMP-001', 'Ana', 'Consultoría', 'Consultora', 'Planilla', 22, 5, '—', '—'].join('\t'));
  });

  it('Copiar manda el texto al portapapeles y muestra un aviso', async () => {
    await crear([emp({ id: 1 }), emp({ id: 2, nombre_completo: 'Beto' })]);
    const escribir = jasmine.createSpy('writeText').and.returnValue(Promise.resolve());
    spyOnProperty(navigator, 'clipboard', 'get').and.returnValue({ writeText: escribir } as any);
    await comp.copiar();
    fixture.detectChanges();
    expect(escribir).toHaveBeenCalledOnceWith(comp.textoParaCopiar());
    expect(fixture.nativeElement.textContent).toContain('Copiado: 2 empleado(s)');
  });

  it('con la lista vacía no copia ni exporta: avisa que no hay datos y los botones están deshabilitados', async () => {
    await crear([]);
    const escribir = jasmine.createSpy('writeText').and.returnValue(Promise.resolve());
    spyOnProperty(navigator, 'clipboard', 'get').and.returnValue({ writeText: escribir } as any);
    await comp.copiar();
    await comp.exportar('excel');
    expect(escribir).not.toHaveBeenCalled();
    expect(alerta).toHaveBeenCalledTimes(2);
    const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.acciones-exportar button'));
    expect(botones.length).toBe(3);
    expect(botones.every(b => b.disabled)).toBeTrue();
  });

  it('hay tres botones: Copiar, Excel y PDF', async () => {
    await crear([emp({ id: 1 })]);
    const textos = Array.from(fixture.nativeElement.querySelectorAll('.acciones-exportar button')).map((b: any) => b.textContent.trim());
    expect(textos).toEqual(['Copiar', 'Excel', 'PDF']);
  });

  it('Excel y PDF generan el archivo sin errores (descarga simulada)', async () => {
    await crear([emp({ id: 1 })]);
    const crearPdf = jasmine.createSpy('createPdf').and.returnValue({ download: jasmine.createSpy('download') });
    (window as any).pdfMake = { createPdf: crearPdf };
    const clic = spyOn(HTMLAnchorElement.prototype, 'click').and.stub();
    await comp.exportar('pdf');
    expect(crearPdf).toHaveBeenCalled();
    const doc = crearPdf.calls.mostRecent().args[0];
    expect(JSON.stringify(doc)).toContain('Vacaciones del equipo');
    expect(JSON.stringify(doc)).toContain('Delmi Guerra');
    await comp.exportar('excel');
    expect(clic).toHaveBeenCalled();
    expect(alerta).not.toHaveBeenCalled();
    expect(comp.exportando).toBeFalse();
  });

  // ---------- Saldo negativo (vacaciones asignadas de más) ----------

  it('un saldo negativo se muestra con el número y la etiqueta "En negativo" (rojo) y avisa que se descontará del siguiente período', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Ana', diasDisponibles: -1, diasEnNegativo: 1, diasCorrespondientes: 15, diasAcumulados: 0, tipo_empleado: 'servicio' }),
      emp({ id: 2, nombre_completo: 'Beto', diasDisponibles: 14, diasPendientesDelPeriodoAnterior: 1, diasCorrespondientes: 15, diasAcumulados: 0, tipo_empleado: 'servicio' })
    ]);
    expect(comp.estado(emp({ diasDisponibles: -1 }))).toEqual({ texto: 'En negativo', clase: 'danger', icono: 'bi-dash-circle-fill' });
    const filas: HTMLTableRowElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    expect(filas[0].querySelector('.disponibles')!.textContent!.trim()).toBe('-1');
    expect(filas[0].querySelector('.disponibles.disponibles-danger')).not.toBeNull();
    expect(filas[0].querySelector('.aviso-dias.danger')!.textContent).toContain('En negativo');
    expect(filas[0].textContent).toContain('Se descontará del siguiente período');
    expect(filas[1].textContent).toContain('Se descontaron 1 pendientes del período anterior');
    expect(filas[1].textContent).not.toContain('En negativo');
  });

  it('el resumen "Sin días disponibles" incluye a quienes están en negativo; ordenar por disponibles los deja al final', async () => {
    await crear([
      emp({ id: 1, nombre_completo: 'Ana', diasDisponibles: -2 }),
      emp({ id: 2, nombre_completo: 'Beto', diasDisponibles: 0 }),
      emp({ id: 3, nombre_completo: 'Carla', diasDisponibles: 12 })
    ]);
    expect(comp.resumen.sinDias).toBe(2);
    comp.orden = 'disponibles';
    expect(comp.visibles.map(e => e.nombre_completo)).toEqual(['Carla', 'Beto', 'Ana']);
  });

  it('al exportar, el negativo sale con su signo', async () => {
    await crear([emp({ id: 1, nombre_completo: 'Ana', diasDisponibles: -1, diasTomados: 16, diasCorrespondientes: 15, diasAcumulados: 0, tipo_empleado: 'servicio' })]);
    expect(comp.filasParaExportar()[0][5]).toBe(-1);
    expect(comp.textoParaCopiar().split('\n')[1].split('\t')[5]).toBe('-1');
  });
});
