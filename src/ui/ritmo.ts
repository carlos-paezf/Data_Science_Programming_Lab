/** Ritmo de la reproducción. Puro: quien lo usa programa y cancela su propio temporizador. */
export type Velocidad = 0.5 | 1 | 2;

export const TRANSICION_MS = 1200;
export const PRIMER_PASO_MS = 300;

type Cuenta = Record<'nombres' | 'listas' | 'impresiones', number>;

/**
 * Lo que cada métrica muestra hasta que aparece su elemento: su valor anterior, o null si cambia
 * desde el inicio. Los nombres y la salida entran más tarde; las cajas de las listas, al instante.
 */
export function cuentaPrevia(antes: Cuenta | null, despues: Cuenta): Record<keyof Cuenta, number | null> {
  const de = (k: keyof Cuenta) => (antes && antes[k] !== despues[k] ? antes[k] : null);
  return { nombres: de('nombres'), listas: null, impresiones: de('impresiones') };
}

/** Lo que dura un paso en pantalla: la secuencia visual y el tiempo de leer su frase. */
export function esperaTrasPaso(frase: string, velocidad: Velocidad): number {
  const lectura = (1200 + 45 * frase.length) / velocidad;
  return TRANSICION_MS / velocidad + Math.max(1600, lectura);
}
