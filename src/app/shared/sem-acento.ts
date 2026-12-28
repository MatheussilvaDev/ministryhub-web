/** Texto em minúsculas e sem acentos, para buscar como o backend busca: "jose" acha "José". */
export function semAcento(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
