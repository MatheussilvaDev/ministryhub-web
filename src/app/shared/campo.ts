import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { MatIconModule } from '@angular/material/icon';

let proximoId = 0;

/**
 * Campo de formulário: rótulo em cima, o controle no meio e a dica embaixo, que dá lugar ao erro
 * quando o campo já foi tocado (ou o formulário, enviado). O `input`, `select` ou `textarea` vai
 * no conteúdo, com `appControle`, que liga o rótulo e a mensagem a ele.
 *
 * O estilo está em `src/_formularios.scss`.
 */
@Component({
  selector: 'app-campo',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="rotulo-do-campo" [attr.for]="id">
      {{ rotulo() }}
      @if (opcional()) {
        <span class="opcional">(opcional)</span>
      }
    </label>
    <div class="controle" [class.passos]="passos()"><ng-content /></div>
    @if (erros().length > 0) {
      <div [id]="idDaMensagem">
        @for (erro of erros(); track $index) {
          <p class="erro-do-campo">
            <mat-icon aria-hidden="true">error</mat-icon>
            <span>{{ erro.message }}</span>
          </p>
        }
      </div>
    } @else if (dica()) {
      <p class="dica-do-campo" [id]="idDaMensagem">{{ dica() }}</p>
    }
  `,
})
export class Campo {
  readonly rotulo = input.required<string>();
  readonly dica = input<string>();
  readonly opcional = input(false, { transform: booleanAttribute });
  /** O campo do Signal Forms, de onde vêm os erros. Sem ele, o campo só mostra a dica. */
  readonly campo = input<FieldTree<unknown>>();
  /** Número com os botões de menos e mais nas pontas. */
  readonly passos = input(false, { transform: booleanAttribute });

  readonly id = `campo-${proximoId++}`;
  protected readonly idDaMensagem = `${this.id}-mensagem`;

  protected readonly erros = computed(() => {
    const estado = this.campo()?.();
    return estado?.touched() ? estado.errors() : [];
  });
  readonly invalido = computed(() => this.erros().length > 0);
  readonly descricao = computed(() => (this.invalido() || this.dica() ? this.idDaMensagem : null));
}

/** Liga o controle nativo ao `app-campo` em volta dele: rótulo, mensagem e estado de erro. */
@Directive({
  selector: '[appControle]',
  host: {
    '[id]': 'campo.id',
    '[attr.aria-describedby]': 'campo.descricao()',
    '[attr.aria-invalid]': 'campo.invalido() ? "true" : null',
  },
})
export class Controle {
  protected readonly campo = inject(Campo);
}
