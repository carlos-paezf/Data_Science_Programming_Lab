import { describe, expect, it } from 'vitest';
import { crearComparacion, reducirComparacion, type AccionComparacion, type Comparacion } from './comparacion';
import { ConfiguracionInvalida } from './errores';
import { formatear } from './formato';
import { comparacionDisponible, crearSesion, lineasDe, reducir, type Sesion } from './sesion';
import { estadoEn, generarTraza, indicesNegativosVisibles, trazarPrograma } from './traza';
import type { Instruccion, Traza } from './tipos';

// T1: en Presentación no hay compuerta y se puede saltar a cualquier paso.
const en = (variante: string, paso: number): Sesion =>
  reducir(crearSesion({ capituloId: 'referencias', varianteId: variante, modo: 'presentacion' }), { tipo: 'saltar', paso });
const foto = (t: Traza, p: number) => {
  const e = estadoEn(t, p);
  return {
    nombres: Object.fromEntries(e.nombres.map((n) => [n.nombre, formatear(n.valor, 'repr')])),
    listas: Object.fromEntries(e.listas.map((l) => [l.id, formatear(l, 'repr')])),
    salida: [...e.salida],
  };
};
const ambos = (c: Comparacion) => [foto(c.izquierda, c.cursor), foto(c.derecha, c.cursor)];
const aplicar = (c: Comparacion, ...a: AccionComparacion[]) => a.reduce(reducirComparacion, c);

const compartida = (a: string, salida: string[] = []) => ({
  nombres: { cupos: 'lista A', prueba: 'lista A' },
  listas: { A: a },
  salida,
});
const separadas = (a: string, b: string, salida: string[] = []) => ({
  nombres: { cupos: 'lista A', prueba: 'lista B' },
  listas: { A: a, B: b },
  salida,
});
const TABLA = {
  2: [compartida('[2, 1, 3]'), separadas('[2, 1, 3]', '[2, 1, 3]')],
  3: [compartida('[2, 0, 3]'), separadas('[2, 1, 3]', '[2, 0, 3]')],
  4: [compartida('[2, 0, 3]', ['[2, 0, 3]']), separadas('[2, 1, 3]', '[2, 0, 3]', ['[2, 1, 3]'])],
};

describe.each(['alias', 'copia'])('comparación desde %s', (v) => {
  const c = crearComparacion(en(v, 3));

  it('pone la asignación a la izquierda y empieza en el cursor de origen', () => {
    expect([c.izquierda.varianteId, c.derecha.varianteId, c.cursor]).toEqual(['alias', 'copia', 3]);
    expect(ambos(c)).toEqual(TABLA[3]);
  });

  it('sigue la tabla L2, L3 y L4, avanzando y retrocediendo', () => {
    const l2 = reducirComparacion(c, { tipo: 'volver-al-retorno' });
    const l3 = reducirComparacion(l2, { tipo: 'avanzar' });
    const l4 = reducirComparacion(l3, { tipo: 'avanzar' });
    expect([ambos(l2), ambos(l3), ambos(l4)]).toEqual([TABLA[2], TABLA[3], TABLA[4]]);
    // Retroceder desde L4 vacía las salidas y conserva las escrituras.
    const atras = reducirComparacion(l4, { tipo: 'retroceder' });
    expect(ambos(atras)).toEqual(TABLA[3]);
    // En L2 las escrituras desaparecen y vuelven los vínculos exactos.
    expect(ambos(reducirComparacion(atras, { tipo: 'retroceder' }))).toEqual(TABLA[2]);
    expect(estadoEn(atras.derecha, 2)).toBe(estadoEn(l2.derecha, 2));
  });

  it('acota el cursor a 0..4, sin mutar ni cambiar nada en los extremos', () => {
    const fin = aplicar(c, { tipo: 'saltar', paso: 99 });
    expect(fin.cursor).toBe(4);
    expect(reducirComparacion(fin, { tipo: 'avanzar' })).toBe(fin);
    const cero = aplicar(c, { tipo: 'saltar', paso: -3 });
    expect(cero.cursor).toBe(0);
    expect(reducirComparacion(cero, { tipo: 'retroceder' })).toBe(cero);
    expect(reducirComparacion(c, { tipo: 'saltar', paso: NaN })).toBe(c);
    expect(c.cursor).toBe(3);
    expect(Object.isFrozen(fin)).toBe(true);
    expect(Object.isFrozen(c.izquierda.pasos)).toBe(true);
  });

  it('no toca la sesión de origen', () => {
    const s = Object.freeze(en(v, 3));
    const copia = { ...s };
    aplicar(crearComparacion(s), { tipo: 'avanzar' }, { tipo: 'volver-al-retorno' });
    expect(s).toEqual(copia);
  });
});

// T10
describe.each(['alias-fuera', 'copia-fuera'])('comparación con índice 3 desde %s', (v) => {
  it('compara las dos de índice 3, con la asignación a la izquierda, y acaba en la excepción', () => {
    const c = crearComparacion(en(v, 3));
    expect([c.izquierda.varianteId, c.derecha.varianteId]).toEqual(['alias-fuera', 'copia-fuera']);
    expect(reducirComparacion(c, { tipo: 'saltar', paso: 99 }).cursor).toBe(3);
    expect(ambos(reducirComparacion(c, { tipo: 'volver-al-retorno' }))).toEqual(TABLA[2]);
  });
});

describe('disponibilidad y líneas', () => {
  it('exige comparación, cursor 3 o más, sin reproducir y fuera de evaluación', () => {
    expect(comparacionDisponible(en('alias', 2))).toBe(false);
    expect(comparacionDisponible(en('alias', 3))).toBe(true);
    expect(comparacionDisponible(en('copia', 4))).toBe(true);
    expect(comparacionDisponible({ ...en('copia', 3), reproduciendo: true })).toBe(false);
    expect(comparacionDisponible({ ...en('alias', 3), modo: 'exploracion' })).toBe(true);
    expect(comparacionDisponible({ ...en('alias', 3), modo: 'evaluacion', resolucion: 'comprobada' })).toBe(false);
    // T10: las cuatro de referencias se comparan; las demás, no.
    expect(comparacionDisponible(en('alias-fuera', 3))).toBe(true);
    const sin = crearSesion({ capituloId: 'indices', modo: 'presentacion' });
    expect(comparacionDisponible({ ...sin, cursor: 3 })).toBe(false);
    expect(() => crearComparacion(sin)).toThrow(ConfiguracionInvalida);
  });

  it('cuenta las líneas del programa y ningún salto pasa de la excepción', () => {
    const s = crearSesion({ capituloId: 'indices', varianteId: 'fuera', modo: 'presentacion' });
    expect(lineasDe(s)).toBe(4);
    expect(reducir(s, { tipo: 'saltar', paso: lineasDe(s) }).cursor).toBe(3);
    expect(lineasDe(crearSesion({ capituloId: 'tipos' }))).toBe(3);
  });

  it('los índices negativos aparecen solo tras leer o escribir por índice', () => {
    for (const [c, v] of [['indices', 'ultimo'], ['indices', 'fuera'], ['referencias', 'copia']] as const) {
      const t = generarTraza(c, v);
      expect([0, 1, 2, 3].map((p) => indicesNegativosVisibles(t, p))).toEqual([false, false, false, true]);
    }
    expect(indicesNegativosVisibles(generarTraza('tipos', 'texto'), 3)).toBe(false);
  });
});

describe('transferencia', () => {
  const programa = (op: 'compartir' | 'copiar'): Instruccion[] => [
    { id: 'L1', op: 'asignar-lista', nombre: 'cupos', elementos: [2, 1, 3] },
    { id: 'L2', op, destino: 'prueba', origen: 'cupos' },
    { id: 'L3', op: 'escribir-indice', lista: 'prueba', indice: 0, valor: 9 },
    { id: 'L4', op: 'imprimir', nombre: 'cupos' },
  ];

  it.each([
    ['compartir', '[9, 1, 3]'],
    ['copiar', '[2, 1, 3]'],
  ] as const)('con prueba[0] = 9 y %s sale %s', (op, salida) => {
    expect(estadoEn(trazarPrograma('x', 'x', programa(op)), 4).salida).toEqual([salida]);
  });
});
