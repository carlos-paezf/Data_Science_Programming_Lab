// Leer y escribir el estado: lo comparten las operaciones de Python (traza.ts) y las de NumPy y pandas (datos.ts).
import { ConfiguracionInvalida } from './errores';
import { valorDeNombre } from './formato';
import type { Detalle, Escalar, Estado, Lista, ListaId, Valor } from './tipos';

export interface Resultado {
  readonly estado: Estado;
  readonly detalle: Detalle;
  readonly accion: string;
  readonly lecturas: readonly string[];
  readonly destino: string | null;
  readonly cambio: string | null;
}

export const escalar = (v: string | number): Escalar =>
  typeof v === 'string' ? { tipo: 'str', valor: v } : { tipo: 'int', valor: v };

export function leer(e: Estado, nombre: string): Valor {
  const v = valorDeNombre(e, nombre);
  if (!v) throw new ConfiguracionInvalida(`Nombre sin definir: ${nombre}`);
  return v;
}

export function leerTipo<T extends Valor['tipo']>(e: Estado, nombre: string, tipo: T): Extract<Valor, { tipo: T }> {
  const v = leer(e, nombre);
  if (v.tipo !== tipo) throw new ConfiguracionInvalida(`${nombre} debe ser ${tipo}`);
  return v as Extract<Valor, { tipo: T }>;
}

export const lista = (e: Estado, id: ListaId): Lista => e.listas.find((l) => l.id === id)!;

/** Crea o reasigna en el ámbito activo. */
export function vincular(e: Estado, nombre: string, valor: Valor): Estado {
  const nuevo = { nombre, valor };
  const en = (nombres: Estado['nombres']) =>
    nombres.some((n) => n.nombre === nombre) ? nombres.map((n) => (n.nombre === nombre ? nuevo : n)) : [...nombres, nuevo];
  return e.marco ? { ...e, marco: { ...e.marco, nombres: en(e.marco.nombres) } } : { ...e, nombres: en(e.nombres) };
}

export function crearLista(e: Estado, elementos: readonly Escalar[]): { estado: Estado; id: ListaId } {
  const id = (['A', 'B'] as const)[e.listas.length];
  if (!id) throw new ConfiguracionInvalida('Se admiten como máximo dos listas');
  return { estado: { ...e, listas: [...e.listas, { id, elementos: [...elementos] }] }, id };
}
