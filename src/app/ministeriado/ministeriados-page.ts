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

import type { Ministeriado, PaginaDeMinisteriados } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { FuncaoApi } from '../funcao/funcao-api';
import { ChipDeStatus } from '../shared/chip-de-status';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { type DadosDosFiltros, FiltrosFolha } from './filtros-folha';
import {
  type FiltrosDeMinisteriados,
  MinisteriadoApi,
  ROTULO_DO_TIPO_MINISTERIADO,
} from './ministeriado-api';

/** Espera a pessoa parar de digitar antes de buscar. */
const ESPERA_DA_BUSCA_MS = 300;

/**
 * Lista de ministeriados: busca por nome, filtros em folha inferior (função, situação,
 * servo/preparação) e "Carregar mais" no fim, em vez de números de página.
 */
@Component({
  selector: 'app-ministeriados-page',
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
  templateUrl: './ministeriados-page.html',
  styleUrls: ['../shared/lista-page.scss', './ministeriados-page.scss'],
})
export class MinisteriadosPage {
  private readonly api = inject(MinisteriadoApi);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  protected readonly rotuloDoTipo = ROTULO_DO_TIPO_MINISTERIADO;
  private readonly funcoes = inject(FuncaoApi).lista(signal(undefined));

  protected readonly busca = signal('');
  private readonly buscaAdiada = toSignal(
    toObservable(this.busca).pipe(debounceTime(ESPERA_DA_BUSCA_MS)),
    { initialValue: '' },
  );
  /** Começa mostrando só os ativos, que são os que o coordenador procura no dia a dia. */
  protected readonly filtros = signal<FiltrosDeMinisteriados>({ status: 'ATIVO' });
  private readonly consultaSemPagina = computed(() => ({
    ...this.filtros(),
    nome: this.buscaAdiada().trim() || undefined,
  }));
  /** Volta para a primeira página sempre que a busca ou os filtros mudam. */
  private readonly pagina = linkedSignal({ source: this.consultaSemPagina, computation: () => 0 });
  protected readonly resposta = this.api.pagina(
    computed(() => ({ filtros: this.consultaSemPagina(), pagina: this.pagina() })),
  );

  /**
   * Os ministeriados já carregados. A página 0 substitui a lista; as seguintes se somam a ela.
   * Enquanto uma página carrega, a lista anterior continua na tela.
   */
  protected readonly ministeriados = linkedSignal<
    PaginaDeMinisteriados | undefined,
    Ministeriado[]
  >({
    source: () => (this.resposta.hasValue() ? this.resposta.value() : undefined),
    computation: (pagina, anterior) => {
      const jaCarregados = anterior?.value ?? [];
      if (!pagina) {
        return jaCarregados;
      }
      return pagina.pagina === 0 ? pagina.conteudo : [...jaCarregados, ...pagina.conteudo];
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
    const { funcaoId, status, tipo } = this.filtros();
    const etiquetas: { chave: keyof FiltrosDeMinisteriados; texto: string }[] = [];
    if (status) {
      etiquetas.push({ chave: 'status', texto: status === 'ATIVO' ? 'Ativos' : 'Inativos' });
    }
    if (tipo) {
      etiquetas.push({ chave: 'tipo', texto: tipo === 'SERVO' ? 'Servos' : 'Em preparação' });
    }
    if (funcaoId !== undefined) {
      const nome = this.funcoes.value().find((funcao) => funcao.id === funcaoId)?.nome;
      etiquetas.push({ chave: 'funcaoId', texto: nome ?? 'Função' });
    }
    return etiquetas;
  });

  protected novo(): void {
    void this.router.navigate(['novo'], { relativeTo: this.rota });
  }

  protected carregarMais(): void {
    this.pagina.update((pagina) => pagina + 1);
  }

  protected tirarFiltro(chave: keyof FiltrosDeMinisteriados): void {
    this.filtros.update((filtros) => ({ ...filtros, [chave]: undefined }));
  }

  protected async abrirFiltros(): Promise<void> {
    const folha = this.bottomSheet.open<FiltrosFolha, DadosDosFiltros, FiltrosDeMinisteriados>(
      FiltrosFolha,
      { data: { filtros: this.filtros(), funcoes: this.funcoes.value() } },
    );
    const escolhidos = await firstValueFrom(folha.afterDismissed());
    if (escolhidos) {
      this.filtros.set(escolhidos);
    }
  }

  protected resumoDasFuncoes(ministeriado: Ministeriado): string {
    return ministeriado.funcoes
      .map((funcao) =>
        funcao.tipoMinisteriado === 'PREPARACAO' ? `${funcao.nome} (em preparação)` : funcao.nome,
      )
      .join(' · ');
  }
}
