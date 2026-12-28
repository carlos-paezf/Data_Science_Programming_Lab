// De aquí salen lo visible y lo anunciado en cada estado de la sesión.
import { buscar } from '../content/buscar';
import { esLineal } from './programa';
import { lineasDe, type Sesion } from './sesion';
import type { Detalle } from './tipos';
import { generarTraza, operacionEn, puntoPrediccion, siguienteDe } from './traza';

export type Fase = 'inicio' | 'avance' | 'pregunta' | 'respuesta' | 'cierre';

/** La única acción principal de cada estado. */
export type Principal =
  /** `vuelve`: el paso no ejecuta la línea, regresa a ella a recibir el valor. */
  | { readonly tipo: 'avanzar'; readonly linea: number; readonly vuelve: boolean }
  | { readonly tipo: 'comprobar'; readonly falta: boolean } // falta: no hay opción elegida
  | { readonly tipo: 'siguiente'; readonly varianteId: string; readonly texto: string }
  | { readonly tipo: 'otro-caso' };

const total = (s: Sesion): number => generarTraza(s.capituloId, s.varianteId).pasos.length;

export function faseDe(s: Sesion): Fase {
  if (s.modo === 'evaluacion' && s.resolucion === 'pendiente') return 'pregunta';
  if (s.cursor === puntoPrediccion(s.capituloId, s.varianteId)) {
    if (s.modo !== 'presentacion') return s.resolucion === 'pendiente' ? 'pregunta' : 'respuesta';
    if (s.pausarEnPrediccion && !s.reproduciendo) return 'pregunta';
  }
  if (s.cursor === 0) return 'inicio';
  return s.cursor === total(s) ? 'cierre' : 'avance';
}

export function principalDe(s: Sesion): Principal {
  const p = puntoPrediccion(s.capituloId, s.varianteId);
  if (s.modo !== 'presentacion' && s.resolucion === 'pendiente') {
    const evaluacion = s.modo === 'evaluacion';
    if (evaluacion && s.opcionElegida !== null) return { tipo: 'comprobar', falta: false };
    if (s.cursor === p) return { tipo: 'comprobar', falta: s.opcionElegida === null };
  }
  const proxima = siguienteDe(generarTraza(s.capituloId, s.varianteId), s.cursor);
  if (proxima) return { tipo: 'avanzar', linea: Number(proxima.sentencia.slice(1)), vuelve: proxima.didactico };
  const { siguiente } = buscar(s.capituloId, s.varianteId).variante.cierre;
  return siguiente ? { tipo: 'siguiente', ...siguiente } : { tipo: 'otro-caso' };
}

/** Dónde está la ejecución. Nunca dice cuántos pasos habrá. */
export function contadorDe(s: Sesion): string {
  const operacion = operacionEn(generarTraza(s.capituloId, s.varianteId), s.cursor);
  if (!operacion) return `Sin ejecutar · ${lineasDe(s)} líneas`;
  const linea = operacion.sentencia.slice(1);
  if (esLineal(buscar(s.capituloId, s.varianteId).variante.instrucciones)) return `Línea ${linea} de ${lineasDe(s)}`;
  const vuelta = operacion.vuelta === null ? '' : ` · vuelta ${operacion.vuelta}`;
  return `Paso ${s.cursor} · línea ${linea}${vuelta}`;
}

export type DetalleIndice = Extract<Detalle, { clase: 'leer-indice' | 'escribir-indice' }>;

const CANTIDADES = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const ORDINALES = ['primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];

/** Qué señala el índice, en palabras y sin fórmulas. */
export function explicarIndice({ longitud, indice, posicion }: DetalleIndice): string {
  if (longitud === 0) return 'La lista no tiene elementos: ningún índice señala uno.';
  const hay = `Hay ${CANTIDADES[longitud] ?? longitud} ${longitud === 1 ? 'elemento' : 'elementos'}`;
  if (posicion === null) {
    const posiciones = Array.from({ length: longitud }, (_, n) => n);
    const donde =
      longitud === 1 ? 'en la posición 0' : `en las posiciones ${posiciones.slice(0, -1).join(', ')} y ${longitud - 1}`;
    return `${hay}, ${donde}. No hay ninguno en el índice ${indice}.`;
  }
  const cual = ORDINALES[posicion] ?? `de la posición ${posicion}`;
  return indice < 0
    ? `${hay}. El índice ${indice} cuenta desde el final y señala el ${cual}.`
    : `${hay}. El índice ${indice} señala el ${cual}.`;
}
