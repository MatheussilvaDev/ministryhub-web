import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { EstadoVazio } from '../shared/estado-vazio';

/** Lugar das telas dos próximos blocos da etapa 9; sai quando a última delas chegar. */
@Component({
  selector: 'app-em-breve-page',
  imports: [EstadoVazio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>{{ titulo() }}</h1>
    <app-estado-vazio icone="construction" titulo="Em construção" [texto]="texto()" />
  `,
  styles: `
    h1 {
      margin: 0;
      font: var(--mat-sys-headline-small);
    }
  `,
})
export class EmBrevePage {
  /** Vêm do `data` da rota (`withComponentInputBinding`). */
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
}
