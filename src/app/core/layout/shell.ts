import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { MinisterioAtual } from '../ministerio-atual';
import { SeletorDeMinisterio } from './seletor-de-ministerio';

const SUBTELAS_DE_MAIS = ['funcoes', 'momentos', 'ministerio'];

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
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** As telas que se abrem a partir de "Mais" mantêm "Mais" destacado na navegação. */
  protected readonly emSubtelaDeMais = computed(() =>
    SUBTELAS_DE_MAIS.some((subtela) => this.url().split('?')[0].endsWith(`/${subtela}`)),
  );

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
