// La franja del ciclo (R14.2) fuera de lo que cubren las tablas de cada caso. Expectativas escritas a mano.
import { describe, expect, it } from 'vitest';
import { capitulos } from '../src/content';
import { decisionEn, generarTraza, trazarPrograma, type Instruccion, type Traza } from '../src/domain';

const lista = (id: `L${number}`, nombre: string, elementos: number[]): Instruccion => ({ id, op: 'asignar-lista', nombre, elementos });
const franjas = (t: Traza) => Array.from({ length: t.pasos.length + 1 }, (_, p) => decisionEn(t, p)!);
/** Por paso: fase o, en una vuelta, [vuelta, expresión, resultado, estado de lo agregado]. */
const resumen = (t: Traza) =>
  franjas(t).map((d) => {
    if (!d.vuelta) return d.ciclo;
    const { numero, condicion, agregado } = d.vuelta;
    return [numero, condicion?.expresion ?? null, condicion?.resultado ?? null, agregado?.estado ?? null];
  });
const traza = (...programa: Instruccion[]) => trazarPrograma('x', 'x', programa);

it('un ciclo que solo imprime no tiene señales de condición ni de elemento agregado', () => {
  const t = traza(lista('L1', 'a', [5, 6]), {
    id: 'L2', op: 'para', variable: 'x', lista: 'a', cuerpo: [{ id: 'L3', op: 'imprimir', nombre: 'x' }],
  });
  expect(franjas(t)[0]!.senales).toEqual({ condicion: false, agregado: false });
  expect(resumen(t)).toEqual([
    'sin-empezar', 'sin-empezar',
    [1, null, null, null], [1, null, null, null],
    [2, null, null, null], [2, null, null, null],
    'terminado',
  ]);
});

it('sin vueltas termina sin vuelta; sin ciclo no hay franja', () => {
  const t = generarTraza('demoras', 'sin-datos');
  expect(franjas(t).map((d) => [d.ciclo, d.vueltas, d.vuelta])).toEqual([
    ['sin-empezar', 0, null], ['sin-empezar', 0, null], ['sin-empezar', 0, null],
    ['terminado', 0, null], ['terminado', 0, null],
  ]);
  expect(decisionEn(generarTraza('promedio', 'varias'), 3)).toBeNull();
});

describe('en plena vuelta nunca dice que el ciclo no ha empezado', () => {
  it.each(capitulos.flatMap((c) => c.variantes.map((v) => [c.id, v.id] as const)))('%s/%s', (c, v) => {
    const t = generarTraza(c, v);
    t.pasos.forEach(({ operacion }, n) => {
      if (operacion.vuelta !== null) expect(decisionEn(t, n + 1)?.vuelta?.numero).toBe(operacion.vuelta);
    });
  });
});
