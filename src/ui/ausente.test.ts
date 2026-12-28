import { describe, expect, it } from 'vitest';
import { ladoAusente } from '../domain';

describe('de qué lado va la celda que no existe (la medida y el dibujo usan la misma regla)', () => {
  it.each([
    [-4, 3, 'antes'],
    [3, 3, 'despues'],
    [-1, 0, 'despues'],
    [0, 0, 'despues'],
  ] as const)('índice %i en una lista de %i: %s', (indice, longitud, lado) => {
    expect(ladoAusente(indice, longitud)).toBe(lado);
  });
});
