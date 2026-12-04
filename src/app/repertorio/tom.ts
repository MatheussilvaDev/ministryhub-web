/** O mesmo padrão do backend (`Tom.PADRAO`): nota de A a G, `#` ou `b`, e `m` para menor. */
const PADRAO = /^[A-G](#|b)?m?$/;

/**
 * Normaliza como o backend: tira os espaços, nota em maiúscula e o resto em minúsculas
 * (" c#M " vira "C#m"). Assim a validação do formulário aceita o que o backend aceita.
 */
export function normalizarTom(texto: string): string {
  const semEspacos = texto.replace(/\s+/g, '');
  return semEspacos.charAt(0).toUpperCase() + semEspacos.slice(1).toLowerCase();
}

/** Vazio conta como válido: quem exige o tom é o `required`. */
export function tomValido(texto: string): boolean {
  return texto.trim() === '' || PADRAO.test(normalizarTom(texto));
}

export const MENSAGEM_DE_TOM_INVALIDO =
  'Use uma nota de A a G, com # ou b e m para menor (G, F#m, Bb).';
