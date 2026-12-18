import {
  CdkDrag,
  CdkDragHandle,
  type CdkDragDrop,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import type { MusicaDaEscala } from '../api/tipos';

/**
 * As músicas da escala, na ordem. Quando dá para editar, cada linha tem uma alça para arrastar
 * (o resto da linha abre a música) e a lista emite a nova ordem inteira, que a página salva.
 */
@Component({
  selector: 'app-musicas-da-escala',
  imports: [CdkDrag, CdkDragHandle, CdkDropList, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol cdkDropList [cdkDropListDisabled]="!editavel()" (cdkDropListDropped)="soltar($event)">
      @for (musica of musicas(); track musica.ordem + '-' + musica.musicaId) {
        <li cdkDrag cdkDragLockAxis="y">
          @if (editavel()) {
            <button
              mat-icon-button
              type="button"
              cdkDragHandle
              class="alca"
              [attr.aria-label]="'Arrastar ' + musica.titulo"
            >
              <mat-icon>drag_indicator</mat-icon>
            </button>
          } @else {
            <span class="ordem">{{ musica.ordem }}</span>
          }
          <button
            type="button"
            class="conteudo"
            [disabled]="!editavel()"
            (click)="abrir.emit(musica)"
          >
            <span class="titulo">{{ musica.titulo }}</span>
            <span class="detalhe">{{ detalhe(musica) }}</span>
          </button>
          @if (musica.tom) {
            <span class="tom" [attr.aria-label]="'Tom ' + musica.tom">{{ musica.tom }}</span>
          }
          @if (musica.linkCifra) {
            <a
              mat-icon-button
              [href]="musica.linkCifra"
              target="_blank"
              rel="noopener"
              [attr.aria-label]="'Cifra de ' + musica.titulo"
            >
              <mat-icon>description</mat-icon>
            </a>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      min-height: 56px;
      padding-right: 0.5rem;
      border-radius: var(--mh-raio-item);
      background: var(--mat-sys-surface);
    }
    .alca {
      cursor: grab;
      touch-action: none;
    }
    .ordem {
      width: 48px;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
    .conteudo {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      min-height: 48px;
      justify-content: center;
      padding: 0.25rem 0;
      border: none;
      background: none;
      color: inherit;
      text-align: left;
      font: inherit;
      cursor: pointer;
    }
    .conteudo:disabled {
      cursor: default;
    }
    .titulo {
      font: var(--mat-sys-body-large);
      font-weight: 600;
    }
    .detalhe {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .tom {
      min-width: 2.5rem;
      text-align: center;
      font: var(--mat-sys-title-medium);
    }
    .cdk-drag-preview {
      box-shadow: var(--mat-sys-level3);
    }
    .cdk-drag-placeholder {
      opacity: 0.3;
    }
  `,
})
export class MusicasDaEscala {
  readonly musicas = input.required<MusicaDaEscala[]>();
  readonly editavel = input(false);
  /** A lista inteira na ordem nova. */
  readonly reordenar = output<MusicaDaEscala[]>();
  readonly abrir = output<MusicaDaEscala>();

  protected soltar(evento: CdkDragDrop<unknown>): void {
    if (evento.previousIndex === evento.currentIndex) {
      return;
    }
    const nova = [...this.musicas()];
    moveItemInArray(nova, evento.previousIndex, evento.currentIndex);
    this.reordenar.emit(nova);
  }

  /** "Conversão · Ana", com o que houver. */
  protected detalhe(musica: MusicaDaEscala): string {
    return [musica.tema, musica.vocalista, musica.artista].filter(Boolean).join(' · ');
  }
}
