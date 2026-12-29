import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { iniciais } from './iniciais';

/** Topo de uma folha: título, uma linha de contexto, o círculo da pessoa (se houver) e o X. */
@Component({
  selector: 'app-cabecalho-da-folha',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (iniciais(); as letras) {
      <span class="avatar" aria-hidden="true">{{ letras }}</span>
    }
    <div class="textos">
      <h2>{{ titulo() }}</h2>
      @if (subtitulo()) {
        <p>{{ subtitulo() }}</p>
      }
    </div>
    <button type="button" aria-label="Fechar" (click)="fechar.emit()">
      <mat-icon>close</mat-icon>
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .avatar {
      width: 3rem;
      height: 3rem;
    }
    .textos {
      flex: 1;
      min-width: 0;
    }
    h2 {
      margin: 0;
      font:
        800 1.5rem / 1.2 Manrope,
        Inter,
        sans-serif;
      letter-spacing: -0.03em;
      overflow-wrap: anywhere;
    }
    p {
      margin: 0.125rem 0 0;
      color: var(--mat-sys-on-surface-variant);
      font:
        400 0.875rem / 1.4 Inter,
        sans-serif;
    }
    button {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border: 0;
      border-radius: 999px;
      background: var(--mat-sys-surface-container);
      color: inherit;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
  `,
})
export class CabecalhoDaFolha {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>();
  /** Nome da pessoa, para mostrar as iniciais. */
  readonly pessoa = input<string>();
  readonly fechar = output();

  protected readonly iniciais = computed(() => iniciais(this.pessoa() ?? ''));
}
