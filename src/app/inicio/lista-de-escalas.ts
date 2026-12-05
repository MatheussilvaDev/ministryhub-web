import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatListModule } from '@angular/material/list';
import { RouterLink } from '@angular/router';

import type { Escala } from '../api/tipos';
import { EtiquetaDaEscala } from '../escala/etiqueta-da-escala';

/** Escalas da tela de Início, em cartões que abrem a escala. */
@Component({
  selector: 'app-lista-de-escalas',
  imports: [DatePipe, EtiquetaDaEscala, MatListModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-nav-list>
      @for (escala of escalas(); track escala.id) {
        <a mat-list-item [routerLink]="['../escalas', escala.id]">
          <span matListItemTitle>{{ escala.titulo }}</span>
          <span matListItemLine>
            {{ escala.inicio | date: formato() }}–{{ escala.fim | date: 'HH:mm' }}
            @if (escala.local) {
              · {{ escala.local }}
            }
          </span>
          <span matListItemMeta class="meta"
            ><app-etiqueta-da-escala [status]="escala.status"
          /></span>
        </a>
      }
    </mat-nav-list>
  `,
  styles: `
    .meta {
      display: flex;
      align-items: center;
    }
  `,
})
export class ListaDeEscalas {
  readonly escalas = input.required<Escala[]>();
  /** Formato do início: com o dia nos próximos dias, só a hora em "Hoje". */
  readonly formato = input("EEE, dd/MM 'às' HH:mm");
}
