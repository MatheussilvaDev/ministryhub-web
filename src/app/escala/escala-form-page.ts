import { TextFieldModule } from '@angular/cdk/text-field';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import {
  FormField,
  disabled,
  form,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import type { Escala, SalvarEscala } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { BotaoSalvar } from '../shared/botao-salvar';
import { CabecalhoDoFormulario } from '../shared/cabecalho-do-formulario';
import { Campo, Controle } from '../shared/campo';
import { errosDaApi } from '../shared/erros-de-formulario';
import { Esqueleto } from '../shared/esqueleto';
import { EstadoVazio } from '../shared/estado-vazio';
import { hojeNoMinisterio, inicioEFim, intervaloFalado, partesDe } from './datas';
import { EscalaApi } from './escala-api';

/** O que o formulário edita: a data e os horários separados, como os campos do celular. */
interface Modelo {
  titulo: string;
  data: string;
  horaInicio: string;
  horaFim: string;
  local: string;
  observacoes: string;
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** Uma escala nova: o que veio no endereço (do mês) ou, sem isso, hoje das 19h às 21h. */
function modeloNovo(inicial: Partial<Modelo>): Modelo {
  const { titulo, data, horaInicio, horaFim, local } = inicial;
  return {
    titulo: titulo ?? '',
    data: data && DATA.test(data) ? data : hojeNoMinisterio(),
    horaInicio: horaInicio && HORA.test(horaInicio) ? horaInicio : '19:00',
    horaFim: horaFim && HORA.test(horaFim) ? horaFim : '21:00',
    local: local ?? '',
    observacoes: '',
  };
}

function modeloDe(escala: Escala): Modelo {
  const inicio = partesDe(escala.inicio);
  return {
    titulo: escala.titulo,
    data: inicio.data,
    horaInicio: inicio.hora,
    horaFim: partesDe(escala.fim).hora,
    local: escala.local ?? '',
    observacoes: escala.observacoes ?? '',
  };
}

/**
 * Criar (`escalas/nova`) e editar (`escalas/:id/editar`) os dados da escala. Escala já realizada
 * só deixa mudar as observações, como no backend.
 */
@Component({
  selector: 'app-escala-form-page',
  imports: [
    BotaoSalvar,
    CabecalhoDoFormulario,
    Campo,
    Controle,
    DatePipe,
    Esqueleto,
    EstadoVazio,
    FormField,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    TextFieldModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './escala-form-page.html',
  styleUrl: './escala-form-page.scss',
})
export class EscalaFormPage {
  private readonly api = inject(EscalaApi);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly ministerios = inject(MinisterioAtual);

  /** Parâmetro da rota `escalas/:id/editar`; ausente em `escalas/nova`. */
  readonly id = input<string>();
  private readonly idNumerico = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : Number(id);
  });
  protected readonly nova = computed(() => this.idNumerico() === undefined);
  protected readonly escala = this.api.detalhe(this.idNumerico);
  protected readonly realizada = computed(
    () => this.escala.hasValue() && this.escala.value()!.realizada,
  );
  protected readonly cancelada = computed(
    () => this.escala.hasValue() && this.escala.value()!.status === 'CANCELADA',
  );

  // Parâmetros do endereço, preenchidos quando se vem do mês.
  readonly data = input<string>();
  readonly titulo = input<string>();
  readonly horaInicio = input<string>();
  readonly horaFim = input<string>();
  readonly local = input<string>();
  /** O mês de onde se veio (`aaaa-mm`), para voltar a ele. */
  readonly mes = input<string>();

  protected readonly voltarPara = computed(() =>
    this.nova() && this.mes() ? ['..', 'mes'] : ['..'],
  );
  protected readonly parametrosDeVoltar = computed(() => (this.mes() ? { mes: this.mes() } : {}));

  private readonly modelo = linkedSignal(() => {
    const escala = this.escala.hasValue() ? this.escala.value() : undefined;
    return escala
      ? modeloDe(escala)
      : modeloNovo({
          titulo: this.titulo(),
          data: this.data(),
          horaInicio: this.horaInicio(),
          horaFim: this.horaFim(),
          local: this.local(),
        });
  });

  protected readonly formulario = form(this.modelo, (campo) => {
    disabled(campo, () => this.ministerios.somenteLeitura() || this.cancelada());
    for (const soAntes of [
      campo.titulo,
      campo.data,
      campo.horaInicio,
      campo.horaFim,
      campo.local,
    ]) {
      disabled(soAntes, () => this.realizada());
    }
    required(campo.titulo, { message: 'Informe o título.' });
    minLength(campo.titulo, 2, { message: 'Use pelo menos 2 caracteres.' });
    maxLength(campo.titulo, 120, { message: 'Use no máximo 120 caracteres.' });
    required(campo.data, { message: 'Informe a data.' });
    required(campo.horaInicio, { message: 'Informe o início.' });
    required(campo.horaFim, { message: 'Informe o fim.' });
    maxLength(campo.local, 120, { message: 'Use no máximo 120 caracteres.' });
    maxLength(campo.observacoes, 500, { message: 'Use no máximo 500 caracteres.' });
  });

  /** Fim igual ou antes do início vira o dia seguinte; a tela avisa para não surpreender. */
  protected readonly terminaNoDiaSeguinte = computed(() => {
    const { horaInicio, horaFim } = this.modelo();
    return horaInicio !== '' && horaFim !== '' && horaFim <= horaInicio;
  });

  /** O início e o fim escolhidos, para o resumo por extenso; `null` enquanto falta algum. */
  protected readonly periodo = computed(() => {
    const { data, horaInicio, horaFim } = this.modelo();
    return data && horaInicio && horaFim ? inicioEFim(data, horaInicio, horaFim) : null;
  });

  /** A linha embaixo do título: o próximo passo ou o que ainda dá para mudar. */
  protected readonly explicacao = computed(() => {
    if (this.nova()) {
      return 'Depois de criar, você escala as pessoas e põe as músicas.';
    }
    if (this.cancelada()) {
      return 'Escala cancelada: só leitura.';
    }
    return this.realizada()
      ? 'Esta escala já aconteceu: só as observações podem mudar.'
      : undefined;
  });

  /** `19h às 21h`. */
  protected horario({ inicio, fim }: { inicio: string; fim: string }): string {
    return intervaloFalado(inicio, fim);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    void submit(this.formulario, async (formulario) => {
      const valor = formulario().value();
      const dados: SalvarEscala = {
        titulo: valor.titulo.trim(),
        ...inicioEFim(valor.data, valor.horaInicio, valor.horaFim),
        local: valor.local.trim() || null,
        observacoes: valor.observacoes.trim() || null,
      };
      const id = this.idNumerico();
      try {
        if (id === undefined) {
          const criada = await this.api.criar(dados);
          this.avisos.sucesso('Escala criada. Agora escale quem vai servir.');
          await this.router.navigate(['..', criada.id], {
            relativeTo: this.rota,
            queryParams: this.parametrosDeVoltar(),
          });
        } else {
          await this.api.alterar(id, dados);
          this.avisos.sucesso('Escala salva.');
          await this.router.navigate(['..'], {
            relativeTo: this.rota,
            queryParams: this.parametrosDeVoltar(),
          });
        }
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }
}
