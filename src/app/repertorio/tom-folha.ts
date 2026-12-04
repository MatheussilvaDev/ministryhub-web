import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import type { Musica, TomDoVocalista } from '../api/tipos';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { errosDaApi } from '../shared/erros-de-formulario';
import { MusicaApi } from './musica-api';
import { MENSAGEM_DE_TOM_INVALIDO, normalizarTom, tomValido } from './tom';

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

/** Tom de um vocalista numa música, em folha inferior. */
@Component({
  selector: 'app-tom-folha',
  imports: [FormField, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ dados.tom ? 'Tom de ' + dados.tom.nome : 'Tom de um vocalista' }}</h2>

    <form novalidate (submit)="salvar($event)">
      @if (!dados.tom) {
        <mat-form-field>
          <mat-label>Vocalista</mat-label>
          <mat-select [formField]="formulario.ministeriadoId">
            @for (vocalista of vocalistas(); track vocalista.id) {
              <mat-option [value]="vocalista.id">{{ vocalista.nome }}</mat-option>
            }
          </mat-select>
          <mat-hint>Ministeriados ativos com função de voz.</mat-hint>
          @for (erro of formulario.ministeriadoId().errors(); track erro.kind) {
            <mat-error>{{ erro.message }}</mat-error>
          }
        </mat-form-field>
      }

      <mat-form-field>
        <mat-label>Tom</mat-label>
        <input
          matInput
          autocomplete="off"
          autocapitalize="characters"
          [formField]="formulario.tom"
        />
        <mat-hint>G, F#m, Bb...</mat-hint>
        @for (erro of formulario.tom().errors(); track erro.kind) {
          <mat-error>{{ erro.message }}</mat-error>
        }
      </mat-form-field>

      @for (erro of formulario().errors(); track $index) {
        <p class="erro-formulario" role="alert">{{ erro.message }}</p>
      }

      <div class="acoes">
        <button mat-button type="button" (click)="fechar()">Voltar</button>
        <button mat-flat-button type="submit" [disabled]="formulario().submitting()">Salvar</button>
      </div>
    </form>

    @if (dados.tom) {
      <div class="acoes-secundarias">
        <button mat-button type="button" class="excluir" (click)="fechar({ acao: 'remover' })">
          Remover tom
        </button>
      </div>
    }
  `,
  styleUrl: '../shared/folha.scss',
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
      required(campo.tom, { message: 'Informe o tom.' });
      validate(campo.tom, ({ value }) =>
        tomValido(value()) ? undefined : { kind: 'tom', message: MENSAGEM_DE_TOM_INVALIDO },
      );
    },
  );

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
          tom: { ministeriadoId: ministeriadoId!, nome, tom: normalizarTom(tom) },
        });
        return undefined;
      }
      try {
        const musica = await this.api.definirTom(
          this.dados.musica.id,
          ministeriadoId!,
          normalizarTom(tom),
        );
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
