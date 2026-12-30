// NumPy, pandas y la repetición de una lista. El navegador no los ejecuta: aquí se modela solo lo que usan las formas
// con diagrama `datos`, y cada valor calculado dice de qué celdas sale. Lo demás lanza ConfiguracionInvalida.
import { ALIAS } from '../content/codigo';
import { ConfiguracionInvalida } from './errores';
import { formatear, formatearDato } from './formato';
import { crearLista, leerTipo, lista, type Resultado, vincular } from './memoria';
import type { Arreglo, Celda, Columna, Comparador, Dato, DatoId, Dtype, Estado, Instruccion, Procedencia, Serie, Tabla } from './tipos';

const OPS = ['importar', 'crear-arreglo', 'crear-matriz', 'crear-tabla', 'multiplicar', 'sumar', 'comparar-columna', 'filtrar'] as const;
export type OperacionDeDatos = { op: (typeof OPS)[number] };
type DeDatos = Extract<Instruccion, OperacionDeDatos>;
export const esOperacionDeDatos = (i: Instruccion): i is DeDatos => (OPS as readonly string[]).includes(i.op);

type Sin<T> = T extends Dato ? Omit<T, 'id'> : never;
const LETRA: Record<Dato['clase'], string> = { ndarray: 'N', DataFrame: 'F', Series: 'S' };

/** Guarda un objeto nuevo y lo nombra. */
function guardar(e: Estado, nombre: string, sinId: Sin<Dato>): { estado: Estado; id: DatoId; dato: Dato } {
  const id = `${LETRA[sinId.clase]}${e.datos.filter((d) => d.clase === sinId.clase).length + 1}` as DatoId;
  const dato = { ...sinId, id } as Dato;
  return { estado: vincular({ ...e, datos: [...e.datos, dato] }, nombre, { tipo: sinId.clase, dato: id }), id, dato };
}

function leerDato<C extends Dato['clase']>(e: Estado, nombre: string, clase: C): Extract<Dato, { clase: C }> {
  const { dato } = leerTipo(e, nombre, clase) as { dato: DatoId };
  return e.datos.find((d) => d.id === dato) as Extract<Dato, { clase: C }>;
}

function exigirModulo(e: Estado, modulo: keyof typeof ALIAS): void {
  if (!e.nombres.some((n) => n.nombre === ALIAS[modulo] && n.valor.tipo === 'module' && n.valor.modulo === modulo))
    throw new ConfiguracionInvalida(`Falta import ${modulo} as ${ALIAS[modulo]}`);
}

const celda = (objeto: Celda['objeto'], ...posicion: number[]): Celda => ({ objeto, posicion });

const dtypeDe = (valores: readonly (string | number)[]): Dtype => (valores.every((v) => typeof v === 'number') ? 'int64' : 'object');

const CUMPLE: Record<Comparador, (a: number, b: number) => boolean> = { '>': (a, b) => a > b, '>=': (a, b) => a >= b };

function columnaDe(t: Tabla, nombre: string): { columna: Columna; numero: number } {
  const numero = t.columnas.findIndex((c) => c.nombre === nombre);
  if (numero < 0) throw new ConfiguracionInvalida(`La tabla no tiene la columna ${nombre}`);
  return { columna: t.columnas[numero]!, numero };
}

/** Los grupos que suma .sum(): uno por posición del eje que queda, o todas las celdas si no hay eje. */
function gruposDe({ forma, id }: Arreglo, eje: 0 | 1 | null): Celda[][] {
  const [filas, columnas] = forma;
  if (filas === undefined || columnas === undefined || forma.length !== 2) throw new ConfiguracionInvalida('.sum() solo está modelado en arreglos de dos dimensiones');
  const hasta = (n: number) => Array.from({ length: n }, (_, k) => k);
  if (eje === null) return [hasta(filas).flatMap((f) => hasta(columnas).map((c) => celda(id, f, c)))];
  return eje === 0
    ? hasta(columnas).map((c) => hasta(filas).map((f) => celda(id, f, c)))
    : hasta(filas).map((f) => hasta(columnas).map((c) => celda(id, f, c)));
}

export function operarDatos(e: Estado, i: DeDatos): Resultado {
  switch (i.op) {
    case 'importar': {
      const nombre = ALIAS[i.modulo];
      if (!nombre) throw new ConfiguracionInvalida(`El módulo ${String(i.modulo)} no está modelado`);
      return {
        estado: vincular(e, nombre, { tipo: 'module', modulo: i.modulo }),
        detalle: { clase: 'importar', modulo: i.modulo, nombre },
        accion: `Importar ${i.modulo}`,
        lecturas: [],
        destino: nombre,
        cambio: `${nombre} = módulo ${i.modulo}`,
      };
    }
    case 'crear-arreglo':
    case 'crear-matriz': {
      exigirModulo(e, 'numpy');
      const deLista = i.op === 'crear-arreglo';
      const nombre = deLista ? i.destino : i.nombre;
      const origen = deLista ? lista(e, leerTipo(e, i.lista, 'ref').lista) : null;
      const celdas = deLista
        ? origen!.elementos.map((x) => {
            if (x.tipo !== 'int') throw new ConfiguracionInvalida('np.array() solo está modelado con enteros');
            return x.valor;
          })
        : i.filas.flat();
      if (!celdas.length || (!deLista && i.filas.some((f) => f.length !== i.filas[0]!.length)))
        throw new ConfiguracionInvalida('np.array() necesita datos, y todas las filas del mismo largo');
      const forma = deLista ? [celdas.length] : [i.filas.length, i.filas[0]!.length];
      const { estado, id, dato } = guardar(e, nombre, { clase: 'ndarray', dtype: 'int64', forma, celdas });
      return {
        estado,
        detalle: {
          clase: 'crear-arreglo',
          nombre,
          dato: id,
          lista: origen?.id ?? null,
          procedencia: origen ? celdas.map((_, n) => ({ destino: celda(id, n), origenes: [celda(origen.id, n)] })) : [],
        },
        accion: `Crear el arreglo ${nombre}`,
        lecturas: deLista ? ['np', i.lista] : ['np'],
        destino: nombre,
        cambio: `${nombre} = ${formatearDato(dato, 'repr')}`,
      };
    }
    case 'crear-tabla': {
      exigirModulo(e, 'pandas');
      const listas = i.columnas.map((c) => lista(e, leerTipo(e, c.lista, 'ref').lista));
      const filas = listas[0]?.elementos.length ?? 0;
      if (!filas || listas.some((l) => l.elementos.length !== filas)) throw new ConfiguracionInvalida('pd.DataFrame() necesita columnas del mismo largo');
      const { estado, id } = guardar(e, i.nombre, {
        clase: 'DataFrame',
        indice: Array.from({ length: filas }, (_, n) => n),
        columnas: i.columnas.map((c, n) => {
          const valores = listas[n]!.elementos.map((x) => {
            if (x.tipo !== 'int' && x.tipo !== 'str') throw new ConfiguracionInvalida('pd.DataFrame() solo está modelado con textos y enteros');
            return x.valor;
          });
          return { nombre: c.nombre, dtype: dtypeDe(valores), valores };
        }),
      });
      return {
        estado,
        detalle: {
          clase: 'crear-tabla',
          nombre: i.nombre,
          dato: id,
          procedencia: Array.from({ length: filas }, (_, f) => listas.map((l, c) => ({ destino: celda(id, f, c), origenes: [celda(l.id, f)] }))).flat(),
        },
        accion: `Crear la tabla ${i.nombre}`,
        lecturas: ['pd', ...i.columnas.map((c) => c.lista)],
        destino: i.nombre,
        cambio: `${i.nombre} → tabla de ${filas} ${filas === 1 ? 'fila' : 'filas'}`,
      };
    }
    case 'multiplicar': {
      const v = e.nombres.find((n) => n.nombre === i.origen)?.valor;
      const base = { lecturas: [i.origen], destino: i.destino };
      if (v?.tipo === 'ref') {
        const de = lista(e, v.lista);
        const n = de.elementos.length;
        const elementos = Array.from({ length: Math.max(0, i.factor) }, () => de.elementos).flat();
        const { estado, id } = crearLista(e, elementos);
        return {
          ...base,
          estado: vincular(estado, i.destino, { tipo: 'ref', lista: id }),
          detalle: {
            clase: 'repetir-lista',
            de: de.id,
            a: id,
            veces: i.factor,
            procedencia: elementos.map((_, k) => ({ destino: celda(id, k), origenes: [celda(de.id, k % n)] })),
          },
          accion: `Repetir la lista ${i.origen}`,
          cambio: `${i.destino} → lista ${id}`,
        };
      }
      if (v?.tipo !== 'ndarray') throw new ConfiguracionInvalida(`${i.origen} * ${i.factor} solo está modelado con una lista o un arreglo`);
      const de = leerDato(e, i.origen, 'ndarray');
      if (de.forma.length !== 1) throw new ConfiguracionInvalida('Multiplicar solo está modelado en arreglos de una dimensión');
      // «+ 0»: NumPy no tiene -0 en int64.
      const { estado, id, dato } = guardar(e, i.destino, { ...de, celdas: de.celdas.map((n) => n * i.factor + 0) });
      return {
        ...base,
        estado,
        detalle: {
          clase: 'multiplicar-celdas',
          de: de.id,
          a: id,
          factor: i.factor,
          procedencia: de.celdas.map((_, n) => ({ destino: celda(id, n), origenes: [celda(de.id, n)] })),
        },
        accion: `Multiplicar cada celda de ${i.origen}`,
        cambio: `${i.destino} = ${formatearDato(dato, 'repr')}`,
      };
    }
    case 'sumar': {
      const de = leerDato(e, i.arreglo, 'ndarray');
      const grupos = gruposDe(de, i.eje);
      const valores = grupos.map((g) => g.reduce((s, { posicion: [f, c] }) => s + de.celdas[f! * de.forma[1]! + c!]!, 0));
      const guardado = i.eje === null ? null : guardar(e, i.destino, { clase: 'ndarray', dtype: 'int64', forma: [valores.length], celdas: valores });
      const total = { tipo: 'int64', valor: valores[0]! } as const;
      return {
        estado: guardado?.estado ?? vincular(e, i.destino, total),
        detalle: {
          clase: 'reducir',
          de: de.id,
          a: guardado?.id ?? null,
          eje: i.eje,
          formaDe: de.forma,
          formaA: guardado ? [valores.length] : [],
          valores,
          procedencia: grupos.map((origenes, n): Procedencia => ({ destino: guardado ? celda(guardado.id, n) : celda(null), origenes })),
        },
        accion: `Sumar ${i.arreglo}`,
        lecturas: [i.arreglo],
        destino: i.destino,
        cambio: `${i.destino} = ${guardado ? formatearDato(guardado.dato, 'repr') : formatear(total, 'repr')}`,
      };
    }
    case 'comparar-columna': {
      const tabla = leerDato(e, i.tabla, 'DataFrame');
      const { columna, numero } = columnaDe(tabla, i.columna);
      const valores = columna.valores.map((v) => {
        if (typeof v !== 'number') throw new ConfiguracionInvalida(`La columna ${i.columna} no es de enteros: compararla con ${i.umbral} no está modelado`);
        return CUMPLE[i.operador](v, i.umbral);
      });
      const { estado, id } = guardar(e, i.destino, { clase: 'Series', nombre: i.columna, dtype: 'bool', indice: tabla.indice, valores });
      return {
        estado,
        detalle: {
          clase: 'enmascarar',
          de: tabla.id,
          a: id,
          columna: i.columna,
          operador: i.operador,
          umbral: i.umbral,
          procedencia: valores.map((_, n) => ({ destino: celda(id, n), origenes: [celda(tabla.id, n, numero)] })),
        },
        accion: `Comparar la columna ${i.columna}`,
        lecturas: [i.tabla],
        destino: i.destino,
        cambio: `${i.destino} → serie bool`,
      };
    }
    case 'filtrar': {
      const tabla = leerDato(e, i.tabla, 'DataFrame');
      const mascara: Serie = leerDato(e, i.mascara, 'Series');
      if (mascara.dtype !== 'bool' || mascara.indice.join() !== tabla.indice.join())
        throw new ConfiguracionInvalida(`${i.mascara} debe ser una máscara con el índice de ${i.tabla}`);
      const { columna, numero } = columnaDe(tabla, i.columna);
      const filas = tabla.indice.map((_, n) => n);
      const quedan = filas.filter((n) => mascara.valores[n] === true);
      const { estado, id } = guardar(e, i.destino, {
        clase: 'Series',
        nombre: i.columna,
        dtype: columna.dtype,
        indice: quedan.map((n) => tabla.indice[n]!),
        valores: quedan.map((n) => columna.valores[n]!),
      });
      return {
        estado,
        detalle: {
          clase: 'filtrar',
          de: tabla.id,
          mascara: mascara.id,
          a: id,
          columna: i.columna,
          conservadas: quedan.map((n) => tabla.indice[n]!),
          descartadas: filas.filter((n) => !quedan.includes(n)).map((n) => tabla.indice[n]!),
          procedencia: quedan.map((n, k) => ({ destino: celda(id, k), origenes: [celda(tabla.id, n, numero), celda(mascara.id, n)] })),
        },
        accion: `Elegir filas de ${i.tabla}`,
        lecturas: [i.tabla, i.mascara],
        destino: i.destino,
        cambio: `${i.destino} → serie de ${quedan.length} ${quedan.length === 1 ? 'fila' : 'filas'}`,
      };
    }
  }
}
