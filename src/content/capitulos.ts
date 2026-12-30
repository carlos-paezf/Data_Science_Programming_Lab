import { congelar } from '../domain/congelar';
import { ConfiguracionInvalida } from '../domain/errores';
import type { Instruccion, SentenciaId } from '../domain/tipos';
import { codigo, literal } from './codigo';
import { coordenadas } from './coordenadas';
import { demoras } from './demoras';
import { ejes } from './ejes';
import { promedio } from './promedio';
import { seleccion } from './seleccion';
import type { Capitulo, ComparacionDef, Opcion, Prediccion, Termino, Transferencia, Variante } from './tipos';
import { vector } from './vector';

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
      return `Calcula ${i.origen} * ${i.veces}.`;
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
    default:
      // Los casos con estas instrucciones escriben sus anotaciones en su propio archivo.
      throw new ConfiguracionInvalida(`Sin anotación para ${i.op}`);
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
      pregunta: `Con ${dato.nombre} = ${dato.valor}, ¿qué celda leerá la línea ${lectura.id.slice(1)}, si lee alguna?`,
    };
  const vinculo = de(programa, 'compartir') ?? de(programa, 'copiar')!;
  const escritura = de(programa, 'escribir-indice')!;
  const recibe = `${vinculo.origen}${vinculo.op === 'copiar' ? '.copy()' : ''}`;
  return {
    consigna: `Con ${vinculo.destino} = ${recibe}, ¿cambia ${lista.nombre} al ejecutar ${codigo(escritura)}?`,
    // Igual en todas las variantes: un matiz distinto delataría cuáles se detienen.
    pregunta: `Si ejecutamos la línea ${escritura.id.slice(1)}, ¿cambiará ${lista.nombre}? Elige el resultado y su razón.`,
  };
}

function variante(
  v: Pick<Variante, 'id' | 'version' | 'etiqueta' | 'proposito' | 'instrucciones' | 'comparacion' | 'cierre' | 'transferencia'> & {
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

/** En `codigo`, `___` es el hueco que completa la opción correcta. */
function reto(t: Omit<Transferencia, 'opciones'> & { opciones: readonly OpcionDef[] }): Transferencia {
  return { ...t, opciones: opciones(t.opciones) };
}

/** Último eslabón de la cadena de un capítulo: `siguiente` null. */
const cierre = (idea: string, siguiente: string | null = null, texto = ''): Variante['cierre'] => ({
  idea,
  siguiente: siguiente === null ? null : { varianteId: siguiente, texto },
});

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
    'Mira cómo está escrito el valor de unidades en la línea 1.',
    'Fíjate en qué operaciones hace la línea 2 y en qué orden.',
    'Fíjate en el tipo de dato que recibe cada operación.',
  ],
  evidenciaVisible: 'En memoria, unidades aparece con su valor y su tipo. La línea 2 muestra la operación exacta.',
} as const;

const COMPROBAR_TIPOS = 'Ejecuta la línea 2 y mira qué aparece en memoria, con qué valor y de qué tipo.';

// Las cuatro responden por toda la L2 y con la misma forma.
const R_INT = 'resultado recibe 21, de tipo int';
const R_777 = 'resultado recibe "777", de tipo str';
const R_21 = 'resultado recibe "21", de tipo str';
const R_7X = 'resultado recibe "7x7x7x", de tipo str';
const R_ERROR = 'resultado no se crea: hay ValueError';

const RETO_CONVERTIR = reto({
  situacion: 'Una impresora de etiquetas recibe como texto el número de páginas de un documento.',
  codigo: ['paginas = "12"', 'print(___)'],
  pregunta: '¿Qué expresión imprime 24, el doble como número?',
  opciones: [
    ['paginas * 2', 'Repite el texto: paginas sigue siendo str.'],
    ['int(paginas) * 2', 'Primero convierte el texto en el entero 12 y después lo duplica.', true],
    ['int(paginas * 2)', 'Repite el texto antes de convertir: el número queda en 1212, no en 24.'],
  ],
  esperado: '24',
});

const variantesTipos: Variante[] = [
  variante({
    id: 'texto',
    version: '01',
    etiqueta: 'Texto "7"',
    proposito: 'Observar qué hace el signo * según el tipo del dato que recibe.',
    instrucciones: programaTipos('7', false),
    prediccion: prediccion({
      ...baseTipos,
      comprobacion: COMPROBAR_TIPOS,
      opciones: [
        [R_INT, 'Esta opción supone que Python convierte solo el texto en número. Sin int(), unidades sigue siendo texto.'],
        [R_777, 'unidades es texto, y un texto por 3 se repite tres veces.', true],
        [R_21, 'Esta opción supone que * calcula con los dígitos de un texto. Con un texto, * repite sus caracteres.'],
        [R_ERROR, 'Esta opción supone que un texto no se puede multiplicar. Por un entero sí es válido: se repite.'],
      ],
      justificacion: 'unidades es texto. Texto por entero repite el texto. Una cadena de dígitos no se convierte sola.',
      esperado: { salida: '777', excepcion: null, listas: 0 },
    }),
    cierre: cierre('El mismo signo * hace cosas distintas según el tipo: con un texto, repite sus caracteres.', 'entero', 'Probar con int()'),
    transferencia: reto({
      situacion: 'Una impresora de etiquetas recibe como texto el número de páginas de un documento.',
      codigo: ['paginas = "12"', 'print(paginas * 2)'],
      pregunta: '¿Qué imprime este programa?',
      opciones: [
        ['24', 'Esta opción supone que * calcula con un texto. paginas está entre comillas: es str.'],
        ['1212', 'Un texto por 2 se repite dos veces.', true],
        ['14', 'Esta opción supone que se suma 2. El signo * aplicado a un texto lo repite.'],
      ],
      esperado: '1212',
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
        [R_777, 'Esta opción supone que * recibe el texto. int() actúa antes: al multiplicar ya hay un entero.'],
        [R_21, 'Esta opción supone que el resultado vuelve a ser texto. Dos enteros dan un entero.'],
        [R_INT, 'int() convierte "7" en 7 y después 7 * 3 da 21.', true],
        [R_ERROR, 'Esta opción supone que int() no puede convertir un texto. "7" solo tiene un dígito, así que sí puede.'],
      ],
      justificacion: 'int(unidades) produce un entero. Entero por entero calcula el producto.',
      esperado: { salida: '21', excepcion: null, listas: 0 },
    }),
    cierre: cierre('int() convierte el texto en un número antes del cálculo. Así * sí multiplica.', 'invalido', 'Probar con "7x"'),
    transferencia: RETO_CONVERTIR,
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
        [R_INT, 'Esta opción supone que int() descarta la x y deja el 7. Exige que todo el texto sea un entero.'],
        [R_7X, 'Esta opción supone que * actúa primero. int() va antes, así que el texto nunca llega a repetirse.'],
        [R_21, 'Esta opción supone que llega a haber un producto. int() falla antes, y la línea 2 no convierte nada a texto.'],
      ],
      justificacion: 'La x impide convertir el texto a entero. La línea falla y el programa se detiene.',
      esperado: { salida: null, excepcion: 'ValueError', listas: 0 },
    }),
    cierre: cierre('int() solo convierte un texto si todo él representa un entero. Revisa el dato antes de convertirlo.'),
    transferencia: reto({
      situacion: 'Un formulario entrega como texto la edad de cada persona.',
      codigo: ['edad = ___', 'print(int(edad))'],
      pregunta: '¿Con qué valor se imprime un número sin error?',
      opciones: [
        ['"20 años"', 'Esta opción supone que int() toma solo los dígitos. Exige que todo el texto sea un entero.'],
        ['"veinte"', 'Esta opción supone que int() entiende números escritos con letras. No los convierte.'],
        ['"20"', 'Todo el texto representa un entero, así que int() lo convierte.', true],
      ],
      esperado: '20',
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
    'Cuenta cuántos elementos tiene paradas.',
    'La primera posición tiene índice 0. Los índices negativos cuentan desde el final.',
    'Compara el número que guarda i con las posiciones que tiene la lista.',
  ],
  evidenciaVisible: 'El diagrama muestra la lista con la posición de cada celda, desde 0, y el valor de i.',
} as const;

const CELDA_TUNJA = 'La primera celda, la de "Tunja"';
const CELDA_PAIPA = 'La segunda celda, la de "Paipa"';
const CELDA_DUITAMA = 'La tercera celda, la de "Duitama"';
const NINGUNA = 'Ninguna: Python lanza IndexError';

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
        [CELDA_TUNJA, 'Esta opción supone que -1 señala el comienzo. Los negativos cuentan desde el final.'],
        [CELDA_PAIPA, 'Esta opción supone que -1 es el penúltimo. -1 señala el último elemento.'],
        [CELDA_DUITAMA, '-1 es válido y señala la posición 3 + (-1) = 2, donde está Duitama.', true],
        [NINGUNA, 'Esta opción supone que un índice negativo no es válido. Lo es mientras no sea menor que -3.'],
      ],
      justificacion: 'Los índices negativos cuentan desde el final: -1 señala la última celda, que es la de la posición 2.',
      esperado: { salida: 'Duitama', excepcion: null, listas: 1 },
    }),
    cierre: cierre('Un índice negativo cuenta desde el final: -1 señala el último elemento.', 'fuera', 'Probar con el índice 3'),
    transferencia: reto({
      situacion: 'Las cinco respuestas de una encuesta quedaron guardadas en una lista.',
      codigo: ['respuestas = [3, 5, 4, 2, 1]', 'print(respuestas[-1])'],
      pregunta: '¿Qué imprime este programa?',
      opciones: [
        ['3', 'Esta opción supone que -1 señala el comienzo. Los negativos cuentan desde el final.'],
        ['1', 'El índice -1 señala la última respuesta.', true],
        ['2', 'Esta opción supone que -1 es la penúltima. -1 señala la última.'],
      ],
      esperado: '1',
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
        [CELDA_PAIPA, 'Esta opción supone que el conteo empieza en 1. Empieza en 0; Paipa está en la posición 1.'],
        [CELDA_DUITAMA, 'Esta opción supone que 0 señala el final. Al último elemento se llega desde el final con -1.'],
        [NINGUNA, 'Esta opción supone que la posición 0 no existe. La lista tiene tres elementos, así que sí existe.'],
      ],
      justificacion: 'El conteo empieza en 0, así que el índice 0 señala la primera celda.',
      esperado: { salida: 'Tunja', excepcion: null, listas: 1 },
    }),
    cierre: cierre('El conteo de posiciones empieza en 0: el primer elemento está en el índice 0.'),
    transferencia: reto({
      situacion: 'Las cinco respuestas de una encuesta quedaron guardadas en una lista.',
      codigo: ['respuestas = [2, 4, 5, 3, 1]', 'print(respuestas[0])'],
      pregunta: '¿Qué imprime este programa?',
      opciones: [
        ['4', 'Esta opción supone que el conteo empieza en 1. Empieza en 0.'],
        ['2', 'El índice 0 señala la primera respuesta.', true],
        ['1', 'Esta opción supone que 0 señala el final. Desde el final se cuenta con negativos.'],
      ],
      esperado: '2',
    }),
  }),
  variante({
    id: 'fuera',
    version: '03',
    etiqueta: 'Índice 3',
    proposito: 'Comparar un índice con la longitud de la lista.',
    instrucciones: programaIndices(PARADAS, 3),
    prediccion: prediccion({
      ...baseIndices,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si aparece destino.',
      opciones: [
        [CELDA_TUNJA, 'Esta opción supone que al pasarse del final Python vuelve a la posición 0. No lo hace.'],
        [CELDA_PAIPA, 'Esta opción supone que Python cambia el índice 3 por otra posición. No lo ajusta.'],
        [CELDA_DUITAMA, 'Esta opción supone que la longitud es el último índice. Hay 3 elementos y Duitama está en la posición 2.'],
        [NINGUNA, 'Los índices válidos van de -3 a 2, y 3 queda fuera.', true],
      ],
      justificacion: 'La longitud es 3 y los índices válidos van de -3 a 2.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
    cierre: cierre('El último índice es uno menos que la longitud: pasarse de él detiene el programa.', 'vacia', 'Probar con la lista vacía'),
    transferencia: reto({
      situacion: 'Las cinco respuestas de una encuesta quedaron guardadas en una lista.',
      codigo: ['respuestas = [3, 5, 4, 2, 1]', 'print(respuestas[___])'],
      pregunta: '¿Cuál es el mayor índice válido para respuestas?',
      opciones: [
        ['5', 'Esta opción supone que la longitud es el último índice. El conteo empieza en 0.'],
        ['4', 'Hay cinco elementos, en las posiciones 0 a 4.', true],
        ['3', 'Ese índice existe, pero no es el mayor: falta la última posición.'],
      ],
      esperado: '1',
    }),
  }),
  variante({
    id: 'vacia',
    version: '02',
    etiqueta: 'Lista vacía, índice -1',
    proposito: 'Consultar una posición en una lista sin elementos.',
    instrucciones: programaIndices([], -1),
    prediccion: prediccion({
      ...baseIndices,
      evidenciaVisible: 'El diagrama muestra la lista sin elementos y el valor de i.',
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si aparece destino.',
      opciones: [
        ['Ninguna: destino recibe una cadena vacía', 'Esta opción supone que Python entrega un texto de reemplazo. Si no hay elemento, no entrega nada.'],
        ['Ninguna: el programa lanza un IndexError', 'La lista tiene 0 elementos, así que ningún índice existe, tampoco -1.', true],
        ['Ninguna: destino recibe el valor None', 'Esta opción supone que leer una posición inexistente entrega None. Python detiene el programa.'],
        ['Ninguna: destino recibe el valor de i', 'Esta opción supone que destino recibe el número i. i solo indica qué posición buscar.'],
      ],
      justificacion: 'Sin elementos no hay posiciones: ningún índice sirve, tampoco -1.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
    cierre: cierre('Una lista sin elementos no tiene ningún índice válido.', 'primero', 'Probar con tres paradas y el índice 0'),
    transferencia: reto({
      situacion: 'Una encuesta puede llegar sin respuestas.',
      codigo: ['respuestas = ___', 'print(respuestas[-1])'],
      pregunta: '¿Con qué lista se puede leer el índice -1 sin error?',
      opciones: [
        ['[]', 'Esta opción supone que -1 siempre existe. Sin elementos no hay último.'],
        ['[4]', 'Con un elemento, el índice -1 lo señala.', true],
        ['Ninguna de las dos', 'Esta opción supone que un índice negativo nunca sirve en listas cortas. Basta un elemento.'],
      ],
      esperado: '4',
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
    'Sigue las dos flechas. ¿Dónde termina cada una?',
    'Mira a qué lista llega la flecha de prueba antes de la línea 3.',
    'Compara el índice de la línea 3 con las posiciones de esa lista.',
  ],
  evidenciaVisible: 'El diagrama muestra la flecha de cada nombre hasta su lista.',
} as const;

// Las variantes con el mismo índice comparten los cuatro textos; cambian el orden y las explicaciones.
const SI_COMPARTEN = 'Sí, cupos quedará en [2, 0, 3]: los dos nombres llegan a la lista que cambia';
const NO_OTRA_LISTA = 'No, cupos seguirá en [2, 1, 3]: la escritura llega a una lista distinta';
const NO_SOLO_NOMBRE = 'No, cupos seguirá en [2, 1, 3]: la escritura solo afecta al nombre prueba';
const NINGUNA_LISTA = 'Ninguna lista cambia: se detiene con IndexError, pues no hay posición 1';
const SI_ULTIMO = 'Sí, cupos cambia: el 0 reemplaza a su último elemento, el 3';
const SI_AGREGA = 'Sí, cupos recibe un 0 como nuevo elemento al final';
const NO_SE_DETIENE = 'No, se detiene con IndexError y ninguna lista cambia';
const NO_IGNORA = 'No, Python ignora esa escritura y continúa con la línea 4';

const RETO_REEMPLAZAR = reto({
  situacion: 'Un sensor de temperatura guardó tres lecturas y hay que corregir una.',
  codigo: ['lecturas = [18, 21, 19]', 'lecturas[2] = 0', 'print(lecturas)'],
  pregunta: '¿Qué imprime este programa?',
  opciones: [
    ['Nada: se detiene con IndexError', 'Esta opción supone que con tres elementos no existe el 2. Las posiciones son 0, 1 y 2.'],
    ['[18, 21, 0]', 'La posición 2 existe y es la última: el 0 reemplaza al 19.', true],
    ['[18, 21, 19, 0]', 'Esta opción supone que asignar por índice agrega elementos. Solo reemplaza.'],
    ['[18, 0, 19]', 'Esta opción supone que el conteo empieza en 1. Empieza en 0.'],
  ],
  esperado: '[18, 21, 0]',
});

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
        [NO_SOLO_NOMBRE, 'Esta opción supone que escribir con prueba solo afecta a ese nombre. Cambia la lista, que también es la de cupos.'],
        [NINGUNA_LISTA, 'Esta opción supone que la posición 1 no existe. La lista tiene tres elementos: 0, 1 y 2.'],
        [SI_COMPARTEN, 'Ambos nombres apuntan a la misma lista. Al reemplazar el segundo valor mediante prueba, también ves el cambio desde cupos.', true],
        [NO_OTRA_LISTA, 'Esta opción supone que hay una segunda lista. Asignar no copia: sigue existiendo una sola.'],
      ],
      justificacion: 'La asignación añade un nombre para la lista A. La línea 3 cambia A, y cupos llega a A.',
      esperado: { salida: '[2, 0, 3]', excepcion: null, listas: 1 },
    }),
    cierre: cierre('Asignar una lista no la copia: con cualquiera de los dos nombres cambias los mismos datos.', 'alias-fuera', 'Probar con el índice 3'),
    transferencia: reto({
      situacion: 'Las lecturas de un sensor de temperatura se ajustan con otro nombre.',
      codigo: ['lecturas = [18, 21, 19]', 'ajuste = lecturas', 'ajuste[0] = 0', 'print(lecturas)'],
      pregunta: '¿Qué imprime print(lecturas)?',
      opciones: [
        ['[18, 21, 19]', 'Esta opción supone que ajuste es una copia. Asignar no copia la lista.'],
        ['[0, 21, 19]', 'Los dos nombres llegan a la misma lista y cambia la primera posición.', true],
        ['[18, 0, 19]', 'Esta opción supone que el índice 0 es el segundo valor. Es el primero.'],
      ],
      esperado: '[0, 21, 19]',
    }),
  }),
  variante({
    id: 'copia',
    version: '02',
    etiqueta: 'Copia con copy(), índice 1',
    proposito: 'Seguir una escritura hecha sobre la lista que crea copy().',
    instrucciones: programaReferencias(true, 1),
    comparacion: { con: 'alias', texto: 'Comparar con asignación' },
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira qué lista recibe el 0.',
      opciones: [
        [SI_COMPARTEN, 'Esta opción supone que los dos nombres llegan a la misma lista. copy() creó otra para prueba.'],
        [NO_OTRA_LISTA, 'copy() creó la lista B: la línea 3 escribe allí y cupos sigue llegando a la lista A.', true],
        [NO_SOLO_NOMBRE, 'El resultado es cierto, pero la razón es otra: el 0 no cambia el nombre prueba, sino la lista B, a la que llega.'],
        [NINGUNA_LISTA, 'Esta opción supone que la copia no tiene posición 1. Tiene tres elementos, como cupos.'],
      ],
      justificacion: 'copy() crea una segunda lista, B, y prueba llega a ella. La línea 3 cambia solo B.',
      esperado: { salida: '[2, 1, 3]', excepcion: null, listas: 2 },
    }),
    cierre: cierre('copy() crea otra lista: reemplazar un elemento en la copia no cambia la original.', 'copia-fuera', 'Probar con copy() y el índice 3'),
    transferencia: reto({
      situacion: 'Las lecturas de un sensor de temperatura se ajustan en una copia.',
      codigo: ['lecturas = [18, 21, 19]', 'ajuste = lecturas.copy()', 'ajuste[0] = 0', 'print(lecturas)'],
      pregunta: '¿Qué imprime print(lecturas)?',
      opciones: [
        ['[0, 21, 19]', 'Esta opción supone que ajuste llega a la misma lista. copy() creó otra.'],
        ['[18, 0, 19]', 'Esta opción supone que cambia la original y en el segundo valor. La escritura va a la copia.'],
        ['[18, 21, 19]', 'La escritura cambia la copia; la lista original queda igual.', true],
      ],
      esperado: '[18, 21, 19]',
    }),
  }),
  variante({
    id: 'alias-fuera',
    version: '01',
    etiqueta: 'Asignación directa, índice 3',
    proposito: 'Comprobar el índice antes de escribir tras una asignación directa.',
    instrucciones: programaReferencias(false, 3),
    comparacion: { con: 'copia-fuera', texto: 'Comparar con copy()' },
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si cambia alguna lista.',
      opciones: [
        [SI_AGREGA, 'Esta opción supone que asignar por índice agrega elementos. No agrega, aunque los dos nombres compartan lista.'],
        [NO_SE_DETIENE, 'La lista A tiene las posiciones 0, 1 y 2: la 3 no existe y la línea 3 falla sin escribir.', true],
        [SI_ULTIMO, 'Esta opción supone que 3 señala el último elemento. El último está en la posición 2 y Python no ajusta el índice.'],
        [NO_IGNORA, 'Esta opción supone que Python salta una escritura imposible. Lanza IndexError y detiene el programa.'],
      ],
      justificacion: 'La longitud es 3 y el último índice es 2. La línea 3 falla sin cambiar nada y la línea 4 no se ejecuta.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 1 },
    }),
    cierre: cierre('Asignar por índice solo reemplaza elementos que ya existen; no agrega otros.', 'copia', 'Probar con copy() y el índice 1'),
    transferencia: RETO_REEMPLAZAR,
  }),
  variante({
    id: 'copia-fuera',
    version: '04',
    etiqueta: 'Copia con copy(), índice 3',
    proposito: 'Comprobar el índice antes de escribir tras usar copy().',
    instrucciones: programaReferencias(true, 3),
    comparacion: { con: 'alias-fuera', texto: 'Comparar con asignación' },
    prediccion: prediccion({
      ...baseReferencias,
      comprobacion: 'Ejecuta la línea 3 y mira la comprobación del índice y si cambia alguna lista.',
      opciones: [
        [NO_SE_DETIENE, 'La copia tiene tres elementos, como cupos: la posición 3 no existe y la línea 3 falla.', true],
        [NO_IGNORA, 'Esta opción supone que un fallo sobre la copia no detiene el programa. Sí lo detiene: la línea 4 no se ejecuta.'],
        [SI_ULTIMO, 'Esta opción supone que prueba cambia cupos y que 3 es la última posición. prueba llega a una copia y el último índice es 2.'],
        [SI_AGREGA, 'Esta opción supone que se agrega un elemento a cupos. Escribir así no agrega, y prueba llega a otra lista.'],
      ],
      justificacion: 'El índice 3 no existe en la copia. La línea 3 falla sin cambiar ninguna lista y la línea 4 no se ejecuta.',
      esperado: { salida: null, excepcion: 'IndexError', listas: 2 },
    }),
    cierre: cierre('La copia tiene las mismas posiciones que la original: si un índice no existe en una, tampoco en la otra.'),
    transferencia: reto({
      situacion: 'Se corrige una lectura de un sensor en una copia.',
      codigo: ['lecturas = [18, 21, 19]', 'ajuste = lecturas.copy()', 'ajuste[2] = 0', 'print(ajuste)'],
      pregunta: '¿Qué imprime print(ajuste)?',
      opciones: [
        ['[18, 21, 19]', 'Esta opción supone que la copia no se puede cambiar. Es otra lista y admite cambios.'],
        ['[18, 0, 19]', 'Esta opción supone que el conteo empieza en 1. El índice 2 señala el tercer valor.'],
        ['[18, 21, 0]', 'La copia tiene tres elementos: la posición 2 existe y es la última.', true],
      ],
      esperado: '[18, 21, 0]',
    }),
  }),
];

/** La asignación directa va siempre a la izquierda. */
const comparacionReferencias = (directa: string, copia: string): ComparacionDef => ({
  variantes: [directa, copia],
  rotulos: ['Asignación directa', 'Copia superficial'],
  rotulosCodigo: ['asignación', 'copia'],
  nombre: 'Comparación de asignación y copia',
  filas: ['cupos'],
  desde: 'L3',
  retorno: 'L2',
  textoRetorno: 'Volver a la línea 2',
});

const variable = (ejemplo: string): Termino => ({
  termino: 'variable',
  definicion: `Una variable es un nombre que permite consultar un valor: se dice que apunta a él. Aquí, ${ejemplo}.`,
});
const LISTA: Termino = { termino: 'lista', definicion: 'Grupo ordenado de elementos. Se escribe entre corchetes [ ]. En el dibujo, cada elemento ocupa una celda (una casilla).' };
const INDICE: Termino = {
  termino: 'índice',
  definicion: 'Número que indica una posición de la lista. El conteo empieza en 0 y los negativos cuentan desde el final. Va entre corchetes [ ].',
};
const PRINT: Termino = {
  termino: 'print()',
  definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).',
  enCodigo: 'print(',
};
const EXCEPCION: Termino = {
  termino: 'excepción',
  definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.',
};
const INDEX_ERROR: Termino = {
  termino: 'IndexError',
  definicion: 'Excepción que aparece cuando se usa un índice que la lista no tiene.',
};

const TIPO: Termino = { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' };
const LIST: Termino = { termino: 'list', definicion: 'Nombre que Python da al tipo de una lista.' };

const EJECUTAR: Termino = { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' };
const MEMORIA: Termino = { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' };
const IGUAL: Termino = { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' };
const REFERENCIA: Termino = { termino: 'referencia', definicion: 'El camino de un nombre hasta su dato. En el dibujo es la flecha.' };
const COMILLAS: Termino = { termino: 'comillas', definicion: 'Signos, " o \', que delimitan un texto: marcan dónde empieza y dónde acaba.' };
const CONVERSION: Termino = { termino: 'conversión explícita', definicion: 'Convertir un dato porque el programa lo pide, con una orden como int(). Python no lo hace solo.' };
const EXPRESION: Termino = { termino: 'expresión', definicion: 'Una parte de una línea que da un resultado, como 2 * 3.' };
const COPIA: Termino = { termino: 'copia superficial', definicion: 'copy() crea otra lista, otro contenedor de elementos. Es superficial: los objetos anidados, como listas dentro de la lista, no se duplican.' };

const TEMA = 'Fundamentos de Python';

export const capitulos: readonly Capitulo[] = congelar<Capitulo[]>([
  {
    id: 'tipos',
    titulo: 'Tipos de datos',
    tema: TEMA,
    situacion: 'Un archivo de inventario trae como texto las unidades de cada lote. Hay tres lotes.',
    invitacion: '¿Qué cambia si se convierte el dato antes de multiplicar?',
    terminos: [
      { termino: 'unidades', definicion: 'Cantidad de productos de un lote. En el programa, es el nombre que permite consultar ese dato.' },
      { termino: 'resultado', definicion: 'Nombre que la línea 2 quiere dar a lo que calcula.' },
      variable('unidades permite ver la cantidad de un lote'),
      { termino: 'texto (str)', definicion: 'Caracteres escritos entre comillas, simples o dobles. Pueden incluir dígitos (las cifras del 0 al 9). En Python este tipo es str.' },
      { termino: 'entero (int)', definicion: 'Número sin parte decimal, como 4 o -2, escrito con dígitos (las cifras del 0 al 9). En Python este tipo es int.' },
      TIPO,
      { termino: 'cadena', definicion: 'Otro nombre para un texto. Una cadena vacía, "", no tiene ningún carácter.' },
      { termino: '*', definicion: 'Signo. Lo que hace depende del tipo de los valores que une.' },
      { termino: 'int()', definicion: 'Orden que intenta crear un número entero con el texto que recibe.', enCodigo: 'int(' },
      PRINT,
      EXCEPCION,
      { termino: 'ValueError', definicion: 'Excepción que aparece cuando una operación recibe un valor que no puede usar.' },
      IGUAL,
      EJECUTAR,
      MEMORIA,
      COMILLAS,
      CONVERSION,
      EXPRESION,
    ],
    conceptos: ['Tipo de un valor', 'Conversión explícita'],
    objetivo: 'Predecir el tipo y el valor de un resultado según el tipo de los datos que se usan.',
    variantePredeterminada: 'texto',
    variantes: variantesTipos,
    ampliacion: {
      regla: 'El tipo decide qué hace *. Con texto y entero repite; con dos enteros multiplica.',
      errorFrecuente: 'Creer que una cadena de dígitos se convierte sola en número.',
      ejemplo: '"5" * 2 da "55". int("5") * 2 da 10.',
    },
    ayudaDocente: [
      'Señala en la línea 1 las comillas de "7" y, en memoria, el tipo de unidades.',
      'En la línea 2, sigue el dato desde unidades hasta resultado y relaciona lo que hace * con ese tipo.',
      'Compara «Texto "7"» con «int() con "7"»: el dato es el mismo y cambia la línea 2.',
      'Cierra con «int() con "7x"»: señala que en memoria no aparece resultado.',
    ],
  },
  {
    id: 'indices',
    titulo: 'Índices de una lista',
    tema: TEMA,
    situacion: 'Una ruta registra sus paradas en orden. A veces la lista llega sin paradas.',
    invitacion: '¿Qué ocurre al pedir una posición de la lista, exista o no?',
    terminos: [
      { termino: 'paradas', definicion: 'Lugares de una ruta, en orden. En el programa, es el nombre de la lista que los guarda.' },
      { termino: 'i', definicion: 'Nombre que guarda el número de la posición que se quiere consultar.' },
      { termino: 'destino', definicion: 'Nombre que la línea 3 quiere dar a la parada consultada.' },
      { termino: 'None', definicion: 'Valor especial de Python que significa «no hay un valor». No es el número 0. Su tipo es NoneType.' },
      INDEX_ERROR,
      LISTA,
      INDICE,
      { termino: 'longitud', definicion: 'Cantidad de elementos de la lista.' },
      { termino: 'variable', definicion: 'Un nombre que el programa da a un dato y que permite consultarlo después. Se dice que apunta a ese dato.' },
      TIPO,
      { termino: 'entero (int)', definicion: 'Número sin parte decimal, como 4 o -2, escrito con dígitos (las cifras del 0 al 9). En Python este tipo es int.' },
      { termino: 'cadena (str)', definicion: 'Texto escrito entre comillas. Una cadena vacía, "", no tiene caracteres. En Python este tipo es str.' },
      LIST,
      PRINT,
      EXCEPCION,
      IGUAL,
      EJECUTAR,
      MEMORIA,
      COMILLAS,
      { termino: '-', definicion: 'Entre dos números, los resta. Delante de n o de un número, indica que es menor que cero.' },
      { termino: '+', definicion: 'Signo que suma dos números.' },
    ],
    conceptos: ['Índice positivo y negativo', 'Longitud de una lista'],
    objetivo: 'Decidir si un índice es válido y qué celda selecciona.',
    variantePredeterminada: 'ultimo',
    variantes: variantesIndices,
    ampliacion: {
      regla: 'Un índice es válido si está entre -n y n - 1, ambos incluidos, donde n es la cantidad de elementos. Si es negativo, se cuenta desde el final: -1 es el último.',
      errorFrecuente: 'Confundir la longitud n con el último índice: el último índice es la longitud menos uno, n - 1.',
      ejemplo: 'En ["a", "b"], los índices válidos son -2, -1, 0 y 1.',
    },
    ayudaDocente: [
      'Cuenten en voz alta los elementos y sus posiciones, desde 0.',
      'En la línea 2 señala el valor de i; en la línea 3, la celda que se lee o la que no existe.',
      'Compara el último índice válido con la longitud: es uno menos.',
      'Compara con «Lista vacía, índice -1»: allí no hay ninguna posición para consultar.',
    ],
  },
  {
    id: 'referencias',
    titulo: 'Referencias y copias de listas',
    tema: TEMA,
    situacion: 'Una agenda de laboratorio guarda los cupos de cada turno. Se ensaya un ajuste con otro nombre.',
    invitacion: '¿Cambiará la agenda original al ajustar la prueba?',
    terminos: [
      { termino: 'cupos', definicion: 'Lugares disponibles en cada turno. En el programa, es un nombre que permite consultarlos.' },
      { termino: 'prueba', definicion: 'Nombre que el programa usa para ensayar un ajuste.' },
      variable('cupos permite ver los lugares disponibles por turno'),
      LISTA,
      INDICE,
      { termino: 'copy()', definicion: 'Orden que crea una copia superficial: una lista nueva con los mismos elementos.', enCodigo: '.copy()' },
      TIPO,
      LIST,
      PRINT,
      EXCEPCION,
      INDEX_ERROR,
      COPIA,
      IGUAL,
      EJECUTAR,
      MEMORIA,
      REFERENCIA,
      { termino: 'longitud', definicion: 'Cantidad de elementos de la lista.' },
    ],
    conceptos: ['Referencia compartida', 'Copia superficial'],
    objetivo: 'Distinguir entre compartir una lista y copiarla, y predecir qué cambia al reemplazar un elemento.',
    variantePredeterminada: 'alias',
    variantes: variantesReferencias,
    comparaciones: [comparacionReferencias('alias', 'copia'), comparacionReferencias('alias-fuera', 'copia-fuera')],
    ampliacion: {
      regla: 'Asignar una lista no la copia. copy() crea otro contenedor, pero no copia los objetos anidados.',
      errorFrecuente: 'Creer que un nombre nuevo implica una lista nueva.',
      ejemplo: 'Si a = [[1]] y b = a.copy(), entonces b[0] y a[0] son la misma lista interior.',
    },
    ayudaDocente: [
      'Tras la línea 2, señala cuántas listas hay y a cuál llega cada flecha.',
      'Sigue las flechas de cupos y prueba antes y después de la línea 3.',
      'Retrocede un paso y vuelve a avanzar para comparar la lista antes y después de escribir.',
      'Compara «Asignación directa» con «Copia con copy()»: cambia la línea 2 y, con ella, cuántas listas hay.',
    ],
  },
  coordenadas,
  demoras,
  promedio,
  vector,
  ejes,
  seleccion,
]);
