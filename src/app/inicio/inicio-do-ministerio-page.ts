import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { RouterLink } from '@angular/router';

import type { AvisoDaEscala, Escala } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { ICONE_DO_AVISO } from '../escala/avisos-da-escala';
import { hojeNoMinisterio, somarDias } from '../escala/datas';
import { EscalaApi } from '../escala/escala-api';
import { ErroApi } from '../shared/erro-api';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaDeEscalas } from './lista-de-escalas';

/** Quantos dias depois de hoje a tela mostra em "Próximos dias". */
export const DIAS_A_FRENTE = 7;

interface AvisoComEscala {
  aviso: AvisoDaEscala;
  escala: Escala;
}

/**
 * Tela de início do ministério: saudação, as escalas de hoje, as dos próximos dias e os avisos
 * delas. Sem login ainda, a saudação usa o nome do ministério.
 */
@Component({
  selector: 'app-inicio-do-ministerio-page',
  imports: [
    DatePipe,
    Esqueleto,
    EstadoVazio,
    ListaDeEscalas,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inicio-do-ministerio-page.html',
  styleUrl: './inicio-do-ministerio-page.scss',
})
export class InicioDoMinisterioPage {
  protected readonly ministerios = inject(MinisterioAtual);
  protected readonly icone = ICONE_DO_AVISO;

  private readonly api = inject(EscalaApi);

  protected readonly hoje = hojeNoMinisterio();
  /** `undefined` enquanto carrega. */
  private readonly agenda = signal<Escala[] | undefined>(undefined);
  protected readonly carregando = computed(() => this.agenda() === undefined && !this.erro());
  protected readonly erro = signal<string | null>(null);

  private readonly escalas = computed(() => this.agenda() ?? []);
  protected readonly deHoje = computed(() =>
    this.escalas().filter((escala) => escala.inicio.startsWith(this.hoje)),
  );
  protected readonly proximas = computed(() =>
    this.escalas().filter((escala) => !escala.inicio.startsWith(this.hoje)),
  );
  protected readonly avisos = computed<AvisoComEscala[]>(() =>
    this.escalas().flatMap((escala) => escala.avisos.map((aviso) => ({ aviso, escala }))),
  );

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
}
