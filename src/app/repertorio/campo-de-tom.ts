import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { MatIconModule } from '@angular/material/icon';

import { SeletorDeTom } from './seletor-de-tom';

/** Tom que pode ficar vazio: mostra o valor, e o toque abre o seletor logo embaixo. */
@Component({
  selector: 'app-campo-de-tom',
  imports: [MatIconModule, SeletorDeTom],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="rotulo-do-campo" aria-hidden="true">
      {{ rotulo() }} <span class="opcional">(opcional)</span>
    </span>
    <button
      type="button"
      class="controle"
      [attr.aria-label]="rotulo() + ': ' + (value() || semTom())"
      [attr.aria-expanded]="aberto()"
      [disabled]="disabled()"
      (click)="aberto.set(!aberto())"
    >
      @if (value()) {
        <strong>{{ value() }}</strong>
      } @else {
        <span class="vazio">{{ semTom() }}</span>
      }
      <mat-icon aria-hidden="true">{{ aberto() ? 'expand_less' : 'expand_more' }}</mat-icon>
    </button>
    @if (aberto()) {
      <app-seletor-de-tom [(value)]="value" [disabled]="disabled()" />
      @if (value()) {
        <button type="button" class="botao-de-texto" (click)="value.set('')">Limpar o tom</button>
      }
    }
    <p class="dica-do-campo">{{ dica() }}</p>
  `,
  styles: `
    .controle {
      cursor: pointer;
    }
    strong,
    .vazio {
      flex: 1;
    }
    .vazio {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class CampoDeTom implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly rotulo = input.required<string>();
  readonly dica = input.required<string>();
  /** O que aparece sem tom escolhido: o convite ("Escolher") ou o tom que vai valer. */
  readonly semTom = input('Escolher');

  protected readonly aberto = signal(false);
}
