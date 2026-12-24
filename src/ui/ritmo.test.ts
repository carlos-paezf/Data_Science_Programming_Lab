import { expect, test } from 'vitest';
import { esperaTrasPaso } from './ritmo';

test('transición más lectura, divididas por la velocidad y con lectura mínima de 1600 ms', () => {
  expect(esperaTrasPaso('x'.repeat(100), 1)).toBe(1200 + 5700);
  expect(esperaTrasPaso('x'.repeat(100), 2)).toBe(600 + 2850);
  expect(esperaTrasPaso('', 2)).toBe(600 + 1600);
  expect(esperaTrasPaso('', 0.5)).toBe(2400 + 2400);
});
