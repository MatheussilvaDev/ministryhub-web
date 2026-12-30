import type { Integrante } from '../api/tipos';
import { umIntegrante, umaEscala } from '../testes';
import { textoDasEscalas } from './exportar';

const FUNCOES: Record<string, Integrante['funcoes'][number]> = {
  Voz: { id: 1, nome: 'Voz', tipo: 'VOZ', tipoMinisteriado: 'SERVO' },
  Violão: { id: 2, nome: 'Violão', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' },
  Baixo: { id: 3, nome: 'Baixo', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' },
  Bateria: { id: 4, nome: 'Bateria', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' },
  Cajon: { id: 5, nome: 'Cajon', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' },
  Flauta: { id: 6, nome: 'Flauta', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' },
};

const na = (nome: string, ...funcoes: string[]) =>
  umIntegrante({ nome, funcoes: funcoes.map((funcao) => FUNCOES[funcao]) });

function escalaDe(data: string, ...integrantes: Integrante[]) {
  return umaEscala({ inicio: `${data}T19:00:00-03:00`, integrantes });
}

describe('textoDasEscalas', () => {
  it('monta o texto do grupo, com uma linha em branco entre as escalas', () => {
    const texto = textoDasEscalas([
      escalaDe(
        '2026-12-06',
        na('Ana Luiza Secati', 'Voz'),
        na('Gabriel Firmino', 'Voz'),
        na('Iza Caetano', 'Voz'),
        na('Duda Bonfim', 'Violão'),
        na('Paulinho JST', 'Cajon'),
      ),
      escalaDe(
        '2026-12-13',
        na('Gabriel Firmino', 'Voz'),
        na('Iza Caetano', 'Voz'),
        na('Kauan Silva', 'Violão'),
        na('Matheus Pereira', 'Violão'),
        na('Paulinho JST', 'Baixo'),
        na('Pedro Bonfim', 'Bateria'),
      ),
    ]);

    expect(texto).toBe(`*Escala 06/12*
*Momento ES*: Mini IDE
*Vozes*: @Ana Luiza Secati, @Gabriel Firmino e @Iza Caetano
*Violão*: @Duda Bonfim
*Cajon*: @Paulinho JST

*Escala 13/12*
*Momento ES*: Mini IDE
*Vozes*: @Gabriel Firmino e @Iza Caetano
*Violão*: Matheus&Kauan
*Bateria*: @Pedro Bonfim
*Baixo*: @Paulinho JST`);
  });

  it('so junta Matheus e Kauan quando os dois estao no violao', () => {
    const texto = textoDasEscalas([
      escalaDe('2026-12-06', na('Kauan Silva', 'Voz'), na('Matheus Pereira', 'Violão', 'Voz')),
      escalaDe(
        '2026-12-13',
        na('Duda Bonfim', 'Violão'),
        na('Kauan Silva', 'Violão'),
        na('Matheus Pereira', 'Violão'),
      ),
    ]);

    expect(texto).toContain('*Vozes*: @Kauan Silva e @Matheus Pereira\n*Violão*: @Matheus Pereira');
    expect(texto).toContain('*Violão*: Matheus&Kauan e @Duda Bonfim');
  });

  it('deixa de fora quem recusou, usa Voz para uma pessoa e poe outras funcoes no fim', () => {
    const texto = textoDasEscalas([
      escalaDe('2026-12-06', na('Ana', 'Voz'), na('Bia', 'Flauta'), na('Caio', 'Baixo'), {
        ...na('Duda', 'Violão'),
        confirmacao: 'RECUSADO',
      }),
    ]);

    expect(texto).toBe(
      '*Escala 06/12*\n*Momento ES*: Mini IDE\n*Voz*: @Ana\n*Baixo*: @Caio\n*Flauta*: @Bia',
    );
  });
});
