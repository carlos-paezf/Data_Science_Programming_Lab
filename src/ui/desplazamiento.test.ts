import { describe, expect, it } from 'vitest';
import { deltaDeDesplazamiento as delta } from './desplazamiento';

const t = (arriba: number, abajo: number) => ({ arriba, abajo });

describe('R13.3: un solo desplazamiento por paso', () => {
  it('no mueve la página si el grupo ya se ve o no hay marcas', () => {
    expect(delta([t(100, 200)], [t(10, 50)], 782)).toBe(0);
    expect(delta([], [t(-200, -100)], 782)).toBe(0);
  });
  it('recupera la línea activa cuando cabe con las marcas, aunque las marcas ya se vieran', () => {
    expect(delta([t(300, 439)], [t(-174, -104)], 782)).toBe(-178);
  });
  it('deja fuera lo añadido si el conjunto no cabe', () => {
    expect(delta([t(900, 950)], [t(0, 40)], 782)).toBe(172);
  });
  it('si las marcas no caben juntas, manda la más alta', () => {
    expect(delta([t(1500, 1520), t(700, 720)], [], 578)).toBe(146);
  });
  it('ajusta el respiro a lo que sobra', () => {
    expect(delta([t(8, 40), t(100, 110)], [t(700, 785)], 782)).toBe(5.5);
    expect(delta([t(10, 792)], [], 782)).toBe(10);
  });
});
