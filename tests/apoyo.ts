// Datos comunes: la matriz esperada y la copia de la referencia CPython (la vigila verify:python).
import { readFileSync } from 'node:fs';

export interface FilaMatriz {
  capitulo: string;
  variante: string;
  predeterminada: boolean;
  codigo: string[];
  pasos: number;
  pausa: number;
  salida: string[];
  excepcion: { clase: string; linea: number; mensaje: string } | null;
  final: Record<string, unknown>;
  contenedores: Record<string, string>;
}
export interface PasoReferencia {
  linea: number;
  nombres: { nombre: string; tipo: string; valor: unknown; lista?: string }[];
  listas: Record<string, { elementos: { tipo: string; valor: unknown }[] }>;
  salida: string[];
  excepcion: { clase: string; linea: number; mensaje: string } | null;
}

const leer = (nombre: string) => JSON.parse(readFileSync(new URL(`./fixtures/${nombre}`, import.meta.url), 'utf8'));

export const matriz: FilaMatriz[] = leer('matriz-dsp1.json');
const referencia: { variantes: { capitulo: string; variante: string; pasos: PasoReferencia[] }[] } =
  leer('referencia-cpython.json');

export function pasosReferencia(capitulo: string, variante: string): PasoReferencia[] {
  const v = referencia.variantes.find((x) => x.capitulo === capitulo && x.variante === variante);
  if (!v) throw new Error(`La referencia no tiene ${capitulo}/${variante}`);
  return v.pasos;
}

export const casos = matriz.map((m) => ({ ...m, nombre: `${m.capitulo}/${m.variante}` }));
