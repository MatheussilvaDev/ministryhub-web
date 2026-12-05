/** Um destino da navegação, relativo a `/m/:ministerioId`. */
export interface ItemDeNavegacao {
  rota: string;
  rotulo: string;
  icone: string;
}

/** Os destinos da barra inferior do celular, também no topo do menu lateral. */
export const DESTINOS_PRINCIPAIS: readonly ItemDeNavegacao[] = [
  { rota: 'inicio', rotulo: 'Início', icone: 'home' },
  { rota: 'escalas', rotulo: 'Escalas', icone: 'event' },
  { rota: 'repertorio', rotulo: 'Repertório', icone: 'library_music' },
  { rota: 'ministerio', rotulo: 'Ministério', icone: 'church' },
];

/**
 * Os cadastros do ministério: abrem pela tela Ministério e pelo menu lateral. Nessas telas, a
 * barra inferior deixa "Ministério" destacado.
 */
export const CADASTROS_DO_MINISTERIO: readonly ItemDeNavegacao[] = [
  { rota: 'ministeriados', rotulo: 'Ministeriados', icone: 'groups' },
  { rota: 'funcoes', rotulo: 'Funções', icone: 'piano' },
  { rota: 'momentos', rotulo: 'Temas', icone: 'sell' },
];
