// Ejemplar de la forma `conversion`, con tres variantes. Las versiones no siguen el orden del arreglo ni la cadena
// «siguiente»: quien recorra un caso tiene que leer ambos de los datos.
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const variante = (d: {
  id: string;
  version: string;
  etiqueta: string;
  texto: string;
  convierte: boolean;
  opciones: readonly OpcionDef[];
  justificacion: string;
  salida: string | null;
  excepcion: 'ValueError' | null;
  idea: string;
  siguiente: { varianteId: string; texto: string } | null;
  retoCodigo: string[];
  retoOpciones: readonly OpcionDef[];
  retoSalida: string;
}): Variante => ({
  id: d.id,
  version: d.version,
  etiqueta: d.etiqueta,
  etiquetaNeutra: `Versión ${Number(d.version)}`,
  proposito: 'Seguir un dato escrito entre comillas hasta la salida.',
  consigna: `Con cuota_mes = "${d.texto}", ¿qué pasará?`,
  instrucciones: [
    { id: 'L1', op: 'asignar-literal', nombre: 'cuota_mes', valor: d.texto },
    d.convierte
      ? { id: 'L2', op: 'convertir-multiplicar', destino: 'cuota_tot', origen: 'cuota_mes', factor: 500 }
      : { id: 'L2', op: 'repetir', destino: 'cuota_tot', origen: 'cuota_mes', veces: 5 },
    { id: 'L3', op: 'imprimir', nombre: 'cuota_tot' },
  ],
  anotaciones: {
    L1: 'Guarda un texto en cuota_mes.',
    L2: d.convierte ? 'Aplica int() a cuota_mes y multiplica por 500.' : 'Aplica * 5 a cuota_mes.',
    L3: 'Muestra cuota_tot.',
  },
  datosPrevistos: [{ nombre: 'cuota_mes', texto: `"${d.texto}"` }],
  prediccion: prediccion({
    pausaTras: 'L1',
    pregunta: '¿Qué ocurrirá al terminar el programa?',
    pistas: ['Mira de qué tipo es cuota_mes.', 'Las comillas indican un texto.', 'Lee la línea 2 de dentro hacia fuera.'],
    evidenciaVisible: 'En memoria, cuota_mes aparece con su valor y su tipo.',
    comprobacion: 'Ejecuta la línea 2 y mira si aparece cuota_tot en memoria.',
    opciones: d.opciones,
    justificacion: d.justificacion,
    esperado: { salida: d.salida, excepcion: d.excepcion, listas: 0 },
  }),
  cierre: { idea: d.idea, siguiente: d.siguiente },
  transferencia: reto({
    situacion: 'Un estante anota como texto cuántas cajas tiene.',
    codigo: d.retoCodigo,
    pregunta: '¿Qué imprime este programa?',
    opciones: d.retoOpciones,
    esperado: d.retoSalida,
  }),
});

const NUMERO = 'Se muestra -61500, un número entero.';
const TEXTO = 'Se muestra 11111, como un texto.';
const FALLO = 'Se detiene con ValueError antes.';

const enCifras = variante({
  id: 'en-cifras',
  version: '02',
  etiqueta: 'int() con "-123"',
  texto: '-123',
  convierte: true,
  opciones: [
    [NUMERO, 'int() convierte "-123" en -123 y por 500 es -61500.', true],
    [TEXTO, 'Sin int() se repetiría el texto; aquí se convierte antes.'],
    [FALLO, 'El texto "-123" es un signo y dígitos: sí se convierte.'],
  ],
  justificacion: 'int() convierte "-123" en un número y el producto por 500 es -61500.',
  salida: '-61500',
  excepcion: null,
  idea: 'int() da el número escrito en el texto, así que cuota_tot recibe -61500.',
  siguiente: { varianteId: 'sin-convertir', texto: 'Probar sin int()' },
  retoCodigo: ['cajas = "4"', 'print(int(cajas) * 2)'],
  retoOpciones: [
    ['8', 'int() da 4 y 4 * 2 es 8.', true],
    ['44', 'Eso ocurre sin int().'],
    ['6', 'El signo * multiplica, no suma.'],
  ],
  retoSalida: '8',
});

const enLetras = variante({
  id: 'en-letras',
  version: '03',
  etiqueta: 'int() con letras',
  texto: 'mil-dos',
  convierte: true,
  opciones: [
    [NUMERO, 'int() no entiende números escritos con letras.'],
    ['Se repite el texto cinco veces.', 'El texto no llega a repetirse: int() va primero.'],
    [FALLO, 'int("mil-dos") no puede formar un número y la línea 2 se detiene.', true],
  ],
  justificacion: '"mil-dos" no está escrito con dígitos, así que int() lanza ValueError.',
  salida: null,
  excepcion: 'ValueError',
  idea: 'Con letras, como "mil-dos", int() no puede formar un número.',
  siguiente: null,
  retoCodigo: ['cajas = "7"', 'print(int(cajas))'],
  retoOpciones: [
    ['7', 'El texto está escrito con un dígito.', true],
    ['"7"', 'print() no muestra comillas y el dato ya es un número.'],
    ['siete', 'int() no escribe el número con letras.'],
  ],
  retoSalida: '7',
});

const sinConvertir = variante({
  id: 'sin-convertir',
  version: '01',
  etiqueta: 'Texto "1"',
  texto: '1',
  convierte: false,
  opciones: [
    [NUMERO, 'cuota_mes es un texto: * no calcula con él.'],
    [TEXTO, 'Un texto por 5 se repite cinco veces.', true],
    [FALLO, 'Python sí admite repetir un texto.'],
  ],
  justificacion: 'cuota_mes es un texto, así que * 5 lo repite: "11111".',
  salida: '11111',
  excepcion: null,
  idea: 'Un texto multiplicado por un entero se repite: "11111".',
  siguiente: { varianteId: 'en-letras', texto: 'Probar int() con letras' },
  retoCodigo: ['cajas = "4"', 'print(cajas * 2)'],
  retoOpciones: [
    ['44', 'El texto se repite dos veces.', true],
    ['8', 'No hay int(): el dato sigue siendo un texto.'],
    ['6', 'El signo * no suma.'],
  ],
  retoSalida: '44',
});

export const conversion: Capitulo = {
  id: 'cuaderno-de-cuotas',
  titulo: 'Cuotas anotadas en un cuaderno',
  tema: 'Fundamentos de Python',
  situacion: 'Un cuaderno anota como texto las cuotas y un programa las multiplica.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'cadena', definicion: 'Otro nombre para un texto. Una cadena vacía, "", no tiene ningún carácter.' },
    { termino: 'cuota_mes', definicion: 'Nombre del dato anotado.', lineas: ['L1', 'L2'] },
    { termino: 'cuota_tot', definicion: 'Nombre que la línea 2 da a lo calculado.', lineas: ['L2', 'L3'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Se dice que apunta a ese dato.', lineas: ['L1'] },
    { termino: 'texto (str)', definicion: 'Dato escrito entre comillas.', lineas: ['L1'] },
    { termino: 'entero (int)', definicion: 'Número sin parte decimal. Se escribe con dígitos, las cifras del 0 al 9.', lineas: ['L2'] },
    { termino: '*', definicion: 'Con un número multiplica; con un texto lo repite.', lineas: ['L2'] },
    { termino: 'int()', definicion: 'Orden que intenta convertir un texto en un número entero.', lineas: ['L2'] },
    { termino: 'ValueError', definicion: 'Excepción que aparece cuando un valor no sirve para la operación.', lineas: ['L2'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.', lineas: ['L2'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'comillas', definicion: 'Signos, " o \', que delimitan un texto: marcan dónde empieza y dónde acaba.' },
    { termino: 'conversión explícita', definicion: 'Convertir un dato porque el programa lo pide, con una orden como int(). Python no lo hace solo.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L3'] },
  ],
  invitacion: '¿Qué cambia si un dato está escrito entre comillas?',
  conceptos: ['texto y entero', 'conversión'],
  objetivo: 'Seguir un dato de tipo texto hasta lo que muestra el programa.',
  variantePredeterminada: 'en-cifras',
  variantes: [enCifras, enLetras, sinConvertir],
  ampliacion: {
    regla: 'El tipo del dato decide qué hace el signo *.',
    errorFrecuente: 'Creer que un texto con dígitos ya es un número.',
    ejemplo: '"ab" * 2 da "abab".',
  },
  ayudaDocente: ['Pide decir el tipo de cuota_mes antes de ejecutar la línea 2.'],
};
