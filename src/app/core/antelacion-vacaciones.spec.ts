import { errorAntelacionVacaciones, fechaCorta, fechaMinimaInicioVacaciones } from './antelacion-vacaciones';

// Honduras = UTC-6, sin horario de verano
const hn = (fecha: string, hhmm: string) => new Date(`${fecha}T${hhmm}:00-06:00`);

describe('antelación para solicitar vacaciones (2 días)', () => {
  it('la fecha mínima es 2 días después de hoy', () => {
    expect(fechaMinimaInicioVacaciones(hn('2026-11-18', '10:00'))).toBe('2026-11-20');
    expect(fechaMinimaInicioVacaciones(hn('2026-12-30', '10:00'))).toBe('2027-01-01');
  });
  it('usa la fecha de Honduras: a las 8 p. m. todavía es el mismo día aunque en UTC ya sea el siguiente', () => {
    expect(fechaMinimaInicioVacaciones(hn('2026-11-18', '20:00'))).toBe('2026-11-20');
    expect(fechaMinimaInicioVacaciones(hn('2026-11-18', '23:59'))).toBe('2026-11-20');
    expect(fechaMinimaInicioVacaciones(hn('2026-11-19', '00:00'))).toBe('2026-11-21');
  });
  it('acepta justo 2 días de anticipación o más, y rechaza menos', () => {
    const ahora = hn('2026-11-18', '10:00');
    expect(errorAntelacionVacaciones('2026-11-20', ahora)).toBe('');
    expect(errorAntelacionVacaciones('2026-12-01', ahora)).toBe('');
    expect(errorAntelacionVacaciones('2026-11-19', ahora)).toContain('al menos 2 días de anticipación');
    expect(errorAntelacionVacaciones('2026-11-18', ahora)).not.toBe('');
  });
  it('el mensaje indica la fecha mínima en formato día/mes/año', () => {
    expect(errorAntelacionVacaciones('2026-11-19', hn('2026-11-18', '10:00'))).toContain('20/11/2026');
    expect(fechaCorta('2026-01-05')).toBe('05/01/2026');
  });
});
