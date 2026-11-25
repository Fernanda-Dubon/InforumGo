import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DetallePendientesComponent } from './detalle-pendientes.component';
import { SaldoVacaciones } from '../../core/models/vacaciones.model';

const saldoBase = (detalle: any): SaldoVacaciones => ({
  aniversariosCumplidos: 2, diasCorrespondientes: 15, diasTomados: 0, diasDisponibles: 14, fechaProximoAniversario: '2028-03-10',
  diasQueGanaraProximoAniversario: 15, proyeccionDisponiblesProximoAniversario: 15, detallePendientes: detalle
});

const ASIGNACION = {
  id: 50, fecha_inicio: '2026-06-15', fecha_fin: '2026-06-23', dias: 7, medio_dia: null, motivo: 'Cierre de proyecto',
  asignado_por: 'Delmi Guerra', asignado_en: '2026-06-10T15:00:00.000Z'
};

describe('DetallePendientesComponent', () => {
  let fixture: ComponentFixture<DetallePendientesComponent>;
  const texto = () => (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');

  async function crear(saldo: SaldoVacaciones | null) {
    await TestBed.configureTestingModule({ imports: [DetallePendientesComponent] }).compileComponents();
    fixture = TestBed.createComponent(DetallePendientesComponent);
    fixture.componentInstance.saldo = saldo;
    fixture.detectChanges();
  }

  it('sin días pendientes no muestra nada', async () => {
    await crear(saldoBase({ aplicado: null, porDescontar: null }));
    expect(fixture.nativeElement.querySelector('.detalle-pendientes')).toBeNull();
    TestBed.resetTestingModule();
    await crear(null);
    expect(fixture.nativeElement.querySelector('.detalle-pendientes')).toBeNull();
  });

  it('descuento ya aplicado: dice cuántos días, el período, derecho y usados, y la vacación asignada (quién, cuándo, motivo)', async () => {
    await crear(saldoBase({
      aplicado: { dias: 1, periodo_desde: '2026-03-10', periodo_hasta: '2027-03-10', derecho: 15, usados: 16, pendientes_previos: 0, asignaciones: [ASIGNACION] },
      porDescontar: null
    }));
    const t = texto();
    expect(t).toContain('Se descontaron 1 día(s) al iniciar este período');
    expect(t).toContain('Del 10/03/2026 al 09/03/2027 tenía 15 día(s) por derecho y usó 16');   // el fin se muestra inclusivo
    expect(t).toContain('15/06/2026 al 23/06/2026 (7 día(s))');
    expect(t).toContain('asignadas por Delmi Guerra');
    expect(t).toContain('10/06/2026');
    expect(t).toContain('Motivo: Cierre de proyecto');
    expect(fixture.nativeElement.querySelector('#detalle-por-descontar')).toBeNull();
  });

  it('en negativo ahora: avisa que se descontará al iniciar el siguiente período; sin motivo lo dice', async () => {
    await crear(saldoBase({
      aplicado: null,
      porDescontar: { dias: 2, periodo_desde: '2026-03-10', periodo_hasta: null, derecho: 15, usados: 17, pendientes_previos: 0,
        asignaciones: [{ ...ASIGNACION, motivo: null, medio_dia: 'PM', fecha_fin: '2026-06-15', dias: 0.5 }] }
    }));
    const t = texto();
    expect(t).toContain('Saldo en negativo');
    expect(t).toContain('Se asignaron 2 día(s) más de los disponibles');
    expect(t).toContain('Desde el 10/03/2026 (período actual) tenía 15 día(s) por derecho y usó 17');
    expect(t).toContain('medio día (tarde)');
    expect(t).toContain('sin motivo indicado');
    expect(fixture.nativeElement.querySelector('#detalle-aplicado')).toBeNull();
  });

  it('si no hay vacaciones asignadas en ese período, explica que fueron solicitudes o rebajas de RRHH; incluye los pendientes que ya traía', async () => {
    await crear(saldoBase({
      aplicado: { dias: 3, periodo_desde: '2025-03-10', periodo_hasta: '2027-03-10', derecho: 22, usados: 23, pendientes_previos: 2, asignaciones: [] },
      porDescontar: null
    }));
    const t = texto();
    expect(t).toContain('incluye 2 día(s) pendientes que ya traía de antes');
    expect(t).toContain('No hay vacaciones asignadas por un jefe en ese período');
  });
});
