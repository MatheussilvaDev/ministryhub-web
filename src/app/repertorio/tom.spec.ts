import { montarTom, partesDoTom } from './tom';

describe('tom', () => {
  it('separa a nota, o acidente e o modo', () => {
    expect(partesDoTom('G')).toEqual({ nota: 'G', acidente: '', menor: false });
    expect(partesDoTom('Bbm')).toEqual({ nota: 'B', acidente: 'b', menor: true });
    expect(partesDoTom('')).toBeNull();
  });

  it('monta de volta o mesmo tom', () => {
    for (const tom of ['C', 'F#', 'Bb', 'Em', 'C#m']) {
      expect(montarTom(partesDoTom(tom)!), tom).toBe(tom);
    }
  });
});
