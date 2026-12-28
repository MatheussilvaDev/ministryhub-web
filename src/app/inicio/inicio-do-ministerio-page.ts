import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import type { AvisoDaEscala, Escala, Integrante } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { ICONE_DO_AVISO } from '../escala/avisos-da-escala';
import { daquiA, hojeNoMinisterio, intervaloFalado, somarDias } from '../escala/datas';
import { EscalaApi } from '../escala/escala-api';
import { LinhaDeEscala } from '../escala/linha-de-escala';
import { FuncaoApi } from '../funcao/funcao-api';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { MusicaApi } from '../repertorio/musica-api';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { iniciais } from '../shared/iniciais';
import { TemaApi } from '../tema/tema-api';

/** Quantos dias depois de hoje a tela busca escalas. */
export const DIAS_A_FRENTE = 30;
/** Quantas escalas a lista "Próximas escalas" mostra, além da que está em destaque. */
export const PROXIMAS_NA_LISTA = 3;
/** Quantos círculos de integrantes aparecem no destaque antes do "+N". */
const AVATARES_NO_DESTAQUE = 5;

interface AvisoComEscala {
  aviso: AvisoDaEscala;
  escala: Escala;
}

interface PendenteComEscala {
  integrante: Integrante;
  escala: Escala;
}

/**
 * Tela de início do ministério: a próxima escala em destaque (com as confirmações), os avisos,
 * as próximas escalas, quem ainda não respondeu e atalhos para os cadastros.
 */
@Component({
  selector: 'app-inicio-do-ministerio-page',
  imports: [
    DatePipe,
    Esqueleto,
    EstadoVazio,
    LinhaDeEscala,
    MatButtonModule,
    MatIconModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inicio-do-ministerio-page.html',
  styleUrl: './inicio-do-ministerio-page.scss',
})
export class InicioDoMinisterioPage {
  protected readonly ministerios = inject(MinisterioAtual);
  protected readonly icone = ICONE_DO_AVISO;
  protected readonly iniciais = iniciais;

  private readonly api = inject(EscalaApi);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  // Contagens dos atalhos: cada lista já existe na API, e a tela só lê o tamanho.
  private readonly ministeriadosAtivos = inject(MinisteriadoApi).ativos();
  private readonly repertorio = inject(MusicaApi).pagina(signal({ filtros: {}, pagina: 0 }));
  private readonly funcoes = inject(FuncaoApi).lista(signal(true));
  private readonly temas = inject(TemaApi).lista(signal(true));
  protected readonly atalhos = computed(() =>
    [
      {
        rota: '../ministeriados',
        icone: 'groups',
        total: this.ministeriadosAtivos.hasValue()
          ? this.ministeriadosAtivos.value()?.totalElementos
          : undefined,
        rotulos: ['ministeriado ativo', 'ministeriados ativos'],
      },
      {
        rota: '../repertorio',
        icone: 'library_music',
        total: this.repertorio.hasValue() ? this.repertorio.value()?.totalElementos : undefined,
        rotulos: ['música no repertório', 'músicas no repertório'],
      },
      {
        rota: '../funcoes',
        icone: 'piano',
        total: this.funcoes.hasValue() ? this.funcoes.value().length : undefined,
        rotulos: ['função', 'funções'],
      },
      {
        rota: '../temas',
        icone: 'sell',
        total: this.temas.hasValue() ? this.temas.value().length : undefined,
        rotulos: ['tema', 'temas'],
      },
    ].map(({ rotulos, ...atalho }) => ({
      ...atalho,
      rotulo: atalho.total === 1 ? rotulos[0] : rotulos[1],
    })),
  );

  protected readonly diasAFrente = DIAS_A_FRENTE;
  protected readonly hoje = hojeNoMinisterio();
  /** `undefined` enquanto carrega. */
  private readonly agenda = signal<Escala[] | undefined>(undefined);
  protected readonly carregando = computed(() => this.agenda() === undefined && !this.erro());
  protected readonly erro = signal<string | null>(null);

  /** As que ainda vão acontecer, na ordem do calendário. */
  private readonly escalas = computed(() =>
    (this.agenda() ?? [])
      .filter((escala) => !escala.realizada)
      .sort((a, b) => a.inicio.localeCompare(b.inicio)),
  );
  protected readonly proxima = computed(() => this.escalas()[0]);
  protected readonly proximas = computed(() => this.escalas().slice(1, 1 + PROXIMAS_NA_LISTA));
  protected readonly avisos = computed<AvisoComEscala[]>(() =>
    this.escalas().flatMap((escala) => escala.avisos.map((aviso) => ({ aviso, escala }))),
  );
  /** Quem foi escalado e ainda não disse se vai, nas escalas que estão de pé. */
  protected readonly pendentes = computed<PendenteComEscala[]>(() =>
    this.escalas()
      .filter((escala) => escala.status !== 'CANCELADA')
      .flatMap((escala) =>
        escala.integrantes
          .filter((integrante) => integrante.ativo && integrante.confirmacao === 'PENDENTE')
          .map((integrante) => ({ integrante, escala })),
      ),
  );

  /** O destaque da próxima escala, já com os textos e a conta das confirmações. */
  protected readonly destaque = computed(() => {
    const escala = this.proxima();
    if (!escala) {
      return undefined;
    }
    const integrantes = escala.integrantes.filter((integrante) => integrante.ativo);
    const confirmados = integrantes.filter((i) => i.confirmacao === 'CONFIRMADO').length;
    const sobra = integrantes.length - AVATARES_NO_DESTAQUE;
    return {
      escala,
      quando: daquiA(this.hoje, escala.inicio.slice(0, 10)),
      horario: intervaloFalado(escala.inicio, escala.fim),
      musicas: escala.musicas.length,
      avatares: integrantes.slice(0, AVATARES_NO_DESTAQUE),
      mais: sobra > 0 ? sobra : 0,
      nomes: integrantes.map((integrante) => integrante.nome).join(', '),
      confirmados,
      total: integrantes.length,
      porcentagem: integrantes.length ? Math.round((confirmados / integrantes.length) * 100) : 0,
    };
  });

  constructor() {
    void this.carregar();
  }

  protected async carregar(): Promise<void> {
    this.erro.set(null);
    this.agenda.set(undefined);
    try {
      this.agenda.set(await this.api.agenda(this.hoje, somarDias(this.hoje, DIAS_A_FRENTE)));
    } catch (erro) {
      this.erro.set(erro instanceof ErroApi ? erro.mensagem : 'Não foi possível carregar.');
    }
  }

  protected novaEscala(): void {
    void this.router.navigate(['../escalas/nova'], { relativeTo: this.rota });
  }

  protected novaMusica(): void {
    void this.router.navigate(['../repertorio/nova'], { relativeTo: this.rota });
  }

  protected funcoesDe(integrante: Integrante): string {
    return integrante.funcoes.map((funcao) => funcao.nome).join(', ');
  }
}
