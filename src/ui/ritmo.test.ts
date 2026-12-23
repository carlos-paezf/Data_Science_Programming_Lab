import { expect, test } from 'vitest';
import { cuentaPrevia, esperaTrasPaso } from './ritmo';

test('transición más lectura, divididas por la velocidad y con lectura mínima de 1600 ms', () => {
  expect(esperaTrasPaso('x'.repeat(100), 1)).toBe(1200 + 5700);
  expect(esperaTrasPaso('x'.repeat(100), 2)).toBe(600 + 2850);
  expect(esperaTrasPaso('', 2)).toBe(600 + 1600);
  expect(esperaTrasPaso('', 0.5)).toBe(2400 + 2400);
});

test('nombres e impresiones esperan a su elemento si cambian; las listas no esperan', () => {
  const antes = { nombres: 2, listas: 1, impresiones: 0 };
  expect(cuentaPrevia(antes, antes)).toEqual({ nombres: null, listas: null, impresiones: null });
  expect(cuentaPrevia(antes, { nombres: 3, listas: 2, impresiones: 1 })).toEqual({ nombres: 2, listas: null, impresiones: 0 });
  expect(cuentaPrevia(null, antes)).toEqual({ nombres: null, listas: null, impresiones: null });
});
