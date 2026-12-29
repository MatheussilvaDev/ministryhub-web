import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import {
  type ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';

import { Logo } from '../../shared/logo';
import { MinisterioAtual } from '../ministerio-atual';
import {
  BARRA_INFERIOR,
  CADASTROS_DO_MINISTERIO,
  MENU_CONFIGURACOES,
  MENU_PRINCIPAL,
} from './navegacao';

/** A partir desta largura o menu lateral fica sempre aberto e a barra inferior some. */
export const TELA_LARGA = '(min-width: 960px)';

/**
 * Moldura das telas de um ministério. Mobile-first: no celular, barra de navegação inferior
 * fixa e um menu lateral que abre pelo botão do canto superior esquerdo; a partir de 960 px,
 * o menu lateral fica sempre aberto, no lugar da barra e do topo (o nome do ministério vai
 * para o menu). Para ir a outro ministério, "Sair" volta para a tela inicial. Na tela larga o menu fica encolhido, só com os ícones, e abre por cima da
 * página com o mouse em cima ou o foco do teclado dentro dele (estilos em `styles.scss`).
 */
@Component({
  selector: 'app-shell',
  imports: [
    Logo,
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
  private readonly router = inject(Router);

  protected readonly menuPrincipal = MENU_PRINCIPAL;
  protected readonly menuConfiguracoes = MENU_CONFIGURACOES;
  protected readonly barraInferior = BARRA_INFERIOR;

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

  /**
   * Formulário em tela inteira (`data: { formulario: true }` na rota): no celular o topo e a
   * barra de navegação saem, e o formulário põe o voltar em cima e o salvar embaixo.
   */
  protected readonly emFormulario = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => this.rotaAberta().data['formulario'] === true),
    ),
    { initialValue: false },
  );

  /** Os cadastros abrem pela tela Ministério, que fica destacada na barra inferior. */
  protected readonly emCadastro = computed(() => {
    const caminho = this.url().split('?')[0];
    return CADASTROS_DO_MINISTERIO.some(
      (item) => caminho.endsWith(`/${item.rota}`) || caminho.includes(`/${item.rota}/`),
    );
  });

  /** A letra do ministério no círculo, como um avatar. */
  protected readonly inicial = computed(() =>
    (this.ministerios.atual()?.nome ?? '').trim().charAt(0).toUpperCase(),
  );

  private rotaAberta(): ActivatedRouteSnapshot {
    let rota = this.router.routerState.snapshot.root;
    while (rota.firstChild) {
      rota = rota.firstChild;
    }
    return rota;
  }

  /** No celular, o menu se fecha ao escolher um destino; na tela larga, fica aberto. */
  protected fecharMenuNoCelular(gaveta: MatSidenav): void {
    if (!this.telaLarga()) {
      void gaveta.close();
    }
  }

  /** Volta para a tela inicial, onde se escolhe ou cria um ministério (ela limpa o atual). */
  protected sair(): void {
    void this.router.navigateByUrl('/');
  }
}
