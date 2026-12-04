import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { MinisterioAtual } from '../ministerio-atual';
import { SeletorDeMinisterio } from './seletor-de-ministerio';

interface ItemDeNavegacao {
  rota: string;
  rotulo: string;
  icone: string;
}

/**
 * Moldura das telas de um ministério. Mobile-first: no celular, barra de navegação inferior
 * fixa; a partir de 960 px, a mesma navegação vira um menu lateral (só CSS, ver `shell.scss`).
 */
@Component({
  selector: 'app-shell',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly bottomSheet = inject(MatBottomSheet);

  /** Os destinos mais usados pelo coordenador; o resto fica em "Mais". */
  protected readonly itens: ItemDeNavegacao[] = [
    { rota: 'escalas', rotulo: 'Escalas', icone: 'event' },
    { rota: 'ministeriados', rotulo: 'Ministeriados', icone: 'groups' },
    { rota: 'repertorio', rotulo: 'Repertório', icone: 'library_music' },
    { rota: 'mais', rotulo: 'Mais', icone: 'menu' },
  ];

  protected trocarDeMinisterio(): void {
    this.bottomSheet.open(SeletorDeMinisterio);
  }
}
