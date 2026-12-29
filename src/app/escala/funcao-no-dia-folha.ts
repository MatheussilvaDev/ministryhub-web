import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';

import type { Escala, Funcao, Ministeriado } from '../api/tipos';
import { ROTULO_DO_TIPO_MINISTERIADO } from '../ministeriado/ministeriado-api';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDaFolha } from '../shared/cabecalho-da-folha';
import { ErroApi } from '../shared/erro-api';
import { iniciais } from '../shared/iniciais';
import { EscalaApi, ROTULO_DA_CONFIRMACAO } from './escala-api';
import type { EscalaDoDia } from './mes';

export interface DadosDaFuncaoNoDia {
  funcao: Pick<Funcao, 'id' | 'nome'>;
  dia: EscalaDoDia;
  /** "domingo, 3 de janeiro". */
  quando: string;
  ministeriados: Ministeriado[];
  /** Em quantas escalas do mês cada ministeriado já está. */
  noMes: ReadonlyMap<number, number>;
}

interface Opcao {
  ministeriadoId: number;
  nome: string;
  detalhe: string;
}

/**
 * Quem exerce uma função num dia do mês: marca e desmarca, e um só "Salvar" grava as diferenças.
 * Num domingo sem escala, salvar cria o rascunho antes. Devolve a escala como ficou.
 */
@Component({
  selector: 'app-funcao-no-dia-folha',
  imports: [BotaoSalvar, CabecalhoDaFolha, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="folha" novalidate (submit)="salvar($event)">
      <app-cabecalho-da-folha
        [titulo]="dados.funcao.nome"
        [subtitulo]="dados.quando"
        (fechar)="fechar()"
      />
      <div class="linhas" role="group" [attr.aria-label]="dados.funcao.nome">
        @for (opcao of opcoes; track opcao.ministeriadoId) {
          <label class="opcao linha">
            <input
              #marca
              type="checkbox"
              [checked]="escolhidos().includes(opcao.ministeriadoId)"
              (change)="marcar(opcao.ministeriadoId, marca.checked)"
            />
            <span class="avatar" aria-hidden="true">{{ iniciais(opcao.nome) }}</span>
            <span class="textos-da-linha">
              {{ opcao.nome }}
              @if (opcao.detalhe) {
                <small>{{ opcao.detalhe }}</small>
              }
            </span>
            <span class="marcador quadrado"><mat-icon aria-hidden="true">check</mat-icon></span>
          </label>
        }
      </div>
      @if (erro(); as mensagem) {
        <p class="erro-formulario" role="alert">{{ mensagem }}</p>
      }
      <div class="botoes">
        <button mat-stroked-button type="button" class="cancelar" (click)="fechar()">
          Cancelar
        </button>
        <app-botao-salvar [salvando]="salvando()" />
      </div>
    </form>
  `,
})
export class FuncaoNoDiaFolha {
  protected readonly dados = inject<DadosDaFuncaoNoDia>(MAT_BOTTOM_SHEET_DATA);
  private readonly folha = inject<MatBottomSheetRef<FuncaoNoDiaFolha, Escala>>(MatBottomSheetRef);
  private readonly api = inject(EscalaApi);

  protected readonly iniciais = iniciais;
  protected readonly opcoes = this.montarOpcoes();
  protected readonly escolhidos = signal(this.naFuncao(this.dados.dia.escala));
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  /** A escala como está no backend; muda a cada chamada que dá certo. */
  private atual = this.dados.dia.escala;
  private gravou = false;

  /** Quem exerce a função e quem já está nela neste dia, mesmo que não a exerça mais. */
  private montarOpcoes(): Opcao[] {
    const integrantes = this.dados.dia.escala?.integrantes ?? [];
    const opcoes = this.dados.ministeriados
      .filter((m) => m.funcoes.some((f) => f.funcaoId === this.dados.funcao.id && f.funcaoAtiva))
      .map((m) => ({ ministeriadoId: m.id, nome: m.nome }));
    for (const { ministeriadoId, nome, funcoes } of integrantes) {
      if (
        funcoes.some((funcao) => funcao.id === this.dados.funcao.id) &&
        !opcoes.some((opcao) => opcao.ministeriadoId === ministeriadoId)
      ) {
        opcoes.push({ ministeriadoId, nome });
      }
    }
    return opcoes.map((opcao) => ({ ...opcao, detalhe: this.detalhe(opcao.ministeriadoId) }));
  }

  /** "Em preparação · Também em Voz · Confirmado · 2 escalas no mês". */
  private detalhe(ministeriadoId: number): string {
    const { funcao, dia, ministeriados, noMes } = this.dados;
    const tipo = ministeriados
      .find((m) => m.id === ministeriadoId)
      ?.funcoes.find((f) => f.funcaoId === funcao.id)?.tipoMinisteriado;
    const integrante = dia.escala?.integrantes.find((i) => i.ministeriadoId === ministeriadoId);
    const outras = (integrante?.funcoes ?? []).filter((f) => f.id !== funcao.id);
    const total = noMes.get(ministeriadoId) ?? 0;
    return [
      tipo === 'PREPARACAO' && ROTULO_DO_TIPO_MINISTERIADO.PREPARACAO,
      outras.length > 0 && `Também em ${outras.map((f) => f.nome).join(', ')}`,
      integrante &&
        integrante.confirmacao !== 'PENDENTE' &&
        ROTULO_DA_CONFIRMACAO[integrante.confirmacao],
      total > 0 && `${total} ${total === 1 ? 'escala' : 'escalas'} no mês`,
    ]
      .filter(Boolean)
      .join(' · ');
  }

  private naFuncao(escala: Escala | null): number[] {
    return (escala?.integrantes ?? [])
      .filter((integrante) => integrante.funcoes.some((f) => f.id === this.dados.funcao.id))
      .map((integrante) => integrante.ministeriadoId);
  }

  protected marcar(ministeriadoId: number, marcado: boolean): void {
    this.escolhidos.update((ids) =>
      marcado ? [...ids, ministeriadoId] : ids.filter((id) => id !== ministeriadoId),
    );
  }

  protected async salvar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.salvando()) {
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    try {
      await this.gravarDiferencas();
      this.fechar();
    } catch (erro) {
      if (!(erro instanceof ErroApi)) {
        throw erro;
      }
      this.erro.set(erro.mensagem);
    } finally {
      this.salvando.set(false);
    }
  }

  /**
   * Uma chamada por pessoa que mudou. Se uma falhar, as anteriores já valem: tentar de novo
   * compara com a escala gravada e só faz o que falta.
   */
  private async gravarDiferencas(): Promise<void> {
    const antes = this.naFuncao(this.atual);
    const escolhidos = this.escolhidos();
    for (const id of antes.filter((outro) => !escolhidos.includes(outro))) {
      await this.tirar(id);
    }
    for (const id of escolhidos.filter((outro) => !antes.includes(outro))) {
      await this.escalar(id);
    }
  }

  private async escalar(ministeriadoId: number): Promise<void> {
    const escala = this.atual ?? this.guardar(await this.criar());
    const integrante = escala.integrantes.find((i) => i.ministeriadoId === ministeriadoId);
    const funcaoId = this.dados.funcao.id;
    this.guardar(
      integrante
        ? await this.api.alterarIntegrante(escala.id, integrante.id, [
            ...integrante.funcoes.map((funcao) => funcao.id),
            funcaoId,
          ])
        : await this.api.adicionarIntegrante(escala.id, ministeriadoId, [funcaoId]),
    );
  }

  /** Quem só tinha esta função sai da escala; quem tem outra continua nela. */
  private async tirar(ministeriadoId: number): Promise<void> {
    const escala = this.atual;
    const integrante = escala?.integrantes.find((i) => i.ministeriadoId === ministeriadoId);
    if (!escala || !integrante) {
      return;
    }
    const outras = integrante.funcoes.map((f) => f.id).filter((id) => id !== this.dados.funcao.id);
    if (outras.length > 0) {
      this.guardar(await this.api.alterarIntegrante(escala.id, integrante.id, outras));
      return;
    }
    await this.api.removerIntegrante(escala.id, integrante.id);
    // Já saiu: guarda antes de buscar os avisos recalculados, para o caso de a busca falhar.
    this.guardar({
      ...escala,
      integrantes: escala.integrantes.filter((outro) => outro.id !== integrante.id),
    });
    this.guardar(await this.api.buscar(escala.id));
  }

  private criar(): Promise<Escala> {
    const { dia } = this.dados;
    if (dia.escala) {
      return Promise.resolve(dia.escala);
    }
    return this.api.criar(dia.nova);
  }

  private guardar(escala: Escala): Escala {
    this.atual = escala;
    this.gravou = true;
    // Tocar fora fecharia sem avisar a página do que já foi gravado: daqui em diante, só no botão.
    this.folha.disableClose = true;
    return escala;
  }

  /** Fecha devolvendo a escala, se alguma coisa foi gravada. */
  protected fechar(): void {
    this.folha.dismiss(this.gravou && this.atual ? this.atual : undefined);
  }
}
