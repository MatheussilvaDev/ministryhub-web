import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { debounceTime } from 'rxjs';

import type { Escala, Musica, MusicaDaEscala, MusicaDaEscalaSolicitada } from '../api/tipos';
import { MomentoApi } from '../momento/momento-api';
import { MENSAGEM_DE_TOM_INVALIDO, normalizarTom, tomValido } from '../repertorio/tom';
import { MusicaApi } from '../repertorio/musica-api';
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
    momentoId: musica.momentoId ?? null,
    tom: musica.tom ?? null,
    vocalistaId: musica.vocalistaId ?? null,
  };
}

/**
 * Uma música da escala, em folha inferior: escolher a música (busca no repertório), o momento,
 * o vocalista e o tom. Como o backend só recebe a lista inteira, salvar manda todas, com esta
 * no lugar dela (ou no fim).
 */
@Component({
  selector: 'app-musica-da-escala-folha',
  imports: [
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './musica-da-escala-folha.html',
  styleUrl: '../shared/folha.scss',
})
export class MusicaDaEscalaFolha {
  protected readonly dados = inject<DadosDaFolhaDeMusica>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<MusicaDaEscalaFolha, ResultadoDaFolhaDeMusica>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);
  private readonly momentos = inject(MomentoApi).lista(signal(undefined));

  protected readonly atual = this.dados.musica;

  // Busca de música (só na inclusão): ativas, pelo título ou artista.
  protected readonly busca = signal('');
  private readonly buscaAdiada = toSignal(toObservable(this.busca).pipe(debounceTime(300)), {
    initialValue: '',
  });
  private readonly resultado = inject(MusicaApi).pagina(
    computed(() => ({ filtros: { busca: this.buscaAdiada().trim() || undefined }, pagina: 0 })),
  );
  protected readonly encontradas = computed(() =>
    this.resultado.hasValue() ? (this.resultado.value()?.conteudo ?? []) : [],
  );
  protected readonly escolhida = signal<Musica | null>(null);

  protected readonly momentoId = signal<number | null>(this.atual?.momentoId ?? null);
  protected readonly vocalistaId = signal<number | null>(this.atual?.vocalistaId ?? null);
  protected readonly tom = signal(this.atual?.tom ?? '');

  /** Momentos ativos e o que a música já tinha na escala. */
  protected readonly opcoesDeMomento = computed(() =>
    this.momentos.value().filter((m) => m.ativo || m.id === this.atual?.momentoId),
  );
  /** Integrantes com alguma função de voz nesta escala. */
  protected readonly vocalistas = this.dados.escala.integrantes.filter((integrante) =>
    integrante.funcoes.some((funcao) => funcao.tipo === 'VOZ'),
  );

  protected readonly tomInvalido = computed(() => !tomValido(this.tom()));
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected nomeDaMusica(musica: Musica | null): string {
    return musica ? musica.titulo : '';
  }

  protected async salvar(): Promise<void> {
    const musicaId = this.atual?.musicaId ?? this.escolhida()?.id;
    if (musicaId === undefined) {
      this.erro.set('Escolha a música.');
      return;
    }
    if (this.tomInvalido()) {
      this.erro.set(MENSAGEM_DE_TOM_INVALIDO);
      return;
    }
    const pedido: MusicaDaEscalaSolicitada = {
      musicaId,
      momentoId: this.momentoId(),
      vocalistaId: this.vocalistaId(),
      tom: this.tom().trim() ? normalizarTom(this.tom()) : null,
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
