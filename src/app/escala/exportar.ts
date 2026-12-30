import type { Escala, Integrante } from '../api/tipos';
import { semAcento } from '../shared/sem-acento';
import { partesDe } from './datas';

/** Quem conduz o momento do Espírito Santo: sempre o mesmo grupo, fora das escalas. */
const MOMENTO_ES = 'Mini IDE';

/** A ordem das funções no texto, depois das vozes. As que não estão aqui vêm no fim. */
const ORDEM_DAS_FUNCOES = ['violao', 'guitarra', 'teclado', 'cajon', 'bateria', 'baixo'];

/** O texto para colar no grupo do WhatsApp: um bloco por escala, com uma linha em branco entre eles. */
export function textoDasEscalas(escalas: Escala[]): string {
  return escalas.map(blocoDaEscala).join('\n\n');
}

/** O WhatsApp mostra em negrito o que está entre asteriscos. */
function negrito(titulo: string): string {
  return `*${titulo}*`;
}

function blocoDaEscala(escala: Escala): string {
  const [, mes, dia] = partesDe(escala.inicio).data.split('-');
  return [
    negrito(`Escala ${dia}/${mes}`),
    `${negrito('Momento ES')}: ${MOMENTO_ES}`,
    ...linhasDasFuncoes(escala),
  ].join('\n');
}

/** "*Vozes*: @Ana e @Bia", uma linha por função. Quem recusou não vai servir e fica de fora. */
function linhasDasFuncoes(escala: Escala): string[] {
  const porFuncao = new Map<number, { nome: string; voz: boolean; pessoas: string[] }>();
  for (const integrante of escala.integrantes.filter((i) => i.confirmacao !== 'RECUSADO')) {
    for (const { id, nome, tipo } of integrante.funcoes) {
      const funcao = porFuncao.get(id) ?? { nome, voz: tipo === 'VOZ', pessoas: [] };
      funcao.pessoas.push(integrante.nome);
      porFuncao.set(id, funcao);
    }
  }
  return [...porFuncao.values()]
    .sort((a, b) => posicao(a) - posicao(b) || a.nome.localeCompare(b.nome, 'pt-BR'))
    .map(
      ({ nome, pessoas }) =>
        `${negrito(rotulo(nome, pessoas.length))}: ${emLista(mencoes(nome, pessoas))}`,
    );
}

function posicao({ nome, voz }: { nome: string; voz: boolean }): number {
  if (voz) {
    return -1;
  }
  const indice = ORDEM_DAS_FUNCOES.indexOf(semAcento(nome));
  return indice === -1 ? ORDEM_DAS_FUNCOES.length : indice;
}

function rotulo(funcao: string, pessoas: number): string {
  return semAcento(funcao) === 'voz' && pessoas > 1 ? 'Vozes' : funcao;
}

/** `@Nome` de cada pessoa. Matheus e Kauan juntos no violão viram "Matheus&Kauan" (piada interna). */
function mencoes(funcao: string, pessoas: Integrante['nome'][]): string[] {
  if (semAcento(funcao) === 'violao') {
    const matheus = pessoas.find((nome) => primeiroNome(nome) === 'matheus');
    const kauan = pessoas.find((nome) => primeiroNome(nome) === 'kauan');
    if (matheus && kauan) {
      const outros = pessoas.filter((nome) => nome !== matheus && nome !== kauan);
      return ['Matheus&Kauan', ...outros.map((nome) => `@${nome}`)];
    }
  }
  return pessoas.map((nome) => `@${nome}`);
}

function primeiroNome(nome: string): string {
  return semAcento(nome).trim().split(/\s+/)[0];
}

/** "a", "a e b", "a, b e c". */
function emLista(itens: string[]): string {
  return itens.length < 2
    ? itens.join('')
    : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}
