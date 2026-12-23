import { buscar, buscarCapitulo } from '../content/buscar';
import { generarTraza, puntoPrediccion } from './traza';
import type { ModoId } from './tipos';

export interface Sesion {
  readonly capituloId: string;
  readonly varianteId: string;
  readonly modo: ModoId;
  readonly cursor: number;
  readonly reproduciendo: boolean;
  readonly velocidad: 0.5 | 1 | 2;
  readonly pausarEnPrediccion: boolean; // por defecto true
  readonly evaluacion: 'bloqueada' | 'revelada' | null; // null fuera de evaluación
  readonly opcionElegida: string | null;
}
export type AccionSesion =
  | { tipo: 'reproducir' }
  | { tipo: 'pausar' }
  | { tipo: 'avanzar' }
  | { tipo: 'retroceder' }
  | { tipo: 'saltar'; paso: number }
  | { tipo: 'reiniciar' }
  | { tipo: 'velocidad'; valor: 0.5 | 1 | 2 }
  | { tipo: 'tic' } // avance automático; ignorado si no reproduce
  | { tipo: 'variante'; id: string }
  | { tipo: 'modo'; id: ModoId }
  | { tipo: 'pausar-en-prediccion'; valor: boolean }
  | { tipo: 'elegir'; opcion: string }
  | { tipo: 'revelar' }
  | { tipo: 'nueva-prediccion' };

const total = (s: Sesion): number => generarTraza(s.capituloId, s.varianteId).pasos.length;
const prediccionEn = (s: Sesion): number => puntoPrediccion(s.capituloId, s.varianteId);
const esOpcion = (s: Sesion, id: string): boolean =>
  buscar(s.capituloId, s.varianteId).variante.prediccion.opciones.some((o) => o.id === id);

/** Líneas del programa (no pasos de la traza: tras una excepción hay menos pasos que líneas). */
export function lineasDe(s: Sesion): number {
  return buscar(s.capituloId, s.varianteId).variante.instrucciones.length;
}

export function comparacionDisponible(s: Sesion): boolean {
  return (
    buscar(s.capituloId, s.varianteId).variante.comparacion !== undefined &&
    s.modo !== 'evaluacion' &&
    s.cursor >= 3 &&
    !s.reproduciendo
  );
}

export function limite(s: Sesion): number {
  return s.evaluacion === 'bloqueada' ? prediccionEn(s) : total(s);
}

const bloquear = (s: Sesion): Sesion => ({
  ...s,
  evaluacion: 'bloqueada',
  cursor: prediccionEn(s),
  reproduciendo: false,
  opcionElegida: null,
});

export function crearSesion(i: {
  capituloId: string;
  varianteId?: string;
  modo?: ModoId;
  evaluacion?: 'bloqueada' | 'revelada';
  opcionElegida?: string | null;
}): Sesion {
  const varianteId = i.varianteId ?? buscarCapitulo(i.capituloId).variantePredeterminada;
  buscar(i.capituloId, varianteId);
  const s: Sesion = {
    capituloId: i.capituloId,
    varianteId,
    modo: i.modo ?? 'presentacion',
    cursor: 0,
    reproduciendo: false,
    velocidad: 1,
    pausarEnPrediccion: true,
    evaluacion: null,
    opcionElegida: null,
  };
  if (s.modo !== 'evaluacion') return s;
  return {
    ...bloquear(s),
    evaluacion: i.evaluacion ?? 'bloqueada',
    opcionElegida: i.opcionElegida && esOpcion(s, i.opcionElegida) ? i.opcionElegida : null,
  };
}

function mover(s: Sesion, cursor: number): Sesion {
  return cursor === s.cursor && !s.reproduciendo ? s : { ...s, cursor, reproduciendo: false };
}

export function reducir(s: Sesion, a: AccionSesion): Sesion {
  const bloqueada = s.evaluacion === 'bloqueada';
  switch (a.tipo) {
    case 'reproducir':
      if (s.reproduciendo || (bloqueada && s.cursor >= limite(s))) return s;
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
      const pausa = s.evaluacion === null && s.pausarEnPrediccion && cursor === prediccionEn(s);
      return { ...s, cursor, reproduciendo: cursor < fin && !pausa };
    }
    case 'variante': {
      if (a.id === s.varianteId) return s;
      buscar(s.capituloId, a.id);
      const nueva: Sesion = { ...s, varianteId: a.id, cursor: 0, reproduciendo: false, opcionElegida: null };
      return s.modo === 'evaluacion' ? bloquear(nueva) : nueva;
    }
    case 'modo':
      if (a.id === s.modo || bloqueada) return s;
      if (a.id === 'evaluacion') return bloquear({ ...s, modo: a.id });
      return { ...s, modo: a.id, reproduciendo: false, evaluacion: null, opcionElegida: null };
    case 'pausar-en-prediccion':
      return a.valor === s.pausarEnPrediccion ? s : { ...s, pausarEnPrediccion: a.valor };
    case 'elegir':
      if (!bloqueada || a.opcion === s.opcionElegida || !esOpcion(s, a.opcion)) return s;
      return { ...s, opcionElegida: a.opcion };
    case 'revelar':
      return bloqueada ? { ...s, evaluacion: 'revelada', cursor: prediccionEn(s), reproduciendo: false } : s;
    case 'nueva-prediccion':
      return s.evaluacion === 'revelada' ? bloquear(s) : s;
  }
}
