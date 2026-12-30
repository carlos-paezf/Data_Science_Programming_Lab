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

export interface FilaMatriz2 {
  capitulo: string;
  variante: string;
  predeterminada: boolean;
  codigo: string[];
  lineas: number[];
  vueltas: (number | null)[];
  pausa: { linea: string; visita: number; paso: number };
  salida: string[];
  excepcion: { clase: string; linea: number; mensaje: string } | null;
  final: Record<string, { tipo: string; valor: unknown; objeto?: string }>;
}
interface NombreReferencia {
  nombre: string;
  tipo: string;
  valor?: unknown;
  lista?: string;
  tupla?: string;
  diccionario?: string;
  funcion?: string;
  parametros?: string[];
}
export interface VisitaReferencia {
  linea: number;
  vuelta: number | null;
  nombres: NombreReferencia[];
  listas: Record<string, unknown[]>;
  tuplas: Record<string, unknown[]>;
  diccionarios: Record<string, unknown[]>;
  local: { funcion: string; nombres: NombreReferencia[]; devuelto: unknown } | null;
  salida: string[];
  excepcion: { clase: string; linea: number; mensaje: string } | null;
}
export const matriz2: FilaMatriz2[] = leer('matriz-dsp2.json');
export const referencia2: {
  variantes: { capitulo: string; variante: string; pasos: VisitaReferencia[]; alVolver: VisitaReferencia | null }[];
} = leer('referencia-cpython-dsp2.json');
export const casos2 = matriz2.map((m) => ({ ...m, nombre: `${m.capitulo}/${m.variante}` }));

// ---- DSP-3 (NumPy y pandas) ----
export interface FilaMatriz3 {
  capitulo: string;
  variante: string;
  version: string;
  predeterminada: boolean;
  codigo: string[];
  lineas: number[];
  pausa: number;
  salida: string[];
  final: Record<string, unknown>;
  procedencia: Record<string, Record<string, string[]>>;
}
export interface DatoReferencia {
  id: string;
  clase: string;
  dtype?: string;
  forma?: number[];
  celdas?: number[];
  indice?: number[];
  nombre?: string;
  valores?: unknown[];
  columnas?: { nombre: string; dtype: string; valores: unknown[] }[];
  repr?: string;
  str?: string;
}
export interface PasoReferencia3 extends VisitaReferencia {
  datos: DatoReferencia[];
  /** Celda calculada en la línea → celdas de las que sale, medidas con NumPy y pandas. */
  procedencia: Record<string, string[]>;
}
export const matriz3: FilaMatriz3[] = leer('matriz-dsp3.json');
const crudas: { variantes: { capitulo: string; variante: string; pasos: Omit<PasoReferencia3, 'vuelta' | 'tuplas' | 'diccionarios' | 'local'>[] }[] } =
  leer('referencia-datos-dsp3.json');
/** Con la forma de la referencia de DSP-2: ni ciclos, ni tuplas, ni ámbito local. */
export const referencia3: { variantes: { capitulo: string; variante: string; pasos: PasoReferencia3[]; alVolver: null }[] } = {
  variantes: crudas.variantes.map((v) => ({
    ...v,
    alVolver: null,
    pasos: v.pasos.map((p) => ({ ...p, vuelta: null, tuplas: {}, diccionarios: {}, local: null })),
  })),
};
export const casos3 = matriz3.map((m) => ({ ...m, nombre: `${m.capitulo}/${m.variante}` }));
