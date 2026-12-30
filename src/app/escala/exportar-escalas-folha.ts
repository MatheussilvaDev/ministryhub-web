import { Clipboard } from '@angular/cdk/clipboard';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import { Avisos } from '../shared/avisos';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { Campo, Controle } from '../shared/campo';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { diasEntre } from './datas';
import { EscalaApi } from './escala-api';
import { textoDasEscalas } from './exportar';
import { primeiroDia, ultimoDia } from './mes';

export interface DadosDaExportacao {
  /** O mês (`aaaa-mm`) que já vem nas datas. */
  mes: string;
}

/**
 * Cada escala é buscada inteira, uma a uma; o limite também segura as datas pela metade
 * enquanto a pessoa digita o ano (0002, 0020...).
 */
const MAXIMO_DE_DIAS = 92;

/** As escalas de um período como texto, para copiar e colar no grupo do WhatsApp. */
@Component({
  selector: 'app-exportar-escalas-folha',
  imports: [CabecalhoDaFolha, Campo, Controle, Esqueleto, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="copiar($event)">
      <app-cabecalho-da-folha
        titulo="Exportar escalas"
        subtitulo="Texto para colar no WhatsApp"
        (fechar)="folha.dismiss()"
      />
      <div class="lado-a-lado">
        <app-campo rotulo="Data início">
          <input #campoDe appControle type="date" [value]="de()" (input)="de.set(campoDe.value)" />
        </app-campo>
        <app-campo rotulo="Data fim">
          <input
            #campoAte
            appControle
            type="date"
            [value]="ate()"
            (input)="ate.set(campoAte.value)"
          />
        </app-campo>
      </div>
      @if (periodoInvalido(); as mensagem) {
        <p class="erro-formulario" role="alert">{{ mensagem }}</p>
      } @else if (escalas.isLoading()) {
        <app-esqueleto [quantidade]="4" />
      } @else if (erroAoCarregar(); as erro) {
        <p class="erro-formulario" role="alert">{{ erro }}</p>
      } @else if (encontradas().length === 0) {
        <p class="dica-do-campo" role="status">Nenhuma escala neste período.</p>
      } @else {
        <app-campo rotulo="Texto" [dica]="dica()">
          <textarea
            #campoTexto
            appControle
            rows="10"
            [value]="texto()"
            (input)="texto.set(campoTexto.value)"
          ></textarea>
        </app-campo>
      }
      @if (naoCopiou()) {
        <p class="erro-formulario" role="alert">
          Não deu para copiar. Selecione o texto e copie à mão.
        </p>
      }
      <div class="botoes">
        <button mat-flat-button type="submit" [disabled]="!texto().trim()">
          <mat-icon>content_copy</mat-icon>
          Copiar
        </button>
      </div>
    </form>
  `,
})
export class ExportarEscalasFolha {
  private readonly dados = inject<DadosDaExportacao>(MAT_BOTTOM_SHEET_DATA);
  protected readonly folha = inject<MatBottomSheetRef<ExportarEscalasFolha>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);
  private readonly areaDeTransferencia = inject(Clipboard);
  private readonly avisos = inject(Avisos);

  protected readonly de = signal(primeiroDia(this.dados.mes));
  protected readonly ate = signal(ultimoDia(this.dados.mes));
  protected readonly naoCopiou = signal(false);

  protected readonly periodoInvalido = computed(() => {
    if (!this.de() || !this.ate()) {
      return 'Escolha a data início e a data fim.';
    }
    const dias = diasEntre(this.de(), this.ate());
    if (dias < 0) {
      return 'A data fim precisa ser igual ou depois da data início.';
    }
    return dias > MAXIMO_DE_DIAS ? 'Escolha um período de até 3 meses.' : null;
  });

  protected readonly escalas = resource({
    params: () => (this.periodoInvalido() ? undefined : { de: this.de(), ate: this.ate() }),
    loader: ({ params: { de, ate } }) => this.api.agenda(de, ate),
  });
  protected readonly encontradas = computed(() =>
    this.escalas.hasValue() ? this.escalas.value() : [],
  );
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.escalas.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  /** O texto pronto, que a pessoa pode ajustar; mudar o período monta de novo. */
  protected readonly texto = linkedSignal(() => textoDasEscalas(this.encontradas()));

  protected readonly dica = computed(() => {
    const rascunhos = this.encontradas().filter(({ status }) => status === 'RASCUNHO').length;
    const ajuste = 'Dá para ajustar antes de copiar.';
    if (rascunhos === 0) {
      return ajuste;
    }
    return rascunhos === 1
      ? `1 escala ainda é rascunho. ${ajuste}`
      : `${rascunhos} escalas ainda são rascunho. ${ajuste}`;
  });

  protected copiar(evento: Event): void {
    evento.preventDefault();
    // O Clipboard do CDK, e não o `navigator.clipboard`, que só existe em HTTPS ou localhost.
    const copiou = this.areaDeTransferencia.copy(this.texto().trim());
    this.naoCopiou.set(!copiou);
    if (copiou) {
      this.folha.dismiss();
      this.avisos.sucesso('Escalas copiadas. É só colar no WhatsApp.');
    }
  }
}
