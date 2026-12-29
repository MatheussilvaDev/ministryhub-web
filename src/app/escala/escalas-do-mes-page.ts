import { DatePipe, formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { type Params, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import type { Escala, Funcao, Integrante } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { FuncaoApi } from '../funcao/funcao-api';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import {
  OFFSET_DO_MINISTERIO,
  hojeNoMinisterio,
  inicioEFim,
  intervaloFalado,
  paraIso,
  somarDias,
} from './datas';
import { EscalaApi } from './escala-api';
import { EtiquetaDaEscala } from './etiqueta-da-escala';
import { type DadosDaFuncaoNoDia, FuncaoNoDiaFolha } from './funcao-no-dia-folha';
import {
  type DiaDoMes,
  type EscalaDoDia,
  type PadraoDosDomingos,
  diasDoMes,
  escalaNova,
  escalasPorPessoa,
  funcoesDoMes,
  mesParaMontar,
  padraoDaUltima,
  primeiroDia,
  somarMeses,
  ultimoDia,
} from './mes';
import { type DadosDaObservacaoDoDia, ObservacaoDoDiaFolha } from './observacao-do-dia-folha';
import { PadraoDosDomingosFolha } from './padrao-dos-domingos-folha';
import { VisoesDeEscalas } from './visoes-de-escalas';

/** Até quantos dias antes do mês a tela procura um domingo para copiar o título e o horário. */
const DIAS_PARA_TRAS = 90;

/**
 * O mês inteiro para ver e montar: as escalas que existem e os domingos que ainda não têm uma,
 * cada um com as funções e quem está nelas. Um domingo vazio não existe no backend: o rascunho
 * nasce quando alguém é escalado (ou ganha uma observação). Publicar é de uma em uma.
 */
@Component({
  selector: 'app-escalas-do-mes-page',
  imports: [
    DatePipe,
    Esqueleto,
    EstadoVazio,
    EtiquetaDaEscala,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    VisoesDeEscalas,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escalas-do-mes-page.html',
  styleUrls: ['../shared/lista-page.scss', './escalas-do-mes-page.scss'],
})
export class EscalasDoMesPage {
  private readonly api = inject(EscalaApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly localidade = inject(LOCALE_ID);
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly ministeriados = inject(MinisteriadoApi).ativos();
  private readonly todasAsFuncoes = inject(FuncaoApi).lista(signal(true));

  private readonly hoje = hojeNoMinisterio();

  /** `?mes=2027-01` no endereço; sem ele (ou inválido), o mês do próximo domingo. */
  readonly mes = input<string>();
  protected readonly mesAtual = computed(() => {
    const mes = this.mes();
    return mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : mesParaMontar(this.hoje);
  });
  protected readonly anterior = computed(() => somarMeses(this.mesAtual(), -1));
  protected readonly seguinte = computed(() => somarMeses(this.mesAtual(), 1));

  private readonly dados = resource({
    params: () => this.mesAtual(),
    loader: async ({ params: mes }) => {
      const inicio = primeiroDia(mes);
      const [escalas, anteriores] = await Promise.all([
        this.api.completas(inicio, ultimoDia(mes)),
        this.api.resumos(somarDias(inicio, -DIAS_PARA_TRAS), somarDias(inicio, -1)),
      ]);
      return { escalas, anteriores };
    },
  });
  private readonly escalas = computed(() =>
    this.dados.hasValue() ? this.dados.value().escalas : [],
  );
  private readonly pessoas = computed(() =>
    this.ministeriados.hasValue() ? (this.ministeriados.value()?.conteudo ?? []) : [],
  );

  protected readonly carregando = computed(
    () =>
      this.dados.isLoading() || this.ministeriados.isLoading() || this.todasAsFuncoes.isLoading(),
  );
  protected readonly erroAoCarregar = computed(() => {
    const erro = this.dados.error() ?? this.ministeriados.error() ?? this.todasAsFuncoes.error();
    return erro instanceof ErroApi ? erro.mensagem : erro ? 'Não foi possível carregar.' : null;
  });

  protected readonly dias = computed(() => diasDoMes(this.mesAtual(), this.escalas(), this.hoje));
  protected readonly temDomingoVazio = computed(() => this.dias().some((dia) => !dia.escala));
  protected readonly funcoes = computed(() =>
    funcoesDoMes(
      this.todasAsFuncoes.hasValue() ? this.todasAsFuncoes.value() : [],
      this.pessoas(),
      this.escalas(),
    ),
  );

  private readonly padraoEscolhido = signal<PadraoDosDomingos | null>(null);
  /** O que a pessoa definiu nesta visita ou, sem isso, o que valeu no domingo mais recente. */
  protected readonly padrao = computed(
    () =>
      this.padraoEscolhido() ??
      padraoDaUltima(this.escalas()) ??
      padraoDaUltima(this.dados.hasValue() ? this.dados.value().anteriores : []),
  );

  protected readonly publicando = signal(false);

  /** Meio-dia, para o dia não mudar com o fuso. */
  protected iso(data: string): string {
    return paraIso(data, '12:00');
  }

  /** "domingo, 3 de janeiro". */
  protected quando(data: string): string {
    return formatDate(
      this.iso(data),
      "EEEE, d 'de' MMMM",
      this.localidade,
      OFFSET_DO_MINISTERIO.replace(':', ''),
    );
  }

  /** "19h às 21h · Igreja Matriz". */
  protected resumoDoPadrao(padrao: PadraoDosDomingos): string {
    const { inicio, fim } = inicioEFim(this.hoje, padrao.horaInicio, padrao.horaFim);
    return [intervaloFalado(inicio, fim), padrao.local].filter(Boolean).join(' · ');
  }

  /** Domingo vazio e escala viva mudam; cancelada e realizada só aparecem. */
  protected editavel({ escala }: DiaDoMes): boolean {
    return (
      !this.ministerios.somenteLeitura() &&
      (!escala || (escala.status !== 'CANCELADA' && !escala.realizada))
    );
  }

  protected naFuncao({ escala }: DiaDoMes, funcaoId: number): Integrante[] {
    return (escala?.integrantes ?? []).filter((integrante) =>
      integrante.funcoes.some((funcao) => funcao.id === funcaoId),
    );
  }

  /** O endereço da escala nova já leva a data, o padrão dos domingos e o mês para voltar. */
  protected paraNovaEscala(data: string): Params {
    return { mes: this.mesAtual(), data, ...this.padrao() };
  }

  protected recarregar(): void {
    this.dados.reload();
    this.ministeriados.reload();
    this.todasAsFuncoes.reload();
  }

  protected async alterarPadrao(): Promise<PadraoDosDomingos | undefined> {
    const folha = this.bottomSheet.open<
      PadraoDosDomingosFolha,
      PadraoDosDomingos | null,
      PadraoDosDomingos
    >(PadraoDosDomingosFolha, { data: this.padrao() });
    const padrao = await firstValueFrom(folha.afterDismissed());
    if (padrao) {
      this.padraoEscolhido.set(padrao);
    }
    return padrao;
  }

  protected async abrirFuncao(dia: DiaDoMes, funcao: Pick<Funcao, 'id' | 'nome'>): Promise<void> {
    const alvo = await this.escalaDoDia(dia);
    if (!alvo) {
      return;
    }
    const folha = this.bottomSheet.open<FuncaoNoDiaFolha, DadosDaFuncaoNoDia, Escala>(
      FuncaoNoDiaFolha,
      {
        data: {
          funcao,
          dia: alvo,
          quando: this.quando(dia.data),
          ministeriados: this.pessoas(),
          noMes: escalasPorPessoa(this.escalas()),
        },
      },
    );
    this.trocar(await firstValueFrom(folha.afterDismissed()));
  }

  protected async abrirObservacoes(dia: DiaDoMes): Promise<void> {
    const alvo = await this.escalaDoDia(dia);
    if (!alvo) {
      return;
    }
    const folha = this.bottomSheet.open<ObservacaoDoDiaFolha, DadosDaObservacaoDoDia, Escala>(
      ObservacaoDoDiaFolha,
      { data: { dia: alvo, quando: this.quando(dia.data) } },
    );
    this.trocar(await firstValueFrom(folha.afterDismissed()));
  }

  /** Domingo vazio precisa do padrão; se ainda não há um, pergunta antes de seguir. */
  private async escalaDoDia({ data, escala }: DiaDoMes): Promise<EscalaDoDia | null> {
    if (escala) {
      return { escala };
    }
    const padrao = this.padrao() ?? (await this.alterarPadrao());
    return padrao ? { escala: null, nova: escalaNova(data, padrao) } : null;
  }

  protected async publicar(data: string, escala: Escala): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Publicar ${this.quando(data)}?`,
      mensagem: 'Só esta escala. Depois de publicada, ela não pode ser excluída, só cancelada.',
      acao: 'Publicar',
    });
    if (!confirmou) {
      return;
    }
    this.publicando.set(true);
    try {
      this.trocar(await this.api.publicar(escala.id));
      this.avisos.sucesso('Escala publicada.');
    } catch (erro) {
      this.avisos.erro(erro);
    } finally {
      this.publicando.set(false);
    }
  }

  /** Põe a escala que o backend devolveu no lugar da anterior, ou acrescenta a que nasceu. */
  private trocar(escala: Escala | undefined): void {
    if (escala) {
      this.dados.update(
        (dados) =>
          dados && {
            ...dados,
            escalas: [...dados.escalas.filter((outra) => outra.id !== escala.id), escala].sort(
              (a, b) => a.inicio.localeCompare(b.inicio),
            ),
          },
      );
    }
  }
}
