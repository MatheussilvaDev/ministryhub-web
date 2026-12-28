import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { EscalaResumo } from '../api/tipos';
import { horaFalada } from './datas';
import { EtiquetaDaEscala } from './etiqueta-da-escala';

/**
 * Uma escala numa linha que abre a escala: o dia num quadrado à esquerda, o título, "dom · 19h ·
 * Igreja Matriz" e a etiqueta do status. Usada no Início e na lista de escalas.
 */
@Component({
  selector: 'app-linha-de-escala',
  imports: [DatePipe, EtiquetaDaEscala, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.cancelada]': "escala().status === 'CANCELADA'" },
  template: `
    <a [routerLink]="link()">
      <span class="dia" aria-hidden="true">
        <span class="numero">{{ escala().inicio | date: 'd' }}</span>
        <span class="mes">{{ mes() }}</span>
      </span>
      <span class="textos">
        <span class="titulo">{{ escala().titulo }}</span>
        <span class="detalhe">
          <span class="so-leitor">{{ escala().inicio | date: "d 'de' MMMM" }}, </span
          >{{ detalhe() }}</span
        >
      </span>
      <app-etiqueta-da-escala [status]="escala().status" />
    </a>
  `,
  styles: `
    a {
      display: flex;
      align-items: center;
      gap: 1rem;
      min-height: 4.5rem;
      padding: 0.75rem 1rem;
      border-radius: var(--mh-raio-item);
      background: var(--fundo-da-linha, var(--mat-sys-surface-container));
      color: var(--mat-sys-on-surface);
      text-decoration: none;
    }
    a:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    .dia {
      display: flex;
      flex: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 3.25rem;
      height: 3.25rem;
      border-radius: 1rem;
      background: var(--fundo-do-dia, var(--mat-sys-surface));
    }
    .numero {
      font:
        700 1.125rem / 1 Inter,
        sans-serif;
    }
    .mes {
      font:
        600 0.6875rem / 1.4 Inter,
        sans-serif;
      text-transform: uppercase;
      color: var(--mat-sys-on-surface-variant);
    }
    .textos {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.125rem;
      min-width: 0;
    }
    .titulo {
      font:
        600 1rem / 1.3 Inter,
        sans-serif;
    }
    .detalhe {
      overflow: hidden;
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    :host(.cancelada) .titulo {
      text-decoration: line-through;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class LinhaDeEscala {
  readonly escala =
    input.required<Pick<EscalaResumo, 'id' | 'titulo' | 'inicio' | 'fim' | 'local' | 'status'>>();

  /** Relativo à tela que mostra a linha: vale no Início e na lista de escalas. */
  protected readonly link = computed(() => ['../escalas', this.escala().id]);

  /** "jan", sem o ponto da abreviação. */
  protected readonly mes = computed(() =>
    new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'America/Sao_Paulo' })
      .format(new Date(this.escala().inicio))
      .replace('.', ''),
  );

  /** "dom · 19h · Igreja Matriz". */
  protected readonly detalhe = computed(() => {
    const escala = this.escala();
    const semana = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'short',
      timeZone: 'America/Sao_Paulo',
    })
      .format(new Date(escala.inicio))
      .replace('.', '');
    return [semana, horaFalada(escala.inicio), escala.local].filter(Boolean).join(' · ');
  });
}
