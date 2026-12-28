// Ejemplar de `lectura` con índice -1 en una lista con datos y en una vacía: el mismo índice señala el último
// elemento en una y ninguno en la otra, y la celda que no existe sale a la derecha.
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa = (recados: string[]): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'recados', elementos: recados },
  { id: 'L2', op: 'asignar-literal', nombre: 'posicion', valor: -1 },
  { id: 'L3', op: 'leer-indice', destino: 'ultimo', lista: 'recados', indice: 'posicion' },
  { id: 'L4', op: 'imprimir', nombre: 'ultimo' },
];

const comun = (recados: string[], escritos: string) => ({
  consigna: 'Con los recados del buzón, ¿qué se pide?',
  instrucciones: programa(recados),
  anotaciones: {
    L1: 'Crea la lista recados.',
    L2: 'Da un valor a posicion.',
    L3: 'Lee recados en la posición que indica posicion.',
    L4: 'Muestra ultimo.',
  },
  datosPrevistos: [
    { nombre: 'recados', texto: escritos },
    { nombre: 'posicion', texto: '-1' },
  ],
});

const resultado = (opciones: readonly OpcionDef[], justificacion: string, salida: string | null, excepcion: 'IndexError' | null) =>
  prediccion({
    pausaTras: 'L2',
    pregunta: '¿Qué ocurrirá al terminar el programa?',
    pistas: ['Mira qué guarda posicion.', 'Se cuenta desde 0; un número negativo, desde el final.', 'Cuenta los elementos de recados.'],
    evidenciaVisible: 'En memoria aparecen la lista y el valor de posicion.',
    comprobacion: 'Ejecuta la línea 3 y mira si aparece ultimo en memoria.',
    opciones,
    justificacion,
    esperado: { salida, excepcion, listas: 1 },
  });

const retoDe = (i: number, esperado: string, opciones: readonly OpcionDef[]) =>
  reto({
    situacion: 'Una caja de fichas tiene dos letras.',
    codigo: ['fichas = ["a", "b"]', `print(fichas[${i}])`],
    pregunta: '¿Qué imprime este programa?',
    opciones,
    esperado,
  });

const conDatos: Variante = {
  id: 'con-recados',
  version: '01',
  etiqueta: 'Tres recados',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir un índice hasta el dato que señala.',
  ...comun(['factura', 'recibos', 'carta'], '["factura", "recibos", "carta"]'),
  prediccion: resultado(
    [
      ['Se muestra carta en la salida.', 'El índice -1 cuenta uno desde el final: carta.', true],
      ['Se muestra factura en la salida.', 'factura está en la posición 0.'],
      ['Se muestra recibos en la salida.', 'recibos es la penúltima: su índice negativo es -2.'],
      ['Se detiene con IndexError.', 'La posición -1 existe.'],
    ],
    'recados[-1] es el último elemento: ultimo recibe "carta".',
    'carta',
    null,
  ),
  cierre: {
    idea: 'El índice -1 señala el último elemento.',
    siguiente: { varianteId: 'sin-recados', texto: 'Probar con la lista vacía' },
  },
  transferencia: retoDe(-1, 'b', [
    ['a', 'a está en la posición 0.'],
    ['b', 'El índice -1 señala la última.', true],
    ['ab', 'Se consulta un solo elemento.'],
  ]),
};

const sinDatos: Variante = {
  id: 'sin-recados',
  version: '02',
  etiqueta: 'Sin recados',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué posiciones tiene una lista vacía.',
  ...comun([], '[]'),
  prediccion: resultado(
    [
      ['Se muestra carta en la salida.', 'Esta lista no tiene ningún elemento.'],
      ['Se muestra [] en la salida.', 'Se pide un elemento, no la lista.'],
      ['Se detiene con IndexError.', 'Una lista vacía no tiene posición -1.', true],
      ['Se muestra None en la salida.', 'Pedir una posición ausente no da None.'],
    ],
    'La lista está vacía: no hay posición -1 y la línea 3 lanza IndexError.',
    null,
    'IndexError',
  ),
  cierre: { idea: 'En una lista vacía no existe ni la posición -1.', siguiente: null },
  transferencia: retoDe(0, 'a', [
    ['a', 'La posición 0 es la primera.', true],
    ['b', 'b está en la posición 1.'],
    ['ab', 'Se consulta un solo elemento.'],
  ]),
};

export const recados: Capitulo = {
  id: 'buzon-de-recados',
  titulo: 'Recados de un buzón',
  tema: 'Fundamentos de Python',
  situacion: 'Un buzón guarda recados en orden y un programa consulta el que llegó al final.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'list', definicion: 'Nombre que Python da al tipo de una lista.' },
    { termino: 'None', definicion: 'Valor especial de Python que significa «no hay un valor». No es el número 0. Su tipo es NoneType.' },
    { termino: 'recados', definicion: 'Nombre de la lista con los recados.', lineas: ['L1', 'L3'] },
    { termino: 'posicion', definicion: 'Nombre que guarda qué posición se consulta.', lineas: ['L2', 'L3'] },
    { termino: 'ultimo', definicion: 'Nombre que la línea 3 da al dato consultado.', lineas: ['L3', 'L4'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué lista apunta.', lineas: ['L1'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos entre corchetes [ ].', lineas: ['L1'] },
    { termino: 'índice', definicion: 'Número que señala una posición. La primera es la 0. Va entre corchetes [ ].', lineas: ['L3'] },
    { termino: 'str', definicion: 'Tipo de un texto.', lineas: ['L1'] },
    { termino: 'int', definicion: 'Tipo de un número entero. Se escribe con dígitos, las cifras del 0 al 9.', lineas: ['L2'] },
    { termino: 'IndexError', definicion: 'Excepción que aparece cuando se usa un índice que la lista no tiene.', lineas: ['L3'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.', lineas: ['L3'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'comillas', definicion: 'Signos, " o \', que delimitan un texto: marcan dónde empieza y dónde acaba.' },
    { termino: 'longitud', definicion: 'Cantidad de elementos de una lista.' },
    { termino: '+', definicion: 'Signo que suma dos números.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L4'] },
  ],
  invitacion: '¿Qué recado se obtiene al pedir la última posición?',
  conceptos: ['lista', 'índice'],
  objetivo: 'Seguir el índice -1 en una lista con datos y en una vacía.',
  variantePredeterminada: 'con-recados',
  variantes: [conDatos, sinDatos],
  ampliacion: {
    regla: 'lista[-1] consulta el último elemento, si hay alguno.',
    errorFrecuente: 'Creer que -1 sirve también en una lista vacía.',
    ejemplo: 'Con dias = ["lun", "mar"], dias[-1] es "mar".',
  },
  ayudaDocente: ['Pide señalar el último elemento antes de ejecutar.'],
};
