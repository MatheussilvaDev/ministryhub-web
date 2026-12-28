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
import { MatIconModule } from '@angular/material/icon';

import type { Tema } from '../api/tipos';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import { errosDaApi } from '../shared/erros-de-formulario';
import { TemaApi } from './tema-api';

export interface DadosDaFolhaDeTema {
  /** `null` para criar um tema novo. */
  tema: Tema | null;
  /** Sugestão de ordem para um tema novo: depois do último. */
  proximaOrdem: number;
  somenteLeitura: boolean;
}

/** Mesma divisão da folha de função: salvar aqui, o resto com a lista. */
export type ResultadoDaFolhaDeTema = 'salvo' | 'alternarStatus' | 'excluir';

/** Formulário de tema em folha inferior. */
@Component({
  selector: 'app-tema-folha',
  imports: [
    BotaoSalvar,
    CabecalhoDaFolha,
    Campo,
    Controle,
    FormField,
    MatButtonModule,
    MatIconModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tema-folha.html',
})
export class TemaFolha {
  protected readonly dados = inject<DadosDaFolhaDeTema>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<TemaFolha, ResultadoDaFolhaDeTema>>(MatBottomSheetRef);
  private readonly api = inject(TemaApi);

  protected readonly formulario = form(
    signal<{ nome: string; ordem: number | null }>({
      nome: this.dados.tema?.nome ?? '',
      ordem: this.dados.tema?.ordem ?? this.dados.proximaOrdem,
    }),
    (campo) => {
      disabled(campo, () => this.dados.somenteLeitura);
      required(campo.nome, { message: 'Informe o nome do tema.' });
      minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
      maxLength(campo.nome, 60, { message: 'Use no máximo 60 caracteres.' });
      required(campo.ordem, { message: 'Informe a ordem.' });
      min(campo.ordem, 0, { message: 'A ordem não pode ser negativa.' });
    },
  );

  protected mudarOrdem(passo: number): void {
    this.formulario.ordem().value.update((ordem) => Math.max(0, (ordem ?? 0) + passo));
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const nome = formulario.nome().value().trim();
      const ordem = Number(formulario.ordem().value());
      const tema = this.dados.tema;
      try {
        if (tema) {
          await this.api.alterar(tema.id, nome, ordem);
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

  protected fechar(resultado?: ResultadoDaFolhaDeTema): void {
    this.folha.dismiss(resultado);
  }
}
