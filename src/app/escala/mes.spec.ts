import { umIntegrante, umMinisteriado, umaEscala, umaFuncao } from '../testes';
import {
  diasDoMes,
  domingosDoMes,
  escalaNova,
  escalasPorPessoa,
  funcoesDoMes,
  mesParaMontar,
  padraoDaUltima,
  somarMeses,
  ultimoDia,
} from './mes';

describe('mes das escalas', () => {
  it('lista os domingos do mes, inclusive quando comeca ou termina num domingo', () => {
    expect(domingosDoMes('2027-01')).toEqual([
      '2027-01-03',
      '2027-01-10',
      '2027-01-17',
      '2027-01-24',
      '2027-01-31',
    ]);
    expect(domingosDoMes('2026-11')[0]).toBe('2026-11-01');
  });

  it('abre no mes do proximo domingo, contando hoje', () => {
    expect(mesParaMontar('2026-12-29')).toBe('2027-01');
    expect(mesParaMontar('2026-12-27')).toBe('2026-12');
    expect(mesParaMontar('2026-12-22')).toBe('2026-12');
  });

  it('soma meses na virada do ano e acha o ultimo dia', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01');
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(ultimoDia('2028-02')).toBe('2028-02-29');
  });

  it('junta as escalas com os domingos vazios, sem os que ja passaram', () => {
    const luau = umaEscala({ id: 1, inicio: '2027-01-15T20:00:00-03:00' });
    const domingo = umaEscala({ id: 2, inicio: '2027-01-17T19:00:00-03:00' });

    const dias = diasDoMes('2027-01', [luau, domingo], '2027-01-10');

    expect(dias.map((dia) => [dia.data, dia.escala?.id])).toEqual([
      ['2027-01-10', undefined],
      ['2027-01-15', 1],
      ['2027-01-17', 2],
      ['2027-01-24', undefined],
      ['2027-01-31', undefined],
    ]);
  });

  it('o padrao vem do ultimo domingo que nao foi cancelado', () => {
    const domingo = umaEscala({ titulo: 'Grupo de jovens' });
    const sexta = umaEscala({ titulo: 'Luau', inicio: '2026-12-18T20:00:00-03:00' });
    const cancelada = umaEscala({
      titulo: 'Outra',
      status: 'CANCELADA',
      inicio: '2026-12-20T19:00:00-03:00',
    });

    const padrao = padraoDaUltima([domingo, sexta, cancelada])!;

    expect(padrao).toEqual({
      titulo: 'Grupo de jovens',
      horaInicio: '19:00',
      horaFim: '21:00',
      local: 'Igreja Matriz',
    });
    expect(escalaNova('2027-01-03', { ...padrao, local: '' })).toEqual({
      titulo: 'Grupo de jovens',
      inicio: '2027-01-03T19:00:00-03:00',
      fim: '2027-01-03T21:00:00-03:00',
      local: null,
      observacoes: null,
    });
    expect(padraoDaUltima([sexta])).toBeNull();
  });

  it('mostra as funcoes que alguem exerce e as que ja estao numa escala', () => {
    const funcoes = [
      umaFuncao({ id: 1, nome: 'Violão' }),
      umaFuncao({ id: 9, nome: 'Teclado' }),
      umaFuncao({ id: 2, nome: 'Voz', ativa: false }),
    ];

    expect(
      funcoesDoMes(funcoes, [umMinisteriado()], [umaEscala({ integrantes: [umIntegrante()] })]).map(
        (funcao) => funcao.nome,
      ),
    ).toEqual(['Violão', 'Voz']);
  });

  it('conta as escalas de cada pessoa sem as canceladas', () => {
    const integrantes = [umIntegrante({ ministeriadoId: 5 })];
    const total = escalasPorPessoa([
      umaEscala({ integrantes }),
      umaEscala({ integrantes }),
      umaEscala({ integrantes, status: 'CANCELADA' }),
    ]);
    expect(total.get(5)).toBe(2);
  });
});
