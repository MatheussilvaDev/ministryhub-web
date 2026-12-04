import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormField,
  disabled,
  form,
  maxLength,
  min,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import type { MomentoLiturgico } from '../api/tipos';
import { errosDaApi } from '../shared/erros-de-formulario';
import { MomentoApi } from './momento-api';

export interface DadosDaFolhaDeMomento {
  /** `null` para criar um momento novo. */
  momento: MomentoLiturgico | null;
  /** Sugestão de ordem para um momento novo: depois do último. */
  proximaOrdem: number;
  somenteLeitura: boolean;
}

/** Mesma divisão da folha de função: salvar aqui, o resto com a lista. */
export type ResultadoDaFolhaDeMomento = 'salvo' | 'alternarStatus' | 'excluir';

/** Formulário de momento litúrgico em folha inferior. */
@Component({
  selector: 'app-momento-folha',
  imports: [FormField, MatButtonModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './momento-folha.html',
  styleUrl: '../shared/folha.scss',
})
export class MomentoFolha {
  protected readonly dados = inject<DadosDaFolhaDeMomento>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<MomentoFolha, ResultadoDaFolhaDeMomento>>(MatBottomSheetRef);
  private readonly api = inject(MomentoApi);

  protected readonly formulario = form(
    signal<{ nome: string; ordem: number | null }>({
      nome: this.dados.momento?.nome ?? '',
      ordem: this.dados.momento?.ordem ?? this.dados.proximaOrdem,
    }),
    (campo) => {
      disabled(campo, () => this.dados.somenteLeitura);
      required(campo.nome, { message: 'Informe o nome do momento.' });
      minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
      maxLength(campo.nome, 60, { message: 'Use no máximo 60 caracteres.' });
      required(campo.ordem, { message: 'Informe a ordem.' });
      min(campo.ordem, 0, { message: 'A ordem não pode ser negativa.' });
    },
  );

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const nome = formulario.nome().value().trim();
      const ordem = Number(formulario.ordem().value());
      const momento = this.dados.momento;
      try {
        if (momento) {
          await this.api.alterar(momento.id, nome, ordem);
        } else {
          await this.api.criar(nome, ordem);
        }
        this.folha.dismiss('salvo');
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  protected fechar(resultado?: ResultadoDaFolhaDeMomento): void {
    this.folha.dismiss(resultado);
  }
}
