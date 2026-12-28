import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type { Funcao } from '../api/tipos';
import type { FiltrosDeMinisteriados } from './ministeriado-api';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';

export interface DadosDosFiltros {
  filtros: FiltrosDeMinisteriados;
  funcoes: Funcao[];
}

/** Filtros da lista de ministeriados, em folha. Devolve os filtros escolhidos. */
@Component({
  selector: 'app-filtros-folha',
  imports: [CabecalhoDaFolha, Campo, Controle, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="aplicar($event)">
      <app-cabecalho-da-folha titulo="Filtros" (fechar)="folha.dismiss()" />
      <app-campo rotulo="Função">
        <select
          #campofuncaoId
          appControle
          (change)="funcaoId.set(+campofuncaoId.value || undefined)"
        >
          <option value="" [selected]="funcaoId() === undefined">Todas</option>
          @for (funcao of dados.funcoes; track funcao.id) {
            <option [value]="funcao.id" [selected]="funcao.id === funcaoId()">
              {{ funcao.nome }}
            </option>
          }
        </select>
      </app-campo>
      <div class="grupo-de-campo">
        <span class="rotulo-do-campo" id="rotulo-status">Situação</span>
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
      <div class="grupo-de-campo">
        <span class="rotulo-do-campo" id="rotulo-tipo">Servo ou em preparação</span>
        <div class="pilulas" role="radiogroup" aria-labelledby="rotulo-tipo">
          @for (opcao of tipos; track opcao.rotulo) {
            <label class="opcao">
              <input
                type="radio"
                name="tipo"
                [checked]="tipo() === opcao.valor"
                (change)="tipo.set(opcao.valor)"
              />
              <mat-icon aria-hidden="true">check</mat-icon>
              {{ opcao.rotulo }}
            </label>
          }
        </div>
      </div>
      <div class="botoes">
        <button mat-stroked-button type="button" class="limpar" (click)="limpar()">Limpar</button>
        <button mat-flat-button type="submit">Aplicar</button>
      </div>
    </form>
  `,
})
export class FiltrosFolha {
  protected readonly dados = inject<DadosDosFiltros>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha =
    inject<MatBottomSheetRef<FiltrosFolha, FiltrosDeMinisteriados>>(MatBottomSheetRef);

  protected readonly situacoes = [
    { valor: undefined, rotulo: 'Todos' },
    { valor: 'ATIVO', rotulo: 'Ativos' },
    { valor: 'INATIVO', rotulo: 'Inativos' },
  ] as const;
  protected readonly tipos = [
    { valor: undefined, rotulo: 'Todos' },
    { valor: 'SERVO', rotulo: 'Servos' },
    { valor: 'PREPARACAO', rotulo: 'Em preparação' },
  ] as const;
  protected readonly funcaoId = signal(this.dados.filtros.funcaoId);
  protected readonly status = signal(this.dados.filtros.status);
  protected readonly tipo = signal(this.dados.filtros.tipo);

  protected limpar(): void {
    this.funcaoId.set(undefined);
    this.status.set(undefined);
    this.tipo.set(undefined);
  }

  protected aplicar(evento: Event): void {
    evento.preventDefault();
    this.folha.dismiss({ funcaoId: this.funcaoId(), status: this.status(), tipo: this.tipo() });
  }
}
