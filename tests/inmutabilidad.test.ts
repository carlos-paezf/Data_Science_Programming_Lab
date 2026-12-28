import { describe, expect, it, vi } from 'vitest';
import { capitulos } from '../src/content';
import { ConfiguracionInvalida, estadoEn, generarTraza, trazarPrograma } from '../src/domain';
import { casos } from './apoyo';

function objetos(raiz: unknown, vistos = new Set<object>()): Set<object> {
  if (raiz && typeof raiz === 'object' && !vistos.has(raiz)) {
    vistos.add(raiz);
    Object.values(raiz).forEach((v) => objetos(v, vistos));
  }
  return vistos;
}

describe.each(casos)('$nombre', ({ capitulo, variante }) => {
  it('la traza está congelada en profundidad y no admite cambios', () => {
    const traza = generarTraza(capitulo, variante);
    expect([...objetos(traza)].filter((o) => !Object.isFrozen(o))).toEqual([]);
    expect(() => (traza.pasos as unknown[]).push(null)).toThrow(TypeError);
    expect(() => ((estadoEn(traza, 1).salida as string[])[0] = 'x')).toThrow(TypeError);
  });

  it('es determinista y no usa reloj ni azar', () => {
    // `generarTraza` memoriza: el determinismo se mide ejecutando de nuevo el programa.
    const { instrucciones } = capitulos.find((c) => c.id === capitulo)!.variantes.find((v) => v.id === variante)!;
    const esperado = JSON.stringify(generarTraza(capitulo, variante));
    const azar = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random en el motor'); });
    const reloj = vi.spyOn(Date, 'now').mockImplementation(() => { throw new Error('Date.now en el motor'); });
    try {
      expect(JSON.stringify(trazarPrograma(capitulo, variante, instrucciones))).toBe(esperado);
    } finally {
      azar.mockRestore();
      reloj.mockRestore();
    }
  });
});

it('una escritura no altera los estados anteriores', () => {
  const traza = generarTraza('referencias', 'alias');
  const celdas = (p: number) => estadoEn(traza, p).listas[0]!.elementos.map((e) => e.valor);
  expect([celdas(2), celdas(3), celdas(2)]).toEqual([[2, 1, 3], [2, 0, 3], [2, 1, 3]]);
});

it('estadoEn rechaza pasos fuera de rango y la configuración inválida no es una excepción didáctica', () => {
  const traza = generarTraza('tipos', 'texto');
  for (const p of [-1, traza.pasos.length + 1]) expect(() => estadoEn(traza, p)).toThrow(RangeError);
  expect(() => generarTraza('tipos', 'nada')).toThrow(ConfiguracionInvalida);
  expect(() => generarTraza('nada', 'texto')).toThrow(ConfiguracionInvalida);
  expect(capitulos.map((c) => c.id).slice(0, 3)).toEqual(['tipos', 'indices', 'referencias']);
});
