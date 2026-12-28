// Lo que solo el contenido sabe (textos de opciones). La corrección de cada opción la vigilan las unitarias.
import { capitulos } from '../src/content';
import { delBanco, esDelBanco } from './casos-banco';
import { aplanar, formaDePrograma, generarTraza } from '../src/domain';
import { trazarPrograma } from '../src/domain/traza';

export const varianteDe = (capitulo: string, variante: string) =>
  [...capitulos, ...delBanco].find((c) => c.id === capitulo)!.variantes.find((x) => x.id === variante)!;
export const capituloDe = (capitulo: string) => [...capitulos, ...delBanco].find((c) => c.id === capitulo)!;
export const trazaDe = (capitulo: string, variante: string) =>
  esDelBanco(capitulo) ? trazarPrograma(capitulo, variante, varianteDe(capitulo, variante).instrucciones) : generarTraza(capitulo, variante);
/** Lo que las pruebas compartidas preguntan a un programa (diseno-2 R15): su forma y sus operaciones, nunca su id. */
export const formaDe = (capitulo: string, variante: string) => formaDePrograma(varianteDe(capitulo, variante).instrucciones);
export const lineasDe = (capitulo: string, variante: string) => aplanar(varianteDe(capitulo, variante).instrucciones).map((l) => l.instruccion);
/** Línea del primer acceso por índice; 0 si el programa no tiene ninguno. */
export const lineaDeIndice = (capitulo: string, variante: string) =>
  lineasDe(capitulo, variante).findIndex((i) => i.op === 'leer-indice' || i.op === 'escribir-indice') + 1;
export const textoOpcion = (capitulo: string, variante: string, correcta = true) =>
  varianteDe(capitulo, variante).prediccion.opciones.find((o) => o.correcta === correcta)!.texto;
