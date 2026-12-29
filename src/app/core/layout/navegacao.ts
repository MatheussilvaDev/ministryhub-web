/** Um destino da navegação, relativo a `/m/:ministerioId`. */
export interface ItemDeNavegacao {
  rota: string;
  rotulo: string;
  icone: string;
}

const INICIO: ItemDeNavegacao = { rota: 'inicio', rotulo: 'Início', icone: 'home' };
const ESCALAS: ItemDeNavegacao = { rota: 'escalas', rotulo: 'Escalas', icone: 'event' };
const REPERTORIO: ItemDeNavegacao = {
  rota: 'repertorio',
  rotulo: 'Repertório',
  icone: 'library_music',
};
const MINISTERIO: ItemDeNavegacao = { rota: 'ministerio', rotulo: 'Ministério', icone: 'church' };
const MINISTERIADOS: ItemDeNavegacao = {
  rota: 'ministeriados',
  rotulo: 'Ministeriados',
  icone: 'groups',
};
const FUNCOES: ItemDeNavegacao = { rota: 'funcoes', rotulo: 'Funções', icone: 'piano' };
const TEMAS: ItemDeNavegacao = { rota: 'temas', rotulo: 'Temas', icone: 'sell' };

/** O grupo de cima do menu lateral: o que se usa no dia a dia. */
export const MENU_PRINCIPAL: readonly ItemDeNavegacao[] = [
  INICIO,
  ESCALAS,
  REPERTORIO,
  MINISTERIADOS,
];

/** O grupo "Configurações" do menu lateral. */
export const MENU_CONFIGURACOES: readonly ItemDeNavegacao[] = [MINISTERIO, FUNCOES, TEMAS];

/** Os destinos da barra inferior do celular. */
export const BARRA_INFERIOR: readonly ItemDeNavegacao[] = [INICIO, ESCALAS, REPERTORIO, MINISTERIO];

/**
 * Os atalhos da tela Ministério. Nessas telas, a barra inferior deixa "Ministério" destacado.
 */
export const CADASTROS_DO_MINISTERIO: readonly ItemDeNavegacao[] = [MINISTERIADOS, FUNCOES, TEMAS];
