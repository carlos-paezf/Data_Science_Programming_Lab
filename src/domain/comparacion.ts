import type { ComparacionDef } from '../content/tipos';
import { alinear, definicionDeComparacion, momentoDe, type LadoMomento, type Momento } from './alineacion';
import { congelar } from './congelar';
import { ConfiguracionInvalida } from './errores';
import type { Sesion } from './sesion';
import { generarTraza, pasoDe } from './traza';
import type { Traza } from './tipos';

/** Dos ejecuciones con un cursor común, que cuenta momentos: 0 es antes de empezar. */
export interface Comparacion {
  readonly definicion: ComparacionDef;
  readonly izquierda: Traza;
  readonly derecha: Traza;
  readonly momentos: readonly Momento[];
  readonly retorno: number; // momento al que vuelve `volver-al-retorno`
  readonly cursor: number;
}
export type AccionComparacion =
  | { tipo: 'avanzar' }
  | { tipo: 'retroceder' }
  | { tipo: 'volver-al-retorno' }
  | { tipo: 'saltar'; paso: number };

/** Abre en el momento del cursor de la sesión de origen, que no se modifica. */
export function crearComparacion(s: Sesion): Comparacion {
  const definicion = definicionDeComparacion(s.capituloId, s.varianteId);
  if (!definicion) throw new ConfiguracionInvalida(`Sin comparación: ${s.capituloId}/${s.varianteId}`);
  const [a, b] = definicion.variantes;
  const [izquierda, derecha] = [generarTraza(s.capituloId, a), generarTraza(s.capituloId, b)];
  const momentos = alinear(izquierda, derecha);
  return congelar({
    definicion,
    izquierda,
    derecha,
    momentos,
    retorno: momentoDe(momentos, 'izquierda', pasoDe(izquierda, definicion.retorno)),
    cursor: momentoDe(momentos, s.varianteId === a ? 'izquierda' : 'derecha', s.cursor),
  });
}

/** Qué paso muestra cada lado en el momento actual y si ese lado lo omite. */
export function ladosEn(c: Comparacion): { readonly izquierda: LadoMomento; readonly derecha: LadoMomento } {
  const momento = c.momentos[c.cursor - 1];
  const inicio = { paso: 0, omite: false };
  return momento ?? { izquierda: inicio, derecha: inicio };
}

export function reducirComparacion(c: Comparacion, a: AccionComparacion): Comparacion {
  const destino =
    a.tipo === 'avanzar' ? c.cursor + 1 : a.tipo === 'retroceder' ? c.cursor - 1 : a.tipo === 'saltar' ? a.paso : c.retorno;
  if (Number.isNaN(destino)) return c;
  const cursor = Math.max(0, Math.min(Math.trunc(destino), c.momentos.length));
  return cursor === c.cursor ? c : Object.freeze({ ...c, cursor });
}
