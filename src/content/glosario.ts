import { congelar } from '../domain/congelar';

export const glosario: readonly { readonly termino: string; readonly ingles: string; readonly definicion: string }[] =
  congelar([
    { termino: 'Alias', ingles: 'alias', definicion: 'Otro nombre para la misma lista. Un cambio se ve con los dos nombres.' },
    { termino: 'Asignación', ingles: 'assignment', definicion: 'Da un nombre a un valor. No copia una lista.' },
    { termino: 'Cadena', ingles: 'string (str)', definicion: 'Texto. Puede contener cifras y sigue siendo texto.' },
    { termino: 'Conversión', ingles: 'type conversion', definicion: 'Crear un valor de otro tipo a partir de uno dado, como un número a partir de un texto.' },
    { termino: 'Copia superficial', ingles: 'shallow copy', definicion: 'Copia la lista, pero no las listas que haya dentro de ella.' },
    { termino: 'Entero', ingles: 'integer (int)', definicion: 'Número sin parte decimal.' },
    { termino: 'Excepción', ingles: 'exception', definicion: 'Error que detiene la línea y también el programa, salvo que el propio programa prevea qué hacer.' },
    { termino: 'Índice', ingles: 'index', definicion: 'Posición en una lista. Empieza en 0. Los negativos cuentan desde el final.' },
    { termino: 'Lista', ingles: 'list', definicion: 'Grupo de datos en orden que se puede modificar.' },
    { termino: 'Longitud', ingles: 'length', definicion: 'Cantidad de datos de una lista. El último índice es la longitud menos uno.' },
    { termino: 'Referencia', ingles: 'reference', definicion: 'La unión de un nombre con su dato en memoria.' },
    { termino: 'Salida', ingles: 'output', definicion: 'Texto que el programa muestra en la pantalla.' },
    { termino: 'Tipo', ingles: 'type', definicion: 'Clase de un valor. Decide qué hace cada operación con él.' },
  ]);
