import { describe, expect, it } from 'vitest';
import { capitulos as banco } from '../../e2e/banco/capitulos';
import { capitulos } from '../content';
import { codigo } from '../content/codigo';
import { aplanar, FORMAS, trazarPrograma, type Instruccion } from '../domain';
import { ANCHO_PREVIA, INCOGNITA, vistaPrevia } from './vistaPrevia';

// Suman 21: su promedio termina pronto, como exige el límite de caracteres de un resultado.
const TRES = [4, 7, 10];
/** Un programa mínimo por forma, y las dos variantes que no comparten sentencia. */
const MINIMOS: Record<string, readonly Instruccion[]> = {
  'conversion con int()': [
    { id: 'L1', op: 'asignar-literal', nombre: 'unidades', valor: '7' },
    { id: 'L2', op: 'convertir-multiplicar', destino: 'total', origen: 'unidades', factor: 3 },
    { id: 'L3', op: 'imprimir', nombre: 'total' },
  ],
  'conversion repitiendo': [
    { id: 'L1', op: 'asignar-literal', nombre: 'unidades', valor: '7' },
    { id: 'L2', op: 'repetir', destino: 'total', origen: 'unidades', veces: 3 },
    { id: 'L3', op: 'imprimir', nombre: 'total' },
  ],
  lectura: [
    { id: 'L1', op: 'asignar-lista', nombre: 'datos', elementos: ['a', 'b', 'c'] },
    { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: 1 },
    { id: 'L3', op: 'leer-indice', destino: 'dato', lista: 'datos', indice: 'i' },
    { id: 'L4', op: 'imprimir', nombre: 'dato' },
  ],
  'dos-nombres': [
    { id: 'L1', op: 'asignar-lista', nombre: 'datos', elementos: TRES },
    { id: 'L2', op: 'copiar', destino: 'otros', origen: 'datos' },
    { id: 'L3', op: 'escribir-indice', lista: 'otros', indice: 0, valor: 1 },
    { id: 'L4', op: 'imprimir', nombre: 'datos' },
  ],
  diccionario: [
    { id: 'L1', op: 'asignar-diccionario', nombre: 'sedes', entradas: [{ clave: 'N', valores: [4, 7] }, { clave: 'S', valores: [2, 9] }] },
    { id: 'L2', op: 'leer-clave', destino: 'punto', diccionario: 'sedes', clave: 'N' },
    { id: 'L3', op: 'leer-posicion', destino: 'valor', tupla: 'punto', indice: 1 },
    { id: 'L4', op: 'imprimir', nombre: 'valor' },
  ],
  'ciclo-filtro': [
    { id: 'L1', op: 'asignar-lista', nombre: 'datos', elementos: TRES },
    { id: 'L2', op: 'asignar-lista', nombre: 'altos', elementos: [] },
    {
      id: 'L3', op: 'para', variable: 'dato', lista: 'datos',
      cuerpo: [{ id: 'L4', op: 'si', condicion: { clase: 'comparar', nombre: 'dato', operador: '>', umbral: 5 }, cuerpo: [{ id: 'L5', op: 'agregar', lista: 'altos', elemento: 'dato' }] }],
    },
    { id: 'L6', op: 'imprimir', nombre: 'altos' },
  ],
  'ciclo-salida': [
    { id: 'L1', op: 'asignar-lista', nombre: 'datos', elementos: TRES },
    { id: 'L2', op: 'para', variable: 'dato', lista: 'datos', cuerpo: [{ id: 'L3', op: 'imprimir', nombre: 'dato' }] },
  ],
  funcion: [
    {
      id: 'L1', op: 'definir', funcion: 'promedio', parametro: 'valores',
      cuerpo: [
        { id: 'L2', op: 'si', condicion: { clase: 'vacia', nombre: 'valores' }, cuerpo: [{ id: 'L3', op: 'devolver-none' }] },
        { id: 'L4', op: 'devolver-media', lista: 'valores' },
      ],
    },
    { id: 'L5', op: 'asignar-lista', nombre: 'notas', elementos: TRES },
    { id: 'L6', op: 'llamar', destino: 'media', funcion: 'promedio', argumento: 'notas' },
    { id: 'L7', op: 'imprimir', nombre: 'media' },
  ],
  'producto de una lista': [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'asignar-lista', nombre: 'lados', elementos: TRES },
    { id: 'L3', op: 'compartir', destino: 'datos', origen: 'lados' },
    { id: 'L4', op: 'multiplicar', destino: 'total', origen: 'datos', factor: 2 },
    { id: 'L5', op: 'imprimir', nombre: 'total' },
  ],
  'producto de un arreglo': [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'asignar-lista', nombre: 'lados', elementos: TRES },
    { id: 'L3', op: 'crear-arreglo', destino: 'datos', lista: 'lados' },
    { id: 'L4', op: 'multiplicar', destino: 'total', origen: 'datos', factor: 0 },
    { id: 'L5', op: 'imprimir', nombre: 'total' },
  ],
  reduccion: [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'crear-matriz', nombre: 'datos', filas: [TRES, TRES] },
    { id: 'L3', op: 'sumar', destino: 'total', arreglo: 'datos', eje: 1 },
    { id: 'L4', op: 'imprimir', nombre: 'total' },
  ],
  'tabla-filtro': [
    { id: 'L1', op: 'importar', modulo: 'pandas' },
    { id: 'L2', op: 'asignar-lista', nombre: 'quien', elementos: ['a', 'b', 'c'] },
    { id: 'L3', op: 'asignar-lista', nombre: 'cuanto', elementos: TRES },
    { id: 'L4', op: 'crear-tabla', nombre: 'datos', columnas: [{ nombre: 'letra', lista: 'quien' }, { nombre: 'nota', lista: 'cuanto' }] },
    { id: 'L5', op: 'comparar-columna', destino: 'pasa', tabla: 'datos', columna: 'nota', operador: '>', umbral: 5 },
    { id: 'L6', op: 'filtrar', destino: 'altos', tabla: 'datos', mascara: 'pasa', columna: 'letra' },
    { id: 'L7', op: 'imprimir', nombre: 'altos' },
  ],
};

const programas = [
  ...[...capitulos, ...banco].flatMap((c) => c.variantes.map((v) => [`${c.id}/${v.id}`, v.instrucciones] as const)),
  ...Object.entries(MINIMOS),
];

describe('vista previa de la tarjeta (R16)', () => {
  it.each(programas)('%s: no queda vacía y solo dice lo que está escrito en el programa', (nombre, instrucciones) => {
    const { previa } = vistaPrevia(instrucciones);
    // Una tarjeta enseña una o dos líneas, no el programa.
    expect(previa.codigo.length).toBeGreaterThan(0);
    expect(previa.codigo.length).toBeLessThanOrEqual(2);
    const fuente = aplanar(instrucciones).map((l) => codigo(l.instruccion)).join('\n');
    // El resultado no está escrito en el programa: si todo sale del texto, la tarjeta no puede adelantarlo.
    for (const trozo of previa.codigo) {
      expect(trozo.trim()).not.toBe('');
      // Las consultas se componen con lo escrito (`paradas[-1]`, `sedes["N"][1]`): cada pieza está en el programa.
      for (const pieza of trozo.match(/"[^"]*"|-?\d+|[A-Za-z_]+/g) ?? []) expect(fuente, trozo).toContain(pieza);
    }
    const salida = trazarPrograma('previa', nombre, instrucciones).pasos.at(-1)!.estado.salida;
    for (const linea of salida) if (!fuente.includes(linea)) expect(previa.codigo.join(' ')).not.toContain(linea);
  });

  it('una matriz que no cabe en la tarjeta deja solo la operación; una corta va con ella', () => {
    const previa = (filas: readonly (readonly number[])[]) =>
      vistaPrevia(MINIMOS.reduccion!.map((i) => (i.op === 'crear-matriz' ? { ...i, filas } : i))).previa;
    expect(previa([[1, 2], [3, 4]])).toEqual({ codigo: ['datos = np.array([[1, 2], [3, 4]])', 'datos.sum(axis=1)'], incognita: true });
    expect(previa([[100, 200, 300], [400, 500, 600]])).toEqual({ codigo: ['datos.sum(axis=1)'], incognita: true });
    const energia = codigo(capitulos.flatMap((c) => c.variantes[0]!.instrucciones).find((i) => i.op === 'crear-matriz')!);
    expect(energia.length).toBeGreaterThan(ANCHO_PREVIA);
  });

  it('una tabla enseña la regla y lo que se pide; con nombres largos, solo la regla', () => {
    const previa = (columna: string) =>
      vistaPrevia(MINIMOS['tabla-filtro']!.map((i) => (i.op === 'filtrar' || i.op === 'comparar-columna' ? { ...i, columna } : i))).previa;
    expect(previa('nota')).toEqual({ codigo: ['pasa = datos["nota"] > 5', 'datos.loc[pasa, "nota"]'], incognita: true });
    // «datos.loc[pasa, "…"] = ?» mide 23 caracteres sin la columna: con 13 llega al tope y con 14 lo pasa.
    expect(previa('a'.repeat(13)).codigo).toHaveLength(2);
    expect(previa('a'.repeat(14))).toEqual({ codigo: [`datos["${'a'.repeat(14)}"] > 5`], incognita: true });
  });

  it.each(programas.filter(([, p]) => ['producto', 'reduccion', 'tabla-filtro'].includes(vistaPrevia(p).forma)))('%s: con arreglos o tablas, cada línea cabe en la tarjeta', (_, p) => {
    const { codigo: lineas, incognita } = vistaPrevia(p).previa;
    for (const [i, l] of lineas.entries()) expect((incognita && i === lineas.length - 1 ? l + INCOGNITA : l).length, l).toBeLessThanOrEqual(ANCHO_PREVIA);
  });

  it('hay un programa mínimo de cada forma admitida', () => {
    expect([...new Set(Object.values(MINIMOS).map((p) => vistaPrevia(p).forma))].sort()).toEqual(FORMAS.map((f) => f.id).sort());
  });
});
