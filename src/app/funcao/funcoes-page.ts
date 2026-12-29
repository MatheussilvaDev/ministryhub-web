import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { firstValueFrom } from 'rxjs';

import type { Funcao } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { ChipDeStatus } from '../shared/chip-de-status';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { FuncaoApi, ROTULO_DO_TIPO } from './funcao-api';
import {
  type DadosDaFolhaDeFuncao,
  FuncaoFolha,
  type ResultadoDaFolhaDeFuncao,
} from './funcao-folha';

type Filtro = 'ativas' | 'todas';

/** Funções do ministério (Voz, Violão...): listar, criar, editar, ativar, desativar e excluir. */
@Component({
  selector: 'app-funcoes-page',
  imports: [
    ChipDeStatus,
    Esqueleto,
    EstadoVazio,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatListModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './funcoes-page.html',
  styleUrl: '../shared/lista-page.scss',
})
export class FuncoesPage {
  private readonly api = inject(FuncaoApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  protected readonly ministerios = inject(MinisterioAtual);

  protected readonly rotuloDoTipo = ROTULO_DO_TIPO;
  protected readonly filtro = signal<Filtro>('ativas');
  protected readonly funcoes = this.api.lista(
    computed(() => (this.filtro() === 'ativas' ? true : undefined)),
  );
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.funcoes.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  protected async abrir(funcao: Funcao | null): Promise<void> {
    const folha = this.bottomSheet.open<
      FuncaoFolha,
      DadosDaFolhaDeFuncao,
      ResultadoDaFolhaDeFuncao
    >(FuncaoFolha, { data: { funcao, somenteLeitura: this.ministerios.somenteLeitura() } });
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado === 'salva') {
      this.avisos.sucesso(funcao ? 'Função salva.' : 'Função criada.');
      this.funcoes.reload();
    } else if (funcao && resultado === 'alternarStatus') {
      await this.alternarStatus(funcao);
    } else if (funcao && resultado === 'excluir') {
      await this.excluir(funcao);
    }
  }

  private async alternarStatus(funcao: Funcao): Promise<void> {
    try {
      await this.api.alterarStatus(funcao.id, !funcao.ativa);
      this.avisos.sucesso(funcao.ativa ? 'Função desativada.' : 'Função ativada.');
      this.funcoes.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  private async excluir(funcao: Funcao): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${funcao.nome}?`,
      mensagem:
        'A função some do ministério. Se alguém já tem esta função, desative-a em vez disso.',
      acao: 'Excluir',
      perigo: true,
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.excluir(funcao.id);
      this.avisos.sucesso('Função excluída.');
      this.funcoes.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }
}
