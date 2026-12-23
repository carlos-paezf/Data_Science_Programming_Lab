import { describe, expect, it } from 'vitest';
import { esEntero, tramoInvalido } from './entero';
import { generarTraza, operacionEn } from './traza';

describe('tramo que impide convertir', () => {
  it.each([
    ['7x', 1, 2],
    ['x7', 0, 1],
    ['abc', 0, 3],
    ['7.5', 1, 2],
    ['7 5', 2, 3],
    ['7__5', 2, 3],
    ['7_', 1, 2],
    ['7_ ', 1, 2],
    ['+', 0, 1],
    ['--7', 1, 2],
    ['', 0, 0],
    ['  ', 0, 2],
  ] as const)('%j: [%i, %i)', (texto, desde, hasta) => {
    expect(tramoInvalido(texto)).toEqual({ desde, hasta });
  });

  it('es null exactamente cuando int() admite el texto', () => {
    const alfabeto = ['7', 'x', ' ', '+', '_'];
    let textos = [''];
    for (let n = 0; n < 5; n++) {
      textos = [...new Set([...textos, ...textos.flatMap((t) => alfabeto.map((c) => t + c))])];
    }
    for (const t of textos) {
      const tramo = tramoInvalido(t);
      expect(tramo === null, JSON.stringify(t)).toBe(esEntero(t));
      if (tramo) {
        expect(tramo.desde >= 0 && tramo.hasta <= t.length && (t === '' || tramo.desde < tramo.hasta), t).toBe(true);
      }
    }
  });

  it('el detalle de "7x" señala la x y el de "7" no señala nada', () => {
    expect(operacionEn(generarTraza('tipos', 'invalido'), 2)!.detalle).toMatchObject({ invalido: { desde: 1, hasta: 2 } });
    expect(operacionEn(generarTraza('tipos', 'entero'), 2)!.detalle).toMatchObject({ invalido: null });
  });
});
