import type { Escala, EscalaResumo, Funcao, Ministeriado, SalvarEscala } from '../api/tipos';
import { inicioEFim, partesDe, somarDias } from './datas';

/** O que se repete em todo domingo e vira uma escala nova quando alguém é escalado. */
export interface PadraoDosDomingos {
  titulo: string;
  horaInicio: string;
  horaFim: string;
  local: string;
}

/** Um dia do mês: com escala ou um domingo que ainda não tem nenhuma. */
export interface DiaDoMes {
  data: string;
  escala: Escala | null;
}

/** Onde uma folha do mês grava: na escala que existe ou numa nova, criada só ao salvar. */
export type EscalaDoDia = { escala: Escala } | { escala: null; nova: SalvarEscala };

/** 0 é domingo, como no `Date`. */
function diaDaSemana(data: string): number {
  return new Date(`${data}T00:00:00Z`).getUTCDay();
}

/** O mês (`aaaa-mm`) do próximo domingo: no fim do mês, já é o mês seguinte. Hoje conta. */
export function mesParaMontar(hoje: string): string {
  return somarDias(hoje, (7 - diaDaSemana(hoje)) % 7).slice(0, 7);
}

/** O mês (`aaaa-mm`) alguns meses depois ou antes. */
export function somarMeses(mes: string, meses: number): string {
  const [ano, numero] = mes.split('-').map(Number);
  return new Date(Date.UTC(ano, numero - 1 + meses, 1)).toISOString().slice(0, 7);
}

export function primeiroDia(mes: string): string {
  return `${mes}-01`;
}

export function ultimoDia(mes: string): string {
  return somarDias(primeiroDia(somarMeses(mes, 1)), -1);
}

export function domingosDoMes(mes: string): string[] {
  const inicio = primeiroDia(mes);
  const fim = ultimoDia(mes);
  const domingos: string[] = [];
  let domingo = somarDias(inicio, (7 - diaDaSemana(inicio)) % 7);
  while (domingo <= fim) {
    domingos.push(domingo);
    domingo = somarDias(domingo, 7);
  }
  return domingos;
}

/**
 * As escalas do mês e os domingos sem nenhuma, em ordem. Domingo que já passou sem escala não
 * aparece, porque não dá mais para montar.
 */
export function diasDoMes(mes: string, escalas: Escala[], hoje: string): DiaDoMes[] {
  const comEscala = escalas.map((escala) => ({ data: partesDe(escala.inicio).data, escala }));
  const vazios = domingosDoMes(mes)
    .filter((data) => data >= hoje && !comEscala.some((dia) => dia.data === data))
    .map((data) => ({ data, escala: null }));
  return [...comEscala, ...vazios].sort((a, b) =>
    (a.escala?.inicio ?? a.data).localeCompare(b.escala?.inicio ?? b.data),
  );
}

/**
 * O padrão dos domingos: o título e o local são sempre os do grupo de jovens; o horário é o da
 * última escala de domingo da lista (em ordem de data) ou, sem nenhuma, das 19h às 21h.
 */
export function padraoDosDomingos(
  escalas: Pick<EscalaResumo, 'inicio' | 'fim' | 'status'>[],
): PadraoDosDomingos {
  const ultima = escalas
    .filter(
      (escala) => escala.status !== 'CANCELADA' && diaDaSemana(partesDe(escala.inicio).data) === 0,
    )
    .at(-1);
  return {
    titulo: 'Grupo de Jovens',
    horaInicio: ultima ? partesDe(ultima.inicio).hora : '19:00',
    horaFim: ultima ? partesDe(ultima.fim).hora : '21:00',
    local: 'COC',
  };
}

export function escalaNova(data: string, padrao: PadraoDosDomingos): SalvarEscala {
  return {
    titulo: padrao.titulo,
    ...inicioEFim(data, padrao.horaInicio, padrao.horaFim),
    local: padrao.local || null,
    observacoes: null,
  };
}

/**
 * As funções que o mês mostra: as ativas que alguém exerce e as que já aparecem numa escala,
 * mesmo desativadas depois.
 */
export function funcoesDoMes(
  funcoes: Funcao[],
  ministeriados: Ministeriado[],
  escalas: Escala[],
): Pick<Funcao, 'id' | 'nome'>[] {
  const exercidas = new Set(ministeriados.flatMap((m) => m.funcoes.map((f) => f.funcaoId)));
  const escaladas = escalas.flatMap((escala) => escala.integrantes.flatMap((i) => i.funcoes));
  const visiveis: Pick<Funcao, 'id' | 'nome'>[] = funcoes.filter(
    (funcao) => funcao.ativa && exercidas.has(funcao.id),
  );
  for (const { id, nome } of escaladas) {
    if (!visiveis.some((funcao) => funcao.id === id)) {
      visiveis.push({ id, nome });
    }
  }
  return visiveis;
}

/** Em quantas escalas do mês cada ministeriado está, sem contar as canceladas. */
export function escalasPorPessoa(escalas: Escala[]): ReadonlyMap<number, number> {
  const total = new Map<number, number>();
  for (const escala of escalas.filter(({ status }) => status !== 'CANCELADA')) {
    for (const { ministeriadoId } of escala.integrantes) {
      total.set(ministeriadoId, (total.get(ministeriadoId) ?? 0) + 1);
    }
  }
  return total;
}
