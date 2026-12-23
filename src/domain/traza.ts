import { buscar } from '../content/buscar';
import { congelar } from './congelar';
import { ConfiguracionInvalida } from './errores';
import { formatear, resolverIndice } from './formato';
import { esEntero, tramoInvalido } from './entero';
import { narrar } from './narracion';
import type {
  Detalle,
  Escalar,
  Estado,
  Excepcion,
  Instruccion,
  Lista,
  ListaId,
  Operacion,
  Paso,
  Traza,
  Valor,
} from './tipos';

interface Resultado {
  readonly estado: Estado;
  readonly detalle: Detalle;
  readonly accion: string;
  readonly lecturas: readonly string[];
  readonly destino: string | null;
  readonly cambio: string | null;
}

const escalar = (v: string | number): Escalar =>
  typeof v === 'string' ? { tipo: 'str', valor: v } : { tipo: 'int', valor: v };

function leer(e: Estado, nombre: string): Valor {
  const v = e.nombres.find((n) => n.nombre === nombre);
  if (!v) throw new ConfiguracionInvalida(`Nombre sin definir: ${nombre}`);
  return v.valor;
}

function leerTipo<T extends Valor['tipo']>(e: Estado, nombre: string, tipo: T): Extract<Valor, { tipo: T }> {
  const v = leer(e, nombre);
  if (v.tipo !== tipo) throw new ConfiguracionInvalida(`${nombre} debe ser ${tipo}`);
  return v as Extract<Valor, { tipo: T }>;
}

const lista = (e: Estado, id: ListaId): Lista => e.listas.find((l) => l.id === id)!;

function vincular(e: Estado, nombre: string, valor: Valor): Estado {
  const nuevo = { nombre, valor };
  const existe = e.nombres.some((n) => n.nombre === nombre);
  return { ...e, nombres: existe ? e.nombres.map((n) => (n.nombre === nombre ? nuevo : n)) : [...e.nombres, nuevo] };
}

function crearLista(e: Estado, elementos: readonly Escalar[]): { estado: Estado; id: ListaId } {
  const id = (['A', 'B'] as const)[e.listas.length];
  if (!id) throw new ConfiguracionInvalida('Se admiten como máximo dos listas');
  return { estado: { ...e, listas: [...e.listas, { id, elementos: [...elementos] }] }, id };
}

const fallar = (e: Estado, excepcion: Excepcion): Estado => ({ ...e, excepcion });

function ejecutar(e: Estado, i: Instruccion): Resultado {
  switch (i.op) {
    case 'asignar-literal': {
      const valor = escalar(i.valor);
      return {
        estado: vincular(e, i.nombre, valor),
        detalle: { clase: 'asignar-escalar', nombre: i.nombre, valor },
        accion: `Asignar un valor a ${i.nombre}`,
        lecturas: [],
        destino: i.nombre,
        cambio: `${i.nombre} = ${formatear(valor, 'repr')}`,
      };
    }
    case 'asignar-lista': {
      const { estado, id } = crearLista(e, i.elementos.map(escalar));
      return {
        estado: vincular(estado, i.nombre, { tipo: 'ref', lista: id }),
        detalle: { clase: 'crear-lista', nombre: i.nombre, lista: id },
        accion: `Crear la lista ${i.nombre}`,
        lecturas: [],
        destino: i.nombre,
        cambio: `${i.nombre} → lista ${id}`,
      };
    }
    case 'repetir': {
      const texto = leerTipo(e, i.origen, 'str').valor;
      const resultado = texto.repeat(Math.max(0, i.veces));
      const valor: Escalar = { tipo: 'str', valor: resultado };
      return {
        estado: vincular(e, i.destino, valor),
        detalle: { clase: 'repetir-texto', texto, veces: i.veces, resultado },
        accion: `Repetir el texto de ${i.origen}`,
        lecturas: [i.origen],
        destino: i.destino,
        cambio: `${i.destino} = ${formatear(valor, 'repr')}`,
      };
    }
    case 'convertir-multiplicar': {
      const texto = leerTipo(e, i.origen, 'str').valor;
      const base = { accion: `Convertir ${i.origen} a entero y multiplicar`, lecturas: [i.origen] };
      if (!esEntero(texto)) {
        return {
          ...base,
          accion: `Intentar convertir ${i.origen} a entero y multiplicar`,
          estado: fallar(e, {
            clase: 'ValueError',
            mensaje: `invalid literal for int() with base 10: ${formatear({ tipo: 'str', valor: texto }, 'repr')}`,
            sentencia: i.id,
          }),
          detalle: {
            clase: 'convertir-multiplicar',
            texto,
            entero: null,
            factor: i.factor,
            resultado: null,
            invalido: tramoInvalido(texto),
          },
          destino: null,
          cambio: null,
        };
      }
      const entero = Number(texto.replace(/_/g, ''));
      const resultado = entero * i.factor;
      return {
        ...base,
        estado: vincular(e, i.destino, { tipo: 'int', valor: resultado }),
        detalle: { clase: 'convertir-multiplicar', texto, entero, factor: i.factor, resultado, invalido: null },
        destino: i.destino,
        cambio: `${i.destino} = ${resultado}`,
      };
    }
    case 'leer-indice': {
      const l = lista(e, leerTipo(e, i.lista, 'ref').lista);
      const indice = leerTipo(e, i.indice, 'int').valor;
      const posicion = resolverIndice(l.elementos.length, indice);
      const detalle: Detalle = { clase: 'leer-indice', lista: l.id, longitud: l.elementos.length, indice, posicion };
      const base = { detalle, accion: `Leer un elemento de ${i.lista}`, lecturas: [i.lista, i.indice] };
      if (posicion === null) {
        return {
          ...base,
          accion: `Intentar leer un elemento de ${i.lista}`,
          estado: fallar(e, { clase: 'IndexError', mensaje: 'list index out of range', sentencia: i.id }),
          destino: null,
          cambio: null,
        };
      }
      const valor = l.elementos[posicion]!;
      return {
        ...base,
        estado: vincular(e, i.destino, valor),
        destino: i.destino,
        cambio: `${i.destino} = ${formatear(valor, 'repr')}`,
      };
    }
    case 'compartir': {
      const ref = leerTipo(e, i.origen, 'ref');
      return {
        estado: vincular(e, i.destino, ref),
        detalle: { clase: 'compartir', origen: i.origen, destino: i.destino, lista: ref.lista },
        accion: `Dar otro nombre a la lista de ${i.origen}`,
        lecturas: [i.origen],
        destino: i.destino,
        cambio: `${i.destino} → lista ${ref.lista}`,
      };
    }
    case 'copiar': {
      const de = leerTipo(e, i.origen, 'ref').lista;
      const { estado, id } = crearLista(e, lista(e, de).elementos);
      return {
        estado: vincular(estado, i.destino, { tipo: 'ref', lista: id }),
        detalle: { clase: 'copiar', origen: i.origen, destino: i.destino, de, a: id },
        accion: `Copiar la lista de ${i.origen}`,
        lecturas: [i.origen],
        destino: i.destino,
        cambio: `${i.destino} → lista ${id}`,
      };
    }
    case 'escribir-indice': {
      const l = lista(e, leerTipo(e, i.lista, 'ref').lista);
      const posicion = resolverIndice(l.elementos.length, i.indice);
      const antes = posicion === null ? null : l.elementos[posicion]!;
      const despues = escalar(i.valor);
      const detalle: Detalle = {
        clase: 'escribir-indice',
        lista: l.id,
        longitud: l.elementos.length,
        indice: i.indice,
        posicion,
        antes,
        despues,
      };
      const base = { detalle, accion: `Escribir en un elemento de ${i.lista}`, lecturas: [i.lista] };
      if (posicion === null) {
        return {
          ...base,
          accion: `Intentar escribir en un elemento de ${i.lista}`,
          estado: fallar(e, { clase: 'IndexError', mensaje: 'list assignment index out of range', sentencia: i.id }),
          destino: null,
          cambio: null,
        };
      }
      const nueva: Lista = { id: l.id, elementos: l.elementos.map((x, n) => (n === posicion ? despues : x)) };
      return {
        ...base,
        estado: { ...e, listas: e.listas.map((x) => (x.id === l.id ? nueva : x)) },
        destino: `${l.id}[${posicion}]`,
        cambio: `${l.id}[${posicion}]: ${formatear(antes!, 'repr')} → ${formatear(despues, 'repr')}`,
      };
    }
    case 'imprimir': {
      const v = leer(e, i.nombre);
      const texto = formatear(v.tipo === 'ref' ? lista(e, v.lista) : v, 'str');
      return {
        estado: { ...e, salida: [...e.salida, texto] },
        detalle: { clase: 'imprimir', nombre: i.nombre, texto },
        accion: `Imprimir ${i.nombre}`,
        lecturas: [i.nombre],
        destino: null,
        cambio: `salida: ${texto}`,
      };
    }
  }
}

/** Ejecuta un programa declarativo. Se exporta para probar casos fuera de las variantes (p. ej. índices -3 y -4). */
export function trazarPrograma(capituloId: string, varianteId: string, programa: readonly Instruccion[]): Traza {
  const inicial: Estado = { nombres: [], listas: [], salida: [], excepcion: null };
  const pasos: Paso[] = [];
  let estado = inicial;
  for (const [n, instruccion] of programa.entries()) {
    const { estado: despues, ...resto } = ejecutar(estado, instruccion);
    const operacion: Operacion = {
      ...resto,
      ordinal: n + 1,
      sentencia: instruccion.id,
      desenlace: despues.excepcion ? 'excepcion' : 'completada',
      narracion: narrar(instruccion, resto.detalle, estado, despues, programa[n + 1]),
    };
    pasos.push({ operacion, estado: despues });
    estado = despues;
    if (despues.excepcion) break;
  }
  return congelar({ capituloId, varianteId, inicial, pasos });
}

export function generarTraza(capituloId: string, varianteId: string): Traza {
  return trazarPrograma(capituloId, varianteId, buscar(capituloId, varianteId).variante.instrucciones);
}

/** Operaciones ejecutadas en el punto de predicción (p*). */
export function puntoPrediccion(capituloId: string, varianteId: string): number {
  const { variante } = buscar(capituloId, varianteId);
  return variante.instrucciones.findIndex((i) => i.id === variante.prediccion.pausaTras) + 1;
}

export function estadoEn(traza: Traza, p: number): Estado {
  if (!Number.isInteger(p) || p < 0 || p > traza.pasos.length) throw new RangeError(`Paso fuera de rango: ${p}`);
  return p === 0 ? traza.inicial : traza.pasos[p - 1]!.estado;
}

export function operacionEn(traza: Traza, p: number): Operacion | null {
  estadoEn(traza, p);
  return p === 0 ? null : traza.pasos[p - 1]!.operacion;
}

/** Los rótulos negativos se muestran solo desde que se ejecuta una lectura o escritura por índice. */
export function indicesNegativosVisibles(traza: Traza, p: number): boolean {
  estadoEn(traza, p);
  return traza.pasos
    .slice(0, p)
    .some(({ operacion: { detalle: d } }) => d.clase === 'leer-indice' || d.clase === 'escribir-indice');
}

export function metricas(estado: Estado): { nombres: number; listas: number; impresiones: number } {
  return { nombres: estado.nombres.length, listas: estado.listas.length, impresiones: estado.salida.length };
}
