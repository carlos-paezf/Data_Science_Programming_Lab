// DSP-3 contra la matriz escrita a mano y la copia de NumPy y pandas (la vigila verify:python). Aquí no se lanza Python.
import { describe, expect, it } from 'vitest';
import { codigo } from '../src/content/codigo';
import { capitulos } from '../src/content';
import { FORMAS, formatearDato, LIMITES_DATOS, trazarPrograma, validarPrograma, type Celda, type Dato, type Estado, type Instruccion, type Traza } from '../src/domain';
import { operarDatos } from '../src/domain/datos';
import { explicarTraza } from '../src/domain/explicacion';
import { esDeDatos, formaDe } from '../src/domain/programa';
import { casos3, referencia3 } from './apoyo';

const matriz = casos3;
const referencia = referencia3;

const casosDatos = capitulos
  .filter((c) => esDeDatos(c.variantes[0]!.instrucciones))
  .map((c) => ({ id: c.id, variantes: c.variantes.map((v) => ({ id: v.id, programa: v.instrucciones })) }));
const programaDe = (capitulo: string, variante: string) =>
  casosDatos.find((c) => c.id === capitulo)!.variantes.find((v) => v.id === variante)!.programa;
const trazaDe = (m: { capitulo: string; variante: string }) => trazarPrograma(m.capitulo, m.variante, programaDe(m.capitulo, m.variante));
const rotulo = ({ objeto, posicion }: Celda) => (objeto === null ? 'total' : `${objeto}[${posicion.join(',')}]`);

const valorDe = (d: Dato) =>
  d.clase === 'ndarray'
    ? { dtype: d.dtype, forma: d.forma, valor: d.celdas }
    : d.clase === 'Series'
      ? { dtype: d.dtype, indice: d.indice, valor: { [d.nombre]: d.valores } }
      : { indice: d.indice, valor: Object.fromEntries(d.columnas.map((c) => [c.nombre, c.valores])) };

it('el índice, la matriz y la referencia tienen los mismos 9 casos y 31 variantes', () => {
  expect(casosDatos.map((c) => [c.id, c.variantes.map((v) => v.id)])).toEqual([
    ['vector', ['lista-doble', 'arreglo-doble', 'arreglo-cero']],
    ['ejes', ['eje-0', 'eje-1', 'sin-eje']],
    ['seleccion', ['desde-80', 'sobre-80', 'desde-95']],
  ]);
  expect(capitulos).toHaveLength(9);
  expect(capitulos.flatMap((c) => c.variantes)).toHaveLength(31);
  const nombres = casosDatos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`));
  expect(matriz.map((m) => m.nombre)).toEqual(nombres);
  expect(referencia.variantes.map((v) => `${v.capitulo}/${v.variante}`)).toEqual(nombres);
  // Los seis de antes conservan su lugar: los enlaces y lo guardado van por id.
  expect(capitulos.slice(0, 6).map((c) => c.id)).toEqual(['tipos', 'indices', 'referencias', 'coordenadas', 'demoras', 'promedio']);
});

describe.each(matriz)('$nombre', (m) => {
  const traza = trazaDe(m);
  it('código, líneas y salida', () => {
    expect(traza.programa.map(codigo)).toEqual(m.codigo);
    expect(traza.pasos.map((p) => p.operacion.sentencia)).toEqual(m.codigo.map((_, n) => `L${n + 1}`));
    expect(traza.pasos.at(-1)!.estado.salida).toEqual(m.salida);
  });
  it('estado final: tipos, valores, forma, índice e identidad', () => {
    const { nombres, listas, datos } = traza.pasos.at(-1)!.estado;
    const final = nombres.map(({ nombre, valor: v }) => {
      if (v.tipo === 'ref') return [nombre, { tipo: 'list', objeto: v.lista, valor: listas.find((l) => l.id === v.lista)!.elementos.map((e) => e.valor) }];
      if (v.tipo === 'module') return [nombre, { tipo: 'module', valor: v.modulo }];
      if ('dato' in v) return [nombre, { tipo: v.tipo, objeto: v.dato, ...valorDe(datos.find((d) => d.id === v.dato)!) }];
      return [nombre, { ...v }];
    });
    expect(Object.fromEntries(final)).toEqual(m.final);
    expect(final.map(([n]) => n)).toEqual(Object.keys(m.final));
  });
  it('cada valor calculado dice de qué celdas sale', () => {
    const obtenida = traza.pasos.flatMap(({ operacion: { detalle, sentencia } }) =>
      'procedencia' in detalle && detalle.procedencia.length
        ? [[sentencia.slice(1), Object.fromEntries(detalle.procedencia.map((p) => [rotulo(p.destino), p.origenes.map(rotulo)]))]]
        : [],
    );
    expect(Object.fromEntries(obtenida)).toEqual(m.procedencia);
  });
  it('repr() y str() de cada objeto, como NumPy y pandas', () => {
    const r = referencia.variantes.find((v) => v.capitulo === m.capitulo && v.variante === m.variante)!;
    traza.pasos.forEach(({ estado }, n) => {
      const textos = estado.datos.filter((d) => d.clase !== 'DataFrame').map((d) => [d.id, formatearDato(d, 'repr'), formatearDato(d, 'str')]);
      expect(textos).toEqual(r.pasos[n]!.datos.filter((d) => d.clase !== 'DataFrame').map((d) => [d.id, d.repr, d.str]));
    });
  });
  it('es inmutable y no toca el operando', () => {
    expect(Object.isFrozen(traza.pasos.at(-1)!.estado.datos)).toBe(true);
    const primero = new Map<string, Dato>();
    for (const { estado } of traza.pasos)
      for (const d of estado.datos) {
        if (primero.has(d.id)) expect(d).toEqual(primero.get(d.id));
        primero.set(d.id, d);
      }
  });
});

// [línea, lecturas, destino, frase, razón], escrito a mano a partir de los programas.
type Paso = [number, string[], string | null, string, string | null];
const UN_TIPO = 'Un arreglo guarda valores de un mismo tipo y hace la misma cuenta con todos a la vez.';
const ARREGLO = 'print() muestra un arreglo entre corchetes y sin comas.';
const importa = (modulo: string, corto: string): Paso => [1, [], corto, `import carga ${modulo} y ${corto} es el nombre corto para usarlo.`, null];
const longitudes: Paso = [2, [], 'longitudes', 'Los corchetes crean la lista A y longitudes queda apuntando a ella.', null];
const copia: Paso = [3, ['np', 'longitudes'], 'datos', 'np.array() copia los valores de la lista A en un arreglo nuevo, así que datos no es una lista.', UN_TIPO];
const energia: Paso = [2, ['np'], 'energia', 'np.array() crea un arreglo de 2 filas y 3 columnas, así que su forma es (2, 3).', UN_TIPO];
const letras: Paso = [2, [], 'letras', 'Los corchetes crean la lista A y letras queda apuntando a ella.', null];
const puntos: Paso = [3, [], 'puntos', 'Los corchetes crean la lista B y puntos queda apuntando a ella.', null];
const becas: Paso = [
  4, ['pd', 'letras', 'puntos'], 'becas', 'pd.DataFrame() crea la tabla becas: letras llena la columna beca y puntos llena la columna puntaje.',
  'pandas numera las filas desde 0: esos números son su índice.',
];
const imprime = (linea: number, nombre: string, salida: string, razon: string): Paso => [
  linea, [nombre], null, `print(${nombre}) lee ${nombre}, así que la salida muestra ${salida}.`, razon,
];
const compara = (si: number, no: number, razon: string): Paso => [
  5, ['becas'], 'mascara', `Se compara fila por fila, así que mascara guarda 3 respuestas: ${si} True y ${no} False.`, razon,
];
const CONSERVA = 'Cada valor conserva la etiqueta que tenía en la tabla: no se numera de nuevo.';
const SERIE = 'print() muestra etiquetas y valores; al final, nombre y dtype.';
const ESPERADO: Record<string, Paso[]> = {
  'vector/lista-doble': [
    importa('numpy', 'np'),
    longitudes,
    [3, ['longitudes'], 'datos', 'Asignar no copia la lista: datos y longitudes apuntan a la misma lista A.', null],
    [4, ['datos'], 'resultado', 'Como datos es una lista, * 2 repite sus elementos y resultado recibe [2, 4, 6, 2, 4, 6].', 'Lista por entero repite la lista: no multiplica sus números.'],
    [5, ['resultado'], null, 'print(resultado) lee la lista B, así que la salida muestra [2, 4, 6, 2, 4, 6].', 'print() muestra una lista con sus corchetes y comas.'],
  ],
  'vector/arreglo-doble': [
    importa('numpy', 'np'),
    longitudes,
    copia,
    [4, ['datos'], 'resultado', 'Como datos es un arreglo, * 2 multiplica cada valor y resultado recibe [ 4  8 12].', 'Cada posición sale de la misma posición: 2 * 2 = 4, 4 * 2 = 8 y 6 * 2 = 12.'],
    imprime(5, 'resultado', '[ 4  8 12]', ARREGLO),
  ],
  'vector/arreglo-cero': [
    importa('numpy', 'np'),
    longitudes,
    copia,
    [4, ['datos'], 'resultado', 'Como datos es un arreglo, * 0 multiplica cada valor y resultado recibe [0 0 0].', 'Cada posición sale de la misma posición: 2 * 0 = 0, 4 * 0 = 0 y 6 * 0 = 0.'],
    imprime(5, 'resultado', '[0 0 0]', ARREGLO),
  ],
  'ejes/eje-0': [
    importa('numpy', 'np'),
    energia,
    [3, ['energia'], 'suma', 'axis=0 suma hacia abajo, por columnas, así que suma recibe [ 3  7 15].', '1 + 2 = 3, 3 + 4 = 7 y 7 + 8 = 15.'],
    imprime(4, 'suma', '[ 3  7 15]', ARREGLO),
  ],
  'ejes/eje-1': [
    importa('numpy', 'np'),
    energia,
    [3, ['energia'], 'suma', 'axis=1 suma hacia el lado, por filas, así que suma recibe [11 14].', '1 + 3 + 7 = 11 y 2 + 4 + 8 = 14.'],
    imprime(4, 'suma', '[11 14]', ARREGLO),
  ],
  'ejes/sin-eje': [
    importa('numpy', 'np'),
    energia,
    [3, ['energia'], 'suma', 'Sin eje, .sum() suma todas las celdas, así que suma recibe 25.', '1 + 3 + 7 + 2 + 4 + 8 = 25.'],
    imprime(4, 'suma', '25', 'print() muestra el número solo, sin corchetes.'),
  ],
  'seleccion/desde-80': [
    importa('pandas', 'pd'),
    letras,
    puntos,
    becas,
    compara(2, 1, '78 >= 80 es False, 80 >= 80 es True y 94 >= 80 es True; 80 cumple, porque >= incluye la igualdad.'),
    [6, ['becas', 'mascara'], 'elegidas', '.loc deja las filas con True y toma su beca, así que elegidas recibe B y C, con las etiquetas 1 y 2.', CONSERVA],
    imprime(7, 'elegidas', 'esa serie', SERIE),
  ],
  'seleccion/sobre-80': [
    importa('pandas', 'pd'),
    letras,
    puntos,
    becas,
    compara(1, 2, '78 > 80 es False, 80 > 80 es False y 94 > 80 es True; 80 no cumple, porque > deja fuera la igualdad.'),
    [6, ['becas', 'mascara'], 'elegidas', '.loc deja las filas con True y toma su beca, así que elegidas recibe C, con la etiqueta 2.', CONSERVA],
    imprime(7, 'elegidas', 'esa serie', SERIE),
  ],
  'seleccion/desde-95': [
    importa('pandas', 'pd'),
    letras,
    puntos,
    becas,
    compara(0, 3, '78 >= 95 es False, 80 >= 95 es False y 94 >= 95 es False.'),
    [6, ['becas', 'mascara'], 'elegidas', '.loc deja las filas con True y aquí no hay ninguna, así que elegidas es una serie vacía.', 'Que nada cumpla no es un error: el resultado sigue siendo una serie, sin filas.'],
    imprime(7, 'elegidas', 'esa serie', 'Los corchetes vacíos dicen que no hay ningún valor.'),
  ],
};
it('hay explicación esperada para las nueve variantes', () => expect(Object.keys(ESPERADO)).toEqual(matriz.map((m) => m.nombre)));
it.each(matriz)('explicación paso a paso de $nombre', (m) => {
  const traza = trazaDe(m);
  const pasos = traza.pasos.map(({ operacion: o }, n) => {
    const { frase, razon } = explicarTraza(traza, n + 1, m.pausa)!;
    return [Number(o.sentencia.slice(1)), [...o.lecturas], o.destino, frase, razon];
  });
  expect(pasos).toEqual(ESPERADO[m.nombre]);
  for (const { operacion } of traza.pasos)
    for (const [campo, texto] of Object.entries(operacion.narracion)) if (texto) expect(texto, campo).not.toMatch(/undefined|NaN|\[object|\n/);
});
it('fuera de la traza no hay explicación', () => {
  const traza = trazaDe(matriz[0]!);
  expect([explicarTraza(traza, 0, 3), explicarTraza(traza, 6, 3)]).toEqual([null, null]);
});

describe('lo no modelado falla con un error explícito', () => {
  const [np, pd] = [{ id: 'L1', op: 'importar', modulo: 'numpy' }, { id: 'L1', op: 'importar', modulo: 'pandas' }] as const;
  const seleccion = programaDe('seleccion', 'desde-80');
  const vector = programaDe('vector', 'arreglo-doble');
  const con = (programa: readonly Instruccion[], n: number, cambio: object) => programa.map((i, k) => (k === n ? { ...i, ...cambio } : i)) as Instruccion[];
  it.each([
    ['otro módulo', con(vector, 0, { modulo: 'scipy' }), /scipy/],
    ['arreglo de textos', con(vector, 1, { elementos: ['a', 'b'] }), /./],
    ['lista vacía', con(vector, 1, { elementos: [] }), /./],
    ['factor decimal', con(vector, 3, { factor: 1.5 }), /./],
    ['eje 2', con(programaDe('ejes', 'eje-0'), 2, { eje: 2 }), /eje/],
    ['filas desiguales', con(programaDe('ejes', 'eje-0'), 1, { filas: [[1, 2], [3]] }), /largo/],
    ['otro comparador', con(seleccion, 4, { operador: '<' }), /</],
    ['columna que no existe', con(seleccion, 4, { columna: 'nota' }), /nota/],
    ['comparar textos', con(seleccion, 4, { columna: 'beca' }), /beca/],
    ['pandas donde se usa numpy', con(vector, 0, { modulo: 'pandas' }), /numpy/],
    ['operación desconocida', con(vector, 3, { op: 'dividir' }), /./],
  ])('validarPrograma rechaza: %s', (_, programa, motivo) => {
    expect(() => validarPrograma(programa)).toThrowError(expect.objectContaining({ name: 'ConfiguracionInvalida', message: expect.stringMatching(motivo) }));
  });
  it.each<[string, Instruccion[]]>([
    ['una tabla entera', [pd, seleccion[1]!, seleccion[2]!, seleccion[3]!, { id: 'L5', op: 'imprimir', nombre: 'becas' }]],
    ['un módulo', [np, { id: 'L2', op: 'imprimir', nombre: 'np' }]],
  ])('no se imprime %s', (_, programa) => {
    expect(() => trazarPrograma('x', 'x', programa)).toThrowError(expect.objectContaining({ name: 'ConfiguracionInvalida' }));
  });
  // Segunda barrera: la operación misma, sin pasar por la validación de la forma.
  const [conVector, conTabla] = [vector, seleccion].map((p) => trazarPrograma('x', 'x', p)) as [Traza, Traza];
  type DeDatos = Parameters<typeof operarDatos>[1];
  it.each<[string, Estado, DeDatos, RegExp]>([
    ['usar np sin importarlo', conTabla.inicial, { id: 'L1', op: 'crear-matriz', nombre: 'm', filas: [[1]] }, /import numpy as np/],
    ['usar pd sin importarlo', { ...conTabla.pasos[2]!.estado, nombres: conTabla.pasos[2]!.estado.nombres.slice(1) }, seleccion[3] as DeDatos, /import pandas as pd/],
    ['sumar una lista', conVector.pasos[1]!.estado, { id: 'L3', op: 'sumar', destino: 's', arreglo: 'longitudes', eje: 0 }, /./],
    ['sumar un arreglo de una dimensión', conVector.pasos[2]!.estado, { id: 'L4', op: 'sumar', destino: 's', arreglo: 'datos', eje: null }, /dos dimensiones/],
    ['multiplicar una tabla', conTabla.pasos[3]!.estado, { id: 'L5', op: 'multiplicar', destino: 'r', origen: 'becas', factor: 2 }, /lista o un arreglo/],
    ['filtrar con una serie que no es máscara', conTabla.pasos[5]!.estado, { id: 'L7', op: 'filtrar', destino: 'r', tabla: 'becas', mascara: 'elegidas', columna: 'beca' }, /máscara/],
    ['comparar una columna de textos', conTabla.pasos[3]!.estado, { ...(seleccion[4] as Extract<DeDatos, { op: 'comparar-columna' }>), columna: 'beca' }, /no es de enteros/],
  ])('el motor se niega a: %s', (_, estado, instruccion, motivo) => {
    expect(() => operarDatos(estado, instruccion)).toThrowError(expect.objectContaining({ name: 'ConfiguracionInvalida', message: expect.stringMatching(motivo) }));
  });
  it('por cero no deja -0', () => {
    const programa = con(con(vector, 1, { elementos: [-2, 4] }), 3, { factor: 0 });
    const { datos } = trazarPrograma('x', 'x', programa).pasos[3]!.estado;
    expect(datos.at(-1)).toMatchObject({ celdas: [0, 0] });
  });
  it('cada tope admite el máximo y rechaza uno más', () => {
    const texto = (n: number) => 'a'.repeat(n);
    const { nombre, columna, textoTabla, elementos, factor } = LIMITES_DATOS;
    const otraColumna = (c: string) =>
      seleccion.map((i) =>
        i.op === 'crear-tabla' ? { ...i, columnas: [i.columnas[0]!, { ...i.columnas[1]!, nombre: c }] } : i.op === 'comparar-columna' ? { ...i, columna: c } : i,
      );
    const topes: [string, number, (n: number) => readonly Instruccion[]][] = [
      ['nombre', nombre, (n) => con(con(vector, 3, { destino: texto(n) }), 4, { nombre: texto(n) })],
      ['columna', columna, (n) => otraColumna(texto(n))],
      ['textoTabla', textoTabla, (n) => con(seleccion, 1, { elementos: [texto(n), 'B', 'C'] })],
      ['elementos', elementos, (n) => con(vector, 1, { elementos: Array.from({ length: n }, () => 1) })],
      ['factor', factor, (n) => con(vector, 3, { factor: n })],
    ];
    for (const [tope, n, programa] of topes) {
      expect(() => validarPrograma(programa(n)), tope).not.toThrow();
      expect(() => validarPrograma(programa(n + 1)), tope).toThrowError(expect.objectContaining({ name: 'ConfiguracionInvalida' }));
    }
  });
  it('las columnas de la tabla tienen el mismo largo', () => {
    expect(() => validarPrograma(con(seleccion, 2, { elementos: [78, 80] }))).toThrow(/mismo largo/);
  });
  it('cada programa tiene su forma, y todas se dibujan con el mismo diagrama', () => {
    const formas = casosDatos.map((c) => [...new Set(c.variantes.map((v) => formaDe(v.programa).id))]);
    expect(formas).toEqual([['producto'], ['reduccion'], ['tabla-filtro']]);
    expect(FORMAS.filter((f) => f.diagrama === 'datos').map((f) => f.id)).toEqual(formas.flat());
    for (const c of capitulos) for (const v of c.variantes) expect(esDeDatos(v.instrucciones), v.id).toBe(casosDatos.some((d) => d.id === c.id));
  });
});
