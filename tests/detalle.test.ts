// Lo que la interfaz dibuja (`detalle`, lecturas, destino y cambio) contra valores escritos aquí a mano
// a partir del programa. Los estados por paso ya se contrastan con CPython en motor-matriz.test.ts.
import { describe, expect, it } from 'vitest';
import { generarTraza } from '../src/domain';
import { casos } from './apoyo';

const str = (valor: string) => ({ tipo: 'str', valor });
const int = (valor: number) => ({ tipo: 'int', valor });

interface Esperado {
  detalle: Record<string, unknown>;
  lecturas: string[];
  destino: string | null;
  /** Fragmentos que la frase de cambio debe contener; null si no hay cambio. */
  cambio: string[] | null;
}
const op = (detalle: Record<string, unknown>, lecturas: string[], destino: string | null, cambio: string[] | null): Esperado => ({
  detalle,
  lecturas,
  destino,
  cambio,
});

const asignar = (nombre: string, valor: { tipo: string; valor: unknown }, repr: string) =>
  op({ clase: 'asignar-escalar', nombre, valor }, [], nombre, [nombre, repr]);
const lista = (nombre: string) => op({ clase: 'crear-lista', nombre, lista: 'A' }, [], nombre, [nombre, 'A']);
const imprimir = (nombre: string, texto: string) => op({ clase: 'imprimir', nombre, texto }, [nombre], null, [texto]);
const convertir = (texto: string, entero: number | null, resultado: number | null) =>
  op(
    { clase: 'convertir-multiplicar', texto, entero, factor: 3, resultado,
    // Tramo que impide convertir: en '7x', la x (índice 1, fin excluido).
    invalido: entero === null ? { desde: 1, hasta: 2 } : null },
    ['unidades'],
    resultado === null ? null : 'resultado',
    resultado === null ? null : ['resultado', String(resultado)],
  );
const leer = (longitud: number, indice: number, posicion: number | null, valor?: string) =>
  op(
    { clase: 'leer-indice', lista: 'A', longitud, indice, posicion },
    ['paradas', 'i'],
    posicion === null ? null : 'destino',
    valor ? ['destino', `'${valor}'`] : null,
  );
const compartir = op({ clase: 'compartir', origen: 'cupos', destino: 'prueba', lista: 'A' }, ['cupos'], 'prueba', ['prueba', 'A']);
const copiar = op({ clase: 'copiar', origen: 'cupos', destino: 'prueba', de: 'A', a: 'B' }, ['cupos'], 'prueba', ['prueba', 'B']);
const escribir = (l: 'A' | 'B', indice: number) =>
  indice === 1
    ? op(
        { clase: 'escribir-indice', lista: l, longitud: 3, indice, posicion: 1, antes: int(1), despues: int(0) },
        ['prueba'],
        `${l}[1]`,
        [`${l}[1]`, '1 → 0'],
      )
    : op(
        { clase: 'escribir-indice', lista: l, longitud: 3, indice, posicion: null, antes: null, despues: int(0) },
        ['prueba'],
        null,
        null,
      );

const paradas = lista('paradas');
const cupos = lista('cupos');

const ESPERADO: Record<string, Esperado[]> = {
  'tipos/texto': [
    asignar('unidades', str('7'), "'7'"),
    op({ clase: 'repetir-texto', texto: '7', veces: 3, resultado: '777' }, ['unidades'], 'resultado', ['resultado', "'777'"]),
    imprimir('resultado', '777'),
  ],
  'tipos/entero': [asignar('unidades', str('7'), "'7'"), convertir('7', 7, 21), imprimir('resultado', '21')],
  'tipos/invalido': [asignar('unidades', str('7x'), "'7x'"), convertir('7x', null, null)],
  'indices/ultimo': [paradas, asignar('i', int(-1), '-1'), leer(3, -1, 2, 'Duitama'), imprimir('destino', 'Duitama')],
  'indices/primero': [paradas, asignar('i', int(0), '0'), leer(3, 0, 0, 'Tunja'), imprimir('destino', 'Tunja')],
  'indices/fuera': [paradas, asignar('i', int(3), '3'), leer(3, 3, null)],
  'indices/vacia': [paradas, asignar('i', int(-1), '-1'), leer(0, -1, null)],
  'referencias/alias': [cupos, compartir, escribir('A', 1), imprimir('cupos', '[2, 0, 3]')],
  'referencias/copia': [cupos, copiar, escribir('B', 1), imprimir('cupos', '[2, 1, 3]')],
  'referencias/alias-fuera': [cupos, compartir, escribir('A', 3)],
  'referencias/copia-fuera': [cupos, copiar, escribir('B', 3)],
};

describe.each(casos)('$nombre', ({ nombre, capitulo, variante }) => {
  it('detalle, lecturas, destino y cambio de cada operación', () => {
    const { pasos } = generarTraza(capitulo, variante);
    const esperado = ESPERADO[nombre]!;
    expect(pasos).toHaveLength(esperado.length);
    esperado.forEach((e, i) => {
      const o = pasos[i]!.operacion;
      const contexto = `paso ${i + 1}`;
      expect(o.detalle, contexto).toEqual(e.detalle);
      expect([...o.lecturas], contexto).toEqual(e.lecturas);
      expect(o.destino, contexto).toBe(e.destino);
      if (e.cambio === null) expect(o.cambio, contexto).toBeNull();
      else for (const fragmento of e.cambio) expect(o.cambio, contexto).toContain(fragmento);
    });
  });
});
