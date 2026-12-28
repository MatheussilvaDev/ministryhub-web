import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime } from 'rxjs';

import type { Escala, Musica, MusicaDaEscala, MusicaDaEscalaSolicitada } from '../api/tipos';
import { TemaApi } from '../tema/tema-api';
import { CampoDeTom } from '../repertorio/campo-de-tom';
import { MusicaApi } from '../repertorio/musica-api';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import { ErroApi } from '../shared/erro-api';
import { EscalaApi } from './escala-api';

export interface DadosDaFolhaDeMusica {
  escala: Escala;
  /** `null` para pôr uma música no fim da lista. */
  musica: MusicaDaEscala | null;
}

/** O backend devolve a escala com as músicas atualizadas. */
export interface ResultadoDaFolhaDeMusica {
  escala: Escala;
}

/** O pedido que mantém uma música da escala como está (o tom já vem resolvido). */
export function pedidoDe(musica: MusicaDaEscala): MusicaDaEscalaSolicitada {
  return {
    musicaId: musica.musicaId,
    temaId: musica.temaId ?? null,
    tom: musica.tom ?? null,
    vocalistaId: musica.vocalistaId ?? null,
  };
}

/** Quantas músicas aparecem de uma vez; as outras, pela busca. */
const MAXIMO_NA_LISTA = 3;

/**
 * Uma música da escala, em folha: escolher a música (busca no repertório), o tema,
 * o vocalista e o tom. Como o backend só recebe a lista inteira, salvar manda todas, com esta
 * no lugar dela (ou no fim).
 */
@Component({
  selector: 'app-musica-da-escala-folha',
  imports: [
    BotaoSalvar,
    CabecalhoDaFolha,
    Campo,
    CampoDeTom,
    Controle,
    MatButtonModule,
    MatIconModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './musica-da-escala-folha.html',
})
export class MusicaDaEscalaFolha {
  protected readonly dados = inject<DadosDaFolhaDeMusica>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<MusicaDaEscalaFolha, ResultadoDaFolhaDeMusica>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);
  private readonly temas = inject(TemaApi).lista(signal(undefined));

  protected readonly atual = this.dados.musica;

  // Busca de música (só na inclusão): ativas, pelo título ou artista.
  protected readonly busca = signal('');
  private readonly buscaAdiada = toSignal(toObservable(this.busca).pipe(debounceTime(300)), {
    initialValue: '',
  });
  private readonly resultado = inject(MusicaApi).pagina(
    computed(() => ({ filtros: { busca: this.buscaAdiada().trim() || undefined }, pagina: 0 })),
  );
  protected readonly carregando = this.resultado.isLoading;
  protected readonly escolhida = signal<Musica | null>(null);
  /** As primeiras que a busca acha; a escolhida continua à vista, mesmo fora delas. */
  protected readonly encontradas = computed(() => {
    const pagina = this.resultado.hasValue() ? this.resultado.value() : undefined;
    const escolhida = this.escolhida();
    const mostradas = (pagina?.conteudo ?? []).slice(0, MAXIMO_NA_LISTA);
    const escondidas = (pagina?.totalElementos ?? 0) - mostradas.length;
    if (escolhida && !mostradas.some((musica) => musica.id === escolhida.id)) {
      mostradas.unshift(escolhida);
    }
    return { mostradas, escondidas };
  });

  protected readonly temaId = signal<number | null>(this.atual?.temaId ?? null);
  protected readonly vocalistaId = signal<number | null>(this.atual?.vocalistaId ?? null);
  protected readonly tom = signal(this.atual?.tom ?? '');

  /** Temas ativos e o que a música já tinha na escala. */
  protected readonly opcoesDeTema = computed(() =>
    this.temas.value().filter((m) => m.ativo || m.id === this.atual?.temaId),
  );
  /** Integrantes com alguma função de voz nesta escala. */
  protected readonly vocalistas = this.dados.escala.integrantes.filter((integrante) =>
    integrante.funcoes.some((funcao) => funcao.tipo === 'VOZ'),
  );

  /** Sem tom escolhido: o do vocalista nesta música ou o original, como o backend resolve. */
  protected readonly tomQueVale = computed(() => {
    if (this.atual) {
      return 'Automático';
    }
    const musica = this.escolhida();
    const doVocalista = musica?.tonsVocalistas.find(
      (tom) => tom.ministeriadoId === this.vocalistaId(),
    );
    if (doVocalista) {
      return `${doVocalista.tom}, o tom de ${doVocalista.nome.split(' ')[0]}`;
    }
    return musica?.tomOriginal ? `${musica.tomOriginal}, o tom original` : 'Automático';
  });
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected async salvar(evento: Event): Promise<void> {
    evento.preventDefault();
    const musicaId = this.atual?.musicaId ?? this.escolhida()?.id;
    if (musicaId === undefined) {
      this.erro.set('Escolha a música.');
      return;
    }
    const pedido: MusicaDaEscalaSolicitada = {
      musicaId,
      temaId: this.temaId(),
      vocalistaId: this.vocalistaId(),
      tom: this.tom() || null,
    };
    const lista = this.dados.escala.musicas.map(pedidoDe);
    if (this.atual) {
      lista[this.dados.escala.musicas.indexOf(this.atual)] = pedido;
    } else {
      lista.push(pedido);
    }
    await this.enviar(lista);
  }

  protected async tirar(): Promise<void> {
    const lista = this.dados.escala.musicas.filter((musica) => musica !== this.atual).map(pedidoDe);
    await this.enviar(lista);
  }

  private async enviar(lista: MusicaDaEscalaSolicitada[]): Promise<void> {
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const escala = await this.api.definirMusicas(this.dados.escala.id, lista);
      this.folha.dismiss({ escala });
    } catch (erro) {
      if (!(erro instanceof ErroApi)) {
        throw erro;
      }
      this.erro.set(erro.mensagem);
    } finally {
      this.salvando.set(false);
    }
  }

  protected fechar(): void {
    this.folha.dismiss();
  }
}
