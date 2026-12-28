/** Lado en el que se dibuja la celda que no existe, respecto de las celdas de la lista. */
export type LadoAusente = 'antes' | 'despues';

/** Un índice negativo queda antes del primer elemento; si la lista está vacía no hay «antes» y va después. */
export function ladoAusente(indice: number, longitud: number): LadoAusente {
  return indice < 0 && longitud > 0 ? 'antes' : 'despues';
}
