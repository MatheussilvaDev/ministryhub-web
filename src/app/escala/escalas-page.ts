import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import type { EscalaResumo, PaginaDeEscalas } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { EscalaApi, type FiltrosDeEscalas, ROTULO_DO_STATUS } from './escala-api';
import { hojeNoMinisterio } from './datas';
import { type DadosDaExportacao, ExportarEscalasFolha } from './exportar-escalas-folha';
import { LinhaDeEscala } from './linha-de-escala';
import { type DadosDosFiltrosDeEscalas, FiltrosDeEscalasFolha } from './filtros-de-escalas-folha';
import { mesParaMontar } from './mes';
import { VisoesDeEscalas } from './visoes-de-escalas';

/** "13/12" de "2026-12-13". */
function diaEMes(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/**
 * Lista de escalas, por data de início. Por padrão, de hoje em diante; filtros de período,
 * status e ministeriado numa folha inferior e "Carregar mais" no fim.
 */
@Component({
  selector: 'app-escalas-page',
  imports: [
    EstadoVazio,
    Esqueleto,
    LinhaDeEscala,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    VisoesDeEscalas,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escalas-page.html',
  styleUrls: ['../shared/lista-page.scss', './escalas-page.scss'],
})
export class EscalasPage {
  private readonly api = inject(EscalaApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly ministeriados = inject(MinisteriadoApi).ativos();

  protected readonly filtros = signal<FiltrosDeEscalas>({});
  /** Volta para a primeira página sempre que os filtros mudam. */
  private readonly pagina = linkedSignal({ source: this.filtros, computation: () => 0 });
  protected readonly resposta = this.api.pagina(
    computed(() => ({ filtros: this.filtros(), pagina: this.pagina() })),
  );

  /** As escalas já carregadas: a página 0 substitui a lista; as seguintes se somam a ela. */
  protected readonly escalas = linkedSignal<PaginaDeEscalas | undefined, EscalaResumo[]>({
    source: () => (this.resposta.hasValue() ? this.resposta.value() : undefined),
    computation: (pagina, anterior) => {
      const jaCarregadas = anterior?.value ?? [];
      if (!pagina) {
        return jaCarregadas;
      }
      return pagina.pagina === 0 ? pagina.conteudo : [...jaCarregadas, ...pagina.conteudo];
    },
  });
  protected readonly temMais = computed(() => {
    const pagina = this.resposta.hasValue() ? this.resposta.value() : undefined;
    return pagina !== undefined && pagina.pagina + 1 < pagina.totalPaginas;
  });
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.resposta.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  /** Os filtros ativos como etiquetas que a pessoa pode tirar com um toque. */
  protected readonly etiquetas = computed(() => {
    const { de, ate, status, ministeriadoId } = this.filtros();
    const etiquetas: { chave: keyof FiltrosDeEscalas; texto: string }[] = [];
    if (de) {
      etiquetas.push({ chave: 'de', texto: `De ${diaEMes(de)}` });
    }
    if (ate) {
      etiquetas.push({ chave: 'ate', texto: `Até ${diaEMes(ate)}` });
    }
    if (status) {
      etiquetas.push({ chave: 'status', texto: ROTULO_DO_STATUS[status] });
    }
    if (ministeriadoId !== undefined) {
      const pagina = this.ministeriados.hasValue() ? this.ministeriados.value() : undefined;
      const nome = pagina?.conteudo.find((m) => m.id === ministeriadoId)?.nome;
      etiquetas.push({ chave: 'ministeriadoId', texto: nome ?? 'Ministeriado' });
    }
    return etiquetas;
  });

  protected nova(): void {
    void this.router.navigate(['nova'], { relativeTo: this.rota });
  }

  /** Começa com o mês do próximo domingo, o mesmo que a visão "Mês" abre. */
  protected exportar(): void {
    this.bottomSheet.open<ExportarEscalasFolha, DadosDaExportacao>(ExportarEscalasFolha, {
      data: { mes: mesParaMontar(hojeNoMinisterio()) },
    });
  }

  protected carregarMais(): void {
    this.pagina.update((pagina) => pagina + 1);
  }

  protected tirarFiltro(chave: keyof FiltrosDeEscalas): void {
    this.filtros.update((filtros) => ({ ...filtros, [chave]: undefined }));
  }

  protected async abrirFiltros(): Promise<void> {
    const pagina = this.ministeriados.hasValue() ? this.ministeriados.value() : undefined;
    const folha = this.bottomSheet.open<
      FiltrosDeEscalasFolha,
      DadosDosFiltrosDeEscalas,
      FiltrosDeEscalas
    >(FiltrosDeEscalasFolha, {
      data: { filtros: this.filtros(), ministeriados: pagina?.conteudo ?? [] },
    });
    const escolhidos = await firstValueFrom(folha.afterDismissed());
    if (escolhidos) {
      this.filtros.set(escolhidos);
    }
  }
}
