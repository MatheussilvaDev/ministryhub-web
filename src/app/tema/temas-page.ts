import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { firstValueFrom } from 'rxjs';

import type { Tema } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { ChipDeStatus } from '../shared/chip-de-status';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { TemaApi } from './tema-api';
import { type DadosDaFolhaDeTema, TemaFolha, type ResultadoDaFolhaDeTema } from './tema-folha';

type Filtro = 'ativos' | 'todos';

/**
 * Temas do ministério (Adoração, Conversão...), na ordem da lista. O
 * repertório e as escalas usam esta lista.
 */
@Component({
  selector: 'app-temas-page',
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
  templateUrl: './temas-page.html',
  styleUrl: '../shared/lista-page.scss',
})
export class TemasPage {
  private readonly api = inject(TemaApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  protected readonly ministerios = inject(MinisterioAtual);

  protected readonly filtro = signal<Filtro>('ativos');
  protected readonly temas = this.api.lista(
    computed(() => (this.filtro() === 'ativos' ? true : undefined)),
  );
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.temas.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  protected async abrir(tema: Tema | null): Promise<void> {
    const folha = this.bottomSheet.open<TemaFolha, DadosDaFolhaDeTema, ResultadoDaFolhaDeTema>(
      TemaFolha,
      {
        data: {
          tema,
          proximaOrdem: this.proximaOrdem(),
          somenteLeitura: this.ministerios.somenteLeitura(),
        },
      },
    );
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado === 'salvo') {
      this.avisos.sucesso(tema ? 'Tema salvo.' : 'Tema criado.');
      this.temas.reload();
    } else if (tema && resultado === 'alternarStatus') {
      await this.alternarStatus(tema);
    } else if (tema && resultado === 'excluir') {
      await this.excluir(tema);
    }
  }

  private proximaOrdem(): number {
    const ordens = this.temas.hasValue() ? this.temas.value().map((m) => m.ordem) : [];
    return ordens.length === 0 ? 1 : Math.max(...ordens) + 1;
  }

  private async alternarStatus(tema: Tema): Promise<void> {
    try {
      await this.api.alterarStatus(tema.id, !tema.ativo);
      this.avisos.sucesso(tema.ativo ? 'Tema desativado.' : 'Tema ativado.');
      this.temas.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  private async excluir(tema: Tema): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${tema.nome}?`,
      mensagem:
        'O tema some do ministério. Se ele já está em músicas ou escalas, desative-o em vez disso.',
      acao: 'Excluir',
      perigo: true,
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.excluir(tema.id);
      this.avisos.sucesso('Tema excluído.');
      this.temas.reload();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }
}
