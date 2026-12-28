import { iniciais } from './iniciais';

describe('iniciais', () => {
  it('usa a primeira letra do primeiro e do ultimo nome', () => {
    expect(iniciais('Ana Souza')).toBe('AS');
    expect(iniciais('  júlia maria prado ')).toBe('JP');
  });

  it('com um nome so, usa uma letra', () => {
    expect(iniciais('Maranathá')).toBe('M');
    expect(iniciais('')).toBe('');
  });
});
