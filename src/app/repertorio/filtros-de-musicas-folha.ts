import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import type { Tema } from '../api/tipos';
import type { FiltrosDeMusicas } from './musica-api';

export interface DadosDosFiltrosDeMusicas {
  filtros: FiltrosDeMusicas;
  temas: Tema[];
}

/** Filtros da lista de músicas, em folha inferior. Devolve os filtros escolhidos (sem a busca). */
@Component({
  selector: 'app-filtros-de-musicas-folha',
  imports: [MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Filtros</h2>

    <mat-form-field>
      <mat-label>Tema</mat-label>
      <mat-select
        [value]="temaId() ?? null"
        (selectionChange)="temaId.set($event.value ?? undefined)"
      >
        <mat-option [value]="null">Todos</mat-option>
        @for (tema of dados.temas; track tema.id) {
          <mat-option [value]="tema.id">{{ tema.nome }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <p class="rotulo" id="rotulo-situacao">Situação</p>
    <mat-button-toggle-group
      aria-labelledby="rotulo-situacao"
      hideSingleSelectionIndicator
      [value]="ativa()"
      (change)="ativa.set($event.value)"
    >
      <mat-button-toggle [value]="true">Ativas</mat-button-toggle>
      <mat-button-toggle [value]="false">Desativadas</mat-button-toggle>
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
export class FiltrosDeMusicasFolha {
  protected readonly dados = inject<DadosDosFiltrosDeMusicas>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<FiltrosDeMusicasFolha, FiltrosDeMusicas>>(MatBottomSheetRef);

  protected readonly temaId = signal(this.dados.filtros.temaId);
  /** O backend não lista "todas": é uma coisa ou outra, ativas por padrão. */
  protected readonly ativa = signal(this.dados.filtros.ativa ?? true);

  protected limpar(): void {
    this.temaId.set(undefined);
    this.ativa.set(true);
  }

  protected aplicar(): void {
    this.folha.dismiss({
      temaId: this.temaId(),
      ativa: this.ativa() ? undefined : false,
    });
  }
}
