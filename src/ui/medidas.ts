// Medidas y forma del diagrama, calculadas de los datos de todas las variantes del capítulo: la reserva
// es la misma antes de ejecutar y no depende de la variante ni del paso. Puro, sin DOM.
import { aplanar, formaDePrograma, formatear, generarTraza, ladoAusente, type Estado, type Forma, type ListaId, type Valor } from '../domain';
import type { Capitulo } from '../content';
import { medidasDeDatos } from './medidasDatos';

export type { Forma };

/** Sitios que reservan las formas compuestas: la unión de todas las variantes del capítulo. */
export interface Estructura {
  /** Nombres del ámbito de fuera, en orden de creación, y la lista a la que llegan si llegan a una. */
  readonly nombres: readonly { readonly nombre: string; readonly lista: ListaId | null; readonly diccionario: boolean }[];
  /** Nombres del ámbito local. */
  readonly locales: readonly string[];
  readonly funcion: string | null;
  /** La declaración tal como la muestra su etiqueta: reserva su alto antes de definirla. */
  readonly declaracion: string | null;
  /** Celdas que reserva cada lista. */
  readonly capacidad: number;
  /** Nombre de la lista que recorre el ciclo. */
  readonly recorrida: string | null;
  readonly entradas: number;
  readonly posiciones: number;
  /** Caracteres de la clave más larga, guardada o pedida: su rótulo reserva ese ancho. */
  readonly clave: number;
  readonly claveAusente: boolean;
  readonly posicionAusente: boolean;
}

export interface Medidas {
  /** Los índices que no señalan nada son todos negativos: la celda que no existe va solo a la izquierda. */
  readonly soloAntes?: boolean;
  readonly forma: Forma;
  /** Variables CSS del lienzo, sin unidad: cada regla las multiplica por su tamaño de letra. */
  readonly variables: Readonly<Record<`--${string}`, number>>;
  /** Solo en las formas compuestas. */
  readonly estructura: Estructura | null;
}

/** Ancho de un carácter monoespaciado respecto a la letra, con margen para fuentes anchas. */
const MONO = 0.62;
/** Caracteres por renglón de una celda: un valor más largo envuelve en varios. */
const RENGLON = 14;
/** Ancho en em de la etiqueta en un renglón: nombre y valor en monoespaciado, más tipo, huecos y borde. */
const enUnRenglon = (vinculos: readonly { nombre: string; valor: Valor }[]) =>
  redondear(
    Math.max(
      0,
      ...vinculos.map(({ nombre, valor }) =>
        valor.tipo === 'int' || valor.tipo === 'str' || valor.tipo === 'float' || valor.tipo === 'NoneType'
          ? (nombre.length + formatear(valor, 'repr').length) * 0.72 + 4.45
          : 0,
      ),
    ),
  );
const redondear = (n: number) => Math.round(n * 100) / 100;

/** Formas que reservan todos sus sitios desde el principio y no caben junto a la pregunta y el código. */
export const esCompuesta = (forma: Forma): boolean => ['ciclo', 'funcion', 'diccionario', 'datos'].includes(forma);

const instrucciones = (capitulo: Capitulo) => capitulo.variantes.flatMap((v) => aplanar(v.instrucciones).map((l) => l.instruccion));

/** El dominio garantiza que todas las variantes de un capítulo tienen la misma forma. */
export const formaDe = (capitulo: Capitulo): Forma => formaDePrograma(capitulo.variantes[0]!.instrucciones);

function estructuraDe(capitulo: Capitulo, estados: readonly Estado[]): Estructura {
  const nombres = new Map<string, ListaId | null>();
  const locales = new Set<string>();
  for (const e of estados) {
    for (const { nombre, valor } of e.nombres) {
      if (!nombres.get(nombre)) nombres.set(nombre, valor.tipo === 'ref' ? valor.lista : null);
    }
    for (const v of e.marco?.nombres ?? []) locales.add(v.nombre);
  }
  const todas = instrucciones(capitulo);
  const detalles = capitulo.variantes.flatMap((v) => generarTraza(capitulo.id, v.id).pasos.map((p) => p.operacion.detalle));
  const ciclo = todas.find((i) => i.op === 'para');
  const funcion = todas.find((i) => i.op === 'definir');
  return {
    nombres: [...nombres].map(([nombre, lista]) => ({
      nombre,
      lista,
      diccionario: estados.some((e) => e.nombres.some((v) => v.nombre === nombre && v.valor.tipo === 'dict')),
    })),
    locales: [...locales],
    funcion: funcion?.op === 'definir' ? funcion.funcion : null,
    declaracion:
      funcion?.op === 'definir' ? formatear({ tipo: 'function', funcion: funcion.funcion, parametros: [funcion.parametro] }, 'repr') : null,
    capacidad: Math.max(1, ...estados.flatMap((e) => e.listas.map((l) => l.elementos.length))),
    recorrida: ciclo?.op === 'para' ? ciclo.lista : null,
    entradas: Math.max(0, ...estados.flatMap((e) => e.diccionarios.map((d) => d.entradas.length))),
    posiciones: Math.max(0, ...estados.flatMap((e) => e.tuplas.map((t) => t.elementos.length))),
    clave: Math.max(
      0,
      ...todas.flatMap((i) =>
        i.op === 'asignar-diccionario' ? i.entradas.map((e) => e.clave) : i.op === 'leer-clave' ? [i.clave] : [],
      ).map((c) => formatear({ tipo: 'str', valor: c }, 'repr').length),
    ),
    claveAusente: detalles.some((d) => d.clase === 'leer-clave' && d.tupla === null),
    posicionAusente: detalles.some((d) => d.clase === 'leer-posicion' && d.posicion === null),
  };
}

export function medidasDe(capitulo: Capitulo): Medidas {
  const forma = formaDe(capitulo);
  const trazas = capitulo.variantes.map((v) => generarTraza(capitulo.id, v.id));
  const estados = trazas.flatMap((t) => t.pasos.map((p) => p.estado));
  if (forma === 'datos') return { forma, estructura: null, variables: medidasDeDatos(trazas) };
  const texto = (e: Valor) => formatear(e, 'repr').length;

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
  // Índices que no señalan nada: de qué lado va la celda que no existe lo decide `ladoAusente`, como al dibujarla.
  const ausentes = trazas.flatMap((t) =>
    t.pasos.flatMap(({ operacion: { detalle: d } }) => ((d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.posicion === null ? [ladoAusente(d.indice, d.longitud)] : [])),
  );
  const fantasma = ausentes.length > 0;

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

  if (forma === 'diccionario' || forma === 'ciclo' || forma === 'funcion') {
    const contenidos = estados.flatMap((e) => [...e.listas, ...e.tuplas].flatMap((l) => l.elementos));
    const ancho = Math.min(RENGLON, Math.max(1, ...contenidos.map(texto)));
    const vinculos = estados.flatMap((e) => [...e.nombres, ...(e.marco?.nombres ?? [])]);
    // Etiqueta en una fila: identificador y, si guarda un escalar, valor y tipo. La función envuelve aparte.
    const etiqueta = Math.max(
      7,
      ...vinculos.map(({ nombre, valor }) =>
        valor.tipo === 'int' || valor.tipo === 'str' || valor.tipo === 'float' || valor.tipo === 'NoneType'
          ? (nombre.length + texto(valor)) * MONO * 1.2 + valor.tipo.length * 0.5 + 2.8
          : nombre.length * MONO * 1.2 + 2,
      ),
      // «Devuelto», valor y tipo comparten la etiqueta.
      ...estados.flatMap((e) => (e.marco?.devuelto ? [5.7 + texto(e.marco.devuelto) * MONO * 1.2 + e.marco.devuelto.tipo.length * 0.5 + 2.8] : [])),
    );
    const lado = redondear(Math.max(3, ancho * MONO * 1.35 + 0.6));
    // Un valor más largo que el renglón de su celda envuelve: se reserva desde el principio.
    const lineas = Math.max(1, ...contenidos.map((e) => Math.ceil(texto(e) / RENGLON)));
    return {
      forma,
      estructura: estructuraDe(capitulo, estados),
      variables: {
        '--valor': redondear(Math.max(2.3, lineas * 1.2 * 1.35 + 0.4)),
        '--caracteres': ancho,
        '--letra-valor': 1.35,
        '--letra-valor-estrecha': 1.2,
        '--celda': lado,
        '--celda-estrecha': redondear(Math.max(3, ancho * 0.62 * 1.2 + 0.5)),
        // Si en un renglón no cabe en la ventana (lo decide `ajustarDiagrama`), el valor pasa bajo el nombre.
        '--etiqueta': enUnRenglon(vinculos),
        '--chip-corto': redondear(etiqueta),
        '--chip-largo': redondear(
          Math.max(7, ...vinculos.map(({ nombre, valor }) => Math.max(nombre.length, valor.tipo === 'ref' ? 0 : texto(valor) + 3) * MONO * 1.2 + 2)),
        ),
        '--chip-alto-corto': 2.6,
        '--chip-alto-largo': 5.2,
      },
    };
  }

  return {
    forma,
    estructura: null,
    soloAntes: fantasma && ausentes.every((lado) => lado === 'antes'),
    variables: {
      '--valor': redondear(Math.max(2.3, renglones * 1.2 * letra + 0.4)),
      '--caracteres': caracteres,
      '--letra-valor': letra,
      '--letra-valor-estrecha': larga ? 1 : letra,
      '--celda': ancha,
      '--celda-estrecha': estrecha,
      '--caja': Math.max(9, caja(ancha)),
      '--caja-estrecha': Math.max(9, caja(estrecha)),
      '--fantasma': fantasma ? (larga ? 4.6 : 3.9) : 0,
      '--fantasma-estrecha': fantasma ? 3.8 : 0,
      '--etiqueta': forma === 'escalares' ? enUnRenglon(nombres) : 0,
      '--chip-corto': redondear(Math.max(6.2, chip)),
      '--chip-largo': redondear(Math.max(6.2, chip)),
      '--chip-alto-corto': alto,
      '--chip-alto-largo': 4.2,
      '--nombres-alto': redondear(maximo * alto + (maximo - 1) * 0.8),
      '--cuantos': maximo,
      '--elementos': elementos,
      '--fila-nombres': redondear(fila),
    },
  };
}

/**
 * Cota de renglones de salida: cada print() cuenta una vez, o una por elemento de la lista que recorre su ciclo.
 * Una serie ocupa uno por fila de su tabla y otro para el nombre y el dtype.
 * Sale del programa y de sus datos, el máximo entre variantes; nunca de lo que una ejecución llegó a imprimir.
 */
export function renglonesDeSalida(capitulo: Capitulo): number {
  return Math.max(
    ...capitulo.variantes.map((v) => {
      const lineas = aplanar(v.instrucciones).map((l) => l.instruccion);
      const largos = new Map(lineas.flatMap((i) => (i.op === 'asignar-lista' ? [[i.nombre, i.elementos.length] as const] : [])));
      const dentro = new Map(
        lineas.flatMap((i) => (i.op === 'para' ? aplanar(i.cuerpo).map((l) => [l.instruccion, largos.get(i.lista) ?? 1] as const) : [])),
      );
      const series = new Set(lineas.flatMap((i) => (i.op === 'filtrar' ? [i.destino] : [])));
      const filas = Math.max(0, ...lineas.flatMap((i) => (i.op === 'asignar-lista' ? [i.elementos.length] : [])));
      return lineas.reduce((n, i) => n + (i.op !== 'imprimir' ? 0 : series.has(i.nombre) ? filas + 1 : (dentro.get(i) ?? 1)), 0);
    }),
  );
}

/**
 * Líneas de letra auxiliar que se reservan bajo la salida para las notas del capítulo; `estrechas`, con las
 * columnas angostas, donde la comprobación del índice y la excepción envuelven más.
 */
export function notasDe(capitulo: Capitulo): { readonly anchas: number; readonly estrechas: number } {
  const pasos = capitulo.variantes.flatMap((v) => generarTraza(capitulo.id, v.id).pasos);
  // Lo que coincide en un mismo paso: leer un índice y convertir nunca ocurren a la vez.
  const notas = pasos.map(({ estado, operacion }) => {
    const clase = operacion.detalle.clase;
    const indice = clase === 'leer-indice' || clase === 'escribir-indice';
    const transforma = clase === 'repetir-texto' || clase === 'convertir-multiplicar';
    const excepcion = estado.excepcion !== null;
    return {
      anchas: (transforma ? 4.5 : 0) + (indice ? 3.6 : 0) + (excepcion ? 2.2 : 0),
      estrechas: (transforma ? 4.5 : 0) + (indice ? 3.6 : 0) + (excepcion ? 2.2 : 0) + (indice && excepcion ? 3.2 : 0),
    };
  });
  const mayor = (lado: 'anchas' | 'estrechas') => redondear(Math.max(0, ...notas.map((n) => n[lado])));
  return { anchas: mayor('anchas'), estrechas: mayor('estrechas') };
}
