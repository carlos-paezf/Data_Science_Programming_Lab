import { codigo, literal } from '../content/codigo';
import { aplanar, formaDe, type IdForma, type Instruccion } from '../domain';

/** Lo que enseña la tarjeta de un caso: una o dos líneas de su programa, nunca lo que dará. */
export interface Previa {
  /** Sentencias o consultas, tal como se escriben en el programa. */
  readonly codigo: readonly string[];
  /** Cierra con «= ?»: la última es una expresión que falta calcular. */
  readonly incognita?: boolean;
}

type De<Op extends Instruccion['op']> = Extract<Instruccion, { op: Op }>;

/**
 * Caracteres de una línea que caben en la tarjeta, contando el « = ?». Con DejaVu Sans Mono, la letra fija más ancha que se
 * prevé (0,602 em), a 390 px caben 36,7 y a 1280 px, 40,8. e2e/dsp3.spec.ts lo comprueba con letra ancha.
 */
export const ANCHO_PREVIA = 36;
export const INCOGNITA = ' = ?';

/** Lo que se calcula, sin el nombre que lo guarda. */
const expresion = (i: Instruccion & { readonly destino: string }) => codigo(i).slice(i.destino.length + ' = '.length);

/** La del cuerpo de un bloque, como en el programa. */
const SANGRIA = '    ';

/** Una por cada forma admitida: añadir una al dominio sin decir aquí qué enseña no compila. */
const PREVIAS: Record<IdForma, (una: <Op extends Instruccion['op']>(...ops: Op[]) => De<Op>) => Previa> = {
  conversion: (una) => {
    const dato = una('asignar-literal');
    const calculo = una('repetir', 'convertir-multiplicar');
    return calculo.op === 'repetir'
      ? { codigo: [`${literal(dato.valor)} * ${calculo.veces}`], incognita: true }
      : { codigo: [codigo(dato), codigo(calculo)] };
  },
  lectura: (una) => ({ codigo: [codigo(una('asignar-lista')), `${una('leer-indice').lista}[${literal(una('asignar-literal').valor)}]`] }),
  'dos-nombres': (una) => ({ codigo: [codigo(una('compartir', 'copiar')), codigo(una('escribir-indice'))] }),
  diccionario: (una) => {
    const clave = una('leer-clave');
    return {
      codigo: [codigo(una('asignar-diccionario')), `${clave.diccionario}[${literal(clave.clave)}][${una('leer-posicion').indice}]`],
      incognita: true,
    };
  },
  'ciclo-filtro': (una) => ({ codigo: [codigo(una('para')), SANGRIA + codigo(una('si'))] }),
  'ciclo-salida': (una) => ({ codigo: [codigo(una('para')), SANGRIA + codigo(una('imprimir'))] }),
  funcion: (una) => ({ codigo: [codigo(una('asignar-lista')), codigo(una('llamar'))] }),
  producto: (una) => {
    const datos = `[${una('asignar-lista').elementos.map(literal).join(', ')}]`;
    const como = una('compartir', 'crear-arreglo').op === 'crear-arreglo' ? `np.array(${datos})` : datos;
    return { codigo: [`${como} * ${una('multiplicar').factor}`], incognita: true };
  },
  reduccion: (una) => {
    const [datos, operacion] = [codigo(una('crear-matriz')), expresion(una('sumar'))];
    // Una matriz larga se partiría en la tarjeta: entonces basta la operación, que es lo que distingue al caso.
    return { codigo: datos.length <= ANCHO_PREVIA ? [datos, operacion] : [operacion], incognita: true };
  },
  'tabla-filtro': (una) => {
    const [regla, consulta] = [una('comparar-columna'), expresion(una('filtrar'))];
    // Con nombres largos basta la regla, que es lo que distingue al caso.
    const caben = codigo(regla).length <= ANCHO_PREVIA && consulta.length + INCOGNITA.length <= ANCHO_PREVIA;
    return { codigo: caben ? [codigo(regla), consulta] : [expresion(regla)], incognita: true };
  },
};

export function vistaPrevia(programa: readonly Instruccion[]): { readonly forma: IdForma; readonly previa: Previa } {
  const lineas = aplanar(programa).map((l) => l.instruccion);
  const forma = formaDe(programa).id;
  // La primera sentencia de cada clase: en ciclo-filtro y función, la primera lista es la de los datos.
  const una = <Op extends Instruccion['op']>(...ops: Op[]) => lineas.find((i): i is De<Op> => (ops as string[]).includes(i.op))!;
  return { forma, previa: PREVIAS[forma](una) };
}
