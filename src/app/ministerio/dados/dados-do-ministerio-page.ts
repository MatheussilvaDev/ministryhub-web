import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { RouterLink } from '@angular/router';

import { CADASTROS_DO_MINISTERIO } from '../../core/layout/navegacao';
import { MinisterioAtual } from '../../core/ministerio-atual';
import { Avisos } from '../../shared/avisos';
import { ChipDeStatus } from '../../shared/chip-de-status';
import { Confirmacao } from '../../shared/confirmacao';
import { errosDaApi } from '../../shared/erros-de-formulario';
import { MinisterioApi } from '../ministerio-api';

/**
 * A tela Ministério: os dados do ministério atual (renomear, inativar e reativar) e os atalhos
 * para os cadastros dele (ministeriados, funções, temas). Ministério inativo pode ser
 * renomeado e reativado; o "só leitura" vale para os dados dele (funções, escalas...).
 */
@Component({
  selector: 'app-dados-do-ministerio-page',
  imports: [
    ChipDeStatus,
    DatePipe,
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dados-do-ministerio-page.html',
  styleUrl: './dados-do-ministerio-page.scss',
})
export class DadosDoMinisterioPage {
  private readonly ministerios = inject(MinisterioAtual);
  private readonly api = inject(MinisterioApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);

  /** O guard da rota garante que há um ministério escolhido. */
  protected readonly ministerio = computed(() => this.ministerios.atual()!);
  protected readonly alterandoStatus = signal(false);
  protected readonly cadastros = CADASTROS_DO_MINISTERIO;

  protected readonly renomeacao = form(
    linkedSignal(() => ({ nome: this.ministerio().nome })),
    (campo) => {
      required(campo.nome, { message: 'Informe o nome do ministério.' });
      minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
      maxLength(campo.nome, 120, { message: 'Use no máximo 120 caracteres.' });
    },
  );

  protected renomear(evento: Event): void {
    evento.preventDefault();
    void submit(this.renomeacao, async (formulario) => {
      try {
        const nome = formulario.nome().value().trim();
        this.ministerios.selecionar(await this.api.renomear(this.ministerio().id, nome));
        this.avisos.sucesso('Nome salvo.');
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  protected async inativar(): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: 'Inativar o ministério?',
      mensagem:
        'Tudo continua visível, mas nada poderá ser alterado até você reativá-lo. ' +
        'Nenhum dado é apagado.',
      acao: 'Inativar',
    });
    if (confirmou) {
      await this.alterarStatus('INATIVO', 'Ministério inativado.');
    }
  }

  protected async reativar(): Promise<void> {
    await this.alterarStatus('ATIVO', 'Ministério reativado.');
  }

  private async alterarStatus(status: 'ATIVO' | 'INATIVO', mensagem: string): Promise<void> {
    this.alterandoStatus.set(true);
    try {
      this.ministerios.selecionar(await this.api.alterarStatus(this.ministerio().id, status));
      this.avisos.sucesso(mensagem);
    } catch (erro) {
      this.avisos.erro(erro);
    } finally {
      this.alterandoStatus.set(false);
    }
  }
}
