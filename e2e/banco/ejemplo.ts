// Ejemplo mínimo de docs/guia-caso.md: un caso nuevo y completo, solo con operaciones de src/domain/tipos.ts.
// Se ve únicamente en /banco/; nunca entra en dist/. Los campos que en src/content/capitulos.ts generan las
// funciones internas (consigna, anotaciones, datos previstos, ids de opciones) aquí se escriben a mano.
import type { Instruccion } from '../../src/domain/tipos';
import type { Capitulo, Opcion, Variante } from '../../src/content/tipos';

/** El id depende solo del orden, nunca de si la opción es correcta. */
const opciones = (...defs: [texto: string, explicacion: string, correcta?: true][]): Opcion[] =>
  defs.map(([texto, explicacion, correcta], n) => ({ id: `o${n + 1}`, texto, explicacion, correcta: correcta === true }));

const programa = (turno: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'docenas', elementos: ['3', '5', 'dos'] },
  { id: 'L2', op: 'asignar-literal', nombre: 'turno', valor: turno },
  { id: 'L3', op: 'leer-indice', destino: 'pedido', lista: 'docenas', indice: 'turno' },
  { id: 'L4', op: 'convertir-multiplicar', destino: 'panes', origen: 'pedido', factor: 12 },
];

const comun = (turno: number) => ({
  consigna: `Cada docena son 12 panes. ¿Qué valor tendrá panes si turno vale ${turno}?`,
  instrucciones: programa(turno),
  anotaciones: {
    L1: 'Crea una lista y la nombra docenas.',
    L2: 'Da un valor a turno.',
    L3: 'Lee docenas en la posición que indica turno.',
    L4: 'Aplica int() a pedido y multiplica.',
  },
  datosPrevistos: [
    { nombre: 'docenas', texto: '["3", "5", "dos"]' },
    { nombre: 'turno', texto: String(turno) },
  ],
});

const prediccion = {
  pausaTras: 'L3',
  pregunta: '¿Qué hará la línea 4 con el valor que guarda pedido? Indica el valor y el tipo, si los hay.',
  pistas: [
    'Mira en memoria qué guarda pedido.',
    'Fíjate en las comillas: indican de qué tipo es ese valor.',
    'Lee la línea 4 de dentro hacia fuera.',
  ],
  evidenciaVisible: 'En memoria, pedido aparece con su valor y su tipo.',
  comprobacion: 'Ejecuta la línea 4 y mira si aparece panes en memoria.',
} as const;

const segundo: Variante = {
  id: 'segundo',
  version: '01',
  etiqueta: 'Turno 1',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir un dato desde la lista hasta el cálculo.',
  ...comun(1),
  prediccion: {
    ...prediccion,
    opciones: opciones(
      ['panes recibe 36, de tipo int', 'Esta opción supone que turno = 1 señala el primer pedido. El conteo empieza en 0.'],
      ['panes recibe 60, de tipo int', 'pedido guarda el texto "5": int() lo convierte en 5 y 5 * 12 es 60.', true],
      ['panes recibe 17, de tipo int', 'Esta opción supone que se suman el pedido y 12. La línea 4 multiplica.'],
      ['panes no se crea: hay ValueError', 'Esta opción supone que int() no admite un texto. "5" solo tiene un dígito.'],
    ),
    respuesta: 'panes recibe 60, de tipo int',
    justificacion: 'El índice 1 señala "5". int() lo convierte en 5 y el producto por 12 es 60.',
    esperado: { salida: null, excepcion: null, listas: 1 },
  },
  cierre: {
    idea: 'Un dato leído de una lista conserva su tipo: si es texto, hay que convertirlo antes de calcular.',
    siguiente: { varianteId: 'escrito', texto: 'Probar con turno = 2' },
  },
  transferencia: {
    situacion: 'Una papelería anota como texto las resmas de cada encargo. Cada resma trae 500 hojas.',
    codigo: ['resmas = ["2", "4"]', 'hojas = int(resmas[0]) * 500', 'print(hojas)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: opciones(
      ['1000', 'El índice 0 señala "2", que convertido y multiplicado da 1000.', true],
      ['2000', 'Esta opción supone que el conteo empieza en 1. Empieza en 0.'],
      ['502', 'Esta opción supone que se suman los valores. El signo * multiplica.'],
    ),
    esperado: '1000',
  },
};

const escrito: Variante = {
  id: 'escrito',
  version: '02',
  etiqueta: 'Turno 2',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué texto puede convertir int().',
  ...comun(2),
  prediccion: {
    ...prediccion,
    opciones: opciones(
      ['panes no se crea: hay ValueError', 'pedido guarda "dos", que no está escrito con dígitos: int() falla.', true],
      ['panes recibe 24, de tipo int', 'Esta opción supone que int() entiende números escritos con letras. Solo admite dígitos.'],
      ['panes recibe 60, de tipo int', 'Esta opción supone que turno = 2 señala el segundo pedido. Señala el tercero.'],
      ['panes no se crea: hay IndexError', 'Esta opción supone que no hay posición 2. La lista tiene tres elementos.'],
    ),
    respuesta: 'panes no se crea: hay ValueError',
    justificacion: 'El índice 2 señala "dos". int() no puede convertirlo y la línea 4 se detiene.',
    esperado: { salida: null, excepcion: 'ValueError', listas: 1 },
  },
  cierre: {
    idea: 'int() convierte textos escritos con dígitos, no palabras: revisa el dato antes de convertirlo.',
    siguiente: null,
  },
  transferencia: {
    situacion: 'Una papelería recibe los encargos como textos y convierte el primero.',
    codigo: ['resmas = ___', 'print(int(resmas[0]))'],
    pregunta: '¿Con qué lista se imprime un número sin error?',
    opciones: opciones(
      ['["dos", "2"]', 'Esta opción supone que basta con que haya algún número. Se convierte el primero.'],
      ['["2", "dos"]', 'El primer texto es "2" y se convierte; el segundo no se usa.', true],
      ['["2x", "4"]', 'Esta opción supone que int() descarta la x. Exige que todo el texto sea un número.'],
    ),
    esperado: '2',
  },
};

export const ejemplo: Capitulo = {
  id: 'panaderia',
  titulo: 'Pedidos de una panadería',
  tema: 'Fundamentos de Python',
  situacion: 'Una panadería anota como texto las docenas de cada pedido y calcula cuántos panes hornear.',
  terminos: [
    { termino: 'docenas', definicion: 'Lista con las docenas pedidas, anotadas en orden de llegada.' },
    { termino: 'turno', definicion: 'Nombre que guarda qué posición de la lista se consulta.' },
    { termino: 'pedido', definicion: 'Nombre que la línea 3 da al dato consultado.' },
    { termino: 'índice', definicion: 'Número que señala una posición de una lista. La primera es la 0.' },
    { termino: 'int()', definicion: 'Función que intenta convertir un texto en un número entero.' },
    { termino: 'ValueError', definicion: 'Aviso con el que Python detiene el programa cuando un valor no sirve para la operación.' },
  ],
  invitacion: '¿Cuántos panes salen de un pedido anotado como texto?',
  conceptos: ['listas', 'índices', 'conversión'],
  objetivo: 'Seguir un dato desde una lista hasta un cálculo y predecir el resultado.',
  variantePredeterminada: 'segundo',
  variantes: [segundo, escrito],
  ampliacion: {
    regla: 'int() convierte un texto solo si todo él representa un número entero.',
    errorFrecuente: 'Suponer que un número escrito con letras, como "dos", se convierte igual que "2".',
    ejemplo: 'int("8") * 12 da 96',
  },
  ayudaDocente: ['Pida señalar en la lista el dato que se va a convertir antes de calcular.'],
};
