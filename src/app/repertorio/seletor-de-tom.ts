import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import { type PartesDoTom, montarTom, partesDoTom } from './tom';

let proximoId = 0;

/**
 * Escolhe um tom por toque: a nota, o acidente e o modo. Serve para `[formField]` e para
 * `[(value)]`; o valor é o texto que o backend guarda (`F#m`), ou vazio sem tom.
 */
@Component({
  selector: 'app-seletor-de-tom',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segmentos notas" role="radiogroup" aria-label="Nota">
      @for (nota of notas; track nota) {
        <label class="opcao">
          <input
            type="radio"
            [name]="nome + '-nota'"
            [checked]="partes().nota === nota"
            [disabled]="disabled()"
            (change)="mudar({ nota })"
          />
          {{ nota }}
        </label>
      }
    </div>
    <div class="segmentos notas" role="radiogroup" aria-label="Acidente">
      @for (acidente of acidentes; track acidente.valor) {
        <label class="opcao">
          <input
            type="radio"
            [name]="nome + '-acidente'"
            [attr.aria-label]="acidente.rotulo"
            [checked]="partes().acidente === acidente.valor"
            [disabled]="disabled()"
            (change)="mudar({ acidente: acidente.valor })"
          />
          {{ acidente.simbolo }}
        </label>
      }
    </div>
    <div class="segmentos" role="radiogroup" aria-label="Modo">
      @for (menor of [false, true]; track menor) {
        <label class="opcao">
          <input
            type="radio"
            [name]="nome + '-modo'"
            [checked]="partes().menor === menor"
            [disabled]="disabled()"
            (change)="mudar({ menor })"
          />
          {{ menor ? 'Menor' : 'Maior' }}
        </label>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
    }
    .segmentos:first-child {
      grid-column: 1 / -1;
    }
    .notas .opcao {
      padding: 0;
      font-size: 1rem;
      font-weight: 700;
    }
  `,
})
export class SeletorDeTom implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);

  protected readonly nome = `tom-${proximoId++}`;
  protected readonly notas = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  protected readonly acidentes = [
    { valor: 'b', simbolo: 'b', rotulo: 'bemol' },
    { valor: '', simbolo: '–', rotulo: 'natural' },
    { valor: '#', simbolo: '#', rotulo: 'sustenido' },
  ] as const;

  protected readonly partes = computed<PartesDoTom>(
    () => partesDoTom(this.value()) ?? { nota: '', acidente: '', menor: false },
  );

  /** Mexer no acidente ou no modo antes da nota começa do dó. */
  protected mudar(parte: Partial<PartesDoTom>): void {
    const partes = { ...this.partes(), ...parte };
    this.value.set(montarTom({ ...partes, nota: partes.nota || 'C' }));
  }
}
