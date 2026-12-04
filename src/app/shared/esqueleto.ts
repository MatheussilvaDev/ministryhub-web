import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Linhas cinzas no lugar da lista enquanto ela carrega, em vez de uma tela em branco. */
@Component({
  selector: 'app-esqueleto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-busy': 'true', 'aria-label': 'Carregando' },
  template: `
    @for (linha of linhas(); track linha) {
      <div class="linha"></div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.5rem 0;
    }
    .linha {
      height: 3rem;
      border-radius: 0.75rem;
      background: var(--mat-sys-surface-container-high);
      animation: pulsar 1.2s ease-in-out infinite alternate;
    }
    @keyframes pulsar {
      to {
        opacity: 0.4;
      }
    }
  `,
})
export class Esqueleto {
  readonly quantidade = input(5);
  protected readonly linhas = computed(() =>
    Array.from({ length: this.quantidade() }, (_, i) => i),
  );
}
