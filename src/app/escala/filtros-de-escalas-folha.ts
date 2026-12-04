import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import type { Ministeriado, StatusEscala } from '../api/tipos';
import type { FiltrosDeEscalas } from './escala-api';

export interface DadosDosFiltrosDeEscalas {
  filtros: FiltrosDeEscalas;
  ministeriados: Ministeriado[];
}

const TODAS = 'TODAS';

/** Filtros da lista de escalas, em folha inferior: período, status e ministeriado. */
@Component({
  selector: 'app-filtros-de-escalas-folha',
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Filtros</h2>

    <div class="periodo">
      <mat-form-field>
        <mat-label>De</mat-label>
        <input matInput type="date" [value]="de()" (input)="de.set(campoDe.value)" #campoDe />
        <mat-hint>Vazio: a partir de hoje.</mat-hint>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Até</mat-label>
        <input matInput type="date" [value]="ate()" (input)="ate.set(campoAte.value)" #campoAte />
      </mat-form-field>
    </div>

    <p class="rotulo" id="rotulo-status">Status</p>
    <mat-button-toggle-group
      aria-labelledby="rotulo-status"
      hideSingleSelectionIndicator
      [value]="status() ?? todas"
      (change)="status.set($event.value === todas ? undefined : $event.value)"
    >
      <mat-button-toggle value="RASCUNHO">Rascunho</mat-button-toggle>
      <mat-button-toggle value="PUBLICADA">Publicada</mat-button-toggle>
      <mat-button-toggle value="CANCELADA">Cancelada</mat-button-toggle>
      <mat-button-toggle [value]="todas">Todas</mat-button-toggle>
    </mat-button-toggle-group>

    <mat-form-field class="ministeriado">
      <mat-label>Ministeriado</mat-label>
      <mat-select
        [value]="ministeriadoId() ?? null"
        (selectionChange)="ministeriadoId.set($event.value ?? undefined)"
      >
        <mat-option [value]="null">Todos</mat-option>
        @for (ministeriado of dados.ministeriados; track ministeriado.id) {
          <mat-option [value]="ministeriado.id">{{ ministeriado.nome }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <div class="acoes">
      <button mat-button type="button" (click)="limpar()">Limpar</button>
      <button mat-flat-button type="button" (click)="aplicar()">Aplicar</button>
    </div>
  `,
  styleUrl: '../shared/folha.scss',
  styles: `
    .periodo {
      display: flex;
      flex-wrap: wrap;
      gap: 0 0.5rem;
      mat-form-field {
        flex: 1 1 9rem;
      }
    }
    .rotulo {
      margin: 0.5rem 0 0.25rem;
      font: var(--mat-sys-label-large);
    }
    mat-button-toggle-group {
      display: flex;
      flex-wrap: wrap;
    }
    mat-button-toggle {
      flex: 1 1 auto;
      min-height: 48px;
    }
    .ministeriado {
      margin-top: 1rem;
    }
  `,
})
export class FiltrosDeEscalasFolha {
  protected readonly dados = inject<DadosDosFiltrosDeEscalas>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha =
    inject<MatBottomSheetRef<FiltrosDeEscalasFolha, FiltrosDeEscalas>>(MatBottomSheetRef);

  protected readonly todas = TODAS;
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

  protected aplicar(): void {
    this.folha.dismiss({
      de: this.de() || undefined,
      ate: this.ate() || undefined,
      status: this.status(),
      ministeriadoId: this.ministeriadoId(),
    });
  }
}
