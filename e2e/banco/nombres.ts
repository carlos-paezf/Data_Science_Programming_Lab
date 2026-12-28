// Ejemplar de la forma `dos-nombres`. La predeterminada usa copy() y print(): la vista previa del índice debe salir.
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa = (op: 'copiar' | 'compartir'): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'sala_gris', elementos: [80, -9, 99] },
  { id: 'L2', op, destino: 'sala_otra', origen: 'sala_gris' },
  { id: 'L3', op: 'escribir-indice', lista: 'sala_otra', indice: 0, valor: -5 },
  { id: 'L4', op: 'imprimir', nombre: 'sala_gris' },
];

const comun = (op: 'copiar' | 'compartir') => ({
  consigna: `Se cambia sala_otra${op === 'copiar' ? ', una copia' : ''}. ¿Qué mostrará sala_gris?`,
  instrucciones: programa(op),
  anotaciones: {
    L1: 'Crea la lista sala_gris.',
    L2: op === 'copiar' ? 'Da el nombre sala_otra a una copia de sala_gris.' : 'Da el nombre sala_otra a lo que nombra sala_gris.',
    L3: 'Cambia la posición 0 desde sala_otra.',
    L4: 'Muestra sala_gris.',
  },
  datosPrevistos: [{ nombre: 'sala_gris', texto: '[80, -9, 99]' }],
});

const IGUAL = 'Se muestra [80, -9, 99].';
const CAMBIADA = 'Se muestra [-5, -9, 99].';
const SEGUNDA = 'Se muestra [80, -5, 99].';
const FALLO = 'Se detiene con IndexError.';

const resultado = (opciones: readonly OpcionDef[], justificacion: string, salida: string, listas: number) =>
  prediccion({
    pausaTras: 'L2',
    pregunta: '¿Qué mostrará la línea 4?',
    pistas: ['Mira a qué lista llega cada flecha.', 'La línea 3 escribe a través de sala_otra.', 'Sigue la flecha de sala_gris tras la línea 3.'],
    evidenciaVisible: 'El diagrama muestra a qué lista llegan sala_gris y sala_otra.',
    comprobacion: 'Ejecuta la línea 3 y mira qué lista cambia.',
    opciones,
    justificacion,
    esperado: { salida, excepcion: null, listas },
  });

const retoDe = (codigo: string, esperado: string, opciones: readonly OpcionDef[]) =>
  reto({
    situacion: 'Un salón anota las mesas de dos filas.',
    codigo: ['mesas = [3]', codigo, 'otras[0] = 5', 'print(mesas)'],
    pregunta: '¿Qué imprime este programa?',
    opciones,
    esperado,
  });

const conCopia: Variante = {
  id: 'con-copia',
  version: '01',
  etiqueta: 'Copia con copy()',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir un cambio hecho sobre una copia.',
  ...comun('copiar'),
  prediccion: resultado(
    [
      [IGUAL, 'La escritura llega a la copia y sala_gris no cambia.', true],
      [CAMBIADA, 'copy() crea otra lista: el cambio no llega a sala_gris.'],
      [SEGUNDA, 'El índice 0 señala el primer valor.'],
      [FALLO, 'La posición 0 existe.'],
    ],
    'copy() crea otra lista, así que sala_gris sigue igual.',
    '[80, -9, 99]',
    2,
  ),
  cierre: { idea: 'Con copy() hay otra lista: sala_gris sigue empezando por 80.', siguiente: { varianteId: 'sin-copia', texto: 'Probar sin copy()' } },
  transferencia: retoDe('otras = mesas.copy()', '[3]', [
    ['[3]', 'La copia es otra lista.', true],
    ['[5]', 'Eso ocurre sin copy().'],
    ['[3, 5]', 'Escribir por índice no agrega elementos.'],
  ]),
};

const sinCopia: Variante = {
  id: 'sin-copia',
  version: '02',
  etiqueta: 'Asignación directa',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar que dos nombres pueden llegar a la misma lista.',
  ...comun('compartir'),
  prediccion: resultado(
    [
      [IGUAL, 'sala_otra y sala_gris nombran la misma lista: el cambio se ve desde ambos.'],
      [CAMBIADA, 'Hay un solo objeto y la línea 3 cambia su primera posición.', true],
      [SEGUNDA, 'El índice 0 señala el primer valor.'],
      [FALLO, 'La posición 0 existe.'],
    ],
    'La línea 2 no copia: la escritura se ve también desde sala_gris.',
    '[-5, -9, 99]',
    1,
  ),
  cierre: { idea: 'Sin copy(), los dos nombres llegan a una lista y sala_gris empieza por -5.', siguiente: null },
  transferencia: retoDe('otras = mesas', '[5]', [
    ['[3]', 'No se copió la lista.'],
    ['[5]', 'Los dos nombres llegan a la misma lista.', true],
    ['[3, 5]', 'Escribir por índice no agrega elementos.'],
  ]),
};

export const nombres: Capitulo = {
  id: 'reserva-de-sillas',
  titulo: 'Sillas de una reserva',
  tema: 'Fundamentos de Python',
  situacion: 'Una sala anota sus sillas en una lista y prueba un cambio con otro nombre.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'list', definicion: 'Nombre que Python da al tipo de una lista.' },
    { termino: 'sala_gris', definicion: 'Nombre de la lista de la sala.', lineas: ['L1', 'L2', 'L4'] },
    { termino: 'sala_otra', definicion: 'Segundo nombre, usado para probar el cambio.', lineas: ['L2', 'L3'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué lista apunta.', lineas: ['L1'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos entre corchetes [ ].', lineas: ['L1'] },
    { termino: 'índice', definicion: 'Número que señala una posición. La primera es la 0. Va entre corchetes [ ].', lineas: ['L3'] },
    { termino: 'copy()', definicion: 'Crea otra lista con los mismos elementos.', enCodigo: 'copy()', lineas: ['L2'] },
    { termino: 'int', definicion: 'Tipo de un número entero. Se escribe con dígitos, las cifras del 0 al 9.', lineas: ['L3'] },
    { termino: 'IndexError', definicion: 'Excepción que aparece cuando se usa un índice que la lista no tiene.', lineas: ['L3'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.', lineas: ['L3'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'copia superficial', definicion: 'copy() crea otra lista, otro contenedor de elementos. Es superficial: los objetos anidados, como listas dentro de la lista, no se duplican.' },
    { termino: 'longitud', definicion: 'Cantidad de elementos de una lista.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L4'] },
  ],
  invitacion: '¿Cambia la lista original al probar con otro nombre?',
  conceptos: ['nombres y listas', 'copy()'],
  objetivo: 'Seguir un cambio hecho desde un segundo nombre.',
  variantePredeterminada: 'con-copia',
  variantes: [conCopia, sinCopia],
  ampliacion: {
    regla: 'Asignar un nombre no copia la lista; copy() sí.',
    errorFrecuente: 'Creer que cada nombre guarda su propia lista.',
    ejemplo: 'dias.copy() crea otra lista.',
  },
  ayudaDocente: ['Pide seguir las flechas antes de ejecutar la línea 3.'],
};
