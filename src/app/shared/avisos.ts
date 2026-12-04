import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ErroApi } from './erro-api';

const DURACAO_MS = 5000;

/** Mensagens curtas na parte de baixo da tela (snackbar), para sucesso e erro de uma ação. */
@Injectable({ providedIn: 'root' })
export class Avisos {
  private readonly snackBar = inject(MatSnackBar);

  sucesso(mensagem: string): void {
    this.snackBar.open(mensagem, 'OK', { duration: DURACAO_MS });
  }

  erro(erro: unknown): void {
    const mensagem = erro instanceof ErroApi ? erro.mensagem : 'Algo deu errado. Tente de novo.';
    this.snackBar.open(mensagem, 'OK', { duration: DURACAO_MS, politeness: 'assertive' });
  }
}
