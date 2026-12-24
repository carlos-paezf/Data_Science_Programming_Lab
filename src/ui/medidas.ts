// Medidas y forma del diagrama, calculadas de los datos de todas las variantes del capítulo: la reserva
// es la misma antes de ejecutar y no depende de la variante ni del paso. Puro, sin DOM.
import { formatear, generarTraza, type Escalar } from '../domain';
import type { Capitulo } from '../content';

export type Forma = 'escalares' | 'una-lista' | 'dos-listas';

export interface Medidas {
  readonly forma: Forma;
  /** Variables CSS del lienzo, sin unidad: cada regla las multiplica por su tamaño de letra. */
  readonly variables: Readonly<Record<`--${string}`, number>>;
}

/** Ancho de un carácter monoespaciado respecto a la letra, con margen para fuentes anchas. */
const MONO = 0.62;
/** Caracteres por renglón de una celda: un valor más largo envuelve en varios. */
const RENGLON = 14;
const redondear = (n: number) => Math.round(n * 100) / 100;

export function formaDe(capitulo: Capitulo): Forma {
  const ops = capitulo.variantes.flatMap((v) => v.instrucciones.map((i) => i.op));
  if (ops.includes('compartir') || ops.includes('copiar')) return 'dos-listas';
  return ops.includes('asignar-lista') ? 'una-lista' : 'escalares';
}

export function medidasDe(capitulo: Capitulo): Medidas {
  const forma = formaDe(capitulo);
  const trazas = capitulo.variantes.map((v) => generarTraza(capitulo.id, v.id));
  const estados = trazas.flatMap((t) => t.pasos.map((p) => p.estado));
  const texto = (e: Escalar) => formatear(e, 'repr').length;

  const celdas = estados.flatMap((e) => e.listas.flatMap((l) => l.elementos));
  const masLargo = Math.max(1, ...celdas.map(texto));
  const caracteres = Math.min(masLargo, RENGLON);
  // Un renglón de más por lo que se pierde al cortar entre palabras.
  const renglones = masLargo > RENGLON ? Math.ceil(masLargo / RENGLON) + 1 : 1;
  const elementos = Math.max(1, ...estados.flatMap((e) => e.listas.map((l) => l.elementos.length)));
  const nombres = estados.flatMap((e) => e.nombres);
  const identificador = Math.max(1, ...nombres.map((v) => v.nombre.length));
  const escalar = Math.max(0, ...nombres.map((v) => (v.valor.tipo === 'ref' ? 0 : texto(v.valor))));
  const maximo = Math.max(1, ...estados.map((e) => e.nombres.length));
  const fantasma = trazas.some((t) =>
    t.pasos.some(({ operacion: { detalle: d } }) => (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.posicion === null),
  );

  const larga = caracteres > 3;
  const letra = larga ? 1.15 : 1.35;
  const celda = (factor: number, minimo: number) => redondear(Math.max(minimo, caracteres * MONO * factor + 0.6));
  const caja = (ancho: number) => redondear(elementos * ancho + (elementos - 1) * 0.4 + 1.1);
  const ancha = celda(letra, 3.4);
  // En estrecho los textos largos usan la letra del diagrama, sin ampliar y con menos margen.
  const estrecha = redondear(Math.max(3, caracteres * 0.6 * (larga ? 1 : letra) + 0.4));

  // Etiqueta de nombre: en fila (identificador, valor y tipo) o en columna.
  const tipo = 2.6;
  const chip =
    forma === 'escalares'
      ? identificador * MONO * 1.2 + escalar * MONO * 1.25 + tipo + 2.2
      : Math.max(identificador * MONO * 1.2, escalar ? escalar * MONO * 1.25 + 0.5 + tipo : 0) + 1.4;
  const alto = forma === 'escalares' ? 2.8 : forma === 'una-lista' ? 3.4 : 2.6;

  // Lo que ocuparían en una sola fila todos los nombres a la vez, cada uno en su forma más ancha.
  const anchos = new Map<string, number>();
  for (const { nombre, valor } of nombres) {
    const ancho = Math.max(nombre.length * MONO * 1.2, valor.tipo === 'ref' ? 0 : texto(valor) * MONO * 1.2 + 0.5 + tipo) + 1;
    anchos.set(nombre, Math.max(ancho, anchos.get(nombre) ?? 0));
  }
  const fila = [...anchos.values()].reduce((a, b) => a + b, 0) + (anchos.size - 1) * 0.5;

  return {
    forma,
    variables: {
      '--valor': redondear(Math.max(2.3, renglones * 1.2 * letra + 0.4)),
      '--letra-valor': letra,
      '--letra-valor-estrecha': larga ? 1 : letra,
      '--celda': ancha,
      '--celda-estrecha': estrecha,
      '--caja': Math.max(9, caja(ancha)),
      '--caja-estrecha': Math.max(9, caja(estrecha)),
      '--fantasma': fantasma ? (larga ? 4.6 : 3.6) : 0,
      '--fantasma-estrecha': fantasma ? (larga ? 3.5 : 3.2) : 0,
      '--chip': redondear(Math.max(6.2, chip)),
      '--chip-alto': alto,
      '--nombres-alto': redondear(maximo * alto + (maximo - 1) * 0.8),
      '--elementos': elementos,
      '--fila-nombres': redondear(fila),
    },
  };
}

/** Líneas de letra auxiliar que se reservan bajo la salida para las notas del capítulo. */
export function notasDe(capitulo: Capitulo): number {
  const pasos = capitulo.variantes.flatMap((v) => generarTraza(capitulo.id, v.id).pasos);
  const hay = (f: (clase: string) => boolean) => pasos.some((p) => f(p.operacion.detalle.clase));
  return (
    (hay((c) => c === 'repetir-texto' || c === 'convertir-multiplicar') ? 4.5 : 0) +
    (hay((c) => c === 'leer-indice' || c === 'escribir-indice') ? 3.6 : 0) +
    (pasos.some((p) => p.estado.excepcion) ? 2.2 : 0)
  );
}
