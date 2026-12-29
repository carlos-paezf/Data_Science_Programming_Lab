import type { Instruccion } from '../domain/tipos';
import { type OpcionDef, prediccion, reto } from './redaccion';
import type { Capitulo, Expresion, Variante } from './tipos';

const programa = (clave: string, indice: number): Instruccion[] => [
  {
    id: 'L1',
    op: 'asignar-diccionario',
    nombre: 'sedes',
    entradas: [
      { clave: 'N', valores: [4, 7] },
      { clave: 'S', valores: [2, 9] },
    ],
  },
  { id: 'L2', op: 'leer-clave', destino: 'punto', diccionario: 'sedes', clave },
  { id: 'L3', op: 'leer-posicion', destino: 'valor', tupla: 'punto', indice },
  { id: 'L4', op: 'imprimir', nombre: 'valor' },
];

const comun = (clave: string, indice: number) => ({
  consigna: `El programa busca la sede "${clave}" y después pide la posición ${indice} de su par. ¿Qué dato llegará a valor o dónde se detendrá el programa?`,
  instrucciones: programa(clave, indice),
  anotaciones: {
    L1: 'Crea sedes: cada letra lleva a un par de números.',
    L2: `Busca en sedes la clave "${clave}" y da el nombre punto a lo que encuentre.`,
    L3: `Pide la posición ${indice} de punto y da el nombre valor a ese dato.`,
    L4: 'Muestra valor en la salida.',
  },
  datosPrevistos: [{ nombre: 'sedes', texto: '{"N": (4, 7), "S": (2, 9)}' }],
});

const base = {
  pausaTras: 'L1',
  pregunta: '¿Qué dato llegará a valor, o en qué línea se detendrá el programa?',
  pistas: [
    'Separa las dos consultas: primero la de la línea 2 y después la de la línea 3.',
    'La línea 2 pide una clave. Búscala entre las claves de sedes.',
    'En cada par, el conteo de posiciones empieza en 0. Mira qué número pide la línea 3.',
  ],
  evidenciaVisible:
    'En memoria, sedes muestra cada clave con su par de números. Las líneas 2 y 3 muestran qué clave y qué posición se piden.',
  comprobacion:
    'Ejecuta la línea 2 y después la línea 3, y mira qué se señala en sedes y qué nombres aparecen en memoria.',
} as const;

// Las opciones tienen las mismas formas en todas las variantes.
const numero = (n: number) => `valor recibe ${n} y la salida lo muestra`;
const KEY = 'Se detiene en la segunda línea con KeyError';
const INDEX = 'Se detiene en la tercera línea con IndexError';

const resultado = (
  defs: readonly OpcionDef[],
  justificacion: string,
  salida: string | null,
  excepcion: 'KeyError' | 'IndexError' | null = null,
  comprobacion: string = base.comprobacion,
) => prediccion({ ...base, comprobacion, opciones: defs, justificacion, esperado: { salida, excepcion, listas: 0 } });

const INTRO = 'Las líneas 2 y 3 se pueden escribir juntas, en una sola. Se lee de izquierda a derecha.';
const SEDES = { codigo: 'sedes', selecciona: 'El diccionario completo, con las claves "N" y "S".' };
const expresion = (clave: string, deClave: string, indice: number, deIndice: string): Expresion => ({
  intro: INTRO,
  tramos: [SEDES, { codigo: `["${clave}"]`, selecciona: deClave }, { codigo: `[${indice}]`, selecciona: deIndice }],
});
const CLAVE_S = 'La clave "S" selecciona la tupla (2, 9).';
const CLAVE_N = 'La clave "N" selecciona la tupla (4, 7).';

const SENSORES = 'sensores = {"A": (4, 7), "B": (8, 1)}';
const SITUACION_SENSORES = 'Cada sensor guarda un par de lecturas, en el orden en que se tomaron.';

const surVertical: Variante = {
  id: 'sur-vertical',
  version: '01',
  etiqueta: 'Sede "S", posición 1',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir una consulta por clave y después una consulta por índice.',
  ...comun('S', 1),
  prediccion: resultado(
    [
      [numero(2), 'Esta opción supone que el índice 1 señala el primer número del par. El primero está en el índice 0.'],
      [KEY, 'Esta opción supone que sedes no tiene la clave "S". Sí la tiene: está escrita en la línea 1.'],
      [numero(9), 'La clave "S" selecciona (2, 9) y el índice 1 selecciona su segundo número, 9.', true],
      [INDEX, 'Esta opción supone que el par no llega a tener una posición 1. Sus posiciones son 0 y 1, así que la 1 existe.'],
    ],
    'Primero la clave "S" selecciona la tupla (2, 9). Después el índice 1 selecciona 9, la posición vertical.',
    '9',
  ),
  demostracion: { tras: 'L3', texto: 'En este plano, ese número es la posición vertical de la sede.' },
  cierre: {
    idea: 'En un diccionario, la clave dice qué entrada buscar; en una tupla, el índice dice qué posición leer.',
    siguiente: { varianteId: 'sede-ausente', texto: 'Probar con la sede "E"' },
  },
  transferencia: reto({
    situacion: SITUACION_SENSORES,
    codigo: [SENSORES, 'lecturas = sensores["A"]', 'print(lecturas[0])'],
    pregunta: 'El programa pide la primera lectura del sensor "A". ¿Qué imprime?',
    opciones: [
      ['7', 'Esta opción supone que la primera posición tiene índice 1. El índice 0 es el primero.'],
      ['8', 'Esta opción supone que se consulta el sensor "B". La clave escrita es "A".'],
      ['4', 'La clave "A" selecciona (4, 7) y el índice 0 selecciona su primer número.', true],
      ['(4, 7)', 'Esta opción supone que se imprime el par completo. [0] toma solo uno de sus números.'],
    ],
    esperado: '4',
  }),
  expresion: expresion('S', CLAVE_S, 1, 'El índice 1 selecciona el segundo número de esa tupla: 9, la posición vertical.'),
};

const norteVertical: Variante = {
  id: 'norte-vertical',
  version: '02',
  etiqueta: 'Sede "N", posición 1',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Relacionar otra clave con la entrada que selecciona.',
  ...comun('N', 1),
  prediccion: resultado(
    [
      [numero(7), 'La clave "N" selecciona (4, 7) y el índice 1 selecciona su segundo número, 7.', true],
      [INDEX, 'Esta opción supone que el par no tiene posición 1. Tiene dos posiciones: la 0 y la 1.'],
      [KEY, 'Esta opción supone que sedes no tiene la clave "N". Sí la tiene: está escrita en la línea 1.'],
      [numero(4), 'Esta opción supone que el índice 1 señala el primer número del par. El primero está en el índice 0.'],
    ],
    'La clave "N" selecciona la tupla (4, 7) y el índice 1 selecciona 7, la posición vertical.',
    '7',
  ),
  demostracion: { tras: 'L3', texto: 'En este plano, ese número es la posición vertical de la sede.' },
  cierre: {
    idea: 'Al cambiar la clave cambia la entrada; el mismo índice señala la misma posición dentro del nuevo par.',
    siguiente: { varianteId: 'posicion-ausente', texto: 'Probar con la posición 2' },
  },
  transferencia: reto({
    situacion: SITUACION_SENSORES,
    codigo: [SENSORES, 'lecturas = sensores["B"]', 'print(lecturas[1])'],
    pregunta: 'El programa pide la segunda lectura del sensor "B". ¿Qué imprime?',
    opciones: [
      ['8', 'Esta opción supone que el índice 1 señala la primera lectura. Señala la segunda.'],
      ['7', 'Esta opción supone que se consulta el sensor "A". La clave escrita es "B".'],
      ['(8, 1)', 'Esta opción supone que se imprime el par completo. [1] toma solo uno de sus números.'],
      ['1', 'La clave "B" selecciona (8, 1) y el índice 1 selecciona su segundo número.', true],
    ],
    esperado: '1',
  }),
  expresion: expresion('N', CLAVE_N, 1, 'El índice 1 selecciona el segundo número de esa tupla: 7, la posición vertical.'),
};

const surHorizontal: Variante = {
  id: 'sur-horizontal',
  version: '03',
  etiqueta: 'Sede "S", posición 0',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Relacionar el índice con el orden de los números del par.',
  ...comun('S', 0),
  prediccion: resultado(
    [
      [numero(9), 'Esta opción supone que el índice 0 señala la posición vertical. Señala el primer número, la horizontal.'],
      [INDEX, 'Esta opción supone que las posiciones empiezan en 1. Empiezan en 0, así que la posición 0 existe.'],
      [KEY, 'Esta opción supone que sedes no tiene la clave "S". Sí la tiene: está escrita en la línea 1.'],
      [numero(2), 'La clave "S" selecciona (2, 9) y el índice 0 selecciona su primer número, 2.', true],
    ],
    'La clave "S" selecciona la tupla (2, 9) y el índice 0 selecciona 2, la posición horizontal.',
    '2',
  ),
  demostracion: { tras: 'L3', texto: 'En este plano, ese número es la posición horizontal de la sede.' },
  cierre: {
    idea: 'El orden de una tupla tiene significado: aquí el índice 0 es la posición horizontal y el 1 la vertical.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: SITUACION_SENSORES,
    codigo: [SENSORES, 'print(sensores["B"][___])'],
    pregunta: '¿Qué índice hay que escribir para imprimir 8?',
    opciones: [
      ['1', 'Esta opción supone que la primera posición tiene índice 1. Con 1 se lee la segunda.'],
      ['0', 'El 8 es el primer número del par de "B", así que su índice es 0.', true],
      ['8', 'Esta opción supone que entre corchetes va el dato buscado. Va su posición.'],
    ],
    esperado: '8',
  }),
  expresion: expresion('S', CLAVE_S, 0, 'El índice 0 selecciona el primer número de esa tupla: 2, la posición horizontal.'),
};

const sedeAusente: Variante = {
  id: 'sede-ausente',
  version: '04',
  etiqueta: 'Sede "E", posición 1',
  etiquetaNeutra: 'Versión 4',
  proposito: 'Comprobar qué claves tiene el diccionario antes de consultar.',
  ...comun('E', 1),
  prediccion: resultado(
    [
      [numero(9), 'Esta opción supone que, si la clave no está, Python usa la última entrada. No elige otra clave.'],
      [KEY, 'sedes solo tiene las claves "N" y "S". La línea 2 pide "E" y el programa se detiene allí.', true],
      [INDEX, 'Esta opción supone que la línea 2 funciona y que el fallo llega en la 3. La línea 2 busca "E" como clave, y sedes no la tiene: el programa se detiene antes.'],
      [numero(7), 'Esta opción supone que, si la clave no está, Python usa la primera entrada. No elige otra clave.'],
    ],
    'sedes no tiene la clave "E". La línea 2 se detiene: punto y valor no se crean y no se imprime nada.',
    null,
    'KeyError',
    'Ejecuta la línea 2 y mira qué clave se busca en sedes y si aparece punto en memoria.',
  ),
  cierre: {
    idea: 'Un diccionario solo responde por las claves que tiene. Antes de consultar, mira cuáles están escritas.',
    siguiente: { varianteId: 'norte-vertical', texto: 'Probar con la sede "N"' },
  },
  transferencia: reto({
    situacion: SITUACION_SENSORES,
    codigo: [SENSORES, 'print(sensores[___][0])'],
    pregunta: '¿Qué hay que escribir en el hueco para imprimir 4?',
    opciones: [
      ['"C"', 'Esta opción supone que "C" lleva a una entrada. sensores no tiene esa clave.'],
      ['0', 'Esta opción supone que un diccionario se consulta por posición. Aquí se consulta por clave.'],
      ['"A"', 'La clave "A" selecciona (4, 7), y su posición 0 es 4.', true],
    ],
    esperado: '4',
  }),
  expresion: expresion(
    'E',
    'No selecciona nada: sedes no tiene la clave "E". Aquí el programa se detiene con KeyError.',
    1,
    'No llega a seleccionar nada, porque no se obtuvo ninguna tupla.',
  ),
};

const posicionAusente: Variante = {
  id: 'posicion-ausente',
  version: '05',
  etiqueta: 'Sede "S", posición 2',
  etiquetaNeutra: 'Versión 5',
  proposito: 'Comprobar qué posiciones tiene el par antes de consultar.',
  ...comun('S', 2),
  prediccion: resultado(
    [
      [KEY, 'Esta opción supone que el problema está en la clave. "S" existe; lo que falta es la posición 2.'],
      [numero(9), 'Esta opción supone que el índice 2 señala el segundo número. El segundo tiene índice 1.'],
      [INDEX, 'El par (2, 9) tiene las posiciones 0 y 1. No hay posición 2 y la línea 3 se detiene.', true],
      [numero(2), 'Esta opción supone que al pasarse del final Python vuelve al comienzo. No lo hace.'],
    ],
    'La línea 2 crea punto. La línea 3 pide una posición que la tupla no tiene: valor no se crea y no se imprime nada.',
    null,
    'IndexError',
  ),
  cierre: {
    idea: 'Antes de pedir una posición, mira cuántas tiene el par: pedir una que no tiene detiene el programa.',
    siguiente: { varianteId: 'sur-horizontal', texto: 'Probar con la posición 0' },
  },
  transferencia: reto({
    situacion: SITUACION_SENSORES,
    codigo: [SENSORES, 'print(sensores["A"][___])'],
    pregunta: '¿Qué índice hay que escribir para imprimir la segunda lectura, 7?',
    opciones: [
      ['1', 'La segunda posición tiene índice 1.', true],
      ['2', 'Esta opción supone que la segunda posición tiene índice 2. El par solo tiene las posiciones 0 y 1.'],
      ['7', 'Esta opción supone que entre corchetes va el dato buscado. Va su posición.'],
    ],
    esperado: '7',
  }),
  expresion: expresion('S', CLAVE_S, 2, 'No selecciona nada: la tupla (2, 9) solo tiene las posiciones 0 y 1. Aquí aparece IndexError.'),
};

export const coordenadas: Capitulo = {
  id: 'coordenadas',
  titulo: 'Sedes en un plano',
  tema: 'Estructuras, decisiones y funciones',
  situacion:
    'Una universidad conserva las coordenadas de dos sedes en un plano de la ciudad. Cada par guarda primero la posición horizontal y luego la vertical.',
  terminos: [
    { termino: 'sedes', definicion: 'Nombre del conjunto de datos que relaciona cada sede con sus coordenadas.', lineas: ['L1', 'L2'] },
    { termino: 'punto', definicion: 'Nombre que la línea 2 quiere dar al par de la sede consultada.', lineas: ['L2', 'L3'] },
    { termino: 'valor', definicion: 'Nombre que la línea 3 quiere dar a uno de los números del par.', lineas: ['L3', 'L4'] },
    {
      termino: 'diccionario',
      definicion: 'Grupo de datos en el que cada uno se busca por un rótulo, no por su posición. Se escribe entre llaves { }. Cada rótulo con su dato es una entrada: se escribe la clave, dos puntos (:) y el dato.',
      lineas: ['L1', 'L2'],
    },
    {
      termino: 'clave',
      definicion: 'El rótulo con el que se busca un dato en un diccionario, como "N". Va entre corchetes [ ] después del nombre. Las comillas simples y las dobles escriben el mismo texto.',
      lineas: ['L1', 'L2'],
    },
    {
      termino: 'tupla',
      definicion: 'Grupo que guarda valores en orden, entre paréntesis ( ). Aquí guarda dos, y no se pueden reemplazar.',
      lineas: ['L1', 'L3'],
    },
    {
      termino: 'índice',
      definicion: 'Número que señala una posición, es decir, un lugar en el orden de una tupla. La primera es la 0. Va entre corchetes [ ].',
      lineas: ['L3'],
    },
    { termino: '=', definicion: 'Da a lo que está a la derecha el nombre que está a la izquierda.', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.', lineas: ['L2', 'L3'] },
    {
      termino: 'KeyError',
      definicion: 'Excepción que aparece cuando se pide una clave que el diccionario no tiene.',
      lineas: ['L3'],
    },
    {
      termino: 'IndexError',
      definicion: 'Excepción que aparece cuando se pide una posición que no existe.',
      lineas: ['L3'],
    },
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L4'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Se dice que el nombre «apunta» a su dato: en memoria lo verás con una flecha o con su valor.', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'longitud', definicion: 'Cantidad de valores que guarda un grupo. Un par tiene longitud 2.', lineas: ['L3'] },
    { termino: 'int', definicion: 'Número entero, sin decimales, escrito con dígitos (las cifras del 0 al 9). Junto a un valor en memoria, int es su tipo: la clase de dato que es.', lineas: ['L3', 'L4'] },
  ],
  invitacion: '¿Qué selecciona una clave y qué selecciona un índice?',
  conceptos: ['Diccionario y clave', 'Tupla e índice'],
  objetivo: 'Seguir una consulta por clave y otra por índice, y predecir el resultado de cada una.',
  variantePredeterminada: 'sur-vertical',
  variantes: [surVertical, sedeAusente, norteVertical, posicionAusente, surHorizontal],
  ampliacion: {
    regla: 'Un diccionario se consulta por clave; una tupla, por índice. Cada consulta actúa sobre el resultado de la anterior.',
    errorFrecuente: 'Tratar la clave como una posición, o creer que la primera posición de un par es la 1.',
    ejemplo: 'Si edades = {"Ana": (19, 20)}, entonces edades["Ana"][0] es 19. La tupla no admite reemplazar ese 19.',
  },
  ayudaDocente: [
    'Señala las claves de sedes antes de ejecutar la línea 2.',
    'Explica qué significa cada número del par y en qué posición está.',
    'Lee las líneas 2 y 3 en voz alta, separando qué se busca en cada una.',
    'Compara dos versiones que cambien solo la clave y después dos que cambien solo el índice.',
  ],
};
