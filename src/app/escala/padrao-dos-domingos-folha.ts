import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import type { PadraoDosDomingos } from './mes';

/**
 * O título, o horário e o local que as escalas novas de domingo recebem. Não grava nada: devolve
 * o padrão, que a página usa ao criar a próxima escala.
 */
@Component({
  selector: 'app-padrao-dos-domingos-folha',
  imports: [CabecalhoDaFolha, Campo, Controle, FormField, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="usar($event)">
      <app-cabecalho-da-folha
        titulo="Padrão dos domingos"
        subtitulo="Vale para os domingos que ainda não têm escala."
        (fechar)="folha.dismiss()"
      />
      <app-campo rotulo="Título" [campo]="formulario.titulo">
        <input
          appControle
          autocomplete="off"
          placeholder="Grupo de jovens"
          [formField]="formulario.titulo"
        />
      </app-campo>
      <div class="lado-a-lado">
        <app-campo rotulo="Início" [campo]="formulario.horaInicio">
          <input appControle type="time" [formField]="formulario.horaInicio" />
        </app-campo>
        <app-campo rotulo="Fim" [campo]="formulario.horaFim">
          <input appControle type="time" [formField]="formulario.horaFim" />
        </app-campo>
      </div>
      <app-campo rotulo="Local" opcional [campo]="formulario.local">
        <input
          appControle
          autocomplete="off"
          placeholder="Igreja Matriz"
          [formField]="formulario.local"
        />
      </app-campo>
      <div class="botoes">
        <button mat-stroked-button type="button" class="cancelar" (click)="folha.dismiss()">
          Cancelar
        </button>
        <button mat-flat-button type="submit">Usar nos domingos</button>
      </div>
    </form>
  `,
})
export class PadraoDosDomingosFolha {
  protected readonly folha =
    inject<MatBottomSheetRef<PadraoDosDomingosFolha, PadraoDosDomingos>>(MatBottomSheetRef);

  protected readonly formulario = form(
    signal<PadraoDosDomingos>(
      inject<PadraoDosDomingos | null>(MAT_BOTTOM_SHEET_DATA) ?? {
        titulo: '',
        horaInicio: '19:00',
        horaFim: '21:00',
        local: '',
      },
    ),
    (campo) => {
      required(campo.titulo, { message: 'Informe o título.' });
      minLength(campo.titulo, 2, { message: 'Use pelo menos 2 caracteres.' });
      maxLength(campo.titulo, 120, { message: 'Use no máximo 120 caracteres.' });
      required(campo.horaInicio, { message: 'Informe o início.' });
      required(campo.horaFim, { message: 'Informe o fim.' });
      maxLength(campo.local, 120, { message: 'Use no máximo 120 caracteres.' });
    },
  );

  protected usar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const valor = formulario().value();
      this.folha.dismiss({
        ...valor,
        titulo: valor.titulo.trim(),
        local: valor.local.trim(),
      });
      return undefined;
    });
  }
}
