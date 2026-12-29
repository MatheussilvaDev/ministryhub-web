import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Troca entre as duas telas de Escalas: a lista e o mês. */
@Component({
  selector: 'app-visoes-de-escalas',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Ver escalas por">
      <a
        [routerLink]="atual() === 'lista' ? [] : ['..']"
        [attr.aria-current]="atual() === 'lista' ? 'page' : null"
        >Lista</a
      >
      <a
        [routerLink]="atual() === 'mes' ? [] : ['mes']"
        [attr.aria-current]="atual() === 'mes' ? 'page' : null"
        >Mês</a
      >
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      gap: 2px;
      max-width: 20rem;
      padding: 4px;
      border-radius: 999px;
      background: #ebebef;
    }
    a {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      border-radius: 999px;
      color: var(--mat-sys-secondary);
      font:
        600 0.9375rem / 1.2 Inter,
        sans-serif;
      text-decoration: none;
    }
    a[aria-current] {
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
    }
    a:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
  `,
})
export class VisoesDeEscalas {
  readonly atual = input.required<'lista' | 'mes'>();
}
