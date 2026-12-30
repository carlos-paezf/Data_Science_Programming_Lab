import type { Instruccion } from '../domain/tipos';
import { GENERALES, igual, importar, imprimir, lista, TEMA_DATOS } from './comunesDatos';
import { prediccion, reto } from './redaccion';
import type { Capitulo, Variante } from './tipos';

const COMO_LISTA: Instruccion = { id: 'L3', op: 'compartir', destino: 'datos', origen: 'longitudes' };
const COMO_ARREGLO: Instruccion = { id: 'L3', op: 'crear-arreglo', destino: 'datos', lista: 'longitudes' };

const comun = (tercera: Instruccion, factor: number) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'asignar-lista', nombre: 'longitudes', elementos: [2, 4, 6] },
    tercera,
    { id: 'L4', op: 'multiplicar', destino: 'resultado', origen: 'datos', factor },
    { id: 'L5', op: 'imprimir', nombre: 'resultado' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga NumPy y lo nombra np.',
    L2: 'Crea la lista longitudes, medidas en metros.',
    L3: tercera === COMO_LISTA ? 'Da a la misma lista otro nombre: datos.' : 'Crea un arreglo con los valores de longitudes y lo nombra datos.',
    L4: `Aplica * ${factor} a datos y nombra lo que se obtiene resultado.`,
    L5: 'Muestra resultado.',
  },
  datosPrevistos: [{ nombre: 'longitudes', texto: '[2, 4, 6]' }],
});

const basePrediccion = {
  pausaTras: 'L3',
  pregunta: '¿Qué guardará resultado y por qué?',
  pistas: [
    'Mira en memoria si datos es una lista o un arreglo.',
    'El signo * no hace lo mismo con una lista que con un arreglo.',
    'Lee el número de la línea 4 y piensa a qué se aplica: a todo el grupo o a cada valor.',
  ],
  evidenciaVisible: 'El diagrama muestra datos, si es una lista o un arreglo, y sus tres valores.',
  comprobacion: 'Ejecuta la línea 4 y mira cuántas celdas tiene resultado y de dónde sale cada una.',
} as const;

const listaDoble: Variante = {
  id: 'lista-doble',
  version: '01',
  etiqueta: 'Lista por 2',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver qué hace el signo * con una lista de números.',
  consigna: 'Si datos es una lista, ¿qué hace * 2 con sus tres números?',
  ...comun(COMO_LISTA, 2),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['[4, 8, 12]: cada medida se multiplica por 2', 'Eso pasaría con un arreglo de NumPy. datos es una lista, y * no multiplica sus números.'],
      ['[2, 4, 6, 2, 4, 6]: la lista se repite 2 veces', 'Lista por entero repite la lista completa. Los números no cambian.', true],
      ['[2, 4, 6, 2]: se agrega el 2 al final de la lista', 'El 2 indica cuántas veces se repite la lista; no entra como un elemento más.'],
      ['24: se suman las longitudes y se duplica el total', 'El signo * no suma los elementos. El resultado sigue siendo una lista.'],
    ],
    justificacion: 'datos es una lista, así que * 2 la repite entera: primero 2, 4 y 6, y después otra vez 2, 4 y 6.',
    esperado: { salida: '[2, 4, 6, 2, 4, 6]', excepcion: null, listas: 2 },
  }),
  cierre: {
    idea: 'Con una lista, * 2 repite los elementos. No multiplica los números.',
    siguiente: { varianteId: 'arreglo-doble', texto: 'Probar con un arreglo' },
  },
  transferencia: reto({
    situacion: 'Otro programa guarda dos edades en una lista y le aplica * 3.',
    codigo: ['edades = [5, 10]', 'print(edades * 3)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[15, 30]', 'Esta opción supone que * multiplica cada número. edades es una lista: se repite.'],
      ['[5, 10, 3]', 'Esta opción supone que el 3 se agrega. El 3 dice cuántas veces se repite la lista.'],
      ['[5, 10, 5, 10, 5, 10]', 'La lista completa aparece tres veces seguidas.', true],
    ],
    esperado: '[5, 10, 5, 10, 5, 10]',
  }),
};

const arregloDoble: Variante = {
  id: 'arreglo-doble',
  version: '02',
  etiqueta: 'Arreglo por 2',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Ver qué hace el mismo signo * cuando los datos son un arreglo.',
  consigna: 'Si datos es un arreglo de NumPy, ¿qué hace * 2 con sus tres números?',
  ...comun(COMO_ARREGLO, 2),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['[2 4 6 2 4 6]: el arreglo se repite 2 veces', 'Eso pasaría con una lista. datos es un arreglo, y * se aplica a cada valor.'],
      ['[2 4 6 2]: se agrega el 2 al final del arreglo', 'El 2 multiplica; no entra como un valor más. El arreglo sigue teniendo tres valores.'],
      ['[ 4  8 12]: cada valor se multiplica por 2', 'Cada posición del resultado sale de la misma posición de datos.', true],
      ['24: se suman los valores y se duplica el total', 'El signo * no suma los valores. El resultado sigue siendo un arreglo de tres.'],
    ],
    justificacion: 'datos es un arreglo, así que * 2 se aplica valor por valor: 2 * 2, 4 * 2 y 6 * 2.',
    esperado: { salida: '[ 4  8 12]', excepcion: null, listas: 1 },
  }),
  cierre: {
    idea: 'Con un arreglo, * 2 multiplica cada valor, y cada uno conserva su posición.',
    siguiente: { varianteId: 'arreglo-cero', texto: 'Probar con * 0' },
  },
  transferencia: reto({
    situacion: 'Un equipo guarda dos alturas en un arreglo y le aplica * 3.',
    codigo: ['import numpy as np', 'alturas = np.array([1, 5])', 'print(alturas * 3)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[ 3 15]', 'Cada altura se multiplica por 3: 1 * 3 y 5 * 3.', true],
      ['[1 5 1 5 1 5]', 'Esta opción supone que el arreglo se repite. Eso lo hace una lista.'],
      ['18', 'Esta opción supone que los valores se suman. * los multiplica uno por uno.'],
    ],
    esperado: '[ 3 15]',
  }),
};

const arregloCero: Variante = {
  id: 'arreglo-cero',
  version: '03',
  etiqueta: 'Arreglo por 0',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Comprobar cuántos valores tiene un arreglo después de multiplicarlo por cero.',
  consigna: 'Si datos es un arreglo de NumPy, ¿cuántos valores quedan al aplicar * 0?',
  ...comun(COMO_ARREGLO, 0),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['[0 0 0]: cada valor se multiplica por 0', 'El arreglo conserva sus tres posiciones, y en cada una queda un 0.', true],
      ['[]: el arreglo se repite 0 veces y queda vacío', 'Eso pasaría con una lista. Un arreglo se multiplica valor por valor y conserva sus posiciones.'],
      ['[2 4 6]: multiplicar por 0 no cambia los datos', 'datos no cambia, pero resultado es otro arreglo, con cada valor ya multiplicado.'],
      ['0: el arreglo entero pasa a ser un solo número', 'El resultado sigue siendo un arreglo: tiene un valor por cada valor de datos.'],
    ],
    justificacion: 'datos es un arreglo de tres valores, así que * 0 da tres resultados: 2 * 0, 4 * 0 y 6 * 0. Los tres son 0.',
    esperado: { salida: '[0 0 0]', excepcion: null, listas: 1 },
  }),
  cierre: {
    idea: 'Un arreglo multiplicado por 0 conserva sus posiciones: hay tres ceros, no un arreglo vacío.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: 'Este programa no crea un arreglo: aplica * 0 a una lista.',
    codigo: ['notas = [7, 9]', 'print(notas * 0)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[0, 0]', 'Esta opción supone que * multiplica cada número. Con una lista, * repite.'],
      ['[7, 9]', 'Esta opción supone que * 0 no hace nada. Repetir la lista cero veces no deja elementos.'],
      ['[]', 'La lista se repite cero veces, así que no queda ningún elemento.', true],
    ],
    esperado: '[]',
  }),
};

export const vector: Capitulo = {
  id: 'vector',
  titulo: 'Longitudes por un número',
  tema: TEMA_DATOS,
  situacion: 'Un taller guarda tres longitudes, en metros, y aplica * a todo el grupo con una sola orden.',
  terminos: [
    { termino: 'longitudes', definicion: 'Medidas de tres piezas, en metros. En el programa, es el nombre de la lista que las guarda.', lineas: ['L2', 'L3'] },
    { termino: 'datos', definicion: 'Nombre de lo que se va a multiplicar.', lineas: ['L3', 'L4'] },
    { termino: 'resultado', definicion: 'Nombre de lo que se obtiene en la línea 4.', lineas: ['L4', 'L5'] },
    importar('NumPy', 'np'),
    lista('L2', 'L3'),
    {
      termino: 'arreglo',
      definicion: 'Grupo ordenado de valores de un mismo tipo, creado con NumPy. Python lo muestra entre corchetes [ ] y sin comas.',
      lineas: ['L3', 'L4', 'L5'],
    },
    { termino: 'array()', definicion: 'Orden de NumPy que crea un arreglo. Se escribe np.array( ).', enCodigo: 'np.array(', lineas: ['L3'] },
    { termino: '*', definicion: 'El asterisco. Entre dos números, los multiplica. Con una lista o un arreglo, depende de cuál de los dos sea.', lineas: ['L4'] },
    { termino: 'vuelta', definicion: 'Cada pasada completa por los elementos de un grupo.' },
    igual('L2', 'L3', 'L4'),
    imprimir('L5'),
    { termino: 'forma', definicion: 'Cuántos valores tiene un arreglo. (3,) quiere decir que tiene tres valores seguidos.' },
    { termino: 'int64', definicion: 'Número entero, como lo guarda NumPy.' },
    ...GENERALES,
  ],
  invitacion: '¿Hace * lo mismo con una lista que con un arreglo?',
  conceptos: ['Lista y arreglo', 'Operación valor por valor'],
  objetivo: 'Distinguir qué hace * con una lista y con un arreglo, y decir de dónde sale cada valor.',
  variantePredeterminada: 'lista-doble',
  variantes: [listaDoble, arregloDoble, arregloCero],
  ampliacion: {
    regla: 'Con una lista, * repite el grupo. Con un arreglo de NumPy, * multiplica cada valor.',
    errorFrecuente: 'Aplicar * a una lista para multiplicar sus números, sin crear antes un arreglo.',
    ejemplo: 'Con precios = np.array([10, 20]), precios * 5 da un arreglo con 50 y 100.',
  },
  ayudaDocente: [
    'Tras la línea 3, señala si datos es una lista o un arreglo.',
    'Al ejecutar la línea 4, sigue cada valor desde su origen hasta resultado.',
    'Cuenta las celdas de resultado y compáralas con las de datos.',
    'Pasa de «Lista por 2» a «Arreglo por 2»: solo cambia la línea 3.',
  ],
};
