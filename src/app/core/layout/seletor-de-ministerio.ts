import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { Router } from '@angular/router';

import { MinisterioAtual } from '../ministerio-atual';

/** Folha inferior para trocar de ministério entre os já abertos neste aparelho. */
@Component({
  selector: 'app-seletor-de-ministerio',
  imports: [MatButtonModule, MatIconModule, MatListModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Trocar de ministério</h2>
    <mat-action-list>
      @for (usado of ministerios.usados(); track usado.id) {
        <div class="linha">
          <button
            mat-list-item
            type="button"
            [activated]="usado.id === ministerios.atual()?.id"
            (click)="abrir(usado.id)"
          >
            <span matListItemTitle>{{ usado.nome }}</span>
            <span matListItemLine>Código {{ usado.id }}</span>
          </button>
          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'Esquecer ' + usado.nome + ' neste aparelho'"
            (click)="esquecer(usado.id)"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>
      }
    </mat-action-list>
    <button mat-stroked-button type="button" class="outro" (click)="abrirOutro()">
      <mat-icon>add</mat-icon>
      Criar ou abrir outro ministério
    </button>
  `,
  styles: `
    h2 {
      margin: 0.5rem 0;
      font: var(--mat-sys-title-large);
    }
    .linha {
      display: flex;
      align-items: center;
    }
    .linha [mat-list-item] {
      flex: 1;
    }
    .outro {
      width: 100%;
      min-height: 48px;
      margin: 0.5rem 0 1rem;
    }
  `,
})
export class SeletorDeMinisterio {
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly folha = inject(MatBottomSheetRef);
  private readonly router = inject(Router);

  /**
   * Abre o outro ministério na mesma seção (Funções continua em Funções). Só a seção: um
   * detalhe, como uma escala, é de um ministério e não existe no outro.
   */
  protected abrir(id: number): void {
    this.folha.dismiss();
    const secao = /^\/m\/\d+\/([^/?]+)/.exec(this.router.url)?.[1];
    void this.router.navigate(secao ? ['/m', id, secao] : ['/m', id]);
  }

  protected esquecer(id: number): void {
    const eraOAtual = this.ministerios.atual()?.id === id;
    this.ministerios.esquecer(id);
    if (eraOAtual) {
      this.abrirOutro();
    }
  }

  protected abrirOutro(): void {
    this.folha.dismiss();
    void this.router.navigateByUrl('/');
  }
}
