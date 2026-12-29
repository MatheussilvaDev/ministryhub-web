import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import type { Escala } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { ErroApi } from '../shared/erro-api';
import { campoPorRotulo as campo, digitar, umaEscala, umMinisterio, umRecurso } from '../testes';
import { EscalaApi } from './escala-api';
import { EscalaFormPage } from './escala-form-page';

describe('EscalaFormPage', () => {
  let detalhe: ReturnType<typeof umRecurso<Escala>>;
  const api = { detalhe: vi.fn(() => detalhe), criar: vi.fn(), alterar: vi.fn() };
  const avisos = { sucesso: vi.fn(), erro: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    detalhe = umRecurso<Escala>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EscalaApi, useValue: api },
        { provide: Avisos, useValue: avisos },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  async function abrirTela(id?: string, endereco: Record<string, string> = {}) {
    const fixture = TestBed.createComponent(EscalaFormPage);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    for (const [parametro, valor] of Object.entries(endereco)) {
      fixture.componentRef.setInput(parametro, valor);
    }
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  async function salvar(tela: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('cria com o fim no dia seguinte quando termina antes de comecar e abre a escala', async () => {
    api.criar.mockResolvedValue(umaEscala({ id: 33 }));
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Título', 'Vigília');
    digitar(tela, 'Data', '2026-12-31');
    digitar(tela, 'Início', '22:00');
    digitar(tela, 'Fim', '02:00');
    await fixture.whenStable();
    expect(tela.textContent).toContain('Termina no dia seguinte.');
    expect(tela.querySelector('.resumo')?.textContent).toContain('22h às 2h');
    await salvar(tela, fixture);

    expect(api.criar).toHaveBeenCalledWith({
      titulo: 'Vigília',
      inicio: '2026-12-31T22:00:00-03:00',
      fim: '2027-01-01T02:00:00-03:00',
      local: null,
      observacoes: null,
    });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..', 33], expect.anything());
  });

  it('vindo do mes, ja abre com a data e o padrao e volta para o mes', async () => {
    api.criar.mockResolvedValue(umaEscala({ id: 33 }));
    const { tela, fixture } = await abrirTela(undefined, {
      mes: '2027-01',
      data: '2027-01-17',
      titulo: 'Grupo de jovens',
      horaInicio: '18:00',
      horaFim: 'errado',
      local: 'Salão',
    });

    expect(campo(tela, 'Data').value).toBe('2027-01-17');
    expect(campo(tela, 'Título').value).toBe('Grupo de jovens');
    expect(campo(tela, 'Início').value).toBe('18:00');
    expect(campo(tela, 'Fim').value).toBe('21:00');
    expect(tela.querySelector('.cancelar')?.getAttribute('href')).toContain('mes?mes=2027-01');
    await salvar(tela, fixture);

    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      ['..', 33],
      expect.objectContaining({ queryParams: { mes: '2027-01' } }),
    );
  });

  it('mostra no topo o erro do backend sobre o horario', async () => {
    api.criar.mockRejectedValue(
      new ErroApi(400, 'Dados inválidos.', { fim: 'A escala dura no máximo 24 horas.' }),
    );
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Título', 'Retiro');
    await salvar(tela, fixture);

    expect(tela.querySelector('.erro-formulario')?.textContent).toContain('no máximo 24 horas');
  });

  it('edita com os dados da escala e volta para ela', async () => {
    detalhe.value.set(umaEscala());
    api.alterar.mockResolvedValue(umaEscala());
    const { tela, fixture } = await abrirTela('20');

    expect(campo(tela, 'Início').value).toBe('19:00');
    digitar(tela, 'Local', 'Capela');
    await salvar(tela, fixture);

    expect(api.alterar).toHaveBeenCalledWith(20, {
      titulo: 'Missa de domingo',
      inicio: '2026-12-13T19:00:00-03:00',
      fim: '2026-12-13T21:00:00-03:00',
      local: 'Capela',
      observacoes: null,
    });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('escala realizada so deixa mudar as observacoes', async () => {
    detalhe.value.set(umaEscala({ realizada: true }));
    const { tela } = await abrirTela('20');

    expect(campo(tela, 'Título').disabled).toBe(true);
    expect(campo(tela, 'Data').disabled).toBe(true);
    expect(campo(tela, 'Observações').disabled).toBe(false);
    expect(tela.textContent).toContain('só as observações podem mudar');
  });
});
