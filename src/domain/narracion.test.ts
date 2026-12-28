import { describe, expect, it } from 'vitest';
import { trazarPrograma } from './traza';

const narrado = (programa: Parameters<typeof trazarPrograma>[2]) =>
  trazarPrograma('x', 'y', programa).pasos.flatMap(({ operacion: { narracion: n } }) => Object.values(n)).join(' ');

describe('singular en la narración', () => {
  it('una sola repetición', () => {
    const texto = narrado([
      { id: 'L1', op: 'asignar-literal', nombre: 'u', valor: '7' },
      { id: 'L2', op: 'repetir', destino: 'r', origen: 'u', veces: 1 },
      { id: 'L3', op: 'imprimir', nombre: 'r' },
    ]);
    expect(texto).toContain('se repitió 1 vez.');
    expect(texto).not.toContain('1 veces');
  });
  it('una lista de un elemento', () => {
    const texto = narrado([
      { id: 'L1', op: 'asignar-lista', nombre: 'a', elementos: ['x'] },
      { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: 3 },
      { id: 'L3', op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' },
      { id: 'L4', op: 'imprimir', nombre: 'v' },
    ]);
    expect(texto).toContain('Una lista de 1 elemento no tiene índice 3');
  });
});
