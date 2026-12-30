import type { Instruccion } from '../domain/tipos';
import { GENERALES, igual, importar, imprimir, lista, TEMA_DATOS } from './comunesDatos';
import { prediccion, reto } from './redaccion';
import type { Capitulo, Variante } from './tipos';

const comun = (eje: 0 | 1 | null) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'crear-matriz', nombre: 'energia', filas: [[1, 3, 7], [2, 4, 8]] },
    { id: 'L3', op: 'sumar', destino: 'suma', arreglo: 'energia', eje },
    { id: 'L4', op: 'imprimir', nombre: 'suma' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga NumPy y lo nombra np.',
    L2: 'Crea un arreglo de dos filas y tres columnas y lo nombra energia.',
    L3: eje === null ? 'Suma los valores de energia, sin indicar un eje.' : `Suma los valores de energia por el eje ${eje}.`,
    L4: 'Muestra suma.',
  },
  datosPrevistos: [{ nombre: 'energia', texto: 'np.array([[1, 3, 7], [2, 4, 8]])' }],
});

const basePrediccion = {
  pausaTras: 'L2',
  pregunta: '¿Qué guardará suma y por qué?',
  pistas: [
    'Mira cuántas filas y cuántas columnas tiene energia.',
    'El eje 0 va de una fila a la siguiente; el eje 1, de una columna a la siguiente.',
    'Mira si la línea 3 indica un eje y cuál. Piensa qué celdas se juntan en cada suma.',
  ],
  evidenciaVisible: 'El diagrama muestra energia, con sus dos filas, sus tres columnas y su forma.',
  comprobacion: 'Ejecuta la línea 3 y mira qué celdas se juntan en cada valor de suma.',
} as const;

const eje0: Variante = {
  id: 'eje-0',
  version: '01',
  etiqueta: 'Por eje 0',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver qué celdas junta la suma por el eje 0.',
  consigna: 'Con axis=0, ¿qué celdas de energia se suman entre sí?',
  ...comun(0),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['[11 14]: axis=0 suma cada fila y da dos valores', 'Eso lo hace axis=1. axis=0 pasa de una fila a la otra dentro de cada columna.'],
      ['[ 3  7 15]: axis=0 suma cada columna por separado', 'El eje 0 va de una fila a la siguiente: en cada columna se junta un valor de cada fila.', true],
      ['25: axis=0 suma las seis celdas en un solo valor', 'Eso ocurre sin axis. Con axis=0 queda un valor por columna.'],
      ['[1 3 7]: axis=0 toma solo la primera fila, la 0', 'axis=0 no elige la fila 0: dice por dónde se avanza al sumar.'],
    ],
    justificacion: 'Con axis=0 se suma hacia abajo: 1 + 2, 3 + 4 y 7 + 8. Queda un valor por cada columna.',
    esperado: { salida: '[ 3  7 15]', excepcion: null, listas: 0 },
  }),
  cierre: {
    idea: 'axis=0 junta las filas: desaparece ese eje y queda una suma por columna.',
    siguiente: { varianteId: 'eje-1', texto: 'Probar con axis=1' },
  },
  transferencia: reto({
    situacion: 'Otro arreglo tiene tres filas y dos columnas.',
    codigo: ['import numpy as np', 'pasos = np.array([[1, 2], [3, 4], [5, 6]])', 'print(pasos.sum(axis=0))'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[ 9 12]', 'Cada columna se suma hacia abajo: 1 + 3 + 5 y 2 + 4 + 6.', true],
      ['[ 3  7 11]', 'Esta opción supone que se suma cada fila. Eso lo hace axis=1.'],
      ['21', 'Esta opción supone que se suman todas las celdas. axis=0 deja un valor por columna.'],
    ],
    esperado: '[ 9 12]',
  }),
};

const eje1: Variante = {
  id: 'eje-1',
  version: '02',
  etiqueta: 'Por eje 1',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Ver qué celdas junta la suma por el eje 1.',
  consigna: 'Con axis=1, ¿qué celdas de energia se suman entre sí?',
  ...comun(1),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['[2 4 8]: axis=1 toma solo la segunda fila, la 1', 'axis=1 no elige la fila 1: dice por dónde se avanza al sumar.'],
      ['[ 3  7 15]: axis=1 suma cada columna por separado', 'Eso lo hace axis=0. axis=1 pasa de una columna a la otra dentro de cada fila.'],
      ['[11 14]: axis=1 suma cada fila por separado', 'El eje 1 va de una columna a la siguiente: en cada fila se juntan sus tres valores.', true],
      ['25: axis=1 suma las seis celdas en un solo valor', 'Eso ocurre sin axis. Con axis=1 queda un valor por fila.'],
    ],
    justificacion: 'Con axis=1 se suma hacia el lado: 1 + 3 + 7 y 2 + 4 + 8. Queda un valor por cada fila.',
    esperado: { salida: '[11 14]', excepcion: null, listas: 0 },
  }),
  cierre: {
    idea: 'axis=1 junta las columnas: desaparece ese eje y queda una suma por fila.',
    siguiente: { varianteId: 'sin-eje', texto: 'Probar sin axis' },
  },
  transferencia: reto({
    situacion: 'Otro arreglo tiene tres filas y dos columnas.',
    codigo: ['import numpy as np', 'pasos = np.array([[1, 2], [3, 4], [5, 6]])', 'print(pasos.sum(axis=1))'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[ 9 12]', 'Esta opción supone que se suma cada columna. Eso lo hace axis=0.'],
      ['21', 'Esta opción supone que se suman todas las celdas. axis=1 deja un valor por fila.'],
      ['[ 3  7 11]', 'Cada fila se suma hacia el lado: 1 + 2, 3 + 4 y 5 + 6.', true],
    ],
    esperado: '[ 3  7 11]',
  }),
};

const sinEje: Variante = {
  id: 'sin-eje',
  version: '03',
  etiqueta: 'Sin axis',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Ver qué suma sum() cuando no se indica un eje.',
  consigna: 'Si sum() no indica un eje, ¿qué celdas de energia se suman entre sí?',
  ...comun(null),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['25: sin axis se suman las seis celdas', 'Sin un eje, las seis celdas forman un solo grupo y queda un número.', true],
      ['[ 3  7 15]: sin axis se suma por columnas', 'Para sumar por columnas hay que escribir axis=0.'],
      ['[11 14]: sin axis se suma por filas', 'Para sumar por filas hay que escribir axis=1.'],
      ['14: sin axis solo se suma la última fila', 'sum() no deja filas fuera: también suma 1, 3 y 7.'],
    ],
    justificacion: 'Sin axis no hay grupos separados: 1 + 3 + 7 + 2 + 4 + 8 da 25, un solo número.',
    esperado: { salida: '25', excepcion: null, listas: 0 },
  }),
  cierre: {
    idea: 'Sin axis se suman todas las celdas: desaparecen los dos ejes y queda un número.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: 'Un arreglo guarda cuatro cincos, en dos filas y dos columnas.',
    codigo: ['import numpy as np', 'fichas = np.array([[5, 5], [5, 5]])', 'print(fichas.sum())'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[10 10]', 'Esta opción supone que se suma por un eje. Aquí no se indica ninguno.'],
      ['20', 'Se suman las cuatro celdas: 5 + 5 + 5 + 5.', true],
      ['4', 'Esta opción supone que sum() cuenta las celdas. sum() suma sus valores.'],
    ],
    esperado: '20',
  }),
};

export const ejes: Capitulo = {
  id: 'ejes',
  titulo: 'Energía por filas y columnas',
  tema: TEMA_DATOS,
  situacion: 'Dos equipos midieron su energía en tres días. Cada fila es un equipo y cada columna, un día.',
  terminos: [
    { termino: 'energia', definicion: 'Energía medida por equipo y día. En el programa, es el nombre del arreglo que la guarda.', lineas: ['L2', 'L3'] },
    { termino: 'suma', definicion: 'Nombre de lo que se obtiene al sumar.', lineas: ['L3', 'L4'] },
    importar('NumPy', 'np'),
    {
      termino: 'arreglo',
      definicion: 'Grupo ordenado de valores de un mismo tipo, creado con NumPy. Con filas y columnas también se le dice matriz.',
      lineas: ['L2', 'L3'],
    },
    { termino: 'array()', definicion: 'Orden de NumPy que crea un arreglo. Se escribe np.array( ).', lineas: ['L2'] },
    { termino: 'sum()', definicion: 'Orden que suma los valores de un arreglo. Se escribe tras su nombre, con un punto.', lineas: ['L3'] },
    {
      termino: 'axis',
      definicion: 'El eje por el que se avanza al sumar. El eje 0 va de fila en fila; el eje 1, de columna en columna.',
      lineas: ['L3', 'L2'],
    },
    { termino: 'forma', definicion: 'Cuánto mide cada eje de un arreglo: (2, 3) son 2 filas y 3 columnas; (3,), tres valores seguidos; (), un número suelto.', lineas: ['L2', 'L3'] },
    lista('L2'),
    igual('L2', 'L3'),
    imprimir('L4'),
    { termino: '+', definicion: 'Suma dos números.', lineas: ['L3'] },
    { termino: 'int64', definicion: 'Número entero, como lo guarda NumPy.' },
    ...GENERALES,
  ],
  invitacion: '¿Qué celdas se juntan al sumar por un eje?',
  conceptos: ['Filas, columnas y ejes', 'Forma del resultado'],
  objetivo: 'Decir qué celdas suma cada eje y qué forma tiene el resultado.',
  variantePredeterminada: 'eje-0',
  variantes: [eje0, eje1, sinEje],
  ampliacion: {
    regla: 'El eje que se indica en axis es el que desaparece de la forma. Sin axis desaparecen todos.',
    errorFrecuente: 'Creer que axis=0 suma cada fila porque el 0 es la primera fila.',
    ejemplo: 'Un arreglo de forma (4, 2) sumado con axis=0 da forma (2,); con axis=1, forma (4,).',
  },
  ayudaDocente: [
    'Tras la línea 2, recorre con el dedo una fila y después una columna.',
    'Al ejecutar la línea 3, señala un grupo y el valor que sale de él.',
    'Lee la forma antes y después de sumar, y di qué eje desaparece.',
    'Pasa por las tres variantes: solo cambia lo que va entre los paréntesis de sum().',
  ],
};
