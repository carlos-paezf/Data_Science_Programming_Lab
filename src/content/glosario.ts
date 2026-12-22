import { congelar } from '../domain/congelar';

export const glosario: readonly { readonly termino: string; readonly ingles: string; readonly definicion: string }[] =
  congelar([
    { termino: 'Alias', ingles: 'alias', definicion: 'Otro nombre para el mismo objeto. Un cambio en el objeto se ve desde ambos.' },
    { termino: 'Asignación', ingles: 'assignment', definicion: 'Vincula un nombre con un valor. No copia una lista.' },
    { termino: 'Cadena', ingles: 'string (str)', definicion: 'Texto. Puede contener dígitos y sigue siendo texto.' },
    { termino: 'Conversión', ingles: 'type conversion', definicion: 'Crear un valor de otro tipo a partir de uno dado, por ejemplo con int().' },
    { termino: 'Copia superficial', ingles: 'shallow copy', definicion: 'Copia el contenedor, no los objetos anidados que contiene.' },
    { termino: 'Entero', ingles: 'integer (int)', definicion: 'Número sin parte decimal.' },
    { termino: 'Excepción', ingles: 'exception', definicion: 'Error que interrumpe la sentencia y, si no se trata, el programa.' },
    { termino: 'Índice', ingles: 'index', definicion: 'Posición de un elemento. Empieza en 0. Los negativos cuentan desde el final.' },
    { termino: 'Lista', ingles: 'list', definicion: 'Secuencia ordenada de elementos que se puede modificar.' },
    { termino: 'Longitud', ingles: 'length', definicion: 'Cantidad n de elementos. Si n ≥ 1, el último índice es n - 1. La vacía no tiene índices válidos.' },
    { termino: 'Referencia', ingles: 'reference', definicion: 'Vínculo de un nombre con un objeto en memoria.' },
    { termino: 'Salida', ingles: 'output', definicion: 'Texto que el programa muestra, por ejemplo con print().' },
    { termino: 'Tipo', ingles: 'type', definicion: 'Clase de un valor. Decide qué hace cada operación con él.' },
  ]);
