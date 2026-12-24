/** Ritmo de la reproducción. Puro: quien lo usa programa y cancela su propio temporizador. */
export type Velocidad = 0.5 | 1 | 2;

export const TRANSICION_MS = 1200;
export const PRIMER_PASO_MS = 300;

/** Lo que dura un paso en pantalla: la secuencia visual y el tiempo de leer su frase. */
export function esperaTrasPaso(frase: string, velocidad: Velocidad): number {
  const lectura = (1200 + 45 * frase.length) / velocidad;
  return TRANSICION_MS / velocidad + Math.max(1600, lectura);
}
