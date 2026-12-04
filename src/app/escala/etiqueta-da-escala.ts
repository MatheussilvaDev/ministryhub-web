import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { StatusEscala } from '../api/tipos';
import { ROTULO_DO_STATUS } from './escala-api';

/** Etiqueta do status da escala: rascunho, publicada ou cancelada. */
@Component({
  selector: 'app-etiqueta-da-escala',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'status().toLowerCase()' },
  template: `{{ rotulos[status()] }}`,
  styles: `
    :host {
      display: inline-block;
      padding: 0.125rem 0.625rem;
      border-radius: 1rem;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
    }
    :host(.rascunho) {
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
    }
    :host(.publicada) {
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    :host(.cancelada) {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
  `,
})
export class EtiquetaDaEscala {
  readonly status = input.required<StatusEscala>();
  protected readonly rotulos = ROTULO_DO_STATUS;
}
