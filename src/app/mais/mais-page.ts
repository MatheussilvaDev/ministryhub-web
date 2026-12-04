import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { RouterLink } from '@angular/router';

/** Destinos menos usados, que não cabem na barra inferior do celular. */
@Component({
  selector: 'app-mais-page',
  imports: [MatIconModule, MatListModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Mais</h1>
    <mat-nav-list>
      @for (item of itens; track item.rota) {
        <a mat-list-item [routerLink]="['..', item.rota]">
          <mat-icon matListItemIcon aria-hidden="true">{{ item.icone }}</mat-icon>
          <span matListItemTitle>{{ item.rotulo }}</span>
          <span matListItemLine>{{ item.descricao }}</span>
        </a>
      }
    </mat-nav-list>
  `,
  styles: `
    h1 {
      margin: 0 0 0.5rem;
      font: var(--mat-sys-headline-small);
    }
  `,
})
export class MaisPage {
  protected readonly itens = [
    {
      rota: 'funcoes',
      rotulo: 'Funções',
      descricao: 'Voz, violão, teclado...',
      icone: 'piano',
    },
    {
      rota: 'momentos',
      rotulo: 'Momentos litúrgicos',
      descricao: 'Entrada, comunhão...',
      icone: 'format_list_numbered',
    },
    {
      rota: 'ministerio',
      rotulo: 'Dados do ministério',
      descricao: 'Nome, código e situação',
      icone: 'settings',
    },
  ];
}
