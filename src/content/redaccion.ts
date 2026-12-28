// Auxiliares de redacción de los casos escritos en su propio archivo.
import type { Opcion, Prediccion, Transferencia } from './tipos';

export type OpcionDef = readonly [texto: string, explicacion: string, correcta?: true];

/** El id depende solo del orden, nunca de si la opción es correcta. */
export const opciones = (defs: readonly OpcionDef[]): Opcion[] =>
  defs.map(([texto, explicacion, correcta], n) => ({
    id: `o${n + 1}`,
    texto,
    explicacion,
    correcta: correcta === true,
  }));

/** La respuesta es siempre el texto de la opción marcada como correcta. */
export function prediccion(
  p: Omit<Prediccion, 'opciones' | 'respuesta'> & { readonly opciones: readonly OpcionDef[] },
): Prediccion {
  const lista = opciones(p.opciones);
  return { ...p, opciones: lista, respuesta: lista.find((o) => o.correcta)!.texto };
}

/** En `codigo`, `___` es el hueco que completa la opción correcta. */
export function reto(t: Omit<Transferencia, 'opciones'> & { readonly opciones: readonly OpcionDef[] }): Transferencia {
  return { ...t, opciones: opciones(t.opciones) };
}
