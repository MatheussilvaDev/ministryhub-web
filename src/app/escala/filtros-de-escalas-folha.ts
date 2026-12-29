import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type { Ministeriado, StatusEscala } from '../api/tipos';
import type { FiltrosDeEscalas } from './escala-api';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';

export interface DadosDosFiltrosDeEscalas {
  filtros: FiltrosDeEscalas;
  ministeriados: Ministeriado[];
}

/** Filtros da lista de escalas, em folha: período, status e ministeriado. */
@Component({
  selector: 'app-filtros-de-escalas-folha',
  imports: [CabecalhoDaFolha, Campo, Controle, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="aplicar($event)">
      <app-cabecalho-da-folha titulo="Filtros" (fechar)="folha.dismiss()" />
      <div class="lado-a-lado">
        <app-campo rotulo="De" dica="Vazio: a partir de hoje.">
          <input #campoDe appControle type="date" [value]="de()" (input)="de.set(campoDe.value)" />
        </app-campo>
        <app-campo rotulo="Até">
          <input
            #campoAte
            appControle
            type="date"
            [value]="ate()"
            (input)="ate.set(campoAte.value)"
          />
        </app-campo>
      </div>
      <div class="grupo-de-campo">
        <span class="rotulo-do-campo" id="rotulo-status">Status</span>
        <div class="pilulas" role="radiogroup" aria-labelledby="rotulo-status">
          @for (opcao of situacoes; track opcao.rotulo) {
            <label class="opcao">
              <input
                type="radio"
                name="status"
                [checked]="status() === opcao.valor"
                (change)="status.set(opcao.valor)"
              />
              <mat-icon aria-hidden="true">check</mat-icon>
              {{ opcao.rotulo }}
            </label>
          }
        </div>
      </div>
      <app-campo rotulo="Ministeriado">
        <select
          #campoministeriadoId
          appControle
          (change)="ministeriadoId.set(+campoministeriadoId.value || undefined)"
        >
          <option value="" [selected]="ministeriadoId() === undefined">Todos</option>
          @for (ministeriado of dados.ministeriados; track ministeriado.id) {
            <option [value]="ministeriado.id" [selected]="ministeriado.id === ministeriadoId()">
              {{ ministeriado.nome }}
            </option>
          }
        </select>
      </app-campo>
      <div class="botoes">
        <button mat-stroked-button type="button" class="limpar" (click)="limpar()">Limpar</button>
        <button mat-flat-button type="submit">Aplicar</button>
      </div>
    </form>
  `,
})
export class FiltrosDeEscalasFolha {
  protected readonly dados = inject<DadosDosFiltrosDeEscalas>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha =
    inject<MatBottomSheetRef<FiltrosDeEscalasFolha, FiltrosDeEscalas>>(MatBottomSheetRef);

  protected readonly situacoes = [
    { valor: undefined, rotulo: 'Todas' },
    { valor: 'RASCUNHO', rotulo: 'Rascunho' },
    { valor: 'PUBLICADA', rotulo: 'Publicada' },
    { valor: 'CANCELADA', rotulo: 'Cancelada' },
  ] as const;
  protected readonly de = signal(this.dados.filtros.de ?? '');
  protected readonly ate = signal(this.dados.filtros.ate ?? '');
  protected readonly status = signal<StatusEscala | undefined>(this.dados.filtros.status);
  protected readonly ministeriadoId = signal(this.dados.filtros.ministeriadoId);

  protected limpar(): void {
    this.de.set('');
    this.ate.set('');
    this.status.set(undefined);
    this.ministeriadoId.set(undefined);
  }

  protected aplicar(evento: Event): void {
    evento.preventDefault();
    this.folha.dismiss({
      de: this.de() || undefined,
      ate: this.ate() || undefined,
      status: this.status(),
      ministeriadoId: this.ministeriadoId(),
    });
  }
}
