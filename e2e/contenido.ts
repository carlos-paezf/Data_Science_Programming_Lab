// Lo que solo el contenido sabe (textos de opciones). La corrección de cada opción la vigilan las unitarias.
import { capitulos } from '../src/content';

export const varianteDe = (capitulo: string, variante: string) =>
  capitulos.find((c) => c.id === capitulo)!.variantes.find((x) => x.id === variante)!;
export const textoOpcion = (capitulo: string, variante: string, correcta = true) =>
  varianteDe(capitulo, variante).prediccion.opciones.find((o) => o.correcta === correcta)!.texto;
