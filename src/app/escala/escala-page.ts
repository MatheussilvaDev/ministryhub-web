import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import type { Escala, Integrante, MusicaDaEscala, StatusConfirmacao } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MinisteriadoApi, ROTULO_DO_TIPO_MINISTERIADO } from '../ministeriado/ministeriado-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { iniciais } from '../shared/iniciais';
import { AvisosDaEscala } from './avisos-da-escala';
import { intervaloFalado } from './datas';
import { EscalaApi, ROTULO_DA_CONFIRMACAO } from './escala-api';
import { EtiquetaDaEscala } from './etiqueta-da-escala';
import {
  type DadosDaFolhaDeIntegrante,
  IntegranteFolha,
  type ResultadoDaFolhaDeIntegrante,
} from './integrante-folha';
import {
  type DadosDaFolhaDeMusica,
  MusicaDaEscalaFolha,
  pedidoDe,
  type ResultadoDaFolhaDeMusica,
} from './musica-da-escala-folha';
import { MusicasDaEscala } from './musicas-da-escala';

/**
 * A escala: dados e ações (editar, publicar) no topo, avisos, integrantes (com funções e
 * confirmação) e músicas na ordem, em cartões lado a lado na tela larga, e no fim cancelar ou
 * excluir. Cada mudança vale na hora e o backend devolve a
 * escala inteira, com os avisos recalculados, que substitui a da tela.
 */
@Component({
  selector: 'app-escala-page',
  imports: [
    AvisosDaEscala,
    DatePipe,
    Esqueleto,
    EstadoVazio,
    EtiquetaDaEscala,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MusicasDaEscala,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escala-page.html',
  styleUrl: './escala-page.scss',
})
export class EscalaPage {
  private readonly api = inject(EscalaApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly ministeriados = inject(MinisteriadoApi).ativos();

  readonly id = input.required<string>();
  /** O mês de onde se veio (`aaaa-mm`), para voltar a ele; sem ele, volta para a lista. */
  readonly mes = input<string>();
  protected readonly voltarPara = computed(() => (this.mes() ? ['..', 'mes'] : ['..']));
  protected readonly parametrosDoMes = computed(() => (this.mes() ? { mes: this.mes() } : {}));
  protected readonly escala = this.api.detalhe(computed(() => Number(this.id())));
  protected readonly rotuloDaConfirmacao = ROTULO_DA_CONFIRMACAO;
  protected readonly corDaConfirmacao: Readonly<Record<StatusConfirmacao, string>> = {
    PENDENTE: 'etiqueta',
    CONFIRMADO: 'etiqueta verde',
    RECUSADO: 'etiqueta laranja',
  };
  protected readonly iniciais = iniciais;
  protected readonly ocupada = signal(false);

  /** Integrantes e músicas mudam só em escala viva: nem cancelada, nem realizada. */
  protected readonly editavel = computed(() => {
    const escala = this.escala.hasValue() ? this.escala.value() : undefined;
    return (
      escala !== undefined &&
      escala.status !== 'CANCELADA' &&
      !escala.realizada &&
      !this.ministerios.somenteLeitura()
    );
  });
  /** A confirmação continua valendo depois da data; só a cancelada não aceita nada. */
  protected readonly confirmavel = computed(() => {
    const escala = this.escala.hasValue() ? this.escala.value() : undefined;
    return (
      escala !== undefined && escala.status !== 'CANCELADA' && !this.ministerios.somenteLeitura()
    );
  });

  /** `19h às 21h`. */
  protected horario(escala: Escala): string {
    return intervaloFalado(escala.inicio, escala.fim);
  }

  /** "5 de 7 confirmaram", contando só quem está ativo. */
  protected resumoDosIntegrantes(escala: Escala): string {
    const ativos = escala.integrantes.filter((integrante) => integrante.ativo);
    if (ativos.length === 0) {
      return 'Ninguém escalado';
    }
    const confirmados = ativos.filter((i) => i.confirmacao === 'CONFIRMADO').length;
    return `${confirmados} de ${ativos.length} ${confirmados === 1 ? 'confirmou' : 'confirmaram'}`;
  }

  protected funcoesDe(integrante: Integrante): string {
    return integrante.funcoes
      .map((funcao) =>
        funcao.tipoMinisteriado === 'PREPARACAO'
          ? `${funcao.nome} (${ROTULO_DO_TIPO_MINISTERIADO.PREPARACAO.toLowerCase()})`
          : funcao.nome,
      )
      .join(' · ');
  }

  protected async abrirIntegrante(escala: Escala, integrante: Integrante | null): Promise<void> {
    const pagina = this.ministeriados.hasValue() ? this.ministeriados.value() : undefined;
    const folha = this.bottomSheet.open<
      IntegranteFolha,
      DadosDaFolhaDeIntegrante,
      ResultadoDaFolhaDeIntegrante
    >(IntegranteFolha, {
      data: { escala, integrante, ministeriados: pagina?.conteudo ?? [] },
    });
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado?.acao === 'salvo') {
      this.escala.value.set(resultado.escala);
    } else if (integrante && resultado?.acao === 'remover') {
      await this.removerIntegrante(escala, integrante);
    }
  }

  private async removerIntegrante(escala: Escala, integrante: Integrante): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Tirar ${integrante.nome} da escala?`,
      mensagem: 'As funções e a confirmação dele nesta escala se perdem.',
      acao: 'Tirar',
      perigo: true,
    });
    if (!confirmou) {
      return;
    }
    await this.executar(async () => {
      await this.api.removerIntegrante(escala.id, integrante.id);
      this.escala.reload();
      return 'Integrante tirado da escala.';
    });
  }

  protected async abrirMusica(escala: Escala, musica: MusicaDaEscala | null): Promise<void> {
    const folha = this.bottomSheet.open<
      MusicaDaEscalaFolha,
      DadosDaFolhaDeMusica,
      ResultadoDaFolhaDeMusica
    >(MusicaDaEscalaFolha, { data: { escala, musica } });
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado) {
      this.escala.value.set(resultado.escala);
    }
  }

  /** Mostra a ordem nova na hora e volta à anterior se o backend recusar. */
  protected async reordenar(escala: Escala, musicas: MusicaDaEscala[]): Promise<void> {
    this.escala.value.set({ ...escala, musicas });
    try {
      this.escala.value.set(await this.api.definirMusicas(escala.id, musicas.map(pedidoDe)));
    } catch (erro) {
      this.escala.value.set(escala);
      this.avisos.erro(erro);
    }
  }

  protected async publicar(escala: Escala): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: 'Publicar a escala?',
      mensagem: 'Depois de publicada, ela não pode ser excluída, só cancelada.',
      acao: 'Publicar',
    });
    if (confirmou) {
      await this.executar(async () => {
        this.escala.value.set(await this.api.publicar(escala.id));
        return 'Escala publicada.';
      });
    }
  }

  protected async cancelar(escala: Escala): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: 'Cancelar a escala?',
      mensagem: 'Ela fica no histórico como cancelada e não aceita mais mudanças.',
      acao: 'Cancelar escala',
      perigo: true,
    });
    if (confirmou) {
      await this.executar(async () => {
        this.escala.value.set(await this.api.cancelar(escala.id));
        return 'Escala cancelada.';
      });
    }
  }

  protected async excluir(escala: Escala): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${escala.titulo}?`,
      mensagem: 'O rascunho, os integrantes e as músicas dele somem.',
      acao: 'Excluir',
      perigo: true,
    });
    if (confirmou) {
      await this.executar(async () => {
        await this.api.excluir(escala.id);
        await this.router.navigate(this.voltarPara(), {
          relativeTo: this.rota,
          queryParams: this.parametrosDoMes(),
        });
        return 'Escala excluída.';
      });
    }
  }

  private async executar(acao: () => Promise<string>): Promise<void> {
    this.ocupada.set(true);
    try {
      this.avisos.sucesso(await acao());
    } catch (erro) {
      this.avisos.erro(erro);
    } finally {
      this.ocupada.set(false);
    }
  }
}
