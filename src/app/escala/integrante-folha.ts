import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type {
  Escala,
  Integrante,
  Ministeriado,
  StatusConfirmacao,
  TipoMinisteriado,
} from '../api/tipos';
import { ROTULO_DO_TIPO_MINISTERIADO } from '../ministeriado/ministeriado-api';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import { ErroApi } from '../shared/erro-api';
import { iniciais } from '../shared/iniciais';
import { semAcento } from '../shared/sem-acento';
import { EscalaApi } from './escala-api';

export interface DadosDaFolhaDeIntegrante {
  escala: Escala;
  /** `null` para escalar alguém. */
  integrante: Integrante | null;
  /** Ministeriados ativos do ministério, com as funções de cada um. */
  ministeriados: Ministeriado[];
}

/**
 * Salvar acontece aqui e devolve a escala atualizada; remover fica com a página, que pede
 * confirmação.
 */
export type ResultadoDaFolhaDeIntegrante = { acao: 'salvo'; escala: Escala } | { acao: 'remover' };

interface OpcaoDeFuncao {
  id: number;
  nome: string;
  tipoMinisteriado: TipoMinisteriado | null | undefined;
}

/** Quantas pessoas aparecem de uma vez; as outras, pela busca. */
const MAXIMO_NA_LISTA = 5;

/**
 * Um integrante da escala, em folha: escolher o ministeriado e as funções dele, registrar a
 * confirmação (escala já realizada só aceita isso) e tirar da escala. Um só "Salvar" grava o
 * que mudou.
 */
@Component({
  selector: 'app-integrante-folha',
  imports: [BotaoSalvar, CabecalhoDaFolha, Campo, Controle, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './integrante-folha.html',
})
export class IntegranteFolha {
  protected readonly dados = inject<DadosDaFolhaDeIntegrante>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha =
    inject<MatBottomSheetRef<IntegranteFolha, ResultadoDaFolhaDeIntegrante>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);

  protected readonly integrante = this.dados.integrante;
  /** Escala realizada: só a confirmação muda. */
  protected readonly soConfirmacao = this.dados.escala.realizada;

  /** Quem ainda não está na escala. */
  protected readonly disponiveis = this.dados.ministeriados.filter(
    (ministeriado) =>
      !this.dados.escala.integrantes.some((outro) => outro.ministeriadoId === ministeriado.id),
  );
  protected readonly iniciais = iniciais;
  protected readonly busca = signal('');
  /** Os primeiros que a busca acha; quem já foi escolhido continua à vista. */
  protected readonly encontrados = computed(() => {
    const texto = semAcento(this.busca().trim());
    const escolhido = this.ministeriadoId();
    const achados = this.disponiveis.filter((m) => semAcento(m.nome).includes(texto));
    const mostrados = achados.slice(0, MAXIMO_NA_LISTA);
    if (escolhido !== null && !mostrados.some((m) => m.id === escolhido)) {
      mostrados.unshift(...this.disponiveis.filter((m) => m.id === escolhido));
    }
    return { mostrados, escondidos: achados.filter((m) => !mostrados.includes(m)).length };
  });
  protected readonly ministeriadoId = signal<number | null>(
    this.integrante?.ministeriadoId ?? null,
  );
  protected readonly funcaoIds = signal<number[]>(
    this.integrante?.funcoes.map((funcao) => funcao.id) ?? [],
  );

  /**
   * As funções que dá para marcar: as ativas do ministeriado e as que ele já tem nesta escala
   * (o backend mantém essas mesmo desativadas ou tiradas dele depois).
   */
  protected readonly opcoes = computed<OpcaoDeFuncao[]>(() => {
    const ministeriado = this.dados.ministeriados.find((m) => m.id === this.ministeriadoId());
    const opcoes: OpcaoDeFuncao[] = (ministeriado?.funcoes ?? [])
      .filter((funcao) => funcao.funcaoAtiva)
      .map((funcao) => ({
        id: funcao.funcaoId,
        nome: funcao.nome,
        tipoMinisteriado: funcao.tipoMinisteriado,
      }));
    for (const funcao of this.integrante?.funcoes ?? []) {
      if (!opcoes.some((opcao) => opcao.id === funcao.id)) {
        opcoes.push({
          id: funcao.id,
          nome: funcao.nome,
          tipoMinisteriado: funcao.tipoMinisteriado,
        });
      }
    }
    return opcoes;
  });

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly confirmacao = signal<StatusConfirmacao>(
    this.integrante?.confirmacao ?? 'PENDENTE',
  );
  protected readonly motivo = signal(this.integrante?.motivoRecusa ?? '');

  protected readonly confirmacoes = [
    { valor: 'CONFIRMADO', rotulo: 'Confirmado', classe: 'sim' },
    { valor: 'PENDENTE', rotulo: 'Pendente', classe: '' },
    { valor: 'RECUSADO', rotulo: 'Recusado', classe: 'nao' },
  ] as const;

  /** "Voz (em preparação)" ou só "Voz". */
  protected nomeComSituacao(funcao: Pick<OpcaoDeFuncao, 'nome' | 'tipoMinisteriado'>): string {
    return funcao.tipoMinisteriado === 'PREPARACAO'
      ? `${funcao.nome} (${ROTULO_DO_TIPO_MINISTERIADO.PREPARACAO.toLowerCase()})`
      : funcao.nome;
  }

  protected funcoesDe(ministeriado: Ministeriado): string {
    return ministeriado.funcoes
      .filter((funcao) => funcao.funcaoAtiva)
      .map((funcao) => this.nomeComSituacao(funcao))
      .join(' · ');
  }

  /** Quem só tem uma função já fica com ela marcada. */
  protected escolherMinisteriado(id: number): void {
    this.ministeriadoId.set(id);
    const opcoes = this.opcoes();
    this.funcaoIds.set(opcoes.length === 1 ? [opcoes[0].id] : []);
  }

  protected marcar(funcaoId: number, marcada: boolean): void {
    this.funcaoIds.update((ids) =>
      marcada ? [...ids, funcaoId] : ids.filter((id) => id !== funcaoId),
    );
  }

  /**
   * O integrante e a escala como estão no backend: funções e confirmação são duas chamadas, e a
   * segunda pode falhar depois de a primeira valer.
   */
  private gravado = this.integrante;
  private escalaGravada: Escala | null = null;

  protected async salvar(evento: Event): Promise<void> {
    evento.preventDefault();
    const ministeriadoId = this.ministeriadoId();
    if (ministeriadoId === null) {
      this.erro.set('Escolha quem vai servir.');
      return;
    }
    if (!this.soConfirmacao && this.funcaoIds().length === 0) {
      this.erro.set('Escolha pelo menos uma função.');
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    try {
      if (this.integrante) {
        await this.gravarMudancas(this.integrante.id);
      } else {
        this.escalaGravada = await this.api.adicionarIntegrante(
          this.dados.escala.id,
          ministeriadoId,
          this.funcaoIds(),
        );
      }
      this.fechar();
    } catch (erro) {
      if (!(erro instanceof ErroApi)) {
        throw erro;
      }
      this.erro.set(erro.mensagem);
    } finally {
      this.salvando.set(false);
    }
  }

  /** Chama o backend só para o que mudou: as funções, a confirmação ou as duas. */
  private async gravarMudancas(id: number): Promise<void> {
    if (!this.soConfirmacao && this.mudouFuncoes()) {
      this.guardar(
        id,
        await this.api.alterarIntegrante(this.dados.escala.id, id, this.funcaoIds()),
      );
    }
    const status = this.confirmacao();
    const motivo = status === 'RECUSADO' ? this.motivo().trim() || null : null;
    if (status !== this.gravado?.confirmacao || motivo !== (this.gravado.motivoRecusa ?? null)) {
      this.guardar(
        id,
        await this.api.registrarConfirmacao(this.dados.escala.id, id, status, motivo),
      );
    }
  }

  private guardar(id: number, escala: Escala): void {
    this.escalaGravada = escala;
    this.gravado = escala.integrantes.find((integrante) => integrante.id === id) ?? null;
    // Tocar fora fecharia sem avisar a página do que já foi gravado: daqui em diante, só no botão.
    this.folha.disableClose = true;
  }

  private mudouFuncoes(): boolean {
    const antes = this.gravado?.funcoes.map((funcao) => funcao.id) ?? [];
    const agora = this.funcaoIds();
    return antes.length !== agora.length || antes.some((id) => !agora.includes(id));
  }

  /** Fecha devolvendo a escala, se alguma coisa foi gravada. */
  protected fechar(): void {
    this.folha.dismiss(
      this.escalaGravada ? { acao: 'salvo', escala: this.escalaGravada } : undefined,
    );
  }
}
