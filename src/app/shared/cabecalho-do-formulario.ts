import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { type Params, RouterLink } from '@angular/router';

import { iniciais } from './iniciais';

/**
 * Topo de um formulário em tela inteira. No celular, o botão redondo de voltar e a situação na
 * mesma linha, com o título embaixo; no computador, o caminho ("Escalas / Nova escala"), o
 * círculo da pessoa e a situação embaixo do título. A situação (a etiqueta) vai no conteúdo.
 */
@Component({
  selector: 'app-cabecalho-do-formulario',
  imports: [MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Caminho">
      <a
        [routerLink]="voltarPara()"
        [queryParams]="parametrosDeVoltar()"
        [attr.aria-label]="rotuloDeVoltar()"
      >
        <mat-icon aria-hidden="true">arrow_back</mat-icon>
        <span class="secao">{{ secao() }}</span>
      </a>
      <span class="barra" aria-hidden="true">/</span>
      <span class="atual" aria-current="page">{{ titulo() }}</span>
    </nav>
    @if (iniciais(); as letras) {
      <span class="avatar" aria-hidden="true">{{ letras }}</span>
    }
    <div class="titulo">
      <h1>{{ titulo() }}</h1>
      @if (subtitulo()) {
        <p>{{ subtitulo() }}</p>
      }
    </div>
    <div class="situacao"><ng-content /></div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template: 'caminho situacao' auto 'titulo titulo' auto / 1fr auto;
      gap: 1rem 1.125rem;
      align-items: center;
      margin-top: -0.5rem;
    }
    nav {
      grid-area: caminho;
    }
    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 999px;
      background: var(--mat-sys-surface-container);
      color: inherit;
      text-decoration: none;
    }
    a:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    .secao,
    .barra,
    .atual,
    .avatar {
      display: none;
    }
    .titulo {
      grid-area: titulo;
      min-width: 0;
      padding: 0 0.25rem 0.25rem;
    }
    h1 {
      margin: 0;
      font: var(--mh-titulo-pagina);
      letter-spacing: -0.03em;
      overflow-wrap: anywhere;
    }
    p {
      margin: 0.375rem 0 0;
      color: var(--mat-sys-on-surface-variant);
      font:
        400 0.9375rem / 1.45 Inter,
        sans-serif;
    }
    .situacao {
      grid-area: situacao;
    }
    @media (min-width: 960px) {
      :host {
        grid-template:
          'caminho caminho' auto
          'avatar titulo' auto
          'avatar situacao' auto / auto 1fr;
        gap: 0.5rem 0;
        margin-top: 0;
      }
      nav {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--mat-sys-on-surface-variant);
        font:
          400 0.875rem / 1.4 Inter,
          sans-serif;
      }
      a {
        width: auto;
        height: 44px;
        background: none;
      }
      a mat-icon {
        display: none;
      }
      .secao,
      .barra,
      .atual {
        display: inline;
      }
      .atual {
        color: var(--mat-sys-on-surface);
        font-weight: 600;
      }
      .avatar {
        display: inline-flex;
        grid-area: avatar;
        width: 4.5rem;
        height: 4.5rem;
        margin-right: 1.125rem;
        font-size: 1.4375rem;
      }
      .titulo {
        padding: 0;
      }
      h1 {
        font-size: 2.75rem;
      }
    }
  `,
})
export class CabecalhoDoFormulario {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>();
  /** A tela de onde se veio, no caminho do computador. */
  readonly secao = input.required<string>();
  readonly rotuloDeVoltar = input('Voltar para a lista');
  /** Para onde o voltar leva, relativo à rota da tela. */
  readonly voltarPara = input<string[]>(['..']);
  readonly parametrosDeVoltar = input<Params>();
  /** Nome da pessoa, para mostrar as iniciais no computador. */
  readonly pessoa = input<string>();

  protected readonly iniciais = computed(() => iniciais(this.pessoa() ?? ''));
}
