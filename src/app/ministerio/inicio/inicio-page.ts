import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  min,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { Router, RouterLink } from '@angular/router';

import type { Ministerio } from '../../api/tipos';
import { MinisterioAtual } from '../../core/ministerio-atual';
import { errosDaApi } from '../../shared/erros-de-formulario';
import { MinisterioApi } from '../ministerio-api';

/**
 * Tela de entrada, sem ministério escolhido. Sem login, há três caminhos: um ministério já
 * aberto neste aparelho, criar um novo ou abrir um existente pelo código (o id).
 */
@Component({
  selector: 'app-inicio-page',
  imports: [
    FormField,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inicio-page.html',
  styleUrl: './inicio-page.scss',
})
export class InicioPage {
  protected readonly ministerios = inject(MinisterioAtual);
  private readonly api = inject(MinisterioApi);
  private readonly router = inject(Router);

  /** O ministério recém-criado, para mostrar o código antes de entrar. */
  protected readonly criado = signal<Ministerio | null>(null);

  protected readonly criacao = form(signal({ nome: '' }), (campo) => {
    required(campo.nome, { message: 'Informe o nome do ministério.' });
    minLength(campo.nome, 2, { message: 'Use pelo menos 2 caracteres.' });
    maxLength(campo.nome, 120, { message: 'Use no máximo 120 caracteres.' });
  });

  protected readonly abertura = form(
    signal<{ codigo: number | null }>({ codigo: null }),
    (campo) => {
      required(campo.codigo, { message: 'Informe o código do ministério.' });
      min(campo.codigo, 1, { message: 'O código é um número a partir de 1.' });
    },
  );

  constructor() {
    this.ministerios.sair();
  }

  protected criar(evento: Event): void {
    evento.preventDefault();
    void submit(this.criacao, async (formulario) => {
      try {
        const ministerio = await this.api.criar(formulario.nome().value().trim());
        this.ministerios.selecionar(ministerio);
        this.criado.set(ministerio);
        return undefined;
      } catch (erro) {
        return errosDaApi(formulario, erro);
      }
    });
  }

  protected abrir(evento: Event): void {
    evento.preventDefault();
    void submit(this.abertura, async (formulario) => {
      const codigo = formulario.codigo().value();
      try {
        this.ministerios.selecionar(await this.api.buscar(Number(codigo)));
        await this.router.navigate(['/m', codigo]);
        return undefined;
      } catch (erro) {
        // "Ministério não encontrado." é sobre o código digitado: a mensagem vai para o campo.
        return errosDaApi(formulario, erro).map((e) => ({ ...e, fieldTree: formulario.codigo }));
      }
    });
  }

  protected entrar(ministerio: Ministerio): void {
    void this.router.navigate(['/m', ministerio.id]);
  }
}
