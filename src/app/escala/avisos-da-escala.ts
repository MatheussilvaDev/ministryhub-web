import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import type { AvisoDaEscala, TipoAviso } from '../api/tipos';

/** Um ícone por tipo de aviso, para o coordenador bater o olho. */
export const ICONE_DO_AVISO: Readonly<Record<TipoAviso, string>> = {
  CONFLITO_HORARIO: 'event_busy',
  CONFLITO_HORARIO_OUTRO_MINISTERIO: 'event_busy',
  FUNCAO_SO_PREPARACAO: 'school',
  INTEGRANTE_RECUSOU: 'person_remove',
  MINISTERIADO_INATIVO: 'person_off',
};

/**
 * Os avisos da escala, um por faixa laranja (`.faixa-aviso`), no topo da página. Não impedem nada: o coordenador decide.
 * Só o conflito no mesmo ministério aponta para a outra escala; o de outro ministério mostra
 * apenas a mensagem, sem nada além do que a API manda.
 */
@Component({
  selector: 'app-avisos-da-escala',
  imports: [MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (avisos().length > 0) {
      <ul aria-label="Avisos da escala">
        @for (aviso of avisos(); track $index) {
          <li class="faixa-aviso" [class]="aviso.tipo.toLowerCase()">
            <mat-icon aria-hidden="true">{{ icone[aviso.tipo] }}</mat-icon>
            <span>
              {{ aviso.mensagem }}
              @if (aviso.tipo === 'CONFLITO_HORARIO' && aviso.escalaId) {
                <a [routerLink]="['..', aviso.escalaId]">Ver a outra escala</a>
              }
            </span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    ul {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    mat-icon {
      flex: none;
    }
    a {
      display: inline-block;
      min-height: 48px;
      line-height: 48px;
      color: inherit;
      font-weight: 500;
    }
  `,
})
export class AvisosDaEscala {
  readonly avisos = input.required<AvisoDaEscala[]>();
  protected readonly icone = ICONE_DO_AVISO;
}
