import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type { Musica, TomDoVocalista } from '../api/tipos';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { errosDaApi } from '../shared/erros-de-formulario';
import { MusicaApi } from './musica-api';
import { SeletorDeTom } from './seletor-de-tom';

export interface DadosDaFolhaDeTom {
  /**
   * A música já salva, ou `null` no cadastro de uma música nova: aí a folha não chama a API e
   * só devolve o tom escolhido, que a página grava depois de criar a música.
   */
  musica: Musica | null;
  /** Os tons que a música (salva ou ainda no formulário) já tem. */
  tons: TomDoVocalista[];
  /** `null` para definir o tom de um vocalista que ainda não tem. */
  tom: TomDoVocalista | null;
}

/**
 * Numa música salva, salvar acontece aqui dentro e devolve a música atualizada; numa música
 * nova, devolve só o tom (`definido`). Remover fica com a página.
 */
export type ResultadoDaFolhaDeTom =
  | { acao: 'salvo'; musica: Musica }
  | { acao: 'definido'; tom: TomDoVocalista }
  | { acao: 'remover' };

/** Tom de um vocalista numa música, em folha. */
@Component({
  selector: 'app-tom-folha',
  imports: [BotaoSalvar, CabecalhoDaFolha, FormField, MatButtonModule, MatIconModule, SeletorDeTom],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="salvar($event)">
      <app-cabecalho-da-folha
        [titulo]="dados.tom ? 'Tom de ' + dados.tom.nome : 'Tom de um vocalista'"
        [subtitulo]="musica"
        (fechar)="fechar()"
      />

      @if (!dados.tom) {
        <fieldset class="grupo-de-campo">
          <legend class="so-leitor">Vocalista</legend>
          <span class="rotulo-do-campo" aria-hidden="true">Vocalista</span>
          <div class="pilulas">
            @for (vocalista of vocalistas(); track vocalista.id) {
              <label class="opcao">
                <input
                  type="radio"
                  name="vocalista"
                  [checked]="formulario.ministeriadoId().value() === vocalista.id"
                  (change)="formulario.ministeriadoId().value.set(vocalista.id)"
                />
                <mat-icon aria-hidden="true">check</mat-icon>
                {{ vocalista.nome }}
              </label>
            } @empty {
              <p class="dica-do-campo">
                Ninguém para escolher: só aparece quem está ativo, tem função de voz e ainda não tem
                tom nesta música.
              </p>
            }
          </div>
        </fieldset>
      }

      <p class="tom-grande" role="status">
        <span class="so-leitor">Tom:</span>
        {{ formulario.tom().value() || '–' }}
      </p>
      <app-seletor-de-tom [formField]="formulario.tom" />

      @if (formulario().touched()) {
        @for (erro of errosDosCampos(); track $index) {
          <p class="erro-do-campo" role="alert">
            <mat-icon aria-hidden="true">error</mat-icon>
            <span>{{ erro.message }}</span>
          </p>
        }
      }
      @for (erro of formulario().errors(); track $index) {
        <p class="erro-formulario" role="alert">{{ erro.message }}</p>
      }

      <div class="botoes">
        <button mat-stroked-button type="button" class="cancelar" (click)="fechar()">
          Cancelar
        </button>
        <app-botao-salvar [salvando]="formulario().submitting()" />
      </div>

      @if (dados.tom) {
        <div class="outras-acoes">
          <button type="button" class="linha-de-acao perigo" (click)="fechar({ acao: 'remover' })">
            <mat-icon aria-hidden="true">delete</mat-icon>
            Remover tom
          </button>
        </div>
      }
    </form>
  `,
  styles: `
    .tom-grande {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 7rem;
      margin: 0;
      border-radius: 24px;
      background: var(--mat-sys-surface-container);
      font:
        800 3.5rem / 1 Manrope,
        Inter,
        sans-serif;
      letter-spacing: -0.03em;
    }
  `,
})
export class TomFolha {
  protected readonly dados = inject<DadosDaFolhaDeTom>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<TomFolha, ResultadoDaFolhaDeTom>>(MatBottomSheetRef);
  private readonly api = inject(MusicaApi);
  private readonly ministeriados = inject(MinisteriadoApi).ativos();

  /** Quem pode ter tom (o backend confere de novo) e ainda não tem nesta música. */
  protected readonly vocalistas = computed(() => {
    const comTom = new Set(this.dados.tons.map((tom) => tom.ministeriadoId));
    return this.ativos().filter(
      (ministeriado) =>
        !comTom.has(ministeriado.id) &&
        ministeriado.funcoes.some((funcao) => funcao.tipo === 'VOZ'),
    );
  });

  private readonly ativos = computed(() =>
    this.ministeriados.hasValue() ? this.ministeriados.value().conteudo : [],
  );

  protected readonly formulario = form(
    signal<{ ministeriadoId: number | null; tom: string }>({
      ministeriadoId: this.dados.tom?.ministeriadoId ?? null,
      tom: this.dados.tom?.tom ?? '',
    }),
    (campo) => {
      required(campo.ministeriadoId, { message: 'Escolha o vocalista.' });
      required(campo.tom, { message: 'Escolha o tom.' });
    },
  );

  /** Os erros do vocalista e do tom, juntos embaixo do seletor. */
  protected readonly errosDosCampos = computed(() => [
    ...this.formulario.ministeriadoId().errors(),
    ...this.formulario.tom().errors(),
  ]);

  /** "Te louvarei · original em Bb". */
  protected readonly musica = this.dados.musica
    ? [
        this.dados.musica.titulo,
        this.dados.musica.tomOriginal && `original em ${this.dados.musica.tomOriginal}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const { ministeriadoId, tom } = formulario().value();
      if (this.dados.musica === null) {
        const nome =
          this.dados.tom?.nome ??
          this.ativos().find((ministeriado) => ministeriado.id === ministeriadoId)?.nome ??
          '';
        this.folha.dismiss({
          acao: 'definido',
          tom: { ministeriadoId: ministeriadoId!, nome, tom: tom },
        });
        return undefined;
      }
      try {
        const musica = await this.api.definirTom(this.dados.musica.id, ministeriadoId!, tom);
        this.folha.dismiss({ acao: 'salvo', musica });
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  protected fechar(resultado?: ResultadoDaFolhaDeTom): void {
    this.folha.dismiss(resultado);
  }
}
