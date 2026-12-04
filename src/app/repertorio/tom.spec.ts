import { normalizarTom, tomValido } from './tom';

describe('tom', () => {
  it('normaliza como o backend', () => {
    expect(normalizarTom(' c#M ')).toBe('C#m');
    expect(normalizarTom('BB')).toBe('Bb');
    expect(normalizarTom('f # m')).toBe('F#m');
  });

  it('aceita vazio e tons validos e recusa o resto', () => {
    for (const tom of ['', ' ', 'G', 'f#m', 'Bb', 'C#M']) {
      expect(tomValido(tom), tom).toBe(true);
    }
    for (const tom of ['H', 'G7', 'Do', 'C##', 'mC']) {
      expect(tomValido(tom), tom).toBe(false);
    }
  });
});
