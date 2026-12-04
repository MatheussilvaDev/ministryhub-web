import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Etiqueta de ativo/inativo usada nas listas e nos detalhes. */
@Component({
  selector: 'app-chip-de-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.inativo]': '!ativo()' },
  template: `{{ ativo() ? rotuloAtivo() : rotuloInativo() }}`,
  styles: `
    :host {
      display: inline-block;
      padding: 0.125rem 0.625rem;
      border-radius: 1rem;
      font: var(--mat-sys-label-medium);
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    :host(.inativo) {
      background: var(--mat-sys-surface-container-highest);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class ChipDeStatus {
  readonly ativo = input.required<boolean>();
  readonly rotuloAtivo = input('Ativo');
  readonly rotuloInativo = input('Inativo');
}
