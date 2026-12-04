import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { firstValueFrom } from 'rxjs';

import type { MomentoLiturgico } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { ChipDeStatus } from '../shared/chip-de-status';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { MomentoApi } from './momento-api';
import {
  type DadosDaFolhaDeMomento,
  MomentoFolha,
  type ResultadoDaFolhaDeMomento,
} from './momento-folha';

type Filtro = 'ativos' | 'todos';

/**
 * Momentos litúrgicos do ministério (Entrada, Comunhão...), na ordem da celebração. O
 * repertório e as escalas usam esta lista.
 */
@Component({
  selector: 'app-momentos-page',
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
  templateUrl: './momentos-page.html',
  styleUrl: '../shared/lista-page.scss',
})
export class MomentosPage {
  private readonly api = inject(MomentoApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  protected readonly ministerios = inject(MinisterioAtual);

  protected readonly filtro = signal<Filtro>('ativos');
  protected readonly momentos = this.api.lista(
    computed(() => (this.filtro() === 'ativos' ? true : undefined)),
  );
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.momentos.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  protected async abrir(momento: MomentoLiturgico | null): Promise<void> {
    const folha = this.bottomSheet.open<
      MomentoFolha,
      DadosDaFolhaDeMomento,
      ResultadoDaFolhaDeMomento
    >(MomentoFolha, {
      data: {
        momento,
        proximaOrdem: this.proximaOrdem(),
        somenteLeitura: this.ministerios.somenteLeitura(),
      },
    });
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado === 'salvo') {
      this.avisos.sucesso(momento ? 'Momento salvo.' : 'Momento criado.');
      this.momentos.reload();
    } else if (momento && resultado === 'alternarStatus') {
      await this.alternarStatus(momento);
    } else if (momento && resultado === 'excluir') {
      await this.excluir(momento);
    }
  }

  private proximaOrdem(): number {
    const ordens = this.momentos.hasValue() ? this.momentos.value().map((m) => m.ordem) : [];
    return ordens.length === 0 ? 1 : Math.max(...ordens) + 1;
  }

  private async alternarStatus(momento: MomentoLiturgico): Promise<void> {
    try {
      await this.api.alterarStatus(momento.id, !momento.ativo);
      this.avisos.sucesso(momento.ativo ? 'Momento desativado.' : 'Momento ativado.');
      this.momentos.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  private async excluir(momento: MomentoLiturgico): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${momento.nome}?`,
      mensagem:
        'O momento some do ministério. Se ele já está em músicas ou escalas, desative-o em vez disso.',
      acao: 'Excluir',
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.excluir(momento.id);
      this.avisos.sucesso('Momento excluído.');
      this.momentos.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }
}
