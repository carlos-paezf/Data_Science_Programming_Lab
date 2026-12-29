// Ejemplar de la forma `lectura`: una lista, un índice, una consulta y print().
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const COLORES = ['naranja', 'gris', 'verde'];
const ESCRITOS = '["naranja", "gris", "verde"]';

const programa = (i: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'tonos_via', elementos: COLORES },
  { id: 'L2', op: 'asignar-literal', nombre: 'posicion', valor: i },
  { id: 'L3', op: 'leer-indice', destino: 'tono_dado', lista: 'tonos_via', indice: 'posicion' },
  { id: 'L4', op: 'imprimir', nombre: 'tono_dado' },
];

const comun = (i: number) => ({
  consigna: `Con posicion = ${i}, ¿qué se pide?`,
  instrucciones: programa(i),
  anotaciones: {
    L1: 'Crea la lista tonos_via.',
    L2: 'Da un valor a posicion.',
    L3: 'Lee tonos_via en la posición que indica posicion.',
    L4: 'Muestra tono_dado.',
  },
  datosPrevistos: [
    { nombre: 'tonos_via', texto: ESCRITOS },
    { nombre: 'posicion', texto: String(i) },
  ],
});

const resultado = (opciones: readonly OpcionDef[], justificacion: string, salida: string | null, excepcion: 'IndexError' | null) =>
  prediccion({
    pausaTras: 'L2',
    pregunta: '¿Qué ocurrirá al terminar el programa?',
    pistas: ['Mira qué guarda posicion.', 'Se cuenta desde 0; un número negativo, desde el final.', 'Cuenta los elementos de tonos_via.'],
    evidenciaVisible: 'En memoria aparecen la lista y el valor de posicion.',
    comprobacion: 'Ejecuta la línea 3 y mira si aparece tono_dado en memoria.',
    opciones,
    justificacion,
    esperado: { salida, excepcion, listas: 1 },
  });

const VERDE = 'Se muestra verde en la salida.';
const NARANJA = 'Se muestra naranja en la salida.';
const GRIS = 'Se muestra gris en la salida.';
const FALLO = 'Se detiene con IndexError.';

const retoDe = (i: number, esperado: string, opciones: readonly OpcionDef[]) =>
  reto({
    situacion: 'Una caja de fichas tiene dos letras.',
    codigo: ['fichas = ["a", "b"]', `print(fichas[${i}])`],
    pregunta: '¿Qué imprime este programa?',
    opciones,
    esperado,
  });

const segundo: Variante = {
  id: 'segundo-color',
  version: '01',
  etiqueta: 'Índice -2',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir un índice hasta el dato que señala.',
  ...comun(-2),
  prediccion: resultado(
    [
      [GRIS, 'El índice -2 cuenta dos desde el final: gris.', true],
      [NARANJA, 'naranja está en la posición 0.'],
      [VERDE, 'verde es la última: su índice negativo es -1.'],
      [FALLO, 'La posición -2 existe.'],
    ],
    'tonos_via[-2] es el penúltimo elemento: tono_dado recibe "gris".',
    'gris',
    null,
  ),
  cierre: {
    idea: 'Un índice negativo cuenta desde el final: -1 es el último color.',
    siguiente: { varianteId: 'fuera-del-estante', texto: 'Probar con el índice -999' },
  },
  transferencia: retoDe(0, 'a', [
    ['a', 'La posición 0 es la primera.', true],
    ['b', 'b está en la posición 1.'],
    ['ab', 'Se consulta un solo elemento.'],
  ]),
};

const fuera: Variante = {
  id: 'fuera-del-estante',
  version: '02',
  etiqueta: 'Índice -999',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué posiciones tiene una lista.',
  ...comun(-999),
  prediccion: resultado(
    [
      [VERDE, 'Los índices negativos cuentan desde el final, pero solo hasta -3.'],
      [NARANJA, 'Python no sigue contando desde el otro extremo.'],
      [FALLO, 'Con tres elementos no hay posición -999.', true],
      ['Se muestra None en la salida.', 'Pedir una posición ausente no da None.'],
    ],
    'La posición -999 no existe: la línea 3 lanza IndexError.',
    null,
    'IndexError',
  ),
  cierre: { idea: 'En una lista de tres elementos la posición -999 no existe.', siguiente: null },
  transferencia: retoDe(1, 'b', [
    ['a', 'a está en la posición 0.'],
    ['b', 'La posición 1 es la segunda.', true],
    ['ab', 'Se consulta un solo elemento.'],
  ]),
};

export const lectura: Capitulo = {
  id: 'estante-del-taller',
  titulo: 'Colores de un estante',
  tema: 'Fundamentos de Python',
  situacion: 'Un taller anota los colores de un estante y consulta uno por su posición.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'list', definicion: 'Nombre que Python da al tipo de una lista.' },
    { termino: 'None', definicion: 'Valor especial de Python que significa «no hay un valor». No es el número 0. Su tipo es NoneType.' },
    { termino: 'tonos_via', definicion: 'Nombre de la lista con los colores.', lineas: ['L1', 'L3'] },
    { termino: 'posicion', definicion: 'Nombre que guarda qué posición se consulta.', lineas: ['L2', 'L3'] },
    { termino: 'tono_dado', definicion: 'Nombre que la línea 3 da al dato consultado.', lineas: ['L3', 'L4'] },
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
  invitacion: '¿Qué color se obtiene al pedir una posición?',
  conceptos: ['lista', 'índice'],
  objetivo: 'Seguir un índice hasta el dato de una lista.',
  variantePredeterminada: 'segundo-color',
  variantes: [segundo, fuera],
  ampliacion: {
    regla: 'lista[i] consulta la posición i, contada desde 0.',
    errorFrecuente: 'Contar las posiciones desde 1.',
    ejemplo: 'Con dias = ["lun", "mar"], dias[0] es "lun".',
  },
  ayudaDocente: ['Señala la posición 0 en la lista y el dato que guarda.'],
};
