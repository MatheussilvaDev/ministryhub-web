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
      padding: 0.25rem 0.75rem;
      border-radius: 1rem;
      font:
        600 0.8125rem / 1.4 Inter,
        sans-serif;
      background: #e4f4e8;
      color: #1b5e2b;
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
