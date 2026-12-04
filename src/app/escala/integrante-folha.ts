import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import type {
  Escala,
  Integrante,
  Ministeriado,
  StatusConfirmacao,
  TipoMinisteriado,
} from '../api/tipos';
import { ErroApi } from '../shared/erro-api';
import { EscalaApi } from './escala-api';

export interface DadosDaFolhaDeIntegrante {
  escala: Escala;
  /** `null` para escalar alguém. */
  integrante: Integrante | null;
  /** Ministeriados ativos do ministério, com as funções de cada um. */
  ministeriados: Ministeriado[];
}

/**
 * Salvar e registrar a confirmação acontecem aqui e devolvem a escala atualizada; remover fica
 * com a página, que pede confirmação.
 */
export type ResultadoDaFolhaDeIntegrante = { acao: 'salvo'; escala: Escala } | { acao: 'remover' };

interface OpcaoDeFuncao {
  id: number;
  nome: string;
  tipoMinisteriado: TipoMinisteriado | null | undefined;
}

/**
 * Um integrante da escala, em folha inferior: escolher o ministeriado e as funções dele,
 * registrar a confirmação (escala já realizada só aceita isso) e tirar da escala.
 */
@Component({
  selector: 'app-integrante-folha',
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './integrante-folha.html',
  styleUrls: ['../shared/folha.scss', './integrante-folha.scss'],
})
export class IntegranteFolha {
  protected readonly dados = inject<DadosDaFolhaDeIntegrante>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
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

  protected escolherMinisteriado(id: number): void {
    this.ministeriadoId.set(id);
    this.funcaoIds.set([]);
  }

  protected marcar(funcaoId: number, marcada: boolean): void {
    this.funcaoIds.update((ids) =>
      marcada ? [...ids, funcaoId] : ids.filter((id) => id !== funcaoId),
    );
  }

  protected async salvarFuncoes(): Promise<void> {
    const ministeriadoId = this.ministeriadoId();
    if (ministeriadoId === null) {
      this.erro.set('Escolha quem vai servir.');
      return;
    }
    if (this.funcaoIds().length === 0) {
      this.erro.set('Escolha pelo menos uma função.');
      return;
    }
    await this.chamar(() =>
      this.integrante
        ? this.api.alterarIntegrante(this.dados.escala.id, this.integrante.id, this.funcaoIds())
        : this.api.adicionarIntegrante(this.dados.escala.id, ministeriadoId, this.funcaoIds()),
    );
  }

  /** Confirmado e pendente valem com um toque; a recusa espera o motivo (opcional). */
  protected escolherConfirmacao(status: StatusConfirmacao): void {
    this.confirmacao.set(status);
    if (status !== 'RECUSADO') {
      void this.registrarConfirmacao();
    }
  }

  protected async registrarConfirmacao(): Promise<void> {
    const integrante = this.integrante!;
    const status = this.confirmacao();
    const motivo = status === 'RECUSADO' ? this.motivo().trim() || null : null;
    await this.chamar(() =>
      this.api.registrarConfirmacao(this.dados.escala.id, integrante.id, status, motivo),
    );
  }

  private async chamar(chamada: () => Promise<Escala>): Promise<void> {
    this.salvando.set(true);
    this.erro.set(null);
    try {
      this.folha.dismiss({ acao: 'salvo', escala: await chamada() });
    } catch (erro) {
      if (!(erro instanceof ErroApi)) {
        throw erro;
      }
      this.erro.set(erro.mensagem);
    } finally {
      this.salvando.set(false);
    }
  }

  protected fechar(resultado?: ResultadoDaFolhaDeIntegrante): void {
    this.folha.dismiss(resultado);
  }
}
