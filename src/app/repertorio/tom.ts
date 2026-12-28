/** Um tom separado no que se escolhe na tela: `Bbm` é nota B, acidente b, modo menor. */
export interface PartesDoTom {
  nota: string;
  acidente: '' | 'b' | '#';
  menor: boolean;
}

/** O mesmo padrão do backend (`Tom.PADRAO`): nota de A a G, `#` ou `b`, e `m` para menor. */
const PADRAO = /^([A-G])(#|b)?(m)?$/;

/** As partes de um tom, ou `null` se não há tom. */
export function partesDoTom(tom: string): PartesDoTom | null {
  const partes = PADRAO.exec(tom);
  return (
    partes && {
      nota: partes[1],
      acidente: (partes[2] ?? '') as PartesDoTom['acidente'],
      menor: partes[3] !== undefined,
    }
  );
}

/** O contrário de `partesDoTom`: monta o texto que o backend guarda. */
export function montarTom({ nota, acidente, menor }: PartesDoTom): string {
  return `${nota}${acidente}${menor ? 'm' : ''}`;
}
