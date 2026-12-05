/**
 * Datas da escala. O backend fala ISO-8601 com o offset do ministério (`-03:00`, fuso
 * America/Sao_Paulo, sem horário de verão desde 2019) e devolve sempre nesse offset. A tela
 * trabalha com data (`2026-12-13`) e hora (`19:00`) separadas, como os campos do celular.
 */
export const OFFSET_DO_MINISTERIO = '-03:00';
const FUSO_DO_MINISTERIO = 'America/Sao_Paulo';

/** `2026-12-13` + `19:00` vira `2026-12-13T19:00:00-03:00`. */
export function paraIso(data: string, hora: string): string {
  return `${data}T${hora}:00${OFFSET_DO_MINISTERIO}`;
}

/** Data e hora de um ISO que já vem no offset do ministério (como o backend devolve). */
export function partesDe(iso: string): { data: string; hora: string } {
  return { data: iso.slice(0, 10), hora: iso.slice(11, 16) };
}

/** O dia seguinte de uma data `aaaa-mm-dd`. */
export function diaSeguinte(data: string): string {
  return somarDias(data, 1);
}

/** Uma data `aaaa-mm-dd` mais (ou menos) alguns dias. */
export function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

/**
 * Início e fim a partir da data e dos dois horários. Fim igual ou antes do início é no dia
 * seguinte (uma vigília das 22h às 2h); o backend recusa mais de 24 horas.
 */
export function inicioEFim(
  data: string,
  horaInicio: string,
  horaFim: string,
): { inicio: string; fim: string } {
  const diaDoFim = horaFim <= horaInicio ? diaSeguinte(data) : data;
  return { inicio: paraIso(data, horaInicio), fim: paraIso(diaDoFim, horaFim) };
}

/** Hoje, no fuso do ministério (`aaaa-mm-dd`). */
export function hojeNoMinisterio(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_DO_MINISTERIO }).format(agora);
}
