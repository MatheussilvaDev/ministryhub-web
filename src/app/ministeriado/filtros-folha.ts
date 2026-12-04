import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import type { Funcao } from '../api/tipos';
import type { FiltrosDeMinisteriados } from './ministeriado-api';

export interface DadosDosFiltros {
  filtros: FiltrosDeMinisteriados;
  funcoes: Funcao[];
}

/** "Todos" nos botões vira `undefined` no filtro. */
const TODOS = 'TODOS';

/** Filtros da lista de ministeriados, em folha inferior. Devolve os filtros escolhidos. */
@Component({
  selector: 'app-filtros-folha',
  imports: [MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Filtros</h2>

    <mat-form-field>
      <mat-label>Função</mat-label>
      <mat-select
        [value]="funcaoId() ?? null"
        (selectionChange)="funcaoId.set($event.value ?? undefined)"
      >
        <mat-option [value]="null">Todas</mat-option>
        @for (funcao of dados.funcoes; track funcao.id) {
          <mat-option [value]="funcao.id">{{ funcao.nome }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <p class="rotulo" id="rotulo-status">Situação</p>
    <mat-button-toggle-group
      aria-labelledby="rotulo-status"
      hideSingleSelectionIndicator
      [value]="status() ?? todos"
      (change)="status.set($event.value === todos ? undefined : $event.value)"
    >
      <mat-button-toggle value="ATIVO">Ativos</mat-button-toggle>
      <mat-button-toggle value="INATIVO">Inativos</mat-button-toggle>
      <mat-button-toggle [value]="todos">Todos</mat-button-toggle>
    </mat-button-toggle-group>

    <p class="rotulo" id="rotulo-tipo">Servo ou em preparação</p>
    <mat-button-toggle-group
      aria-labelledby="rotulo-tipo"
      hideSingleSelectionIndicator
      [value]="tipo() ?? todos"
      (change)="tipo.set($event.value === todos ? undefined : $event.value)"
    >
      <mat-button-toggle value="SERVO">Servos</mat-button-toggle>
      <mat-button-toggle value="PREPARACAO">Em preparação</mat-button-toggle>
      <mat-button-toggle [value]="todos">Todos</mat-button-toggle>
    </mat-button-toggle-group>

    <div class="acoes">
      <button mat-button type="button" (click)="limpar()">Limpar</button>
      <button mat-flat-button type="button" (click)="aplicar()">Aplicar</button>
    </div>
  `,
  styleUrl: '../shared/folha.scss',
  styles: `
    .rotulo {
      margin: 0.5rem 0 0.25rem;
      font: var(--mat-sys-label-large);
    }
    mat-button-toggle-group {
      display: flex;
    }
    mat-button-toggle {
      flex: 1;
      min-height: 48px;
    }
  `,
})
export class FiltrosFolha {
  protected readonly dados = inject<DadosDosFiltros>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<FiltrosFolha, FiltrosDeMinisteriados>>(MatBottomSheetRef);

  protected readonly todos = TODOS;
  protected readonly funcaoId = signal(this.dados.filtros.funcaoId);
  protected readonly status = signal(this.dados.filtros.status);
  protected readonly tipo = signal(this.dados.filtros.tipo);

  protected limpar(): void {
    this.funcaoId.set(undefined);
    this.status.set(undefined);
    this.tipo.set(undefined);
  }

  protected aplicar(): void {
    this.folha.dismiss({ funcaoId: this.funcaoId(), status: this.status(), tipo: this.tipo() });
  }
}
