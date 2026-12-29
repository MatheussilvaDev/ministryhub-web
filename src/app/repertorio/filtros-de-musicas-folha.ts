import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type { Tema } from '../api/tipos';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import type { FiltrosDeMusicas } from './musica-api';

export interface DadosDosFiltrosDeMusicas {
  filtros: FiltrosDeMusicas;
  temas: Tema[];
}

/** Filtros do repertório, em folha: tema (um por vez, como na API) e situação. */
@Component({
  selector: 'app-filtros-de-musicas-folha',
  imports: [CabecalhoDaFolha, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="aplicar($event)">
      <app-cabecalho-da-folha titulo="Filtros" (fechar)="folha.dismiss()" />
      <div class="grupo-de-campo">
        <span class="rotulo-do-campo" id="rotulo-tema">Tema</span>
        <div class="pilulas" role="radiogroup" aria-labelledby="rotulo-tema">
          @for (opcao of temas; track opcao.valor) {
            <label class="opcao">
              <input
                type="radio"
                name="tema"
                [checked]="temaId() === opcao.valor"
                (change)="temaId.set(opcao.valor)"
              />
              <mat-icon aria-hidden="true">check</mat-icon>
              {{ opcao.rotulo }}
            </label>
          }
        </div>
      </div>
      <div class="grupo-de-campo">
        <span class="rotulo-do-campo" id="rotulo-situacao">Situação</span>
        <div class="pilulas" role="radiogroup" aria-labelledby="rotulo-situacao">
          @for (opcao of situacoes; track opcao.rotulo) {
            <label class="opcao">
              <input
                type="radio"
                name="situacao"
                [checked]="ativa() === opcao.valor"
                (change)="ativa.set(opcao.valor)"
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
export class FiltrosDeMusicasFolha {
  private readonly dados = inject<DadosDosFiltrosDeMusicas>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha =
    inject<MatBottomSheetRef<FiltrosDeMusicasFolha, FiltrosDeMusicas>>(MatBottomSheetRef);

  protected readonly temas: { valor: number | undefined; rotulo: string }[] = [
    { valor: undefined, rotulo: 'Todos' },
    ...this.dados.temas.map((tema) => ({ valor: tema.id, rotulo: tema.nome })),
  ];
  /** Sem filtro, o backend lista as ativas. */
  protected readonly situacoes = [
    { valor: undefined, rotulo: 'Ativas' },
    { valor: false, rotulo: 'Desativadas' },
  ] as const;
  protected readonly temaId = signal(this.dados.filtros.temaId);
  protected readonly ativa = signal(this.dados.filtros.ativa);

  protected limpar(): void {
    this.temaId.set(undefined);
    this.ativa.set(undefined);
  }

  protected aplicar(evento: Event): void {
    evento.preventDefault();
    this.folha.dismiss({ temaId: this.temaId(), ativa: this.ativa() });
  }
}
