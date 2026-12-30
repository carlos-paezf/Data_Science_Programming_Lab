// R17.3: barrido de mezclas. Cada caso tiene dos variantes que cruzan los extremos admitidos de sus datos (vacía, un
// elemento, el máximo; texto o número corto y largo; con error y sin él; cada punto de pausa). Se toma un ejemplar de
// la forma, se le cambian los datos y los textos que dependen de ellos salen de la traza del motor; las filas con que
// se comprueban en el navegador salen de CPython (e2e/casos-banco.ts).
// Solo entra en el banco con DSPL_BARRIDO=1. Se ejecuta cuando cambian FORMAS, LIMITES, las medidas o las pruebas
// comunes (docs/guia-caso.md).
import { codigo } from '../../src/content/codigo';
import { opciones } from '../../src/content/redaccion';
import type { Capitulo, ComparacionDef, Variante } from '../../src/content/tipos';
import { type CampoTexto, LIMITES_TEXTO } from '../../src/domain/capitulo';
import { formaDe } from '../../src/domain/programa';
import { pasoDe, trazarPrograma } from '../../src/domain/traza';
import type { Instruccion, PuntoTraza } from '../../src/domain/tipos';

type Cambios = Record<string, Record<string, unknown>>;
interface Lado {
  /** Variante del ejemplar de la que salen programa, anotaciones, pistas y reto. */
  readonly de: string;
  readonly cambios: Cambios;
  readonly pausa: PuntoTraza;
}
interface Contraste {
  readonly rotulos: readonly [string, string];
  readonly desde: PuntoTraza;
  readonly retorno: PuntoTraza;
}

const cambiar = (programa: readonly Instruccion[], cambios: Cambios): Instruccion[] =>
  programa.map((i) => ({ ...i, ...cambios[i.id], ...('cuerpo' in i ? { cuerpo: cambiar(i.cuerpo, cambios) } : {}) }) as Instruccion);
const planas = (programa: readonly Instruccion[]): Instruccion[] => programa.flatMap((i) => [i, ...('cuerpo' in i ? planas(i.cuerpo) : [])]);

/** Compuestos y propios: «uno» o «dos» salen en los datos y en las clases de la página (guía). */
const IDS = ['mezcla-alfa', 'mezcla-beta'] as const;
const FALLOS = ['IndexError', 'KeyError', 'ValueError'];

/** La correcta y tres distractores de largo parecido (content.test exige que ninguna se delate por el largo). */
function alternativas(salida: string | null, error: string | undefined): [correcta: string, otras: string[]] {
  const frase = (e: string) => `Se detiene con ${e}.`;
  if (error) return [frase(error), [...FALLOS.filter((e) => e !== error).map(frase), 'Termina sin ningún error.']];
  const dato = salida === null ? 'vacío' : salida.split('\n').join(' y ');
  return [`Se muestra ${dato}.`, [`No muestra ${dato}.`, `Se imprime 2× ${dato}.`, `Ya mostraba ${dato}.`]];
}

function variante(id: string, capitulo: Capitulo, lado: Lado, n: number, giro: number): Variante {
  const base = capitulo.variantes.find((v) => v.id === lado.de)!;
  const instrucciones = cambiar(base.instrucciones, lado.cambios);
  const traza = trazarPrograma(id, IDS[n]!, instrucciones);
  const fin = traza.pasos.at(-1)!.estado;
  const salida = fin.salida.length ? fin.salida.join('\n') : null;
  const [correcta, otras] = alternativas(salida, fin.excepcion?.clase);
  // La comprobación nombra la línea que la traza ejecuta tras la pausa.
  const siguiente = traza.pasos[pasoDe(traza, lado.pausa)]!.operacion.sentencia.slice(1);
  const lugar = (giro + n) % 4;
  const lista = opciones(
    [...otras.slice(0, lugar), correcta, ...otras.slice(lugar)].map((t) =>
      t === correcta ? ([t, 'Es lo que hace Python con estos datos.', true] as const) : ([t, 'Python no hace eso con estos datos.'] as const),
    ),
  );
  const datosPrevistos = base.datosPrevistos.flatMap((d) => {
    const linea = planas(instrucciones).find((i) => (i.op.startsWith('asignar') || i.op === 'crear-matriz') && 'nombre' in i && i.nombre === d.nombre);
    return linea ? [{ nombre: d.nombre, texto: codigo(linea).slice(d.nombre.length + 3) }] : [];
  });
  const { comparacion, expresion, ...resto } = base;
  const { en, ...esperado } = base.prediccion.esperado;
  const leida = planas(instrucciones).find((i) => i.op === 'leer-clave');
  const posicion = planas(instrucciones).find((i) => i.op === 'leer-posicion');
  return {
    ...resto,
    id: IDS[n]!,
    version: `0${n + 1}`,
    etiqueta: `Mezcla ${n + 1}`,
    etiquetaNeutra: `Versión ${n + 1}`,
    // Las anotaciones que citan el valor del ejemplar se reescriben con las de la línea, sin él.
    anotaciones: Object.fromEntries(
      Object.entries(base.anotaciones).map(([linea, texto]) => {
        const i = planas(instrucciones).find((x) => x.id === linea);
        return [linea, i?.op === 'si' && i.condicion.clase === 'comparar' ? `Comprueba si ${i.condicion.nombre} cumple la regla.` : texto];
      }),
    ),
    instrucciones,
    datosPrevistos,
    prediccion: {
      ...base.prediccion,
      pausaTras: lado.pausa,
      comprobacion: `Ejecuta la línea ${siguiente} y mira qué cambia en memoria.`,
      opciones: lista,
      respuesta: correcta,
      justificacion: `Python termina así: ${correcta}`,
      esperado: { ...esperado, salida, excepcion: fin.excepcion?.clase ?? null, listas: fin.listas.length },
    },
    cierre: { idea: `Con estos datos: ${correcta}`, siguiente: n ? null : { varianteId: IDS[1], texto: 'Probar la otra mezcla' } },
    // La lectura compacta repite las claves del programa: se vuelve a escribir con las de esta mezcla.
    ...(expresion && leida?.op === 'leer-clave' && posicion?.op === 'leer-posicion'
      ? {
          expresion: {
            intro: expresion.intro,
            tramos: [
              expresion.tramos[0]!,
              { codigo: `[${JSON.stringify(leida.clave)}]`, selecciona: `La clave ${JSON.stringify(leida.clave)} elige la tupla.` },
              { codigo: `[${posicion.indice}]`, selecciona: `El índice ${posicion.indice} elige un número de la tupla.` },
            ],
          },
        }
      : {}),
  };
}

/**
 * En una mezcla de cada forma UN texto libre llega al máximo de la forma; los demás son los del ejemplar. Los máximos
 * no se suman (guía y R17): que un conjunto cabe lo dice el ensayo de cada caso, no el validador.
 */
export const AL_MAXIMO: Readonly<Record<string, CampoTexto>> = {
  'barrido-conversion-1': 'situacion',
  'barrido-lectura-3': 'consigna',
  'barrido-nombres-1': 'pregunta',
  'barrido-diccionario-1': 'situacion',
  'barrido-filtro-1': 'titulo',
  'barrido-salida-2': 'etiqueta',
  'barrido-funcion-1': 'consigna',
  'barrido-producto-1': 'situacion',
  'barrido-reduccion-1': 'consigna',
  'barrido-tabla-1': 'titulo',
};
const RELLENO = 'datos de cada turno que el programa consulta por orden y guarda en memoria para ver luego como cambian '.repeat(3);
const rellenar = (principio: string, largo: number, final: string) => (principio + RELLENO).slice(0, largo - 1).replace(/ $/, 's') + final;

function alMaximo(c: Capitulo): Capitulo {
  const campo = AL_MAXIMO[c.id];
  if (!campo) return c;
  const largo = LIMITES_TEXTO[formaDe(c.variantes[0]!.instrucciones).id][campo];
  if (campo === 'titulo') return { ...c, titulo: rellenar(`${c.titulo} con `, largo, 's') };
  if (campo === 'situacion') return { ...c, situacion: rellenar('Situación con ', largo, '.') };
  return {
    ...c,
    variantes: c.variantes.map((v, n) => {
      if (campo === 'etiqueta') return { ...v, etiqueta: rellenar(`Mezcla ${n + 1} de `, largo, 's') };
      const texto = rellenar('¿Qué pasa con los ', largo, '?');
      return campo === 'consigna' ? { ...v, consigna: texto } : { ...v, prediccion: { ...v.prediccion, pregunta: texto } };
    }),
  };
}

/**
 * El remedio de la guía aplicado al barrido: se acortan textos, no datos. Medido a 390×844 en Linux, donde la fuente es
 * más ancha que en Windows: una consigna de 66 caracteres no cabe con tres nombres en la lista (por eso el máximo de
 * `lectura` se prueba en la mezcla 3, que lleva menos), y en la 5 no basta la situación: se acortan también consigna y
 * pregunta.
 */
const ACORTADAS: Readonly<Record<string, { situacion: string; pregunta?: string }>> = {
  'barrido-lectura-1': { situacion: 'Un taller anota colores.' },
  'barrido-lectura-3': { situacion: 'Un taller anota colores.' },
  'barrido-lectura-5': { situacion: 'Una panadería anota pedidos.', pregunta: '¿Cuántos panes pide este turno?' },
};

function acortar(c: Capitulo): Capitulo {
  const corto = ACORTADAS[c.id];
  if (!corto) return c;
  const { situacion, pregunta } = corto;
  return {
    ...c,
    situacion,
    variantes: pregunta ? c.variantes.map((v) => ({ ...v, consigna: pregunta, prediccion: { ...v.prediccion, pregunta } })) : c.variantes,
  };
}

function mezcla(ejemplares: readonly Capitulo[], id: string, ejemplar: string, uno: Lado, dos: Lado, contraste?: Contraste): Capitulo {
  const base = ejemplares.find((c) => c.id === ejemplar);
  if (!base) throw new Error(`El barrido necesita el ejemplar «${ejemplar}», publicado o en el banco`);
  const giro = Number(id.at(-1));
  let variantes = [uno, dos].map((lado, n) => variante(`barrido-${id}`, base, lado, n, giro)) as Variante[];
  let comparaciones: ComparacionDef[] | undefined;
  if (contraste) {
    const lineas = variantes.map((v) => planas(v.instrucciones).map(codigo));
    const difiere = lineas[0]!.findIndex((l, n) => l !== lineas[1]![n]);
    comparaciones = [{
      variantes: IDS,
      rotulos: contraste.rotulos,
      rotulosCodigo: [lineas[0]![difiere]!, lineas[1]![difiere]!],
      nombre: 'Comparar las dos mezclas',
      filas: base.comparaciones![0]!.filas,
      desde: contraste.desde,
      retorno: contraste.retorno,
      textoRetorno: 'Volver a la pausa',
    }];
    variantes = variantes.map((v, n) => ({ ...v, comparacion: { con: IDS[1 - n]!, texto: 'Comparar las dos' } }));
  }
  const { comparaciones: _, ...resto } = base;
  const capitulo: Capitulo = { ...resto, id: `barrido-${id}`, titulo: `Barrido ${id}`, variantePredeterminada: IDS[0], variantes, ...(comparaciones ? { comparaciones } : {}) };
  return alMaximo(acortar(capitulo));
}

const vez = (linea: 'L2' | 'L3', visita: number) => ({ linea, visita }) as const;
const lista = (elementos: readonly (string | number)[]) => ({ elementos });
const NUEVES = [999, 999, 999, 999];
const PALABRAS = ['Sogamos', 'Chivatá', 'Duitama'];
/** 19 caracteres entre los tres: el máximo de una lista en `lectura`. */
const JUSTAS = ['Sogamos', 'Chivatá', 'Paipa'];

/** conversion: texto de 1 y de 7 caracteres, con error y sin él, producto y repetición en su máximo. */
const conv = (de: 'en-cifras' | 'sin-convertir', valor: string, n: number): Lado => ({
  de,
  cambios: { L1: { valor }, L2: de === 'en-cifras' ? { factor: n } : { veces: n } },
  pausa: 'L1',
});
/** lectura: vacía, un texto y tres de 7 caracteres; índice dentro, negativo y fuera. */
const lee = (elementos: string[], valor: number, pausa: 'L2' | 'L3' = 'L2'): Lado => ({ de: 'segundo-color', cambios: { L1: lista(elementos), L2: { valor } }, pausa });
const amasa = (elementos: string[], valor: number, factor: number, pausa: 'L2' | 'L3' = 'L3'): Lado => ({
  de: 'escrito',
  cambios: { L1: lista(elementos), L2: { valor }, L4: { factor } },
  pausa,
});
const nombra = (de: 'con-copia' | 'sin-copia', elementos: number[], indice: number, valor: number): Lado => ({
  de,
  cambios: { L1: lista(elementos), L3: { indice, valor } },
  pausa: 'L2',
});
const refiere = (de: 'alias' | 'copia', elementos: number[], indice: number): Lado => ({ de, cambios: { L1: lista(elementos), L3: { indice } }, pausa: 'L2' });
const dicc = (de: string, entradas: [string, number[]][], clave: string, indice: number): Lado => ({
  de,
  cambios: { L1: { entradas: entradas.map(([c, valores]) => ({ clave: c, valores })) }, L2: { clave }, L3: { indice } },
  pausa: 'L1',
});
const filtra = (datos: number[], operador: '>' | '>=', umbralDe: number, pausa: PuntoTraza): Lado => ({
  de: operador === '>' ? 'mas-de-7' : 'desde-7',
  cambios: { L1: lista(datos), L4: { condicion: { clase: 'comparar', nombre: 'altura', operador, umbral: umbralDe } } },
  pausa,
});
const recorre = (datos: (string | number)[], visita: number): Lado => ({ de: 'tres-piezas', cambios: { L1: lista(datos) }, pausa: vez('L2', visita) });
const llama = (datos: number[]): Lado => ({ de: 'con-lecturas', cambios: { L5: lista(datos) }, pausa: { linea: 'L6', visita: 1 } });

/** producto: uno y tres valores, factor 0, 1, 6 y 9; la lista llega a seis elementos. */
const escala = (de: 'en-lista' | 'en-arreglo', elementos: number[], factor: number): Lado => ({ de, cambios: { L2: lista(elementos), L4: { factor } }, pausa: 'L3' });
/** reduccion: dos y tres columnas, los tres ejes, sumas de una cifra y de tres con signo. */
const reduce = (filas: number[][], eje: 0 | 1 | null): Lado => ({ de: 'por-columna', cambios: { L2: { filas }, L3: { eje } }, pausa: 'L2' });
/** tabla-filtro: una y tres filas; pasan todas, ninguna o la del medio. */
const elige = (textos: string[], numeros: number[], operador: '>' | '>=', umbralDe: number): Lado => ({
  de: 'pasan-dos',
  cambios: { L2: lista(textos), L3: lista(numeros), L5: { operador, umbral: umbralDe } },
  pausa: 'L4',
});

const LARGAS: [string, number[]][] = [['tardanza', [-999, -999]], ['nocturno', [999, 999]]];
const CORTAS: [string, number[]][] = [['a', [1, 0]], ['b', [2, 3]]];

/** Los ejemplares llegan del catálogo del banco: publicar un caso mueve su archivo, no su id. */
export function mezclas(ejemplares: readonly Capitulo[]): readonly Capitulo[] {
  const de = (id: string, ejemplar: string, uno: Lado, dos: Lado, contraste?: Contraste) => mezcla(ejemplares, id, ejemplar, uno, dos, contraste);
  return [
    de('conversion-1', 'cuaderno-de-cuotas', conv('en-cifras', '999', 999), conv('en-cifras', 'abcdefg', 1)),
    de('conversion-2', 'cuaderno-de-cuotas', conv('sin-convertir', 'abcdefg', 1), conv('sin-convertir', '1', 5)),
    de('conversion-3', 'cuaderno-de-cuotas', conv('en-cifras', '-999', 99), conv('en-cifras', ' 7 ', 1)),
    de('lectura-1', 'estante-del-taller', lee(['Tunja', 'Paipa', 'Duitama'], 0), lee(['Cali'], 0)),
    de('lectura-2', 'estante-del-taller', lee([], 0), lee(JUSTAS, 2, 'L3')),
    de('lectura-3', 'estante-del-taller', lee(['Cali'], -1, 'L3'), lee(JUSTAS, -999)),
    de('lectura-4', 'panaderia', amasa(['9'], 0, 1), amasa(['3', '999', 'dos'], 2, 999)),
    de('lectura-5', 'panaderia', amasa([], 0, 2, 'L2'), amasa(['-999', 'abcdefg', '1'], 0, 99)),
    de('nombres-1', 'reserva-de-sillas', nombra('con-copia', [80, -9, 99], 0, -5), nombra('con-copia', [5], 0, -5)),
    de('nombres-2', 'reserva-de-sillas', nombra('sin-copia', [5], 0, 99), nombra('con-copia', [80, -9, 99], 2, -9)),
    de('nombres-3', 'reserva-de-sillas', nombra('sin-copia', [1, 2, 3], 3, -9), nombra('con-copia', [99], 999, 1)),
    de('nombres-4', 'referencias', refiere('alias', [-9, -9, -9], 2), refiere('copia', [-9, -9, -9], 2), {
      rotulos: ['Asignación directa', 'Copia superficial'],
      desde: 'L3',
      retorno: 'L2',
    }),
    de('diccionario-1', 'turnos', dicc('turno-b', LARGAS, 'tardanza', 1), dicc('sin-turno', LARGAS, 'festivos', 1)),
    de('diccionario-2', 'coordenadas', dicc('sur-vertical', CORTAS, 'a', 0), dicc('norte-vertical', CORTAS, 'b', 1)),
    de('diccionario-3', 'coordenadas', dicc('sur-vertical', CORTAS, 'a', 2), dicc('sede-ausente', CORTAS, 'z', 0)),
    de('filtro-1', 'vivero', filtra([], '>', 0, 'L2'), filtra(NUEVES, '>', -999, vez('L3', 4))),
    de('filtro-2', 'vivero', filtra([5], '>', 5, vez('L3', 1)), filtra([-999, 0, 999], '>=', 0, vez('L3', 3))),
    de('filtro-3', 'vivero', filtra([7, 7, 7, 7], '>', 7, vez('L3', 1)), filtra([7, 7, 7, 7], '>=', 7, vez('L3', 1)), {
      rotulos: ['Más de 7', '7 o más'],
      desde: { linea: 'L4', visita: 1 },
      retorno: { linea: 'L3', visita: 1 },
    }),
    de('filtro-4', 'vivero', filtra([3], '>', 3, 'L2'), filtra([3], '>=', 3, 'L2'), {
      rotulos: ['Más de 3', '3 o más'],
      desde: { linea: 'L4', visita: 1 },
      retorno: { linea: 'L3', visita: 1 },
    }),
    de('salida-1', 'ferreteria', recorre([5], 1), recorre([-999, -999, -999], 3)),
    de('salida-2', 'ferreteria', recorre(['Tunja'], 1), recorre(PALABRAS, 3)),
    de('salida-3', 'ferreteria', recorre(['a'], 1), recorre(['a', 'b', 'c'], 1)),
    de('funcion-1', 'estacion', llama([]), llama([999, 999, 999])),
    de('funcion-2', 'estacion', llama([-999, -999, -999]), llama([5])),
    de('funcion-3', 'estacion', llama([0]), llama([1, 2, 3])),
    de('producto-1', 'mapa-de-distancias', escala('en-lista', [7], 6), escala('en-arreglo', [-999, 0, 999], 1)),
    de('producto-2', 'mapa-de-distancias', escala('en-arreglo', [5], 0), escala('en-lista', [-999, -999, -999], 2)),
    de('reduccion-1', 'planta-por-filas', reduce([[1, 2], [3, 4]], 1), reduce([[-333, -333, -333], [0, 0, 0]], null)),
    de('reduccion-2', 'planta-por-filas', reduce([[-333, -333, -333], [-666, -666, -666]], 0), reduce([[0, 0, 0], [0, 0, 1]], 1)),
    de('tabla-1', 'libreta-de-saldos', elige(['a'], [5], '>', 5), elige(['Tunja', 'Paipa', 'Neiva'], [-999, 0, 999], '>=', -999)),
    de('tabla-2', 'libreta-de-saldos', elige(['Tunja', 'b', 'c'], [1, 9, 1], '>=', 9), elige(['a'], [5], '>=', 5)),
  ];
}

const entorno = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
/**
 * Lo que entra en el banco. Solo para Playwright: las reglas de redacción de vitest son para textos de autor, no para
 * este relleno, que se comprueba aparte en tests/barrido.test.ts. La aplicación compilada no ejecuta este archivo:
 * e2e/banco/compilar.ts lo sustituye por sus capítulos ya generados.
 */
export const barrido = (ejemplares: readonly Capitulo[]): readonly Capitulo[] => (entorno?.['DSPL_BARRIDO'] && !entorno['VITEST'] ? mezclas(ejemplares) : []);
