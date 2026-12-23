import { buscar } from '../content/buscar';
import { congelar } from './congelar';
import { ConfiguracionInvalida } from './errores';
import type { Sesion } from './sesion';
import { generarTraza } from './traza';
import type { Traza } from './tipos';

/** Dos ejecuciones con un cursor común. La asignación directa va siempre a la izquierda. */
export interface Comparacion {
  readonly izquierda: Traza;
  readonly derecha: Traza;
  readonly cursor: number;
}
export type AccionComparacion =
  | { tipo: 'avanzar' }
  | { tipo: 'retroceder' }
  | { tipo: 'volver-a-l2' }
  | { tipo: 'saltar'; paso: number };

/** Empieza en el cursor de la sesión de origen, que no se modifica. */
export function crearComparacion(s: Sesion): Comparacion {
  const { variante } = buscar(s.capituloId, s.varianteId);
  if (!variante.comparacion) throw new ConfiguracionInvalida(`Sin comparación: ${s.capituloId}/${s.varianteId}`);
  const comparte = variante.instrucciones.some((i) => i.op === 'compartir');
  const [izquierda, derecha] = comparte
    ? [s.varianteId, variante.comparacion.con]
    : [variante.comparacion.con, s.varianteId];
  return congelar({
    izquierda: generarTraza(s.capituloId, izquierda),
    derecha: generarTraza(s.capituloId, derecha),
    cursor: s.cursor,
  });
}

export function reducirComparacion(c: Comparacion, a: AccionComparacion): Comparacion {
  const fin = Math.max(c.izquierda.pasos.length, c.derecha.pasos.length);
  const destino =
    a.tipo === 'avanzar' ? c.cursor + 1 : a.tipo === 'retroceder' ? c.cursor - 1 : a.tipo === 'saltar' ? a.paso : 2;
  if (Number.isNaN(destino)) return c;
  const cursor = Math.max(0, Math.min(Math.trunc(destino), fin));
  return cursor === c.cursor ? c : Object.freeze({ ...c, cursor });
}
