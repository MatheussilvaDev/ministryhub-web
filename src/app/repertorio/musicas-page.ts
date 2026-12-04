import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime, firstValueFrom } from 'rxjs';

import type { Musica, PaginaDeMusicas } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MomentoApi } from '../momento/momento-api';
import { ChipDeStatus } from '../shared/chip-de-status';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { type DadosDosFiltrosDeMusicas, FiltrosDeMusicasFolha } from './filtros-de-musicas-folha';
import { type FiltrosDeMusicas, MusicaApi } from './musica-api';

/** Espera a pessoa parar de digitar antes de buscar. */
const ESPERA_DA_BUSCA_MS = 300;

/**
 * Repertório: busca por título ou artista, filtros em folha inferior (momento, ativas ou
 * desativadas) e "Carregar mais" no fim, como a lista de ministeriados.
 */
@Component({
  selector: 'app-musicas-page',
  imports: [
    ChipDeStatus,
    Esqueleto,
    EstadoVazio,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './musicas-page.html',
  styleUrl: '../shared/lista-page.scss',
})
export class MusicasPage {
  private readonly api = inject(MusicaApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  private readonly momentos = inject(MomentoApi).lista(signal(undefined));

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

  /** Os filtros ativos como etiquetas que a pessoa pode tirar com um toque. */
  protected readonly etiquetas = computed(() => {
    const { momentoId, ativa } = this.filtros();
    const etiquetas: { chave: keyof FiltrosDeMusicas; texto: string }[] = [];
    if (ativa === false) {
      etiquetas.push({ chave: 'ativa', texto: 'Desativadas' });
    }
    if (momentoId !== undefined) {
      const nome = this.momentos.value().find((momento) => momento.id === momentoId)?.nome;
      etiquetas.push({ chave: 'momentoId', texto: nome ?? 'Momento' });
    }
    return etiquetas;
  });

  protected nova(): void {
    void this.router.navigate(['nova'], { relativeTo: this.rota });
  }

  protected carregarMais(): void {
    this.pagina.update((pagina) => pagina + 1);
  }

  protected tirarFiltro(chave: keyof FiltrosDeMusicas): void {
    this.filtros.update((filtros) => ({ ...filtros, [chave]: undefined }));
  }

  protected async abrirFiltros(): Promise<void> {
    const folha = this.bottomSheet.open<
      FiltrosDeMusicasFolha,
      DadosDosFiltrosDeMusicas,
      FiltrosDeMusicas
    >(FiltrosDeMusicasFolha, {
      data: { filtros: this.filtros(), momentos: this.momentos.value() },
    });
    const escolhidos = await firstValueFrom(folha.afterDismissed());
    if (escolhidos) {
      this.filtros.set(escolhidos);
    }
  }

  /** "Franz Gruber · Tom G", com o que houver. */
  protected subtitulo(musica: Musica): string {
    return [musica.artista, musica.tomOriginal && `Tom ${musica.tomOriginal}`]
      .filter(Boolean)
      .join(' · ');
  }
}
