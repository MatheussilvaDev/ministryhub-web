import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_BOTTOM_SHEET_DATA,
  MatBottomSheet,
  MatBottomSheetRef,
} from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';

import { CabecalhoDaFolha } from './cabecalho-da-folha';

export interface Pergunta {
  titulo: string;
  mensagem: string;
  /** Texto do botão que confirma, com o verbo da ação (ex.: "Inativar"). */
  acao: string;
  /** Ação que apaga alguma coisa: o botão fica vermelho. */
  perigo?: boolean;
}

/**
 * Pede confirmação antes de uma ação que muda algo importante. Abre como folha: no celular, ao
 * alcance do polegar; no computador, uma janela no centro.
 */
@Injectable({ providedIn: 'root' })
export class Confirmacao {
  private readonly bottomSheet = inject(MatBottomSheet);

  async perguntar(pergunta: Pergunta): Promise<boolean> {
    const folha = this.bottomSheet.open<ConfirmacaoFolha, Pergunta, boolean>(ConfirmacaoFolha, {
      data: pergunta,
    });
    return (await firstValueFrom(folha.afterDismissed())) === true;
  }
}

@Component({
  selector: 'app-confirmacao-folha',
  imports: [CabecalhoDaFolha, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="folha">
      <app-cabecalho-da-folha [titulo]="pergunta.titulo" (fechar)="responder(false)" />
      <p>{{ pergunta.mensagem }}</p>
      <div class="botoes">
        <button mat-stroked-button type="button" (click)="responder(false)">Voltar</button>
        <button
          mat-flat-button
          type="button"
          [class.perigo]="pergunta.perigo"
          (click)="responder(true)"
        >
          {{ pergunta.acao }}
        </button>
      </div>
    </div>
  `,
  styles: `
    p {
      margin: 0;
      color: var(--mat-sys-secondary);
    }
  `,
})
export class ConfirmacaoFolha {
  protected readonly pergunta = inject<Pergunta>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha = inject<MatBottomSheetRef<ConfirmacaoFolha, boolean>>(MatBottomSheetRef);

  protected responder(confirmou: boolean): void {
    this.folha.dismiss(confirmou);
  }
}
