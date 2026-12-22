import { congelar } from '../domain/congelar';
import type { Instruccion, SentenciaId } from '../domain/tipos';
import { literal } from './codigo';
import type { Capitulo, Opcion, Prediccion, Variante } from './tipos';

// Los resultados de la ejecución no se escriben aquí: los calcula el motor desde `instrucciones`.
// `prediccion` sí declara respuesta y `esperado`; las pruebas los contrastan con la traza.

type OpcionDef = readonly [texto: string, explicacion: string, correcta?: true];

// El id depende solo del orden, nunca de si la opción es correcta.
const opciones = (defs: readonly OpcionDef[]): Opcion[] =>
  defs.map(([texto, explicacion, correcta], n) => ({
    id: `o${n + 1}`,
    texto,
    explicacion,
    correcta: correcta === true,
  }));

function prediccion(p: Omit<Prediccion, 'opciones' | 'respuesta'> & { opciones: readonly OpcionDef[] }): Prediccion {
  const lista = opciones(p.opciones);
  return { ...p, opciones: lista, respuesta: lista.find((o) => o.correcta)!.texto };
}

function anotacion(i: Instruccion): string {
  switch (i.op) {
    case 'asignar-literal':
      return `Da un valor a ${i.nombre}.`;
    case 'asignar-lista':
      return `Crea una lista y la nombra ${i.nombre}.`;
    case 'repetir':
      return `Opera ${i.origen} por ${i.veces}.`;
    case 'convertir-multiplicar':
      return `Aplica int() a ${i.origen} y multiplica.`;
    case 'leer-indice':
      return `Lee ${i.lista} en el índice ${i.indice}.`;
    case 'compartir':
      return `Asigna ${i.origen} a ${i.destino}.`;
    case 'copiar':
      return `Pide una copia superficial de ${i.origen}.`;
    case 'escribir-indice':
      return `Escribe en el índice ${i.indice} de ${i.lista}.`;
    case 'imprimir':
      return `Muestra ${i.nombre}.`;
  }
}

function variante(
  v: Pick<Variante, 'id' | 'etiqueta' | 'proposito' | 'instrucciones' | 'prediccion'>,
  numero: number,
): Variante {
  const anotaciones: Partial<Record<SentenciaId, string>> = {};
  const datosPrevistos: { nombre: string; texto: string }[] = [];
  for (const i of v.instrucciones) {
    anotaciones[i.id] = anotacion(i);
    if (i.op === 'asignar-literal') datosPrevistos.push({ nombre: i.nombre, texto: literal(i.valor) });
    if (i.op === 'asignar-lista')
      datosPrevistos.push({ nombre: i.nombre, texto: `[${i.elementos.map(literal).join(', ')}]` });
  }
  return { ...v, etiquetaNeutra: `Versión ${numero}`, anotaciones, datosPrevistos };
}

// ---------- tipos ----------

const programaTipos = (unidades: string, convertir: boolean): Instruccion[] => [
  { id: 'L1', op: 'asignar-literal', nombre: 'unidades', valor: unidades },
  convertir
    ? { id: 'L2', op: 'convertir-multiplicar', destino: 'resultado', origen: 'unidades', factor: 3 }
    : { id: 'L2', op: 'repetir', destino: 'resultado', origen: 'unidades', veces: 3 },
  { id: 'L3', op: 'imprimir', nombre: 'resultado' },
];

const baseTipos = {
  pausaTras: 'L1',
  pregunta: '¿Qué tipo y qué valor producirá L2?',
  pistas: [
    'Mira cómo está escrito el valor de unidades en L1.',
    'Distingue entre repetir un símbolo y calcular un total de unidades.',
    'Lee L2 de dentro hacia fuera.',
  ],
  evidenciaVisible: 'En memoria, unidades aparece con su valor y su tipo. L2 muestra la operación exacta.',
} as const;

const variantesTipos: Variante[] = [
  variante(
    {
      id: 'texto',
      etiqueta: 'Texto por número',
      proposito: 'Observar qué hace el operador * cuando el dato es texto.',
      instrucciones: programaTipos('7', false),
      prediccion: prediccion({
        ...baseTipos,
        opciones: [
          ['int 21', 'Python no convierte el texto en número por su cuenta.'],
          ['str "777"', 'El texto se repite tres veces y sigue siendo texto.', true],
          ['str "21"', 'No hay cálculo: el operador repite el texto.'],
          ['Se detiene con ValueError', 'Multiplicar un texto por un entero es una operación válida.'],
        ],
        justificacion: 'unidades es texto. Texto por entero repite el texto. Una cadena de dígitos no se convierte sola.',
        esperado: { salida: '777', excepcion: null, listas: 0 },
      }),
    },
    1,
  ),
  variante(
    {
      id: 'entero',
      etiqueta: 'Convertir con int()',
      proposito: 'Calcular un total convirtiendo el texto antes de multiplicar.',
      instrucciones: programaTipos('7', true),
      prediccion: prediccion({
        ...baseTipos,
        opciones: [
          ['int 21', 'int() convierte primero y después se multiplica.', true],
          ['str "777"', 'Eso ocurriría sin int(): se repetiría el texto.'],
          ['str "21"', 'El producto de dos enteros es un entero, no un texto.'],
          ['Se detiene con ValueError', 'El texto solo tiene un dígito y int() puede convertirlo.'],
        ],
        justificacion: 'int(unidades) produce un entero. Entero por entero calcula el producto.',
        esperado: { salida: '21', excepcion: null, listas: 0 },
      }),
    },
    2,
  ),
  variante(
    {
      id: 'invalido',
      etiqueta: 'Texto no convertible',
      proposito: 'Reconocer qué pasa cuando el texto no representa un entero.',
      instrucciones: programaTipos('7x', true),
      prediccion: prediccion({
        ...baseTipos,
        opciones: [
          ['str "7x7x7x"', 'int() se evalúa antes del producto; no se llega a repetir el texto.'],
          ['int 21', 'int() no descarta los caracteres sobrantes.'],
          ['Se detiene con ValueError', 'int() no puede convertir ese texto completo. resultado no se crea.', true],
          ['int 7', 'No hay conversión parcial ni se omite el producto.'],
        ],
        justificacion: 'La x impide convertir el texto a entero. La sentencia falla y el programa se detiene.',
        esperado: { salida: null, excepcion: 'ValueError', listas: 0 },
      }),
    },
    3,
  ),
];

// ---------- indices ----------

const programaIndices = (paradas: readonly string[], i: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'paradas', elementos: paradas },
  { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: i },
  { id: 'L3', op: 'leer-indice', destino: 'destino', lista: 'paradas', indice: 'i' },
  { id: 'L4', op: 'imprimir', nombre: 'destino' },
];

const PARADAS = ['Tunja', 'Paipa', 'Duitama'];

const baseIndices = {
  pausaTras: 'L2',
  pregunta: '¿Qué celda seleccionará L3? Si no existe, explica por qué.',
  pistas: [
    'Cuenta cuántos elementos tiene paradas.',
    'Los índices positivos empiezan en 0.',
    'Comprueba si i cumple -n <= i < n, donde n es la longitud.',
  ],
  evidenciaVisible: 'El diagrama muestra la lista con los índices de cada celda y el valor de i.',
} as const;

const variantesIndices: Variante[] = [
  variante(
    {
      id: 'ultimo',
      etiqueta: 'Índice -1',
      proposito: 'Leer desde el final de la lista.',
      instrucciones: programaIndices(PARADAS, -1),
      prediccion: prediccion({
        ...baseIndices,
        opciones: [
          ['La celda de "Tunja"', 'Tunja está en el índice 0, no en -1.'],
          ['La celda de "Paipa"', '-1 es el último elemento, no el penúltimo.'],
          ['La celda de "Duitama"', 'Con i negativo y válido la posición es n + i = 3 - 1 = 2.', true],
          ['Ninguna: IndexError', 'Un índice negativo es válido si i >= -n.'],
        ],
        justificacion: '-1 cumple -3 <= i < 3. La posición es 3 + (-1) = 2.',
        esperado: { salida: 'Duitama', excepcion: null, listas: 1 },
      }),
    },
    1,
  ),
  variante(
    {
      id: 'primero',
      etiqueta: 'Índice 0',
      proposito: 'Leer el primer elemento.',
      instrucciones: programaIndices(PARADAS, 0),
      prediccion: prediccion({
        ...baseIndices,
        opciones: [
          ['La celda de "Tunja"', 'El índice 0 es el primer elemento.', true],
          ['La celda de "Paipa"', 'Los índices empiezan en 0, no en 1.'],
          ['La celda de "Duitama"', '0 no cuenta desde el final; para eso se usa -1.'],
          ['Ninguna: IndexError', '0 es válido en toda lista con al menos un elemento.'],
        ],
        justificacion: '0 cumple -3 <= i < 3 y señala la primera celda.',
        esperado: { salida: 'Tunja', excepcion: null, listas: 1 },
      }),
    },
    2,
  ),
  variante(
    {
      id: 'fuera',
      etiqueta: 'Índice 3',
      proposito: 'Reconocer el fallo de índice: la longitud no es el último índice.',
      instrucciones: programaIndices(PARADAS, 3),
      prediccion: prediccion({
        ...baseIndices,
        opciones: [
          ['La celda de "Duitama"', 'Hay 3 elementos, pero el último índice es 2.'],
          ['La celda de "Tunja"', 'Python no vuelve a empezar al pasarse del final.'],
          ['Ninguna: IndexError', '3 no cumple i < 3. No hay celda con ese índice.', true],
          ['Una celda vacía nueva', 'Leer nunca amplía la lista.'],
        ],
        justificacion: 'La longitud es 3 y los índices válidos van de -3 a 2.',
        esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
      }),
    },
    3,
  ),
  variante(
    {
      id: 'vacia',
      etiqueta: 'Lista vacía',
      proposito: 'Reconocer el fallo de índice en una lista sin elementos.',
      instrucciones: programaIndices([], -1),
      prediccion: prediccion({
        ...baseIndices,
        opciones: [
          ['Ninguna: IndexError', 'Con longitud 0 ningún índice es válido, tampoco -1.', true],
          ['Una cadena vacía', 'Python no inventa un valor cuando no hay celda.'],
          ['La propia lista', 'Un índice pide un elemento, no la lista completa.'],
          ['El valor de i', 'i solo indica la posición; no es el elemento leído.'],
        ],
        justificacion: 'Con n = 0 la condición -n <= i < n no se cumple para ningún entero.',
        esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
      }),
    },
    4,
  ),
];

// ---------- referencias ----------

const programaReferencias = (copiar: boolean, indice: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'cupos', elementos: [2, 1, 3] },
  { id: 'L2', op: copiar ? 'copiar' : 'compartir', destino: 'prueba', origen: 'cupos' },
  { id: 'L3', op: 'escribir-indice', lista: 'prueba', indice, valor: 0 },
  { id: 'L4', op: 'imprimir', nombre: 'cupos' },
];

const baseReferencias = {
  pausaTras: 'L2',
  pregunta: '¿Qué hará L4? Justifica cuántas listas hay.',
  pistas: [
    'Sigue la flecha de cada nombre.',
    'Comprueba a qué lista llega la flecha de prueba antes de L3.',
    'Comprueba que el índice de L3 exista en esa lista.',
  ],
  evidenciaVisible: 'El diagrama muestra la flecha de cada nombre hasta su lista.',
} as const;

const variantesReferencias: Variante[] = [
  variante(
    {
      id: 'alias',
      etiqueta: 'Dos nombres, una lista',
      proposito: 'Compartir a propósito: corregir la lista oficial de cupos usando otro nombre.',
      instrucciones: programaReferencias(false, 1),
      prediccion: prediccion({
        ...baseReferencias,
        opciones: [
          ['Imprime [2, 1, 3]; hay dos listas', 'prueba = cupos no copia la lista.'],
          ['Imprime [2, 1, 3]; hay una lista', 'Si hay una sola lista, el cambio hecho con prueba la modifica.'],
          ['No llega a ejecutarse: L3 falla', 'El índice 1 existe en una lista de tres elementos.'],
          ['Imprime [2, 0, 3]; hay una lista', 'Los dos nombres apuntan a la misma lista, que L3 modifica.', true],
        ],
        justificacion: 'La asignación añade un nombre para la lista A. L3 cambia A y L4 la imprime.',
        esperado: { salida: '[2, 0, 3]', excepcion: null, listas: 1 },
      }),
    },
    1,
  ),
  variante(
    {
      id: 'copia',
      etiqueta: 'Copia con copy()',
      proposito: 'Aislar una prueba para no tocar los cupos originales.',
      instrucciones: programaReferencias(true, 1),
      prediccion: prediccion({
        ...baseReferencias,
        opciones: [
          ['Imprime [2, 0, 3]; hay una lista', 'copy() crea una lista nueva.'],
          ['Imprime [2, 1, 3]; hay dos listas', 'L3 cambia la copia B. cupos sigue en A.', true],
          ['Imprime [2, 0, 3]; hay dos listas', 'Las dos listas son independientes en este primer nivel.'],
          ['No llega a ejecutarse: L3 falla', 'La copia tiene tres elementos y el índice 1 existe.'],
        ],
        justificacion: 'copy() es superficial: crea otro contenedor, sin copiar objetos anidados. L3 cambia solo B.',
        esperado: { salida: '[2, 1, 3]', excepcion: null, listas: 2 },
      }),
    },
    2,
  ),
  variante(
    {
      id: 'alias-fuera',
      etiqueta: 'Una lista, índice 3',
      proposito: 'Reconocer el fallo de índice al escribir en una lista compartida.',
      instrucciones: programaReferencias(false, 3),
      prediccion: prediccion({
        ...baseReferencias,
        opciones: [
          ['Imprime [2, 1, 3, 0]; hay una lista', 'Asignar por índice no añade elementos.'],
          ['No llega a ejecutarse: L3 falla; hay una lista', 'El índice 3 no existe. L3 lanza IndexError.', true],
          ['Imprime [2, 1, 3]; hay una lista', 'La excepción detiene el programa antes de L4.'],
          ['No llega a ejecutarse: L3 falla; hay dos listas', 'El error es correcto, pero prueba = cupos no crea otra lista.'],
        ],
        justificacion: 'La longitud es 3 y el último índice es 2. L3 falla sin cambiar nada y L4 no se ejecuta.',
        esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
      }),
    },
    3,
  ),
  variante(
    {
      id: 'copia-fuera',
      etiqueta: 'Copia, índice 3',
      proposito: 'Reconocer el fallo de índice al escribir en una copia.',
      instrucciones: programaReferencias(true, 3),
      prediccion: prediccion({
        ...baseReferencias,
        opciones: [
          ['No llega a ejecutarse: L3 falla; hay dos listas', 'La copia tiene la misma longitud. L3 lanza IndexError.', true],
          ['Imprime [2, 1, 3]; hay dos listas', 'La excepción detiene el programa antes de L4.'],
          ['Imprime [2, 1, 3, 0]; hay una lista', 'Asignar por índice no añade elementos y copy() crea otra lista.'],
          ['Imprime [2, 1, 0]; hay dos listas', 'El índice 3 no es la última celda; la última es 2.'],
        ],
        justificacion: 'Hay dos listas desde L2. El índice 3 no existe en la copia y L4 no se ejecuta.',
        esperado: { salida: null, excepcion: 'IndexError', listas: 2 },
      }),
    },
    4,
  ),
];

export const capitulos: readonly Capitulo[] = congelar<Capitulo[]>([
  {
    id: 'tipos',
    titulo: 'Tipos de datos',
    pregunta: '¿Por qué siete por tres puede mostrar 777?',
    conceptos: ['Tipo de un valor', 'Conversión explícita'],
    objetivo: 'Predecir el tipo y el valor de una operación a partir del tipo de sus operandos.',
    variantePredeterminada: 'texto',
    variantes: variantesTipos,
    ampliacion: {
      regla: 'El tipo decide qué hace *. Con texto y entero repite; con dos enteros multiplica.',
      errorFrecuente: 'Creer que una cadena de dígitos se convierte sola en número.',
      ejemplo: '"5" * 2 da "55". int("5") * 2 da 10.',
    },
    ayudaDocente: [
      'Muestre L1 y pregunte qué distingue a "7" de 7.',
      'Pida la predicción antes de ejecutar L2.',
      'Compare la variante de texto con la que usa int().',
      'Cierre con el texto no convertible: ¿qué variables llegan a existir?',
    ],
  },
  {
    id: 'indices',
    titulo: 'Índices de una lista',
    pregunta: '¿Qué parada selecciona -1?',
    conceptos: ['Índice positivo y negativo', 'Longitud de una lista'],
    objetivo: 'Decidir si un índice es válido y qué celda selecciona.',
    variantePredeterminada: 'ultimo',
    variantes: variantesIndices,
    ampliacion: {
      regla: 'Un índice es válido si -n <= i < n. Si es negativo y válido, la posición es n + i.',
      errorFrecuente: 'Confundir n con el último índice (n - 1 si n ≥ 1). La vacía no tiene índices válidos.',
      ejemplo: 'En ["a", "b"], los índices válidos son -2, -1, 0 y 1.',
    },
    ayudaDocente: [
      'Cuenten en voz alta los elementos y sus índices.',
      'Deténgase tras L2 y pida señalar la celda.',
      'Pregunte cuál es el último índice válido y compárelo con la longitud.',
      'Pruebe la lista vacía: ¿existe algún índice?',
    ],
  },
  {
    id: 'referencias',
    titulo: 'Referencias y copias de listas',
    pregunta: '¿Modificar la prueba cambia los cupos originales?',
    conceptos: ['Referencia compartida', 'Copia superficial'],
    objetivo: 'Distinguir compartir una lista de copiarla y predecir el efecto de una escritura.',
    variantePredeterminada: 'alias',
    variantes: variantesReferencias,
    ampliacion: {
      regla: 'Asignar una lista no la copia. copy() crea otro contenedor, pero no copia los objetos anidados.',
      errorFrecuente: 'Creer que un nombre nuevo implica una lista nueva.',
      ejemplo: 'Si a = [[1]] y b = a.copy(), entonces b[0] y a[0] son la misma lista interior.',
    },
    ayudaDocente: [
      'Antes de L2 pregunte cuántas listas habrá.',
      'Siga las flechas de cupos y prueba.',
      'Ejecute L3, retroceda un paso y vuelva a avanzar.',
      'Pregunte cuándo conviene compartir y cuándo aislar una prueba.',
    ],
  },
]);
