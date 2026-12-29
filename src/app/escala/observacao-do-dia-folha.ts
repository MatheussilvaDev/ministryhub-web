import { TextFieldModule } from '@angular/cdk/text-field';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, maxLength, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import type { Escala } from '../api/tipos';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import { errosDaApi } from '../shared/erros-de-formulario';
import { EscalaApi } from './escala-api';
import type { EscalaDoDia } from './mes';

export interface DadosDaObservacaoDoDia {
  dia: EscalaDoDia;
  /** "domingo, 3 de janeiro". */
  quando: string;
}

/** As observações de um dia do mês. Num domingo sem escala, salvar cria o rascunho. */
@Component({
  selector: 'app-observacao-do-dia-folha',
  imports: [
    BotaoSalvar,
    CabecalhoDaFolha,
    Campo,
    Controle,
    FormField,
    MatButtonModule,
    TextFieldModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="salvar($event)">
      <app-cabecalho-da-folha
        titulo="Observações"
        [subtitulo]="dados.quando"
        (fechar)="folha.dismiss()"
      />
      <app-campo rotulo="Observações" opcional [campo]="formulario.observacoes">
        <textarea
          appControle
          rows="3"
          cdkTextareaAutosize
          placeholder="Quem não vai estar, horário do ensaio, recados"
          [formField]="formulario.observacoes"
        ></textarea>
      </app-campo>
      @for (erro of formulario().errors(); track $index) {
        <p class="erro-formulario" role="alert">{{ erro.message }}</p>
      }
      <div class="botoes">
        <button mat-stroked-button type="button" class="cancelar" (click)="folha.dismiss()">
          Cancelar
        </button>
        <app-botao-salvar [salvando]="formulario().submitting()" />
      </div>
    </form>
  `,
})
export class ObservacaoDoDiaFolha {
  protected readonly dados = inject<DadosDaObservacaoDoDia>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha =
    inject<MatBottomSheetRef<ObservacaoDoDiaFolha, Escala>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);

  protected readonly formulario = form(
    signal({ observacoes: this.dados.dia.escala?.observacoes ?? '' }),
    (campo) => maxLength(campo.observacoes, 500, { message: 'Use no máximo 500 caracteres.' }),
  );

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const observacoes = formulario().value().observacoes.trim() || null;
      const { dia } = this.dados;
      if (observacoes === (dia.escala?.observacoes ?? null)) {
        this.folha.dismiss();
        return undefined;
      }
      try {
        this.folha.dismiss(
          dia.escala
            ? await this.api.alterar(dia.escala.id, {
                titulo: dia.escala.titulo,
                inicio: dia.escala.inicio,
                fim: dia.escala.fim,
                local: dia.escala.local,
                observacoes,
              })
            : await this.api.criar({ ...dia.nova, observacoes }),
        );
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }
}
