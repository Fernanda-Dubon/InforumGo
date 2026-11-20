import { errorFeriado, esFinDeSemana, mapaFeriados } from './dia-laboral';

describe('días laborables: feriados y fines de semana', () => {
  const feriados = mapaFeriados([
    { fecha: '2026-12-25T06:00:00.000Z', nombre: 'Navidad' },
    { fecha: '2026-12-31', nombre: 'Fin de año' }
  ]);

  it('arma el mapa de feriados por fecha (acepta fecha con hora)', () => {
    expect(feriados.get('2026-12-25')).toBe('Navidad');
    expect(feriados.get('2026-12-31')).toBe('Fin de año');
    expect(feriados.get('2026-12-24')).toBeUndefined();
  });
  it('no deja solicitar cuando la fecha de inicio es feriado', () => {
    const e = errorFeriado('2026-12-25', '2026-12-28', feriados);
    expect(e).toContain('fecha de inicio (25/12/2026)');
    expect(e).toContain('Navidad');
  });
  it('no deja solicitar cuando la fecha de fin es feriado', () => {
    const e = errorFeriado('2026-12-23', '2026-12-31', feriados);
    expect(e).toContain('fecha de fin (31/12/2026)');
    expect(e).toContain('Fin de año');
  });
  it('un feriado en medio del rango sí se permite', () => {
    expect(errorFeriado('2026-12-24', '2026-12-28', feriados)).toBe('');
  });
  it('sin feriados registrados no bloquea nada', () => {
    expect(errorFeriado('2026-12-25', '2026-12-25', new Map())).toBe('');
  });
  it('los fines de semana siguen detectándose', () => {
    expect(esFinDeSemana('2026-12-12')).toBeTrue();
    expect(esFinDeSemana('2026-12-11')).toBeFalse();
  });
});
