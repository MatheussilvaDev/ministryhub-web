import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * O símbolo do MinistryHub: uma cruz no meio de uma onda sonora. As barras usam a cor do texto
 * (brancas no quadrado preto do menu) e a cruz, o azul da marca. É decorativo: o nome
 * "MinistryHub" sempre aparece em texto ao lado. O tamanho vem de quem usa.
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 100" focusable="false">
      <path class="barras" d="M6 41v18M21 25v50M79 25v50M94 41v18" />
      <path class="cruz" d="M50 8v84M37 31h26" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
    }
    path {
      fill: none;
      stroke-width: 9.5;
      stroke-linecap: round;
    }
    .barras {
      stroke: currentColor;
    }
    .cruz {
      stroke: var(--mh-azul-da-marca);
    }
  `,
})
export class Logo {}
