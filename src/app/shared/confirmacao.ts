import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_BOTTOM_SHEET_DATA,
  MatBottomSheet,
  MatBottomSheetRef,
} from '@angular/material/bottom-sheet';
import { firstValueFrom } from 'rxjs';

export interface Pergunta {
  titulo: string;
  mensagem: string;
  /** Texto do botão que confirma, com o verbo da ação (ex.: "Inativar"). */
  acao: string;
}

/**
 * Pede confirmação antes de uma ação que muda algo importante. Abre como folha inferior
 * (bottom sheet), que no celular fica ao alcance do polegar.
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
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ pergunta.titulo }}</h2>
    <p>{{ pergunta.mensagem }}</p>
    <div class="acoes">
      <button mat-button type="button" (click)="responder(false)">Voltar</button>
      <button mat-flat-button type="button" (click)="responder(true)">{{ pergunta.acao }}</button>
    </div>
  `,
  styles: `
    h2 {
      margin: 0.5rem 0;
      font: var(--mat-sys-title-large);
    }
    .acoes {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
      padding-bottom: 0.5rem;
    }
    button {
      min-height: 48px;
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
