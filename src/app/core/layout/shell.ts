import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { MinisterioAtual } from '../ministerio-atual';
import { CADASTROS_DO_MINISTERIO, DESTINOS_PRINCIPAIS } from './navegacao';
import { SeletorDeMinisterio } from './seletor-de-ministerio';

/** A partir desta largura o menu lateral fica sempre aberto e a barra inferior some. */
export const TELA_LARGA = '(min-width: 960px)';

/** Guarda no navegador se o menu lateral foi escondido na tela larga. */
const CHAVE_MENU_ESCONDIDO = 'ministryhub.menuEscondido';

/**
 * Moldura das telas de um ministério. Mobile-first: no celular, barra de navegação inferior
 * fixa e um menu lateral que abre pelo botão do canto superior esquerdo; a partir de 960 px,
 * o menu lateral fica sempre aberto, no lugar da barra e do topo (a troca de ministério vai
 * para o menu). Na tela larga, o menu pode ser escondido para a tela ocupar a largura toda; a
 * escolha fica guardada no navegador.
 */
@Component({
  selector: 'app-shell',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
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

  protected readonly principais = DESTINOS_PRINCIPAIS;
  protected readonly cadastros = CADASTROS_DO_MINISTERIO;

  protected readonly telaLarga = toSignal(
    inject(BreakpointObserver)
      .observe(TELA_LARGA)
      .pipe(map((estado) => estado.matches)),
    { initialValue: false },
  );

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Os cadastros abrem pela tela Ministério, que fica destacada na barra inferior. */
  protected readonly emCadastro = computed(() => {
    const caminho = this.url().split('?')[0];
    return this.cadastros.some(
      (item) => caminho.endsWith(`/${item.rota}`) || caminho.includes(`/${item.rota}/`),
    );
  });

  /** A letra do ministério no círculo do seletor, como um avatar. */
  protected readonly inicial = computed(() =>
    (this.ministerios.atual()?.nome ?? '').trim().charAt(0).toUpperCase(),
  );

  /** Só vale na tela larga: no celular o menu já fica fechado até o botão do topo. */
  protected readonly menuEscondido = signal(localStorage.getItem(CHAVE_MENU_ESCONDIDO) === 'sim');

  protected alternarMenu(): void {
    const escondido = !this.menuEscondido();
    this.menuEscondido.set(escondido);
    if (escondido) {
      localStorage.setItem(CHAVE_MENU_ESCONDIDO, 'sim');
    } else {
      localStorage.removeItem(CHAVE_MENU_ESCONDIDO);
    }
  }

  /** No celular, o menu se fecha ao escolher um destino; na tela larga, fica aberto. */
  protected fecharMenuNoCelular(gaveta: MatSidenav): void {
    if (!this.telaLarga()) {
      void gaveta.close();
    }
  }

  protected trocarDeMinisterio(gaveta?: MatSidenav): void {
    if (gaveta) {
      this.fecharMenuNoCelular(gaveta);
    }
    this.bottomSheet.open(SeletorDeMinisterio);
  }
}
