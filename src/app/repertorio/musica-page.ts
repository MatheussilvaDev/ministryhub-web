import { TextFieldModule } from '@angular/cdk/text-field';
import { DatePipe } from '@angular/common';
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
  form,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import type {
  ExecucaoDaMusica,
  Musica,
  PaginaDeExecucoes,
  SalvarMusica,
  TomDoVocalista,
} from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { TemaApi } from '../tema/tema-api';
import { Avisos } from '../shared/avisos';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDoFormulario } from '../shared/cabecalho-do-formulario';
import { Campo, Controle } from '../shared/campo';
import { ChipDeStatus } from '../shared/chip-de-status';
import { Confirmacao } from '../shared/confirmacao';
import { errosDaApi } from '../shared/erros-de-formulario';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { iniciais } from '../shared/iniciais';
import { CampoDeTom } from './campo-de-tom';
import { MusicaApi } from './musica-api';
import { type DadosDaFolhaDeTom, type ResultadoDaFolhaDeTom, TomFolha } from './tom-folha';

/** O que o formulário edita. Textos vazios viram `null` ao salvar. */
interface Modelo {
  titulo: string;
  artista: string;
  tomOriginal: string;
  linkCifra: string;
  linkReferencia: string;
  temaIds: number[];
  observacoes: string;
}

function modeloDe(musica: Musica | undefined): Modelo {
  return {
    titulo: musica?.titulo ?? '',
    artista: musica?.artista ?? '',
    tomOriginal: musica?.tomOriginal ?? '',
    linkCifra: musica?.linkCifra ?? '',
    linkReferencia: musica?.linkReferencia ?? '',
    temaIds: musica?.temas.map((tema) => tema.id) ?? [],
    observacoes: musica?.observacoes ?? '',
  };
}

const LINK = /^https?:\/\/\S+$/i;

/** Texto aparado, ou `null` se ficou vazio. */
function ouNulo(texto: string): string | null {
  return texto.trim() || null;
}

/**
 * Cadastro e edição de uma música, numa tela inteira, com os tons dos vocalistas (as "versões"
 * da música). Na edição, os tons mudam na hora, sem o "Salvar" do formulário, e a tela mostra o
 * histórico de escalas; no cadastro, os tons esperam e são gravados logo depois de criar.
 */
@Component({
  selector: 'app-musica-page',
  imports: [
    BotaoSalvar,
    CabecalhoDoFormulario,
    Campo,
    CampoDeTom,
    ChipDeStatus,
    Controle,
    DatePipe,
    Esqueleto,
    EstadoVazio,
    FormField,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    RouterLink,
    TextFieldModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './musica-page.html',
})
export class MusicaPage {
  private readonly api = inject(MusicaApi);
  private readonly avisos = inject(Avisos);
  private readonly confirmacao = inject(Confirmacao);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  /** Parâmetro da rota `repertorio/:id`; ausente em `repertorio/nova`. */
  readonly id = input<string>();
  private readonly idNumerico = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : Number(id);
  });
  protected readonly nova = computed(() => this.idNumerico() === undefined);

  protected readonly musica = this.api.detalhe(this.idNumerico);
  /**
   * A música como está agora no backend. Tons e situação mudam na hora (sem o "Salvar") e
   * atualizam só esta cópia, para não apagar o que a pessoa já digitou no formulário.
   */
  protected readonly atual = linkedSignal(() =>
    this.musica.hasValue() ? this.musica.value() : undefined,
  );
  private readonly temas = inject(TemaApi).lista(signal(undefined));
  protected readonly iniciais = iniciais;
  protected readonly alterandoStatus = signal(false);
  /** No cadastro, os tons escolhidos esperam aqui e são gravados logo depois de criar a música. */
  protected readonly tonsNovos = signal<TomDoVocalista[]>([]);
  /** Os tons mostrados: os da música salva ou, no cadastro, os que ainda vão ser gravados. */
  protected readonly tons = computed(() =>
    this.nova() ? this.tonsNovos() : (this.atual()?.tonsVocalistas ?? []),
  );

  private readonly modelo = linkedSignal(() =>
    modeloDe(this.musica.hasValue() ? this.musica.value() : undefined),
  );

  protected readonly formulario = form(this.modelo, (campo) => {
    disabled(campo, () => this.ministerios.somenteLeitura());
    required(campo.titulo, { message: 'Informe o título.' });
    maxLength(campo.titulo, 150, { message: 'Use no máximo 150 caracteres.' });
    maxLength(campo.artista, 120, { message: 'Use no máximo 120 caracteres.' });
    for (const link of [campo.linkCifra, campo.linkReferencia]) {
      maxLength(link, 500, { message: 'Use no máximo 500 caracteres.' });
      validate(link, ({ value }) =>
        value().trim() === '' || LINK.test(value().trim())
          ? undefined
          : { kind: 'link', message: 'Use um link que comece com http:// ou https://.' },
      );
    }
    maxLength(campo.observacoes, 500, { message: 'Use no máximo 500 caracteres.' });
  });

  /**
   * Os temas que dá para marcar: os ativos e os que a música já tem, mesmo desativados
   * depois (o backend mantém um vínculo que já existia).
   */
  protected readonly opcoesDeTema = computed(() => {
    const marcados = new Set(this.modelo().temaIds);
    return this.temas.value().filter((tema) => tema.ativo || marcados.has(tema.id));
  });

  protected marcarTema(id: number, marcado: boolean): void {
    this.formulario
      .temaIds()
      .value.update((ids) => (marcado ? [...ids, id] : ids.filter((outro) => outro !== id)));
  }

  /** O endereço para abrir, se o que está no campo já é um link; senão, `null`. */
  protected linkValido(texto: string): string | null {
    return LINK.test(texto.trim()) ? texto.trim() : null;
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const valor = formulario().value();
      const dados: SalvarMusica = {
        titulo: valor.titulo.trim(),
        artista: ouNulo(valor.artista),
        tomOriginal: valor.tomOriginal || null,
        linkCifra: ouNulo(valor.linkCifra),
        linkReferencia: ouNulo(valor.linkReferencia),
        temaIds: [...valor.temaIds],
        observacoes: ouNulo(valor.observacoes),
      };
      const id = this.idNumerico();
      let criada: Musica;
      try {
        if (id !== undefined) {
          await this.api.alterar(id, dados);
          this.avisos.sucesso('Música salva.');
          await this.voltarParaALista();
          return undefined;
        }
        criada = await this.api.criar(dados);
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
      await this.gravarTonsNovos(criada);
      return undefined;
    });
  }

  /**
   * Grava os tons escolhidos no cadastro, um por vez. Se algum falhar, a música já existe: a
   * tela abre a música salva, com os tons que deram certo, e mostra o erro do backend.
   */
  private async gravarTonsNovos(musica: Musica): Promise<void> {
    try {
      for (const tom of this.tonsNovos()) {
        await this.api.definirTom(musica.id, tom.ministeriadoId, tom.tom);
      }
    } catch (erro) {
      this.avisos.erro(erro);
      await this.router.navigate(['..', musica.id], { relativeTo: this.rota });
      return;
    }
    this.avisos.sucesso('Música cadastrada.');
    await this.voltarParaALista();
  }

  protected async abrirTom(tom: TomDoVocalista | null): Promise<void> {
    const musica = this.nova() ? null : (this.atual() ?? null);
    if (!this.nova() && musica === null) {
      return;
    }
    const folha = this.bottomSheet.open<TomFolha, DadosDaFolhaDeTom, ResultadoDaFolhaDeTom>(
      TomFolha,
      { data: { musica, tons: this.tons(), tom } },
    );
    const resultado = await firstValueFrom(folha.afterDismissed());
    if (resultado?.acao === 'salvo') {
      this.atual.set(resultado.musica);
      this.avisos.sucesso('Tom salvo.');
    } else if (resultado?.acao === 'definido') {
      const novo = resultado.tom;
      this.tonsNovos.update((tons) => [
        ...tons.filter((outro) => outro.ministeriadoId !== novo.ministeriadoId),
        novo,
      ]);
    } else if (tom && resultado?.acao === 'remover') {
      if (musica === null) {
        // Nada foi gravado ainda: tirar da lista basta, sem confirmação.
        this.tonsNovos.update((tons) =>
          tons.filter((outro) => outro.ministeriadoId !== tom.ministeriadoId),
        );
      } else {
        await this.removerTom(musica, tom);
      }
    }
  }

  private async removerTom(musica: Musica, tom: TomDoVocalista): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Remover o tom de ${tom.nome}?`,
      mensagem: 'Nas próximas escalas, sem tom escolhido, vale o tom original da música.',
      acao: 'Remover',
      perigo: true,
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.removerTom(musica.id, tom.ministeriadoId);
      this.atual.set({
        ...musica,
        tonsVocalistas: musica.tonsVocalistas.filter(
          (outro) => outro.ministeriadoId !== tom.ministeriadoId,
        ),
      });
      this.avisos.sucesso('Tom removido.');
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  protected async alternarStatus(musica: Musica): Promise<void> {
    this.alterandoStatus.set(true);
    try {
      this.atual.set(await this.api.alterarStatus(musica.id, !musica.ativa));
      this.avisos.sucesso(musica.ativa ? 'Música desativada.' : 'Música ativada.');
    } catch (erro) {
      this.avisos.erro(erro);
    } finally {
      this.alterandoStatus.set(false);
    }
  }

  protected async excluir(musica: Musica): Promise<void> {
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Excluir ${musica.titulo}?`,
      mensagem: 'A música e os tons dos vocalistas saem do repertório.',
      acao: 'Excluir',
      perigo: true,
    });
    if (!confirmou) {
      return;
    }
    try {
      await this.api.excluir(musica.id);
      this.avisos.sucesso('Música excluída.');
      await this.voltarParaALista();
    } catch (erro) {
      this.avisos.erro(erro);
    }
  }

  // Histórico: só na edição, com "Carregar mais".
  private readonly paginaDoHistorico = linkedSignal({
    source: this.idNumerico,
    computation: () => 0,
  });
  protected readonly historico = this.api.execucoes(
    computed(() => {
      const id = this.idNumerico();
      return id === undefined ? undefined : { id, pagina: this.paginaDoHistorico() };
    }),
  );
  protected readonly execucoes = linkedSignal<PaginaDeExecucoes | undefined, ExecucaoDaMusica[]>({
    source: () => (this.historico.hasValue() ? this.historico.value() : undefined),
    computation: (pagina, anterior) => {
      const jaCarregadas = anterior?.value ?? [];
      if (!pagina) {
        return jaCarregadas;
      }
      return pagina.pagina === 0 ? pagina.conteudo : [...jaCarregadas, ...pagina.conteudo];
    },
  });
  protected readonly historicoTemMais = computed(() => {
    const pagina = this.historico.hasValue() ? this.historico.value() : undefined;
    return pagina !== undefined && pagina.pagina + 1 < pagina.totalPaginas;
  });

  protected carregarMaisHistorico(): void {
    this.paginaDoHistorico.update((pagina) => pagina + 1);
  }

  /** "Conversão · Tom A · Ana", com o que houver. */
  protected detalheDaExecucao(execucao: ExecucaoDaMusica): string {
    return [execucao.tema, execucao.tom && `Tom ${execucao.tom}`, execucao.vocalista]
      .filter(Boolean)
      .join(' · ');
  }

  private async voltarParaALista(): Promise<void> {
    await this.router.navigate(['..'], { relativeTo: this.rota });
  }
}
