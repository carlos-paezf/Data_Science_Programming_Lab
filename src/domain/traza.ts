import { buscar } from '../content/buscar';
import { congelar } from './congelar';
import { ConfiguracionInvalida } from './errores';
import { formatear, formatearDiccionario, resolverIndice, valorDeNombre } from './formato';
import { esEntero, tramoInvalido } from './entero';
import { narrar } from './narracion';
import { aplanar, esLineal, validarCapitulo, validarPrograma } from './programa';
import type { Capitulo, Variante } from '../content/tipos';
import type {
  Comparador,
  Detalle,
  Escalar,
  Estado,
  Excepcion,
  Instruccion,
  Lista,
  ListaId,
  Operacion,
  Paso,
  PuntoTraza,
  SentenciaId,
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
  const v = valorDeNombre(e, nombre);
  if (!v) throw new ConfiguracionInvalida(`Nombre sin definir: ${nombre}`);
  return v;
}

function leerTipo<T extends Valor['tipo']>(e: Estado, nombre: string, tipo: T): Extract<Valor, { tipo: T }> {
  const v = leer(e, nombre);
  if (v.tipo !== tipo) throw new ConfiguracionInvalida(`${nombre} debe ser ${tipo}`);
  return v as Extract<Valor, { tipo: T }>;
}

const lista = (e: Estado, id: ListaId): Lista => e.listas.find((l) => l.id === id)!;

/** Crea o reasigna en el ámbito activo. */
function vincular(e: Estado, nombre: string, valor: Valor): Estado {
  const nuevo = { nombre, valor };
  const en = (nombres: Estado['nombres']) =>
    nombres.some((n) => n.nombre === nombre) ? nombres.map((n) => (n.nombre === nombre ? nuevo : n)) : [...nombres, nuevo];
  return e.marco ? { ...e, marco: { ...e.marco, nombres: en(e.marco.nombres) } } : { ...e, nombres: en(e.nombres) };
}

function crearLista(e: Estado, elementos: readonly Escalar[]): { estado: Estado; id: ListaId } {
  const id = (['A', 'B'] as const)[e.listas.length];
  if (!id) throw new ConfiguracionInvalida('Se admiten como máximo dos listas');
  return { estado: { ...e, listas: [...e.listas, { id, elementos: [...elementos] }] }, id };
}

const fallar = (e: Estado, excepcion: Excepcion): Estado => ({ ...e, excepcion });

const conLista = (e: Estado, nueva: Lista): Estado => ({ ...e, listas: e.listas.map((x) => (x.id === nueva.id ? nueva : x)) });

const tupla = (e: Estado, id: string) => e.tuplas.find((t) => t.id === id)!;

const COMPARAR: Record<Comparador, (a: number, b: number) => boolean> = { '>': (a, b) => a > b, '>=': (a, b) => a >= b };

function numero(v: Valor, que: string): number {
  if (v.tipo !== 'int' && v.tipo !== 'float') throw new ConfiguracionInvalida(`${que} debe ser un número`);
  return v.valor;
}

/** Las instrucciones que no abren bloque ni saltan. `si` solo evalúa su condición. */
type Simple = Exclude<Instruccion, { op: 'para' | 'llamar' }>;

function operar(e: Estado, i: Simple): Resultado {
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
      // «+ 0»: Python no tiene -0.
      const entero = Number(texto.replace(/_/g, '')) + 0;
      const resultado = entero * i.factor + 0;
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
        estado: conLista(e, nueva),
        destino: `${l.id}[${posicion}]`,
        cambio: `${l.id}[${posicion}]: ${formatear(antes!, 'repr')} → ${formatear(despues, 'repr')}`,
      };
    }
    case 'imprimir': {
      const v = leer(e, i.nombre);
      // La dirección de memoria de una función no es determinista.
      if (v.tipo === 'function') throw new ConfiguracionInvalida(`No se imprime una función: ${i.nombre}`);
      const texto =
        v.tipo === 'dict'
          ? formatearDiccionario(e, e.diccionarios.find((d) => d.id === v.diccionario)!)
          : formatear(v.tipo === 'ref' ? lista(e, v.lista) : v.tipo === 'tuple' ? tupla(e, v.tupla) : v, 'str');
      return {
        estado: { ...e, salida: [...e.salida, texto] },
        detalle: { clase: 'imprimir', nombre: i.nombre, texto },
        accion: `Imprimir ${i.nombre}`,
        lecturas: [i.nombre],
        destino: null,
        cambio: `salida: ${texto}`,
      };
    }
    case 'asignar-diccionario': {
      if (e.diccionarios.length) throw new ConfiguracionInvalida('Se admite como máximo un diccionario');
      const tuplas = i.entradas.map((x, n) => ({ id: `T${e.tuplas.length + n + 1}` as const, elementos: x.valores.map(escalar) }));
      const diccionario = { id: 'D' as const, entradas: i.entradas.map((x, n) => ({ clave: x.clave, tupla: tuplas[n]!.id })) };
      const con = { ...e, tuplas: [...e.tuplas, ...tuplas], diccionarios: [diccionario] };
      return {
        estado: vincular(con, i.nombre, { tipo: 'dict', diccionario: 'D' }),
        detalle: { clase: 'crear-diccionario', nombre: i.nombre, diccionario: 'D' },
        accion: `Crear el diccionario ${i.nombre}`,
        lecturas: [],
        destino: i.nombre,
        cambio: `${i.nombre} = ${formatearDiccionario(con, diccionario)}`,
      };
    }
    case 'leer-clave': {
      const id = leerTipo(e, i.diccionario, 'dict').diccionario;
      const d = e.diccionarios.find((x) => x.id === id)!;
      const hallada = d.entradas.find((x) => x.clave === i.clave)?.tupla ?? null;
      const detalle: Detalle = {
        clase: 'leer-clave',
        diccionario: id,
        clave: i.clave,
        tupla: hallada,
        claves: d.entradas.map((x) => x.clave),
      };
      const base = { detalle, accion: `Buscar una clave en ${i.diccionario}`, lecturas: [i.diccionario] };
      if (hallada === null) {
        return {
          ...base,
          accion: `Intentar buscar una clave en ${i.diccionario}`,
          // str(KeyError) es el repr de la clave.
          estado: fallar(e, { clase: 'KeyError', mensaje: formatear({ tipo: 'str', valor: i.clave }, 'repr'), sentencia: i.id }),
          destino: null,
          cambio: null,
        };
      }
      return {
        ...base,
        estado: vincular(e, i.destino, { tipo: 'tuple', tupla: hallada }),
        destino: i.destino,
        cambio: `${i.destino} = ${formatear(tupla(e, hallada), 'repr')}`,
      };
    }
    case 'leer-posicion': {
      const t = tupla(e, leerTipo(e, i.tupla, 'tuple').tupla);
      const posicion = resolverIndice(t.elementos.length, i.indice);
      const detalle: Detalle = {
        clase: 'leer-posicion',
        tupla: t.id,
        longitud: t.elementos.length,
        indice: i.indice,
        posicion,
      };
      const base = { detalle, accion: `Leer una posición de ${i.tupla}`, lecturas: [i.tupla] };
      if (posicion === null) {
        return {
          ...base,
          accion: `Intentar leer una posición de ${i.tupla}`,
          estado: fallar(e, { clase: 'IndexError', mensaje: 'tuple index out of range', sentencia: i.id }),
          destino: null,
          cambio: null,
        };
      }
      const valor = t.elementos[posicion]!;
      return {
        ...base,
        estado: vincular(e, i.destino, valor),
        destino: i.destino,
        cambio: `${i.destino} = ${formatear(valor, 'repr')}`,
      };
    }
    case 'si': {
      const c = i.condicion;
      if (c.clase === 'vacia') {
        const l = lista(e, leerTipo(e, c.nombre, 'ref').lista);
        const resultado = l.elementos.length === 0;
        return {
          estado: e,
          detalle: { clase: 'comprobar-vacia', nombre: c.nombre, lista: l.id, resultado },
          accion: `Comprobar si ${c.nombre} está vacía`,
          lecturas: [c.nombre],
          destino: null,
          cambio: null,
        };
      }
      const v = leer(e, c.nombre);
      const resultado = COMPARAR[c.operador](numero(v, c.nombre), c.umbral);
      return {
        estado: e,
        detalle: {
          clase: 'comparar',
          nombre: c.nombre,
          valor: v as Escalar,
          operador: c.operador,
          umbral: c.umbral,
          resultado,
        },
        accion: `Comprobar ${c.nombre} ${c.operador} ${c.umbral}`,
        lecturas: [c.nombre],
        destino: null,
        cambio: null,
      };
    }
    case 'agregar': {
      const l = lista(e, leerTipo(e, i.lista, 'ref').lista);
      const v = leer(e, i.elemento);
      if (v.tipo === 'ref' || v.tipo === 'tuple' || v.tipo === 'dict' || v.tipo === 'function')
        throw new ConfiguracionInvalida(`Solo se agregan valores simples: ${i.elemento}`);
      const nueva: Lista = { id: l.id, elementos: [...l.elementos, v] };
      return {
        estado: conLista(e, nueva),
        detalle: { clase: 'agregar', nombre: i.lista, lista: l.id, posicion: l.elementos.length, valor: v },
        accion: `Agregar un elemento a ${i.lista}`,
        lecturas: [i.lista, i.elemento],
        destino: `${l.id}[${l.elementos.length}]`,
        cambio: `${i.lista}: ${formatear(l, 'repr')} → ${formatear(nueva, 'repr')}`,
      };
    }
    case 'definir': {
      const valor: Valor = { tipo: 'function', funcion: i.funcion, parametros: [i.parametro] };
      return {
        estado: vincular(e, i.funcion, valor),
        detalle: { clase: 'definir', funcion: i.funcion },
        accion: `Definir la función ${i.funcion}`,
        lecturas: [],
        destino: i.funcion,
        cambio: `${i.funcion} = ${formatear(valor, 'repr')}`,
      };
    }
    case 'devolver-none':
    case 'devolver-media': {
      const marco = e.marco!;
      let valor: Escalar = { tipo: 'NoneType', valor: null };
      let media: { suma: number; cantidad: number } | null = null;
      if (i.op === 'devolver-media') {
        const l = lista(e, leerTipo(e, i.lista, 'ref').lista);
        if (!l.elementos.length) throw new ConfiguracionInvalida('No se admite dividir entre cero');
        media = { suma: l.elementos.reduce((a, x) => a + numero(x, i.lista), 0), cantidad: l.elementos.length };
        valor = { tipo: 'float', valor: media.suma / media.cantidad };
      }
      return {
        estado: { ...e, marco: { ...marco, devuelto: valor } },
        detalle: { clase: 'devolver', funcion: marco.funcion, valor, media },
        accion: `Devolver un valor desde ${marco.funcion}()`,
        lecturas: i.op === 'devolver-media' ? [i.lista] : [],
        destino: null,
        cambio: `Devuelto: ${formatear(valor, 'repr')}`,
      };
    }
  }
}

/** Una visita a una línea, antes de narrarla. */
interface Visita extends Resultado {
  readonly instruccion: Instruccion;
  readonly antes: Estado;
  readonly vuelta: number | null;
  readonly didactico: boolean;
}

/** Cota de visitas: los programas de estudio son cortos. */
const MAXIMO_VISITAS = 200;

const INICIAL: Estado = {
  nombres: [],
  listas: [],
  tuplas: [],
  diccionarios: [],
  marco: null,
  salida: [],
  excepcion: null,
};

type Fin = 'sigue' | 'devuelto' | 'fallo';

function recorrer(programa: readonly Instruccion[]): Visita[] {
  const visitas: Visita[] = [];
  const funciones = new Map<string, Extract<Instruccion, { op: 'definir' }>>();
  let estado = INICIAL;

  const visitar = (instruccion: Instruccion, vuelta: number | null, r: Resultado, didactico = false) => {
    if (visitas.length >= MAXIMO_VISITAS) throw new ConfiguracionInvalida('El programa visita demasiadas líneas');
    visitas.push({ ...r, instruccion, antes: estado, vuelta, didactico });
    estado = r.estado;
  };

  function bloque(cuerpo: readonly Instruccion[], vuelta: number | null): Fin {
    for (const i of cuerpo) {
      const fin = sentencia(i, vuelta);
      if (fin !== 'sigue') return fin;
    }
    return 'sigue';
  }

  function sentencia(i: Instruccion, vuelta: number | null): Fin {
    if (i.op === 'para') return ciclo(i);
    if (i.op === 'llamar') return llamada(i, vuelta);
    if (i.op === 'definir') funciones.set(i.funcion, i);
    const r = operar(estado, i);
    visitar(i, vuelta, r);
    if (r.estado.excepcion) return 'fallo';
    if (i.op === 'devolver-none' || i.op === 'devolver-media') return 'devuelto';
    const d = r.detalle;
    if (i.op === 'si' && (d.clase === 'comparar' || d.clase === 'comprobar-vacia') && d.resultado) return bloque(i.cuerpo, vuelta);
    return 'sigue';
  }

  function ciclo(i: Extract<Instruccion, { op: 'para' }>): Fin {
    const id = leerTipo(estado, i.lista, 'ref').lista;
    for (let n = 0; ; n++) {
      const l = lista(estado, id);
      const valor = l.elementos[n];
      const base = { lecturas: [i.lista] };
      if (valor === undefined) {
        visitar(i, null, {
          ...base,
          estado,
          detalle: { clase: 'agotar', nombre: i.variable, lista: id, vueltas: n },
          accion: `Terminar el ciclo sobre ${i.lista}`,
          destino: null,
          cambio: null,
        });
        return 'sigue';
      }
      visitar(i, n + 1, {
        ...base,
        estado: vincular(estado, i.variable, valor),
        detalle: { clase: 'tomar', nombre: i.variable, lista: id, posicion: n, vuelta: n + 1, valor },
        accion: `Tomar un elemento de ${i.lista}`,
        destino: i.variable,
        cambio: `${i.variable} = ${formatear(valor, 'repr')}`,
      });
      const fin = bloque(i.cuerpo, n + 1);
      if (fin !== 'sigue') return fin;
    }
  }

  function llamada(i: Extract<Instruccion, { op: 'llamar' }>, vuelta: number | null): Fin {
    const { funcion } = leerTipo(estado, i.funcion, 'function');
    const definicion = funciones.get(funcion)!;
    const argumento = leerTipo(estado, i.argumento, 'ref');
    visitar(i, vuelta, {
      estado: {
        ...estado,
        marco: { funcion, nombres: [{ nombre: definicion.parametro, valor: argumento }], devuelto: null },
      },
      detalle: {
        clase: 'llamar',
        funcion,
        parametro: definicion.parametro,
        argumento: i.argumento,
        lista: argumento.lista,
      },
      accion: `Llamar a ${funcion}()`,
      lecturas: [i.funcion, i.argumento],
      destino: definicion.parametro,
      cambio: `${definicion.parametro} → lista ${argumento.lista}`,
    });
    if (bloque(definicion.cuerpo, vuelta) === 'fallo') return 'fallo';
    const valor = estado.marco!.devuelto!;
    // Único paso que CPython no emite como línea: la llamada recibe el valor.
    visitar(
      i,
      vuelta,
      {
        estado: vincular({ ...estado, marco: null }, i.destino, valor),
        detalle: { clase: 'recibir', funcion, nombre: i.destino, valor },
        accion: `Recibir el valor de ${funcion}()`,
        lecturas: [],
        destino: i.destino,
        cambio: `${i.destino} = ${formatear(valor, 'repr')}`,
      },
      true,
    );
    return 'sigue';
  }

  bloque(programa, null);
  return visitas;
}

/** Ejecuta un programa declarativo. Se exporta para probar casos fuera de las variantes (p. ej. índices -3 y -4). */
export function trazarPrograma(capituloId: string, varianteId: string, programa: readonly Instruccion[]): Traza {
  validarPrograma(programa);
  const visitas = recorrer(programa);
  const pasos: Paso[] = visitas.map(({ instruccion, antes, estado, ...resto }, n) => {
    const operacion: Operacion = {
      ...resto,
      ordinal: n + 1,
      sentencia: instruccion.id,
      desenlace: estado.excepcion ? 'excepcion' : 'completada',
      narracion: narrar(instruccion, resto.detalle, antes, estado, resto.vuelta, visitas[n + 1]),
    };
    return { operacion, estado };
  });
  return congelar({ capituloId, varianteId, programa, inicial: INICIAL, pasos });
}

// La traza de una variante es un valor inmutable: se calcula una vez. No cambia lo que devuelve la función.
const trazas = new WeakMap<Variante, Traza>();
const validados = new WeakSet<Capitulo>();

export function generarTraza(capituloId: string, varianteId: string): Traza {
  const { capitulo, variante } = buscar(capituloId, varianteId);
  if (!validados.has(capitulo)) {
    validarCapitulo(capitulo);
    validados.add(capitulo);
  }
  let traza = trazas.get(variante);
  if (!traza) trazas.set(variante, (traza = trazarPrograma(capituloId, varianteId, variante.instrucciones)));
  return traza;
}

/** Ordinal del paso al que se refiere un punto. La forma corta exige que la línea se visite una sola vez. */
export function pasoDe(traza: Traza, punto: PuntoTraza): number {
  const linea = typeof punto === 'string' ? punto : punto.linea;
  const visitas = traza.pasos.filter((p) => p.operacion.sentencia === linea);
  const paso = typeof punto === 'string' ? (visitas.length === 1 ? visitas[0] : undefined) : visitas[punto.visita - 1];
  if (!paso) {
    const cual = typeof punto === 'string' ? linea : `${linea}, visita ${punto.visita}`;
    throw new ConfiguracionInvalida(
      `Punto ${visitas.length > 1 && typeof punto === 'string' ? 'ambiguo' : 'ausente'} en ${traza.capituloId}/${traza.varianteId}: ${cual}`,
    );
  }
  return paso.operacion.ordinal;
}

/** Operaciones ejecutadas en el punto de predicción (p*). */
export function puntoPrediccion(capituloId: string, varianteId: string): number {
  return pasoDe(generarTraza(capituloId, varianteId), buscar(capituloId, varianteId).variante.prediccion.pausaTras);
}

/** La operación que sigue al paso dado; null si el programa terminó o falló. */
export function siguienteDe(traza: Traza, paso: number): Operacion | null {
  estadoEn(traza, paso);
  return traza.pasos[paso]?.operacion ?? null;
}

/** Lo agregado en la vuelta en curso. */
export type Agregado =
  /** sin-decidir: depende de una condición sin evaluar. todavia-no: se agregará. ninguno: ya no puede ocurrir. */
  | { readonly estado: 'sin-decidir' | 'todavia-no' | 'ninguno' }
  | { readonly estado: 'agregado'; readonly elementos: readonly { readonly lista: string; readonly valor: Escalar }[] };

export interface Decision {
  readonly ciclo: 'sin-empezar' | 'en-vuelta' | 'terminado';
  /** Vueltas empezadas hasta este paso. */
  readonly vueltas: number;
  /** Señales que existen en el cuerpo del ciclo: las demás no se dibujan en ningún paso. */
  readonly senales: { readonly condicion: boolean; readonly agregado: boolean };
  /** La vuelta en curso; null antes de la primera y al terminar el ciclo. */
  readonly vuelta: {
    readonly numero: number;
    readonly nombre: string;
    readonly valor: Escalar;
    /** null si el ciclo no tiene `if`. `resultado` null: sin evaluar. */
    readonly condicion: { readonly expresion: string; readonly resultado: boolean | null } | null;
    /** null si el ciclo no tiene `append`. */
    readonly agregado: Agregado | null;
  } | null;
}

/** La franja del ciclo en un paso, solo con lo ya ejecutado; null si el programa no tiene ciclo. */
export function decisionEn(traza: Traza, paso: number): Decision | null {
  estadoEn(traza, paso);
  const ciclo = traza.programa.find((i) => i.op === 'para');
  if (ciclo?.op !== 'para') return null;
  // La lista cerrada deja dos ciclos: el que filtra (un if y su append) y el que solo imprime.
  const si = ciclo.cuerpo.find((i) => i.op === 'si');
  const senales = { condicion: si !== undefined, agregado: si !== undefined };

  const hechos = traza.pasos.slice(0, paso).map((p) => p.operacion);
  const vueltas = hechos.filter((o) => o.detalle.clase === 'tomar').length;
  if (hechos.some((o) => o.detalle.clase === 'agotar')) return { ciclo: 'terminado', vueltas, senales, vuelta: null };
  const desde = hechos.map((o) => o.detalle.clase).lastIndexOf('tomar');
  const toma = hechos[desde]?.detalle;
  if (toma?.clase !== 'tomar') return { ciclo: 'sin-empezar', vueltas, senales, vuelta: null };

  let resultado: boolean | null = null;
  const elementos: { lista: string; valor: Escalar }[] = [];
  for (const { detalle: d } of hechos.slice(desde)) {
    if (d.clase === 'comparar') resultado = d.resultado;
    if (d.clase === 'agregar') elementos.push({ lista: d.nombre, valor: d.valor });
  }

  let condicion: { expresion: string; resultado: boolean | null } | null = null;
  let agregado: Agregado | null = null;
  if (si?.op === 'si' && si.condicion.clase === 'comparar') {
    const { operador, umbral } = si.condicion;
    condicion = { expresion: `${formatear(toma.valor, 'repr')} ${operador} ${umbral}`, resultado };
    agregado = elementos.length
      ? { estado: 'agregado', elementos }
      : { estado: resultado === null ? 'sin-decidir' : resultado ? 'todavia-no' : 'ninguno' };
  }

  return {
    ciclo: 'en-vuelta',
    vueltas,
    senales,
    vuelta: { numero: toma.vuelta, nombre: toma.nombre, valor: toma.valor, condicion, agregado },
  };
}

/** Sentencia que contiene un bloque con return. */
const retorna = (cuerpo: readonly Instruccion[]): boolean =>
  aplanar(cuerpo).some(({ instruccion: i }) => i.op === 'devolver-none' || i.op === 'devolver-media');

/**
 * Cota del recorrido que no delata las decisiones: las líneas de un programa lineal o, en los demás,
 * las visitas más los bloques que una condición falsa se saltó (salvo los que retornan).
 */
export function cotaEstructural(programa: readonly Instruccion[], traza: Traza): number {
  const lineas = aplanar(programa);
  if (esLineal(programa)) return lineas.length;
  const bloques = new Map<SentenciaId, number>();
  for (const { instruccion: i } of lineas)
    if (i.op === 'si' && !retorna(i.cuerpo)) bloques.set(i.id, aplanar(i.cuerpo).length);
  return traza.pasos.reduce((total, { operacion: { detalle: d, sentencia } }) => {
    const saltado = (d.clase === 'comparar' || d.clase === 'comprobar-vacia') && !d.resultado;
    return total + (saltado ? (bloques.get(sentencia) ?? 0) : 0);
  }, traza.pasos.length);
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
  const nombres = estado.nombres.length + (estado.marco?.nombres.length ?? 0);
  return { nombres, listas: estado.listas.length, impresiones: estado.salida.length };
}
