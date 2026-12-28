// Las once variantes de DSP-2, paso a paso: qué lee Python, dónde escribe y la frase visible. Todo escrito a
// mano a partir de los programas; ninguna expectativa sale del motor.
import { describe, expect, it } from 'vitest';
import { generarTraza } from '../src/domain';
import { casos2 } from './apoyo';

type Fila = [linea: number, vuelta: number | null, lecturas: string[], destino: string | null, frase: string];

const crea = (linea: number, lista: 'A' | 'B', nombre: string, vacia = false): Fila => [
  linea, null, [], nombre,
  `Los corchetes crean la lista ${lista}${vacia ? ', sin elementos,' : ''} y ${nombre} queda apuntando a ella.`,
];

const sedes: Fila = [1, null, [], 'sedes', 'Las llaves crean un diccionario y sedes permite consultar cada entrada por su clave.'];
const clave = (c: string, par: string): Fila => [
  2, null, ['sedes'], 'punto', `La clave '${c}' selecciona ${par} y punto apunta a esa misma tupla.`,
];
const posicion = (i: number, v: number): Fila => [
  3, null, ['punto'], 'valor', `El índice ${i} señala la posición ${i} de punto, así que valor recibe ${v}.`,
];
const imprimeValor = (v: number): Fila => [4, null, ['valor'], null, `print(valor) lee valor, así que la salida muestra ${v}.`];

const toma = (vuelta: number, v: number): Fila => [
  3, vuelta, ['retrasos'], 'minutos', `En la vuelta ${vuelta}, minutos recibe ${v}, de la posición ${vuelta - 1}.`,
];
const compara = (vuelta: number, v: number, op: '>' | '>=', cumple: boolean): Fila => [
  4, vuelta, ['minutos'], null,
  `${v} ${op} 10 es ${cumple ? 'verdadero' : 'falso'}, así que el bloque del if ${cumple ? 'se ejecuta' : 'no se ejecuta'} en esta vuelta.`,
];
const agrega = (vuelta: number, v: number, posicionB: number): Fila => [
  5, vuelta, ['aceptados', 'minutos'], `B[${posicionB}]`, `append() agrega ${v} al final de la lista B, la de aceptados.`,
];
const agota: Fila = [3, null, ['retrasos'], null, 'No quedan elementos por tomar, así que el ciclo termina.'];
const imprimeAceptados = (salida: string): Fila => [
  6, null, ['aceptados'], null, `print(aceptados) lee la lista B, así que la salida muestra ${salida}.`,
];

const define: Fila = [1, null, [], 'promedio', 'def guarda la función promedio sin ejecutar todavía sus líneas.'];
const llama: Fila = [6, null, ['promedio', 'notas'], 'datos', 'La línea 6 llama a promedio() y datos apunta a la misma lista que notas.'];
const conElementos: Fila = [2, null, ['datos'], null, 'datos tiene elementos, así que not datos es falso y el bloque del if se salta.'];
const divide = (suma: number, n: number, r: string): Fila => [
  4, null, ['datos'], null, `return calcula ${suma} / ${n}, así que promedio() devuelve ${r}.`,
];
const recibe = (v: string): Fila => [6, null, [], 'media', `La línea 6 recibe ${v} y lo nombra media.`];
const imprimeMedia = (v: string): Fila => [7, null, ['media'], null, `print(media) lee media, así que la salida muestra ${v}.`];

const ESPERADO: Record<string, Fila[]> = {
  'coordenadas/sur-vertical': [sedes, clave('S', '(2, 9)'), posicion(1, 9), imprimeValor(9)],
  'coordenadas/norte-vertical': [sedes, clave('N', '(4, 7)'), posicion(1, 7), imprimeValor(7)],
  'coordenadas/sur-horizontal': [sedes, clave('S', '(2, 9)'), posicion(0, 2), imprimeValor(2)],
  'coordenadas/sede-ausente': [
    sedes,
    [2, null, ['sedes'], null, "sedes no tiene la clave 'E', así que la línea 2 se detiene y no se crea punto."],
  ],
  'coordenadas/posicion-ausente': [
    sedes,
    clave('S', '(2, 9)'),
    [3, null, ['punto'], null, 'punto tiene 2 posiciones y no el índice 2, así que no se crea valor.'],
  ],
  'demoras/mayor': [
    crea(1, 'A', 'retrasos'), crea(2, 'B', 'aceptados', true),
    toma(1, 12), compara(1, 12, '>', true), agrega(1, 12, 0),
    toma(2, 8), compara(2, 8, '>', false),
    toma(3, 10), compara(3, 10, '>', false),
    toma(4, 15), compara(4, 15, '>', true), agrega(4, 15, 1),
    agota, imprimeAceptados('[12, 15]'),
  ],
  'demoras/mayor-igual': [
    crea(1, 'A', 'retrasos'), crea(2, 'B', 'aceptados', true),
    toma(1, 12), compara(1, 12, '>=', true), agrega(1, 12, 0),
    toma(2, 8), compara(2, 8, '>=', false),
    toma(3, 10), compara(3, 10, '>=', true), agrega(3, 10, 1),
    toma(4, 15), compara(4, 15, '>=', true), agrega(4, 15, 2),
    agota, imprimeAceptados('[12, 10, 15]'),
  ],
  'demoras/sin-datos': [
    crea(1, 'A', 'retrasos', true), crea(2, 'B', 'aceptados', true),
    [3, null, ['retrasos'], null, 'No hay elementos que tomar, así que el ciclo termina sin dar ninguna vuelta.'],
    imprimeAceptados('[]'),
  ],
  'promedio/varias': [
    define, crea(5, 'A', 'notas'), llama, conElementos, divide(12, 3, '4.0'), recibe('4.0'), imprimeMedia('4.0'),
  ],
  'promedio/ninguna': [
    define,
    crea(5, 'A', 'notas', true),
    llama,
    [2, null, ['datos'], null, 'datos no tiene elementos, así que not datos es verdadero y se ejecuta el bloque del if.'],
    [3, null, [], null, 'return None sale de la función y entrega None sin calcular nada más.'],
    recibe('None'),
    imprimeMedia('None'),
  ],
  'promedio/un-cero': [
    define, crea(5, 'A', 'notas'), llama, conElementos, divide(0, 1, '0.0'), recibe('0.0'), imprimeMedia('0.0'),
  ],
};

it('las once variantes tienen su tabla', () => {
  expect(Object.keys(ESPERADO).sort()).toEqual(casos2.map((c) => c.nombre).sort());
});

describe.each(casos2)('$nombre', ({ nombre, capitulo, variante }) => {
  it('línea, vuelta, lecturas, destino y frase de cada paso', () => {
    const filas = generarTraza(capitulo, variante).pasos.map(({ operacion: o }): Fila => [
      Number(o.sentencia.slice(1)), o.vuelta, [...o.lecturas], o.destino, o.narracion.frase,
    ]);
    expect(filas).toEqual(ESPERADO[nombre]);
  });
});
