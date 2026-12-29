import { buscar, buscarCapitulo } from '../content/buscar';
import { definicionDeComparacion } from './alineacion';
import { aplanar } from './programa';
import { cotaEstructural, generarTraza, pasoDe, puntoPrediccion } from './traza';
import type { ModoId } from './tipos';

/** El modo de un enlace que no lo nombra. */
export const MODO_POR_DEFECTO: ModoId = 'presentacion';

/** `vista`: se abrió la explicación sin responder, o ya se vio el resultado. */
export type Resolucion = 'pendiente' | 'comprobada' | 'vista';

export interface Sesion {
  readonly capituloId: string;
  readonly varianteId: string;
  readonly modo: ModoId;
  readonly cursor: number;
  readonly reproduciendo: boolean;
  readonly velocidad: 0.5 | 1 | 2;
  readonly resolucion: Resolucion;
  readonly opcionElegida: string | null;
  readonly pistas: number; // cuántas pistas se han pedido
}
export type ModoPractica = Exclude<ModoId, 'presentacion'>;
/** Lo que se guarda de una práctica. */
export interface Intento {
  readonly cursor: number;
  readonly resolucion: Resolucion;
  readonly opcion: string | null;
  readonly pistas: number;
}
/** Lo guardado de un caso: un intento por versión y modo. */
export type Practicas = Readonly<Record<string, Partial<Record<ModoPractica, Intento>>>>;
export type AccionSesion =
  | { tipo: 'reproducir' }
  | { tipo: 'pausar' }
  | { tipo: 'avanzar' }
  | { tipo: 'retroceder' }
  | { tipo: 'saltar'; paso: number }
  | { tipo: 'reiniciar' }
  | { tipo: 'velocidad'; valor: 0.5 | 1 | 2 }
  | { tipo: 'tic' } // avance automático; ignorado si no reproduce
  /** `guardado`: lo que hay del caso, para retomarlo al entrar en una práctica. */
  | { tipo: 'variante'; id: string; guardado?: Practicas }
  | { tipo: 'modo'; id: ModoId; guardado?: Practicas }
  | { tipo: 'elegir'; opcion: string }
  | { tipo: 'comprobar' }
  | { tipo: 'ver-explicacion' }
  | { tipo: 'reintentar' }
  | { tipo: 'pedir-pista' }
  | { tipo: 'volver-a-estudiar'; guardado?: Practicas };

const total = (s: Sesion): number => generarTraza(s.capituloId, s.varianteId).pasos.length;
const prediccionEn = (s: Sesion): number => puntoPrediccion(s.capituloId, s.varianteId);
const prediccionDe = (s: Sesion) => buscar(s.capituloId, s.varianteId).variante.prediccion;
/** Estudiar y autoevaluación detienen el avance en la predicción; Presentación no. */
const hayCompuerta = (s: Sesion): boolean => s.modo !== 'presentacion';
const porResolver = (s: Sesion): boolean => hayCompuerta(s) && s.resolucion === 'pendiente';

/** Líneas del programa (no pasos de la traza: con ciclos hay más, tras una excepción menos). */
export function lineasDe(s: Sesion): number {
  return aplanar(buscar(s.capituloId, s.varianteId).variante.instrucciones).length;
}

/** No queda nada que proteger: en Presentación, nunca lo hay. */
export function resuelta(s: Sesion): boolean {
  return s.modo === 'presentacion' || s.resolucion !== 'pendiente';
}

/** Máximo del deslizador. Antes de resolver, y si el programa falla, no distingue variantes. */
export function recorridoVisible(s: Sesion): number {
  const traza = generarTraza(s.capituloId, s.varianteId);
  if (resuelta(s) && !traza.pasos.at(-1)?.estado.excepcion) return traza.pasos.length;
  const { variantes } = buscarCapitulo(s.capituloId);
  return Math.max(...variantes.map((v) => cotaEstructural(v.instrucciones, generarTraza(s.capituloId, v.id))));
}

export function comparacionDisponible(s: Sesion): boolean {
  const definicion = definicionDeComparacion(s.capituloId, s.varianteId);
  return (
    definicion !== null &&
    s.modo !== 'evaluacion' &&
    !s.reproduciendo &&
    s.cursor >= pasoDe(generarTraza(s.capituloId, s.varianteId), definicion.desde)
  );
}

/** El cursor nunca pasa de aquí. */
export function limite(s: Sesion): number {
  return porResolver(s) ? prediccionEn(s) : total(s);
}

/** Variante sin empezar: en evaluación, directamente en la predicción. */
function alEmpezar(s: Sesion, varianteId: string): Sesion {
  const nueva: Sesion = {
    ...s,
    varianteId,
    cursor: 0,
    reproduciendo: false,
    resolucion: 'pendiente',
    opcionElegida: null,
    pistas: 0,
  };
  return s.modo === 'evaluacion' ? { ...nueva, cursor: prediccionEn(nueva) } : nueva;
}

export function crearSesion(i: { capituloId: string; varianteId?: string; modo?: ModoId }): Sesion {
  const varianteId = i.varianteId ?? buscarCapitulo(i.capituloId).variantePredeterminada;
  buscar(i.capituloId, varianteId);
  const base: Sesion = {
    capituloId: i.capituloId,
    varianteId,
    modo: i.modo ?? MODO_POR_DEFECTO,
    cursor: 0,
    reproduciendo: false,
    velocidad: 1,
    resolucion: 'pendiente',
    opcionElegida: null,
    pistas: 0,
  };
  return alEmpezar(base, varianteId);
}

/** Empezar o retomar una práctica: el intento de esa versión y modo, o el inicio del modo. */
export function practicar(
  s: Pick<Sesion, 'capituloId' | 'varianteId' | 'velocidad'>,
  modo: ModoPractica,
  guardado?: Practicas,
): Sesion {
  const { capituloId, varianteId, velocidad } = s;
  const nueva: Sesion = { ...crearSesion({ capituloId, varianteId, modo }), velocidad };
  const intento = guardado?.[varianteId]?.[modo];
  if (!intento) return nueva;
  const { cursor, resolucion, opcion: opcionElegida, pistas } = intento;
  return { ...nueva, cursor, resolucion, opcionElegida, pistas };
}

function cambiarModo(s: Sesion, modo: ModoId, guardado?: Practicas): Sesion {
  if (modo === s.modo) return s;
  // Presentación no conserva rastro de la práctica.
  if (modo === 'presentacion')
    return { ...s, modo, reproduciendo: false, resolucion: 'pendiente', opcionElegida: null, pistas: 0 };
  // Sin estudio de la versión, se sigue desde la autoevaluación que se deja; sin responder, en la pausa y limpia.
  if (s.modo === 'evaluacion' && !guardado?.[s.varianteId]?.exploracion) {
    const sigue: Sesion = { ...s, modo, reproduciendo: false };
    return s.resolucion === 'pendiente' ? { ...sigue, cursor: prediccionEn(s), opcionElegida: null, pistas: 0 } : sigue;
  }
  return practicar(s, modo, guardado);
}

function mover(s: Sesion, cursor: number): Sesion {
  return cursor === s.cursor && !s.reproduciendo ? s : { ...s, cursor, reproduciendo: false };
}

/** Deja la predicción en el estado pedido, en el paso de la predicción. */
function resolver(s: Sesion, resolucion: Resolucion, opcionElegida: string | null): Sesion {
  return { ...s, resolucion, opcionElegida, cursor: prediccionEn(s), reproduciendo: false };
}

export function reducir(s: Sesion, a: AccionSesion): Sesion {
  switch (a.tipo) {
    case 'reproducir':
      if (s.reproduciendo || (porResolver(s) && s.cursor >= limite(s))) return s;
      return { ...s, cursor: s.cursor >= limite(s) ? 0 : s.cursor, reproduciendo: true };
    case 'pausar':
      return s.reproduciendo ? { ...s, reproduciendo: false } : s;
    case 'avanzar':
      return mover(s, Math.min(s.cursor + 1, limite(s)));
    case 'retroceder':
      return mover(s, Math.max(s.cursor - 1, 0));
    case 'saltar':
      return Number.isNaN(a.paso) ? s : mover(s, Math.max(0, Math.min(Math.trunc(a.paso), limite(s))));
    case 'reiniciar':
      return mover(s, 0);
    case 'velocidad':
      return a.valor === s.velocidad ? s : { ...s, velocidad: a.valor };
    case 'tic': {
      if (!s.reproduciendo) return s;
      const fin = limite(s);
      const cursor = Math.min(s.cursor + 1, fin);
      return { ...s, cursor, reproduciendo: cursor < fin };
    }
    case 'variante':
      if (a.id === s.varianteId) return s;
      buscar(s.capituloId, a.id);
      return s.modo === 'presentacion' ? alEmpezar(s, a.id) : practicar({ ...s, varianteId: a.id }, s.modo, a.guardado);
    case 'modo':
      return cambiarModo(s, a.id, a.guardado);
    case 'elegir':
      if (!porResolver(s) || !prediccionDe(s).opciones.some((o) => o.id === a.opcion)) return s;
      return a.opcion === s.opcionElegida && !s.reproduciendo
        ? s
        : { ...s, opcionElegida: a.opcion, reproduciendo: false };
    case 'comprobar':
      return porResolver(s) && s.opcionElegida !== null ? resolver(s, 'comprobada', s.opcionElegida) : s;
    case 'ver-explicacion':
      return porResolver(s) ? resolver(s, 'vista', null) : s;
    case 'reintentar':
      return hayCompuerta(s) && s.resolucion !== 'pendiente' ? { ...resolver(s, 'pendiente', null), pistas: 0 } : s;
    case 'pedir-pista':
      return porResolver(s) && s.pistas < prediccionDe(s).pistas.length ? { ...s, pistas: s.pistas + 1 } : s;
    case 'volver-a-estudiar':
      return s.modo === 'evaluacion' ? cambiarModo(s, 'exploracion', a.guardado) : s;
  }
}
