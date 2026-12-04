import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormField,
  disabled,
  form,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import type { Funcao, TipoFuncao } from '../api/tipos';
import { errosDaApi } from '../shared/erros-de-formulario';
import { FuncaoApi, ROTULO_DO_TIPO } from './funcao-api';

export interface DadosDaFolhaDeFuncao {
  /** `null` para criar uma função nova. */
  funcao: Funcao | null;
  somenteLeitura: boolean;
}

/**
 * O que a pessoa fez na folha. Salvar acontece aqui dentro (os erros aparecem no formulário);
 * ativar, desativar e excluir ficam com a lista, que pede confirmação e mostra o resultado.
 */
export type ResultadoDaFolhaDeFuncao = 'salva' | 'alternarStatus' | 'excluir';

/** Formulário de função em folha inferior: criar, editar, ativar, desativar e excluir. */
@Component({
  selector: 'app-funcao-folha',
  imports: [FormField, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './funcao-folha.html',
  styleUrl: '../shared/folha.scss',
})
export class FuncaoFolha {
  protected readonly dados = inject<DadosDaFolhaDeFuncao>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<FuncaoFolha, ResultadoDaFolhaDeFuncao>>(MatBottomSheetRef);
  private readonly api = inject(FuncaoApi);

  protected readonly tipos = Object.entries(ROTULO_DO_TIPO) as [TipoFuncao, string][];

  protected readonly formulario = form(
    signal<{ nome: string; tipo: TipoFuncao | '' }>({
      nome: this.dados.funcao?.nome ?? '',
      tipo: this.dados.funcao?.tipo ?? '',
    }),
    (campo) => {
      disabled(campo, () => this.dados.somenteLeitura);
      required(campo.nome, { message: 'Informe o nome da função.' });
      minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
      maxLength(campo.nome, 60, { message: 'Use no máximo 60 caracteres.' });
      required(campo.tipo, { message: 'Escolha o tipo.' });
    },
  );

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const { nome, tipo } = formulario().value();
      const funcao = this.dados.funcao;
      try {
        if (funcao) {
          await this.api.alterar(funcao.id, nome.trim(), tipo as TipoFuncao);
        } else {
          await this.api.criar(nome.trim(), tipo as TipoFuncao);
        }
        this.folha.dismiss('salva');
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  protected fechar(resultado?: ResultadoDaFolhaDeFuncao): void {
    this.folha.dismiss(resultado);
  }
}
