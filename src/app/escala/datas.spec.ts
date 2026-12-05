import { diaSeguinte, hojeNoMinisterio, inicioEFim, partesDe, paraIso, somarDias } from './datas';

describe('datas da escala', () => {
  it('monta o ISO no offset do ministerio e separa de volta', () => {
    expect(paraIso('2026-12-13', '19:00')).toBe('2026-12-13T19:00:00-03:00');
    expect(partesDe('2026-12-13T19:30:00-03:00')).toEqual({ data: '2026-12-13', hora: '19:30' });
  });

  it('fim antes do inicio termina no dia seguinte, inclusive na virada do ano', () => {
    expect(inicioEFim('2026-12-13', '19:00', '21:00')).toEqual({
      inicio: '2026-12-13T19:00:00-03:00',
      fim: '2026-12-13T21:00:00-03:00',
    });
    expect(inicioEFim('2026-12-31', '22:00', '02:00').fim).toBe('2027-01-01T02:00:00-03:00');
    expect(diaSeguinte('2028-02-28')).toBe('2028-02-29');
  });

  it('hoje e o dia em Sao Paulo, mesmo depois da meia-noite em UTC', () => {
    expect(hojeNoMinisterio(new Date('2026-12-14T01:30:00Z'))).toBe('2026-12-13');
  });

  it('soma dias atravessando o mes e o ano', () => {
    expect(somarDias('2026-12-28', 7)).toBe('2027-01-04');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});
