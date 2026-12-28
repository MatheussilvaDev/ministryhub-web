import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';

import type { Musica, PaginaDeMusicas } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { TemaApi } from '../tema/tema-api';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { type FiltrosDeMusicas, MusicaApi } from './musica-api';

/** Espera a pessoa parar de digitar antes de buscar. */
const ESPERA_DA_BUSCA_MS = 300;

/**
 * Repertório: busca por título ou artista, os temas em pílulas logo abaixo (um toque filtra),
 * as músicas em cartões e "Carregar mais" no fim, como a lista de ministeriados.
 */
@Component({
  selector: 'app-musicas-page',
  imports: [Esqueleto, EstadoVazio, MatButtonModule, MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './musicas-page.html',
  styleUrls: ['../shared/lista-page.scss', './musicas-page.scss'],
})
export class MusicasPage {
  private readonly api = inject(MusicaApi);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  private readonly temas = inject(TemaApi).lista(signal(true));
  protected readonly temasAtivos = computed(() =>
    this.temas.hasValue() ? this.temas.value() : [],
  );

  protected readonly busca = signal('');
  private readonly buscaAdiada = toSignal(
    toObservable(this.busca).pipe(debounceTime(ESPERA_DA_BUSCA_MS)),
    { initialValue: '' },
  );
  /** Sem filtro, o backend lista as ativas. */
  protected readonly filtros = signal<FiltrosDeMusicas>({});
  private readonly consultaSemPagina = computed(() => ({
    ...this.filtros(),
    busca: this.buscaAdiada().trim() || undefined,
  }));
  /** Volta para a primeira página sempre que a busca ou os filtros mudam. */
  private readonly pagina = linkedSignal({ source: this.consultaSemPagina, computation: () => 0 });
  protected readonly resposta = this.api.pagina(
    computed(() => ({ filtros: this.consultaSemPagina(), pagina: this.pagina() })),
  );

  /** As músicas já carregadas: a página 0 substitui a lista; as seguintes se somam a ela. */
  protected readonly musicas = linkedSignal<PaginaDeMusicas | undefined, Musica[]>({
    source: () => (this.resposta.hasValue() ? this.resposta.value() : undefined),
    computation: (pagina, anterior) => {
      const jaCarregadas = anterior?.value ?? [];
      if (!pagina) {
        return jaCarregadas;
      }
      return pagina.pagina === 0 ? pagina.conteudo : [...jaCarregadas, ...pagina.conteudo];
    },
  });
  protected readonly total = computed(() =>
    this.resposta.hasValue() ? this.resposta.value()!.totalElementos : undefined,
  );
  protected readonly temMais = computed(() => {
    const pagina = this.resposta.hasValue() ? this.resposta.value() : undefined;
    return pagina !== undefined && pagina.pagina + 1 < pagina.totalPaginas;
  });
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.resposta.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  /** Há busca ou filtro: a lista vazia não quer dizer repertório vazio. */
  protected readonly filtrando = computed(() => {
    const { busca, temaId, ativa } = this.consultaSemPagina();
    return busca !== undefined || temaId !== undefined || ativa === false;
  });

  protected nova(): void {
    void this.router.navigate(['nova'], { relativeTo: this.rota });
  }

  protected carregarMais(): void {
    this.pagina.update((pagina) => pagina + 1);
  }

  /** Um tema por vez; `undefined` volta para todos. */
  protected escolherTema(temaId: number | undefined): void {
    this.filtros.update((filtros) => ({ ...filtros, temaId }));
  }

  /** Sem filtro, o backend lista as ativas; a pílula troca para as desativadas e volta. */
  protected alternarDesativadas(): void {
    this.filtros.update((filtros) => ({
      ...filtros,
      ativa: filtros.ativa === false ? undefined : false,
    }));
  }
}
