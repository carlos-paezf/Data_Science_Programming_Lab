import { congelar } from '../domain/congelar';
import type { Instruccion, SentenciaId } from '../domain/tipos';
import { codigo, literal } from './codigo';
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

type PrediccionDef = Omit<Prediccion, 'opciones' | 'respuesta' | 'pregunta'> & { opciones: readonly OpcionDef[] };

function prediccion(p: PrediccionDef): Omit<Prediccion, 'pregunta'> {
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

const de = <Op extends Instruccion['op']>(programa: readonly Instruccion[], op: Op) =>
  programa.find((i): i is Extract<Instruccion, { op: Op }> => i.op === op);

/** La consigna (antes de empezar) y la pregunta (en la pausa) salen de los datos del programa. */
function preguntas(programa: readonly Instruccion[]): { consigna: string; pregunta: string } {
  const dato = de(programa, 'asignar-literal')!;
  const conversion = de(programa, 'convertir-multiplicar');
  if (conversion)
    return {
      consigna: `¿Qué sucede al aplicar int() a ${literal(dato.valor)} antes de multiplicar?`,
      pregunta: '¿Qué sucede al aplicar int() antes de multiplicar?',
    };
  const repeticion = de(programa, 'repetir');
  if (repeticion)
    return {
      consigna: `¿Qué hace el asterisco cuando ${dato.nombre} vale ${literal(dato.valor)}?`,
      pregunta: `¿Qué sucede al aplicar * ${repeticion.veces} a ${literal(dato.valor)}? Indica el tipo y el valor, si los hay.`,
    };
  const lista = de(programa, 'asignar-lista')!;
  const lectura = de(programa, 'leer-indice');
  if (lectura)
    return {
      consigna: `¿Qué ocurre al consultar ${lectura.lista}[${dato.valor}] en ${lista.elementos.length ? 'esta lista' : 'una lista sin elementos'}?`,
      pregunta: `Con ${dato.nombre} = ${dato.valor}, ¿qué celda leerá ${lectura.id}, si lee alguna? Explica cómo lo sabes.`,
    };
  const vinculo = de(programa, 'compartir') ?? de(programa, 'copiar')!;
  const escritura = de(programa, 'escribir-indice')!;
  const recibe = `${vinculo.origen}${vinculo.op === 'copiar' ? '.copy()' : ''}`;
  const existe = escritura.indice < lista.elementos.length;
  return {
    consigna: `${vinculo.destino} recibe ${recibe}. ¿Qué pasará con ${lista.nombre} al ejecutar ${codigo(escritura)}?`,
    pregunta:
      `Si ejecutamos la línea ${escritura.id.slice(1)}, ¿cambiará ${lista.nombre}? ` +
      (existe ? 'Explica qué objeto alcanza la escritura.' : 'Explica qué objeto y qué posición busca la escritura.'),
  };
}

function variante(
  v: Pick<Variante, 'id' | 'version' | 'etiqueta' | 'proposito' | 'instrucciones' | 'ensayo' | 'comparacion'> & {
    prediccion: Omit<Prediccion, 'pregunta'>;
  },
): Variante {
  const anotaciones: Partial<Record<SentenciaId, string>> = {};
  const datosPrevistos: { nombre: string; texto: string }[] = [];
  for (const i of v.instrucciones) {
    anotaciones[i.id] = anotacion(i);
    if (i.op === 'asignar-literal') datosPrevistos.push({ nombre: i.nombre, texto: literal(i.valor) });
    if (i.op === 'asignar-lista')
      datosPrevistos.push({ nombre: i.nombre, texto: `[${i.elementos.map(literal).join(', ')}]` });
  }
  const { consigna, pregunta } = preguntas(v.instrucciones);
  return {
    ...v,
    etiquetaNeutra: `Versión ${Number(v.version)}`,
    consigna,
    anotaciones,
    datosPrevistos,
    prediccion: { ...v.prediccion, pregunta },
  };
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
  pistas: [
    'Mira cómo está escrito el valor de unidades en L1.',
    'Lee L2 de dentro hacia fuera.',
    'Fíjate en el tipo de dato que recibe cada operación.',
  ],
  evidenciaVisible: 'En memoria, unidades aparece con su valor y su tipo. L2 muestra la operación exacta.',
} as const;

const COMPROBAR_TIPOS = 'Ejecuta la línea 2 y mira qué aparece en memoria, con qué valor y de qué tipo.';

// Las cuatro responden por toda la L2 y con la misma forma.
const R_INT = 'resultado recibe 21, de tipo int';
const R_777 = 'resultado recibe "777", de tipo str';
const R_21 = 'resultado recibe "21", de tipo str';
const R_7X = 'resultado recibe "7x7x7x", de tipo str';
const R_ERROR = 'resultado no se crea: hay ValueError';

const variantesTipos: Variante[] = [
  variante({
    id: 'texto',
    version: '01',
    etiqueta: 'Texto "7"',
    proposito: 'Observar qué hace el operador * según el tipo del dato que recibe.',
    instrucciones: programaTipos('7', false),
    prediccion: prediccion({
      ...baseTipos,
      comprobacion: COMPROBAR_TIPOS,
      opciones: [
        [R_INT, 'L2 no llama a int(): unidades sigue siendo texto y * no calcula un producto con él.'],
        [R_777, 'unidades es texto, y un texto por 3 se repite tres veces.', true],
        [R_21, 'Con un texto a la izquierda, * no calcula: repite sus caracteres.'],
        [R_ERROR, 'Multiplicar un texto por un entero es válido y aquí nada intenta convertirlo.'],
      ],
      justificacion: 'unidades es texto. Texto por entero repite el texto. Una cadena de dígitos no se convierte sola.',
      esperado: { salida: '777', excepcion: null, listas: 0 },
    }),
  }),
  variante({
    id: 'entero',
    version: '03',
    etiqueta: 'int() con "7"',
    proposito: 'Observar qué aporta int() antes de multiplicar.',
    instrucciones: programaTipos('7', true),
    prediccion: prediccion({
      ...baseTipos,
      comprobacion: COMPROBAR_TIPOS,
      opciones: [
        [R_777, 'int() actúa antes que *: al multiplicar ya hay un entero, no un texto.'],
        [R_21, 'El producto de dos enteros es un entero y nada lo convierte de nuevo en texto.'],
        [R_INT, 'int() convierte "7" en 7 y después 7 * 3 da 21.', true],
        [R_ERROR, 'El texto "7" contiene solo un dígito, así que int() puede convertirlo.'],
      ],
      justificacion: 'int(unidades) produce un entero. Entero por entero calcula el producto.',
      esperado: { salida: '21', excepcion: null, listas: 0 },
    }),
  }),
  variante({
    id: 'invalido',
    version: '02',
    etiqueta: 'int() con "7x"',
    proposito: 'Observar qué exige int() al texto que recibe.',
    instrucciones: programaTipos('7x', true),
    prediccion: prediccion({
      ...baseTipos,
      comprobacion: 'Ejecuta la línea 2, mira la excepción y comprueba que resultado no aparece en memoria.',
      opciones: [
        [R_ERROR, 'La x no forma parte de un entero: int() falla y resultado no se crea.', true],
        [R_INT, 'int() no descarta la x para quedarse con el 7: exige que todo el texto sea un entero.'],
        [R_7X, 'int() se evalúa antes que *, así que el texto nunca llega a repetirse.'],
        [R_21, 'No llega a haber producto: int() falla antes, y L2 tampoco convierte nada a texto.'],
      ],
      justificacion: 'La x impide convertir el texto a entero. La sentencia falla y el programa se detiene.',
      esperado: { salida: null, excepcion: 'ValueError', listas: 0 },
    }),
  }),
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
  pistas: [
    'La primera posición tiene índice 0. Los índices negativos cuentan desde el final.',
    'Cuenta cuántos elementos tiene paradas.',
    'Comprueba si i cumple -n <= i < n, donde n es la longitud.',
  ],
  evidenciaVisible: 'El diagrama muestra la lista con la posición de cada celda, desde 0, y el valor de i.',
} as const;

const CELDA_TUNJA = 'La celda de "Tunja", en la posición 0';
const CELDA_PAIPA = 'La celda de "Paipa", en la posición 1';
const CELDA_DUITAMA = 'La celda de "Duitama", en la posición 2';
const NINGUNA = 'Ninguna: L3 lanza IndexError y termina';

const variantesIndices: Variante[] = [
  variante({
    id: 'ultimo',
    version: '01',
    etiqueta: 'Índice -1',
    proposito: 'Relacionar un índice negativo con las posiciones de la lista.',
    instrucciones: programaIndices(PARADAS, -1),
    prediccion: prediccion({
      ...baseIndices,
      comprobacion: 'Ejecuta la línea 3 y mira qué celda se resalta y qué recibe destino.',
      opciones: [
        [CELDA_TUNJA, 'Tunja está en la posición 0; el índice -1 cuenta desde el final.'],
        [CELDA_PAIPA, 'Paipa está en la posición 1; -1 señala el último elemento, no el penúltimo.'],
        [CELDA_DUITAMA, '-1 es válido y señala la posición 3 + (-1) = 2, donde está Duitama.', true],
        [NINGUNA, 'Un índice negativo es válido mientras no sea menor que -3.'],
      ],
      justificacion: '-1 cumple -3 <= i < 3. La posición es 3 + (-1) = 2.',
      esperado: { salida: 'Duitama', excepcion: null, listas: 1 },
    }),
  }),
  variante({
    id: 'primero',
    version: '04',
    etiqueta: 'Índice 0',
    proposito: 'Relacionar el índice 0 con las posiciones de la lista.',
    instrucciones: programaIndices(PARADAS, 0),
    prediccion: prediccion({
      ...baseIndices,
      comprobacion: 'Ejecuta la línea 3 y mira qué celda se resalta y qué recibe destino.',
      opciones: [
        [CELDA_TUNJA, 'El índice 0 señala la primera posición, donde está Tunja.', true],
        [CELDA_PAIPA, 'Paipa está en la posición 1 y el conteo empieza en 0.'],
        [CELDA_DUITAMA, 'Duitama es el último elemento; desde el final se llega con -1, no con 0.'],
        [NINGUNA, 'La lista tiene tres elementos, así que la posición 0 existe.'],
      ],
      justificacion: '0 cumple -3 <= i < 3 y señala la primera celda.',
      esperado: { salida: 'Tunja', excepcion: null, listas: 1 },
    }),
  }),
  variante({
    id: 'fuera',
    version: '03',
    etiqueta: 'Índice 3',
    proposito: 'Comparar un índice con la longitud de la lista.',
    instrucciones: programaIndices(PARADAS, 3),
    ensayo: { varianteId: 'ultimo', texto: 'Probar con el índice -1' },
    prediccion: prediccion({
      ...baseIndices,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si aparece destino.',
      opciones: [
        [CELDA_TUNJA, 'Al pasarse del final, Python no vuelve a empezar por la posición 0.'],
        [CELDA_PAIPA, 'Paipa está en la posición 1 y Python no traslada el índice 3 a otra posición.'],
        [CELDA_DUITAMA, 'Hay 3 elementos, pero Duitama está en la posición 2: la longitud no es el último índice.'],
        [NINGUNA, 'Los índices válidos van de -3 a 2, y 3 queda fuera.', true],
      ],
      justificacion: 'La longitud es 3 y los índices válidos van de -3 a 2.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
  }),
  variante({
    id: 'vacia',
    version: '02',
    etiqueta: 'Lista vacía, índice -1',
    proposito: 'Consultar una posición en una lista sin elementos.',
    instrucciones: programaIndices([], -1),
    ensayo: { varianteId: 'ultimo', texto: 'Probar con una lista de tres paradas' },
    prediccion: prediccion({
      ...baseIndices,
      evidenciaVisible: 'El diagrama muestra la lista sin elementos y el valor de i.',
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si aparece destino.',
      opciones: [
        ['Ninguna: destino recibe una cadena vacía', 'Si no hay elemento, Python no entrega un texto de reemplazo.'],
        [NINGUNA, 'La lista tiene 0 elementos, así que ningún índice existe, tampoco -1.', true],
        ['Ninguna: destino recibe el valor None', 'Leer una posición inexistente no devuelve None: lanza una excepción.'],
        ['Ninguna: destino recibe el valor de i', 'i solo indica qué posición buscar; no pasa a ser el elemento leído.'],
      ],
      justificacion: 'Con n = 0 la condición -n <= i < n no se cumple para ningún entero.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
  }),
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
  pistas: [
    'Sigue la flecha de cada nombre.',
    'Comprueba a qué lista llega la flecha de prueba antes de L3.',
    'Comprueba que el índice de L3 exista en esa lista.',
  ],
  evidenciaVisible: 'El diagrama muestra la flecha de cada nombre hasta su lista.',
} as const;

// Las variantes con el mismo índice comparten los cuatro textos; cambian el orden y las explicaciones.
const SI_COMPARTEN = 'Sí, cupos quedará en [2, 0, 3]: los dos nombres llegan al objeto que cambia';
const NO_OTRO_OBJETO = 'No, cupos seguirá en [2, 1, 3]: la escritura llega a un objeto distinto';
const NO_SOLO_NOMBRE = 'No, cupos seguirá en [2, 1, 3]: la escritura solo afecta al nombre prueba';
const NINGUNA_LISTA = 'Ninguna lista cambia: L3 se detiene con IndexError, pues no hay posición 1';
const SI_ULTIMO = 'Sí, cupos cambia: el 0 reemplaza a su último elemento, el 3';
const SI_AGREGA = 'Sí, cupos recibe un 0 como nuevo elemento al final';
const NO_SE_DETIENE = 'No, L3 se detiene con IndexError y ninguna lista cambia';
const NO_IGNORA = 'No, Python ignora esa escritura y continúa con L4';

const variantesReferencias: Variante[] = [
  variante({
    id: 'alias',
    version: '03',
    etiqueta: 'Asignación directa, índice 1',
    proposito: 'Seguir una escritura hecha con otro nombre tras una asignación directa.',
    instrucciones: programaReferencias(false, 1),
    comparacion: { con: 'copia', texto: 'Comparar con copy()' },
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira qué lista recibe el 0.',
      opciones: [
        [NO_SOLO_NOMBRE, 'La escritura no cambia el nombre prueba, sino la lista a la que llega, que es la de cupos.'],
        [NINGUNA_LISTA, 'La lista tiene tres elementos, así que la posición 1 existe.'],
        [SI_COMPARTEN, 'prueba = cupos no copia: L3 escribe en la lista A, a la que llegan los dos nombres.', true],
        [NO_OTRO_OBJETO, 'No hay otro objeto: con la asignación directa sigue existiendo una sola lista.'],
      ],
      justificacion: 'La asignación añade un nombre para la lista A. L3 cambia A, y cupos llega a A.',
      esperado: { salida: '[2, 0, 3]', excepcion: null, listas: 1 },
    }),
  }),
  variante({
    id: 'copia',
    version: '02',
    etiqueta: 'Copia con copy(), índice 1',
    proposito: 'Seguir una escritura hecha sobre lo que devuelve copy().',
    instrucciones: programaReferencias(true, 1),
    comparacion: { con: 'alias', texto: 'Comparar con asignación' },
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira qué lista recibe el 0.',
      opciones: [
        [SI_COMPARTEN, 'Los dos nombres no llegan al mismo objeto: copy() creó otra lista para prueba.'],
        [NO_OTRO_OBJETO, 'copy() creó la lista B: L3 escribe allí y cupos sigue llegando a la lista A.', true],
        [NO_SOLO_NOMBRE, 'La escritura sí cambia un objeto, la lista B; cupos no cambia porque llega a otra lista.'],
        [NINGUNA_LISTA, 'La copia tiene tres elementos, así que la posición 1 existe.'],
      ],
      justificacion: 'copy() es superficial: crea otro contenedor, sin copiar objetos anidados. L3 cambia solo B.',
      esperado: { salida: '[2, 1, 3]', excepcion: null, listas: 2 },
    }),
  }),
  variante({
    id: 'alias-fuera',
    version: '01',
    etiqueta: 'Asignación directa, índice 3',
    proposito: 'Comprobar el índice antes de escribir tras una asignación directa.',
    instrucciones: programaReferencias(false, 3),
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si cambia alguna lista.',
      opciones: [
        [SI_AGREGA, 'Asignar por índice no añade elementos, aunque los dos nombres lleguen a la misma lista.'],
        [NO_SE_DETIENE, 'La lista A tiene las posiciones 0, 1 y 2: la 3 no existe y L3 falla sin escribir.', true],
        [SI_ULTIMO, 'El último elemento está en la posición 2, no en la 3, y Python no ajusta el índice.'],
        [NO_IGNORA, 'Python no pasa por alto un índice inexistente: lanza IndexError y se detiene.'],
      ],
      justificacion: 'La longitud es 3 y el último índice es 2. L3 falla sin cambiar nada y L4 no se ejecuta.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
  }),
  variante({
    id: 'copia-fuera',
    version: '04',
    etiqueta: 'Copia con copy(), índice 3',
    proposito: 'Comprobar el índice antes de escribir tras usar copy().',
    instrucciones: programaReferencias(true, 3),
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si cambia alguna lista.',
      opciones: [
        [NO_SE_DETIENE, 'La copia tiene tres elementos, como cupos: la posición 3 no existe y L3 falla.', true],
        [NO_IGNORA, 'La excepción detiene el programa aunque la escritura fuera sobre la copia: L4 no se ejecuta.'],
        [SI_ULTIMO, 'prueba llega a una copia y, además, el último elemento está en la posición 2, no en la 3.'],
        [SI_AGREGA, 'Escribir en la posición 3 no añade un elemento, y prueba ni siquiera llega a la lista de cupos.'],
      ],
      justificacion: 'El índice 3 no existe en la copia. L3 falla sin cambiar ninguna lista y L4 no se ejecuta.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 2 },
    }),
  }),
];

export const capitulos: readonly Capitulo[] = congelar<Capitulo[]>([
  {
    id: 'tipos',
    titulo: 'Tipos de datos',
    invitacion: '¿Qué hace el asterisco cuando el dato llega como texto?',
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
      'Compare «Texto "7"» con «int() con "7"»: ¿qué cambia en L2?',
      'Cierre con «int() con "7x"»: pregunte qué nombres habrá en memoria después de L2.',
    ],
  },
  {
    id: 'indices',
    titulo: 'Índices de una lista',
    invitacion: '¿Qué parada selecciona el índice -1?',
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
      'Cuenten en voz alta los elementos y sus posiciones, desde 0.',
      'Deténgase tras L2 y pida predecir qué hará L3.',
      'Pregunte cuál es el último índice válido y compárelo con la longitud.',
      'Compare con «Lista vacía, índice -1»: ¿cuántas posiciones hay para consultar?',
    ],
  },
  {
    id: 'referencias',
    titulo: 'Referencias y copias de listas',
    invitacion: '¿Modificar la prueba cambia los cupos originales?',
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
      'Compare «Asignación directa» con «Copia con copy()» y pregunte cuándo usaría cada una.',
    ],
  },
]);
