// Los términos que comparten los casos de NumPy y pandas.
import type { SentenciaId } from '../domain/tipos';
import type { Termino } from './tipos';

export const TEMA_DATOS = 'Arreglos, matrices y tablas';

export const importar = (modulo: 'NumPy' | 'pandas', corto: 'np' | 'pd'): Termino => ({
  termino: `import`, // con comillas simples parecería una importación a tests/pureza.test.ts
  definicion: `Orden que carga un módulo: un archivo con herramientas ya hechas. as le da un nombre corto. Aquí carga ${modulo} con el nombre ${corto}.`,
  lineas: ['L1'],
});
export const igual = (...lineas: SentenciaId[]): Termino => ({
  termino: '=', definicion: 'El signo de asignar: da a lo que está a la derecha el nombre que está a la izquierda.', lineas,
});
export const imprimir = (linea: SentenciaId): Termino => ({
  termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: [linea],
});
export const lista = (...lineas: SentenciaId[]): Termino => ({
  termino: 'lista', definicion: 'Grupo ordenado de datos, cada uno un elemento, escrito entre corchetes [ ]. En el dibujo, cada uno ocupa una celda.', lineas,
});
/** Los que nombra la interfaz en cualquier caso. */
export const GENERALES: readonly Termino[] = [
  { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Se dice que el nombre «apunta» a una lista o a una tabla cuando sirve para llegar a ella.' },
  { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
  { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
  { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
  { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
];
