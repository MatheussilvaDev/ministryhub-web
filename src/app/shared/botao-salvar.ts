import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** O botão preto que envia o formulário: enquanto salva, trava e mostra que está trabalhando. */
@Component({
  selector: 'app-botao-salvar',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button mat-flat-button type="submit" [disabled]="salvando()">
      @if (salvando()) {
        <mat-icon class="girando" aria-hidden="true">progress_activity</mat-icon>
      }
      {{ salvando() ? 'Salvando' : rotulo() }}
    </button>
  `,
  styles: `
    button {
      width: 100%;
    }
  `,
})
export class BotaoSalvar {
  readonly rotulo = input('Salvar');
  readonly salvando = input(false);
}
