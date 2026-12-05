import { TextFieldModule } from '@angular/cdk/text-field';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  FormField,
  disabled,
  email,
  form,
  maxLength,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import type {
  Funcao,
  FuncaoDoMinisteriadoSolicitada,
  Ministeriado,
  SalvarMinisteriado,
  TipoMinisteriado,
} from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { FuncaoApi } from '../funcao/funcao-api';
import { Avisos } from '../shared/avisos';
import { ChipDeStatus } from '../shared/chip-de-status';
import { Confirmacao } from '../shared/confirmacao';
import { errosDaApi } from '../shared/erros-de-formulario';
import { Esqueleto } from '../shared/esqueleto';
import { hojeNoMinisterio } from '../escala/datas';
import { EstadoVazio } from '../shared/estado-vazio';
import { MinisteriadoApi, ROTULO_DO_TIPO_MINISTERIADO } from './ministeriado-api';

/** O que o formulário edita. Datas e observações vazias viram `null` ao salvar. */
interface Modelo {
  nome: string;
  email: string;
  dataEntrada: string;
  observacoes: string;
  funcoes: FuncaoDoMinisteriadoSolicitada[];
}

function modeloDe(ministeriado: Ministeriado | undefined): Modelo {
  return {
    nome: ministeriado?.nome ?? '',
    email: ministeriado?.email ?? '',
    // Cadastro novo já abre com hoje, para a data que vai ser gravada ficar à vista.
    dataEntrada: ministeriado?.dataEntrada ?? hojeNoMinisterio(),
    observacoes: ministeriado?.observacoes ?? '',
    funcoes:
      ministeriado?.funcoes.map(({ funcaoId, tipoMinisteriado }) => ({
        funcaoId,
        tipoMinisteriado,
      })) ?? [],
  };
}

/**
 * Cadastro e edição de um ministeriado, numa tela inteira (o formulário é grande demais para
 * uma folha). Cada função marcada tem o tipo: servo ou em preparação.
 */
@Component({
  selector: 'app-ministeriado-page',
  imports: [
    ChipDeStatus,
    Esqueleto,
    EstadoVazio,
    FormField,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    RouterLink,
    TextFieldModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ministeriado-page.html',
  styleUrls: ['../shared/formulario-page.scss', './ministeriado-page.scss'],
})
export class MinisteriadoPage {
  private readonly api = inject(MinisteriadoApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  /** Parâmetro da rota `ministeriados/:id`; ausente em `ministeriados/novo`. */
  readonly id = input<string>();
  private readonly idNumerico = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : Number(id);
  });
  protected readonly novo = computed(() => this.idNumerico() === undefined);

  protected readonly ministeriado = this.api.detalhe(this.idNumerico);
  /**
   * O ministeriado como está agora no backend. Inativar e reativar atualizam só esta cópia,
   * para não apagar o que a pessoa já digitou no formulário.
   */
  protected readonly atual = linkedSignal(() =>
    this.ministeriado.hasValue() ? this.ministeriado.value() : undefined,
  );
  private readonly todasAsFuncoes = inject(FuncaoApi).lista(signal(undefined));
  protected readonly rotuloDoTipo = ROTULO_DO_TIPO_MINISTERIADO;
  protected readonly alterandoStatus = signal(false);

  private readonly modelo = linkedSignal(() =>
    modeloDe(this.ministeriado.hasValue() ? this.ministeriado.value() : undefined),
  );

  protected readonly formulario = form(this.modelo, (campo) => {
    disabled(campo, () => this.ministerios.somenteLeitura());
    required(campo.nome, { message: 'Informe o nome.' });
    minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
    maxLength(campo.nome, 120, { message: 'Use no máximo 120 caracteres.' });
    required(campo.email, { message: 'Informe o e-mail.' });
    email(campo.email, { message: 'E-mail inválido.' });
    maxLength(campo.observacoes, 500, { message: 'Use no máximo 500 caracteres.' });
    validate(campo.funcoes, ({ value }) =>
      value().length === 0
        ? { kind: 'required', message: 'Escolha pelo menos uma função.' }
        : undefined,
    );
  });

  /**
   * As funções que dá para marcar: as ativas e as que ele já tem, mesmo desativadas depois
   * (o backend mantém um vínculo que já existia).
   */
  protected readonly opcoes = computed(() => {
    const marcadas = new Set(this.modelo().funcoes.map((funcao) => funcao.funcaoId));
    return this.todasAsFuncoes.value().filter((funcao) => funcao.ativa || marcadas.has(funcao.id));
  });

  protected tipoDe(funcao: Funcao): TipoMinisteriado | undefined {
    return this.modelo().funcoes.find((marcada) => marcada.funcaoId === funcao.id)
      ?.tipoMinisteriado;
  }

  protected marcar(funcao: Funcao, marcada: boolean): void {
    this.formulario
      .funcoes()
      .value.update((funcoes) =>
        marcada
          ? [...funcoes, { funcaoId: funcao.id, tipoMinisteriado: 'SERVO' }]
          : funcoes.filter((atual) => atual.funcaoId !== funcao.id),
      );
    this.formulario.funcoes().markAsTouched();
  }

  protected definirTipo(funcao: Funcao, tipo: TipoMinisteriado): void {
    this.formulario
      .funcoes()
      .value.update((funcoes) =>
        funcoes.map((atual) =>
          atual.funcaoId === funcao.id ? { ...atual, tipoMinisteriado: tipo } : atual,
        ),
      );
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const valor = formulario().value();
      const dados: SalvarMinisteriado = {
        nome: valor.nome.trim(),
        email: valor.email.trim(),
        dataEntrada: valor.dataEntrada || null,
        observacoes: valor.observacoes.trim() || null,
        // Copia só os dois campos: o Signal Forms marca os itens do array para acompanhá-los.
        funcoes: valor.funcoes.map(({ funcaoId, tipoMinisteriado }) => ({
          funcaoId,
          tipoMinisteriado,
        })),
      };
      const id = this.idNumerico();
      try {
        const salvo =
          id === undefined ? await this.api.criar(dados) : await this.api.alterar(id, dados);
        this.avisarSalvo(dados, salvo, id === undefined);
        await this.voltarParaALista();
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  /**
   * Se o e-mail já era de uma pessoa (de outro ministério, por exemplo), o backend liga o
   * cadastro a ela e mantém o nome salvo. A tela avisa, para a diferença não passar batido.
   */
  private avisarSalvo(dados: SalvarMinisteriado, salvo: Ministeriado, novo: boolean): void {
    if (novo && salvo.nome !== dados.nome) {
      this.avisos.sucesso(
        `Este e-mail já era de ${salvo.nome}: o cadastro usa o nome que já estava salvo.`,
      );
    } else {
      this.avisos.sucesso(novo ? 'Ministeriado cadastrado.' : 'Ministeriado salvo.');
    }
  }

  protected async alternarStatus(ministeriado: Ministeriado): Promise<void> {
    const status = ministeriado.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    this.alterandoStatus.set(true);
    try {
      this.atual.set(await this.api.alterarStatus(ministeriado.id, status));
      this.avisos.sucesso(
        status === 'ATIVO' ? 'Ministeriado reativado.' : 'Ministeriado inativado.',
      );
    } catch (erro) {
      this.avisos.erro(erro);
    } finally {
      this.alterandoStatus.set(false);
    }
  }

  protected async excluir(ministeriado: Ministeriado): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${ministeriado.nome}?`,
      mensagem:
        'O cadastro, as funções e os tons dele somem deste ministério. Para só tirar das ' +
        'próximas escalas, inative em vez disso.',
      acao: 'Excluir',
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.excluir(ministeriado.id);
      this.avisos.sucesso('Ministeriado excluído.');
      await this.voltarParaALista();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  private async voltarParaALista(): Promise<void> {
    await this.router.navigate(['..'], { relativeTo: this.rota });
  }
}
