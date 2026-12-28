import { codigo, literal } from '../content/codigo';
import { aplanar, formaDe, type IdForma, type Instruccion } from '../domain';

/** Lo que enseña la tarjeta de un caso: datos y sentencias del programa, nunca lo que dará. */
export interface Previa {
  /** Elementos de la lista que el programa recorre o consulta, con su posición. */
  readonly celdas?: readonly string[];
  /** Trozos de código, tal como se escriben en el programa. */
  readonly codigo: readonly string[];
  /** Cierra con «= ?»: lo último es algo que falta calcular. */
  readonly incognita?: boolean;
}

type De<Op extends Instruccion['op']> = Extract<Instruccion, { op: Op }>;

/** Una por cada forma admitida: añadir una al dominio sin decir aquí qué enseña no compila. */
const PREVIAS: Record<IdForma, (una: <Op extends Instruccion['op']>(...ops: Op[]) => De<Op>) => Previa> = {
  conversion: (una) => {
    const dato = una('asignar-literal');
    const calculo = una('repetir', 'convertir-multiplicar');
    return {
      codigo:
        calculo.op === 'repetir'
          ? [literal(dato.valor), '*', String(calculo.veces)]
          : [literal(dato.valor), codigo(calculo)],
      incognita: true,
    };
  },
  lectura: (una) => {
    const lectura = una('leer-indice');
    return { celdas: una('asignar-lista').elementos.map(literal), codigo: [`${lectura.lista}[${literal(una('asignar-literal').valor)}]`] };
  },
  'dos-nombres': (una) => ({ codigo: [codigo(una('compartir', 'copiar')), codigo(una('escribir-indice'))] }),
  diccionario: (una) => {
    const clave = una('leer-clave');
    return {
      codigo: [
        ...una('asignar-diccionario').entradas.map((e) => `${literal(e.clave)}: (${e.valores.join(', ')})`),
        `${clave.diccionario}[${literal(clave.clave)}][${una('leer-posicion').indice}]`,
      ],
      incognita: true,
    };
  },
  'ciclo-filtro': (una) => ({ celdas: una('asignar-lista').elementos.map(literal), codigo: [codigo(una('si'))] }),
  'ciclo-salida': (una) => ({ celdas: una('asignar-lista').elementos.map(literal), codigo: [codigo(una('para'))] }),
  funcion: (una) => ({ celdas: una('asignar-lista').elementos.map(literal), codigo: [codigo(una('llamar'))], incognita: true }),
};

export function vistaPrevia(programa: readonly Instruccion[]): { readonly forma: IdForma; readonly previa: Previa } {
  const lineas = aplanar(programa).map((l) => l.instruccion);
  const forma = formaDe(programa).id;
  // La primera sentencia de cada clase: en ciclo-filtro y función, la primera lista es la de los datos.
  const una = <Op extends Instruccion['op']>(...ops: Op[]) => lineas.find((i): i is De<Op> => (ops as string[]).includes(i.op))!;
  return { forma, previa: PREVIAS[forma](una) };
}
