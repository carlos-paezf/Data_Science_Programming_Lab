import { codigo, literal } from '../content/codigo';
import { formatear, formatearDato, formatearDiccionario, valorDeNombre } from './formato';
import { esDetalleDeDatos, narrarDatos } from './narracionDatos';
import type { Detalle, DetalleDatos, Estado, Instruccion, ListaId, Narracion, Valor } from './tipos';

type Actual = Pick<Narracion, 'ocurrio' | 'porque' | 'cambio'>;
type Explicado = Pick<Narracion, 'razon' | 'memoria' | 'consola'>;

const nombresDe = (e: Estado, lista: ListaId): string[] =>
  [...e.nombres, ...(e.marco?.nombres ?? [])]
    .filter((v) => v.valor.tipo === 'ref' && v.valor.lista === lista)
    .map((v) => v.nombre);

const contenido = (e: Estado, lista: ListaId): string => formatear(e.listas.find((l) => l.id === lista)!, 'repr');

const valorDe = (e: Estado, nombre: string): string => formatear(valorDeNombre(e, nombre)!, 'repr');

const texto = (valor: string): string => formatear({ tipo: 'str', valor }, 'repr');

const enTupla = (e: Estado, id: string): string => formatear(e.tuplas.find((t) => t.id === id)!, 'repr');

const enumerar = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;

const linea = (i: Instruccion): string => i.id.slice(1);

type De<Op extends Instruccion['op']> = Extract<Instruccion, { op: Op }>;

/** Con números y palabras: «<» y «<=» no tienen término en estos casos. La página de notas dice lo mismo. */
const validos = (n: number) => `Los índices válidos van de -${n} a ${n - 1}.`;

function rango(n: number): string {
  return n === 0 ? 'La lista está vacía: ningún índice es válido.' : `La longitud es ${n}. ${validos(n)} El último índice es ${n - 1}, no ${n}.`;
}

/** Una salida de varios renglones, dicha en una frase. */
const enLinea = (t: string): string => (t.includes('\n') ? t.replace(/ {2,}/g, ' ').replaceAll('\n', '; ') : t);

/** Cómo print() muestra cada tipo. */
const MUESTRA: Record<Valor['tipo'], string> = {
  str: 'print() muestra un texto sin las comillas que lo delimitan.',
  int: 'print() muestra un entero con sus dígitos.',
  ref: 'print() muestra una lista con sus corchetes y comas.',
  float: 'print() muestra un float con su punto decimal.',
  NoneType: 'print() muestra None tal como se escribe.',
  tuple: 'print() muestra una tupla entre paréntesis.',
  dict: 'print() muestra un diccionario entre llaves.',
  function: '', // no se imprimen funciones
  module: '', // ni módulos
  DataFrame: '', // ni tablas enteras
  int64: 'print() muestra el número solo, sin corchetes.',
  ndarray: 'print() muestra un arreglo entre corchetes y sin comas.',
  Series: 'print() muestra etiquetas y valores; al final, nombre y dtype.',
};
/** Una serie vacía no tiene etiquetas que mostrar: ocupa un solo renglón. */
const muestra = (tipo: Valor['tipo'], texto: string): string =>
  tipo === 'Series' && !texto.includes('\n') ? 'Los corchetes vacíos dicen que no hay ningún valor.' : MUESTRA[tipo];

type DetalleBase = Exclude<Detalle, DetalleDatos>;

function actual(i: Instruccion, d: DetalleBase, antes: Estado, despues: Estado): Actual {
  const fallo = despues.excepcion;
  const sinCambio = 'No cambió ningún dato. Se registró la excepción.';
  switch (d.clase) {
    case 'asignar-escalar':
      return {
        ocurrio: `Se asignó ${formatear(d.valor, 'repr')} a ${d.nombre}.`,
        porque:
          d.valor.tipo === 'str'
            ? 'Las comillas indican texto, aunque contenga dígitos.'
            : `${d.valor.valor} está escrito solo con ${String(d.valor.valor).startsWith('-') ? 'signo y ' : ''}dígitos: es un entero (int).`,
        cambio: `Existe ${d.nombre}, de tipo ${d.valor.tipo}.`,
      };
    case 'crear-lista':
      return {
        ocurrio: `Se creó la lista ${d.lista} y se nombró ${d.nombre}.`,
        porque: 'Aquí los corchetes crean una lista nueva. Detrás del nombre de una lista, consultan una posición.',
        cambio: `${d.nombre} apunta a la lista ${d.lista}: ${contenido(despues, d.lista)}.`,
      };
    case 'repetir-texto':
      return {
        ocurrio: `El texto ${formatear({ tipo: 'str', valor: d.texto }, 'repr')} se repitió ${d.veces} ${d.veces === 1 ? 'vez' : 'veces'}.`,
        porque: 'Texto por entero repite el texto. Una cadena de dígitos no se convierte sola.',
        cambio: `Existe ${(i as { destino: string }).destino} con ${formatear({ tipo: 'str', valor: d.resultado }, 'repr')}, de tipo str.`,
      };
    case 'convertir-multiplicar': {
      const texto = formatear({ tipo: 'str', valor: d.texto }, 'repr');
      if (fallo)
        return {
          ocurrio: `${fallo.clase} en la línea ${i.id.slice(1)}: int() no pudo convertir ${texto}.`,
          porque: 'int() exige que todo el texto represente un entero.',
          cambio: `${sinCambio} No se creó ${(i as { destino: string }).destino}.`,
        };
      return {
        ocurrio: `int() convirtió ${texto} en ${d.entero}. Después se calculó ${d.entero} * ${d.factor}.`,
        porque: 'La conversión explícita ocurre antes del producto.',
        cambio: `Existe ${(i as { destino: string }).destino} con ${d.resultado}, de tipo int.`,
      };
    }
    case 'leer-indice': {
      const lectura = i as Extract<Instruccion, { op: 'leer-indice' }>;
      if (d.posicion === null)
        return {
          ocurrio: `${fallo!.clase} en la línea ${i.id.slice(1)}: no existe el índice ${d.indice}.`,
          porque: rango(d.longitud),
          cambio: `${sinCambio} No se creó ${lectura.destino}.`,
        };
      return {
        ocurrio: `Se leyó la posición ${d.posicion} de la lista ${d.lista} con el índice ${d.indice}.`,
        porque:
          `Aquí los corchetes consultan una posición: no crean una lista. ${rango(d.longitud)}` +
          (d.indice < 0 ? ` Al ser negativo: ${d.longitud} + (${d.indice}) = ${d.posicion}.` : ''),
        cambio: `${lectura.destino} recibe ${valorDe(despues, lectura.destino)}.`,
      };
    }
    case 'compartir':
      return {
        ocurrio: `${d.destino} recibe la misma lista que ${d.origen}.`,
        porque: 'Asignar una lista no la copia: añade otro nombre.',
        cambio: `${d.origen} y ${d.destino} apuntan a la lista ${d.lista}.`,
      };
    case 'copiar':
      return {
        ocurrio: `Se copió la lista ${d.de} en la lista nueva ${d.a}.`,
        porque: 'copy() es una copia superficial: copia el contenedor, no los objetos anidados.',
        cambio: `${d.origen} apunta a ${d.de} y ${d.destino} apunta a ${d.a}.`,
      };
    case 'escribir-indice': {
      const escritura = i as Extract<Instruccion, { op: 'escribir-indice' }>;
      if (d.posicion === null)
        return {
          ocurrio: `${fallo!.clase} en la línea ${i.id.slice(1)}: no existe el índice ${d.indice}.`,
          porque: `${rango(d.longitud)} Asignar por índice no añade elementos.`,
          cambio: `${sinCambio} La lista ${d.lista} sigue igual.`,
        };
      const nombres = nombresDe(despues, d.lista);
      const otras = despues.listas.filter((l) => l.id !== d.lista);
      const compartida =
        nombres.length > 1
          ? `Ambos nombres apuntan a la lista ${d.lista}.`
          : `Solo ${escritura.lista} apunta a la lista ${d.lista}.` +
            otras.map((l) => ` La lista ${l.id} no cambia.`).join('') +
            (otras.length ? ' La copia es superficial: no duplica objetos anidados.' : '');
      return {
        ocurrio: `La posición ${d.posicion} pasó de ${formatear(d.antes!, 'repr')} a ${formatear(d.despues, 'repr')}.`,
        porque: compartida,
        cambio: `Lista ${d.lista}: ${contenido(antes, d.lista)} → ${contenido(despues, d.lista)}.`,
      };
    }
    case 'imprimir': {
      const tipo = valorDeNombre(despues, d.nombre)!.tipo;
      return {
        ocurrio: `print() mostró el valor de ${d.nombre}.`,
        porque: muestra(tipo, d.texto),
        cambio: `La salida recibe ${enLinea(d.texto)}.`,
      };
    }
    case 'crear-diccionario': {
      const dic = despues.diccionarios.find((x) => x.id === d.diccionario)!;
      return {
        ocurrio: `Se creó un diccionario con las claves ${enumerar(dic.entradas.map((x) => texto(x.clave)))} y se nombró ${d.nombre}.`,
        porque: 'Las llaves crean un diccionario: cada clave lleva a un valor.',
        cambio: `${d.nombre} guarda ${formatearDiccionario(despues, dic)}.`,
      };
    }
    case 'leer-clave': {
      const { destino, diccionario } = i as De<'leer-clave'>;
      if (d.tupla === null)
        return {
          ocurrio: `${fallo!.clase} en la línea ${linea(i)}: ${diccionario} no tiene la clave ${texto(d.clave)}.`,
          porque: `Las claves de ${diccionario} son ${enumerar(d.claves.map(texto))}. Python no busca una parecida.`,
          cambio: `${sinCambio} No se creó ${destino}.`,
        };
      return {
        ocurrio: `Con la clave ${texto(d.clave)} se llegó a la tupla ${enTupla(despues, d.tupla)}.`,
        porque: 'Entre los corchetes de un diccionario va una clave, no una posición.',
        cambio: `${destino} apunta a la misma tupla que guarda ${diccionario}.`,
      };
    }
    case 'leer-posicion': {
      const { destino, tupla } = i as De<'leer-posicion'>;
      const posiciones = `La longitud es ${d.longitud}. ${validos(d.longitud)}`;
      if (d.posicion === null)
        return {
          ocurrio: `${fallo!.clase} en la línea ${linea(i)}: ${tupla} no tiene el índice ${d.indice}.`,
          porque: posiciones,
          cambio: `${sinCambio} No se creó ${destino}.`,
        };
      return {
        ocurrio: `Se leyó la posición ${d.posicion} de ${tupla} con el índice ${d.indice}.`,
        porque: posiciones,
        cambio: `${destino} recibe ${valorDe(despues, destino)}.`,
      };
    }
    case 'tomar': {
      const { lista } = i as De<'para'>;
      return {
        ocurrio: `En la vuelta ${d.vuelta}, for tomó ${formatear(d.valor, 'repr')} de ${lista}.`,
        porque: 'for toma los elementos en orden, uno en cada vuelta.',
        cambio: `${d.nombre} recibe ${formatear(d.valor, 'repr')}.`,
      };
    }
    case 'agotar': {
      const { lista } = i as De<'para'>;
      return {
        ocurrio: d.vueltas
          ? `No quedan elementos en ${lista}: el ciclo terminó tras ${d.vueltas} ${d.vueltas === 1 ? 'vuelta' : 'vueltas'}.`
          : `${lista} no tiene elementos: for no dio ninguna vuelta.`,
        porque: 'for termina cuando no queda ningún elemento por tomar.',
        cambio: 'No cambió ningún dato.',
      };
    }
    case 'comparar':
      return {
        ocurrio: `${formatear(d.valor, 'repr')} ${d.operador} ${d.umbral} es ${d.resultado ? 'verdadero' : 'falso'}.`,
        porque:
          d.operador === '>'
            ? '> significa «mayor que»: un valor igual no la cumple.'
            : '>= significa «mayor o igual que»: un valor igual la cumple.',
        cambio: 'No cambió ningún dato.',
      };
    case 'comprobar-vacia':
      return {
        ocurrio: `not ${d.nombre} es ${d.resultado ? 'verdadero' : 'falso'}.`,
        porque: d.resultado
          ? 'Una lista sin elementos cuenta como falsa, y not la invierte.'
          : 'Una lista con elementos cuenta como verdadera, y not la invierte.',
        cambio: 'No cambió ningún dato.',
      };
    case 'agregar':
      return {
        ocurrio: `append() agregó ${formatear(d.valor, 'repr')} al final de ${d.nombre}.`,
        porque: 'append() cambia la misma lista: no crea otra ni reemplaza elementos.',
        cambio: `Lista ${d.lista}: ${contenido(antes, d.lista)} → ${contenido(despues, d.lista)}.`,
      };
    case 'definir': {
      const { parametro } = i as De<'definir'>;
      return {
        ocurrio: `Se definió la función ${d.funcion}.`,
        porque: 'def guarda las líneas con sangría y todavía no las ejecuta.',
        cambio: `Existe ${d.funcion}, una función que recibe ${parametro}.`,
      };
    }
    case 'llamar':
      return {
        ocurrio: `La línea ${linea(i)} llamó a ${d.funcion}() y espera su resultado.`,
        porque: `${d.parametro} recibe la misma lista que ${d.argumento}: al llamar no se copia.`,
        cambio: `Dentro de ${d.funcion}(), ${d.parametro} apunta a la lista ${d.lista}.`,
      };
    case 'devolver':
      return {
        ocurrio: `return entregó ${formatear(d.valor, 'repr')} y ${d.funcion}() terminó.`,
        porque: d.media
          ? `La suma es ${d.media.suma} y la cantidad es ${d.media.cantidad}. El signo / da un número de tipo float.`
          : 'return sale de la función: las líneas que quedan dentro no se ejecutan.',
        cambio: `Devuelto: ${formatear(d.valor, 'repr')}.`,
      };
    case 'recibir': {
      const locales = antes.marco!.nombres.map((v) => v.nombre);
      return {
        ocurrio: `La línea ${linea(i)} recibió ${formatear(d.valor, 'repr')} y lo nombró ${d.nombre}.`,
        porque: `Al volver de ${d.funcion}(), sus nombres locales dejan de existir.`,
        cambio: `${d.nombre} guarda ${formatear(d.valor, 'repr')}. ${enumerar(locales)} ya no existe.`,
      };
    }
  }
}

/** Una sola oración: la causa y el efecto de la línea ejecutada, con los valores del estado. */
function frase(i: Instruccion, d: DetalleBase, despues: Estado, vuelta: number | null): string {
  switch (d.clase) {
    case 'asignar-escalar':
      return d.valor.tipo === 'str'
        ? `Las comillas indican texto, así que ${d.nombre} guarda ${formatear(d.valor, 'repr')} como str.`
        : `Sin comillas, ${d.valor.valor} es un número entero y ${d.nombre} lo guarda como int.`;
    case 'crear-lista': {
      const vacia = despues.listas.find((l) => l.id === d.lista)!.elementos.length === 0;
      return `Los corchetes crean la lista ${d.lista}${vacia ? ', sin elementos,' : ''} y ${d.nombre} queda apuntando a ella.`;
    }
    case 'repetir-texto': {
      const { origen, destino } = i as Extract<Instruccion, { op: 'repetir' }>;
      return `Como ${origen} es texto, * ${d.veces} lo repite y ${destino} recibe ${valorDe(despues, destino)}.`;
    }
    case 'convertir-multiplicar': {
      const { destino } = i as Extract<Instruccion, { op: 'convertir-multiplicar' }>;
      const texto = formatear({ tipo: 'str', valor: d.texto }, 'repr');
      if (!d.invalido)
        return `int() convierte ${texto} en ${d.entero} antes de multiplicar, así que ${destino} recibe ${d.resultado}.`;
      const tramo = d.texto.slice(d.invalido.desde, d.invalido.hasta);
      const causa = tramo.trim() ? `no admite «${tramo}» en ${texto}` : `no halla un número en ${texto}`;
      return `int() ${causa}, así que la línea ${i.id.slice(1)} se detiene y no se crea ${destino}.`;
    }
    case 'leer-indice': {
      const { destino } = i as Extract<Instruccion, { op: 'leer-indice' }>;
      if (d.posicion === null)
        return d.longitud === 0
          ? `La lista está vacía: el índice ${d.indice} no existe y no se crea ${destino}.`
          : `Una lista de ${d.longitud} ${d.longitud === 1 ? 'elemento' : 'elementos'} no tiene índice ${d.indice}, así que no se crea ${destino}.`;
      const efecto = `${destino} recibe ${valorDe(despues, destino)}`;
      return d.indice < 0
        ? `El índice ${d.indice} cuenta desde el final: ${efecto}, de la posición ${d.posicion}.`
        : `El índice ${d.indice} señala la posición ${d.posicion}, así que ${efecto}.`;
    }
    case 'compartir':
      return `Asignar no copia la lista: ${d.destino} y ${d.origen} apuntan a la misma lista ${d.lista}.`;
    case 'copiar':
      return `copy() crea la lista ${d.a}, así que ${d.destino} y ${d.origen} apuntan a listas distintas.`;
    case 'escribir-indice': {
      if (d.posicion === null)
        return `El índice ${d.indice} no existe en la lista ${d.lista}, así que la línea ${i.id.slice(1)} se detiene sin cambiarla.`;
      const cambio = `pasa de ${formatear(d.antes!, 'repr')} a ${formatear(d.despues, 'repr')}`;
      const nombres = nombresDe(despues, d.lista);
      if (nombres.length > 1)
        return `Como ${nombres.join(' y ')} comparten la lista ${d.lista}, la posición ${d.posicion} ${cambio} para ambos.`;
      const otras = despues.listas.filter((l) => l.id !== d.lista).map((l) => ` y la lista ${l.id} no cambia`);
      return `Solo ${nombres[0]} apunta a la lista ${d.lista}: allí la posición ${d.posicion} ${cambio}${otras.join('')}.`;
    }
    case 'imprimir': {
      const v = valorDeNombre(despues, d.nombre)!;
      const lee = v.tipo === 'ref' ? `lee la lista ${v.lista}` : `lee ${d.nombre}`;
      return `print(${d.nombre}) ${lee}, así que la salida muestra ${v.tipo === 'Series' ? 'esa serie' : enLinea(d.texto)}.`;
    }
    case 'crear-diccionario':
      return `Las llaves crean un diccionario y ${d.nombre} permite consultar cada entrada por su clave.`;
    case 'leer-clave': {
      const { destino, diccionario } = i as De<'leer-clave'>;
      return d.tupla === null
        ? `${diccionario} no tiene la clave ${texto(d.clave)}, así que la línea ${linea(i)} se detiene y no se crea ${destino}.`
        : `La clave ${texto(d.clave)} selecciona ${enTupla(despues, d.tupla)} y ${destino} apunta a esa misma tupla.`;
    }
    case 'leer-posicion': {
      const { destino, tupla } = i as De<'leer-posicion'>;
      return d.posicion === null
        ? `La tupla de ${tupla} no tiene índice ${d.indice}, así que no se crea ${destino}.`
        : `El índice ${d.indice} señala la posición ${d.posicion} de ${tupla}, así que ${destino} recibe ${valorDe(despues, destino)}.`;
    }
    case 'tomar':
      return `En la vuelta ${d.vuelta}, ${d.nombre} recibe ${formatear(d.valor, 'repr')}, de la posición ${d.posicion}.`;
    case 'agotar':
      return d.vueltas
        ? `No quedan elementos por tomar, así que el ciclo termina.`
        : `No hay elementos que tomar, así que el ciclo termina sin dar ninguna vuelta.`;
    case 'comparar': {
      const efecto = d.resultado ? 'se ejecuta' : 'no se ejecuta';
      const cuando = vuelta === null ? '' : ' en esta vuelta';
      return `${formatear(d.valor, 'repr')} ${d.operador} ${d.umbral} es ${d.resultado ? 'verdadero' : 'falso'}, así que el bloque del if ${efecto}${cuando}.`;
    }
    case 'comprobar-vacia':
      return d.resultado
        ? `${d.nombre} no tiene elementos, así que not ${d.nombre} es verdadero y se ejecuta el bloque del if.`
        : `${d.nombre} tiene elementos, así que not ${d.nombre} es falso y el bloque del if se salta.`;
    case 'agregar':
      return `append() agrega ${formatear(d.valor, 'repr')} al final de la lista ${d.lista}, la de ${d.nombre}.`;
    case 'definir':
      return `def guarda la función ${d.funcion} sin ejecutar todavía sus líneas.`;
    case 'llamar':
      return `La línea ${linea(i)} llama a ${d.funcion}() y ${d.parametro} apunta a la misma lista que ${d.argumento}.`;
    case 'devolver':
      return d.media
        ? `return calcula ${d.media.suma} / ${d.media.cantidad}, así que ${d.funcion}() devuelve ${formatear(d.valor, 'repr')}.`
        : `return None sale de la función y entrega None sin calcular nada más.`;
    case 'recibir':
      return `La línea ${linea(i)} recibe ${formatear(d.valor, 'repr')} y lo nombra ${d.nombre}.`;
  }
}

/** Un nombre y lo que guarda, como se diría en voz alta. */
function guarda(e: Estado, nombre: string): string {
  const v = valorDeNombre(e, nombre)!;
  switch (v.tipo) {
    case 'ref':
      return `la lista ${v.lista}, ${contenido(e, v.lista)}`;
    case 'tuple':
      return `la tupla ${enTupla(e, v.tupla)}`;
    case 'dict':
      return `el diccionario ${formatearDiccionario(e, e.diccionarios.find((x) => x.id === v.diccionario)!)}`;
    case 'str':
      return `el texto ${formatear(v, 'repr')}`;
    case 'ndarray':
    case 'Series': {
      const dato = e.datos.find((x) => x.id === v.dato)!;
      if (dato.clase === 'Series' && !dato.valores.length) return 'la serie vacía';
      return `${dato.clase === 'ndarray' ? 'el arreglo' : 'la serie'} ${enLinea(formatearDato(dato, 'str'))}`;
    }
    case 'int64':
      return `${v.valor}, de tipo int64`;
    case 'int':
    case 'float':
      return `${formatear(v, 'repr')}, de tipo ${v.tipo}`;
    default:
      return formatear(v, 'repr');
  }
}

/** Las listas a las que el bloque de esta sentencia puede agregar. */
function receptoras(i: Instruccion): string[] {
  if (i.op === 'agregar') return [i.lista];
  return 'cuerpo' in i ? [...new Set(i.cuerpo.flatMap(receptoras))] : [];
}

const siguenEn = (e: Estado, nombres: readonly string[]): string =>
  enumerar(nombres.map((n) => `${n} sigue en ${contenido(e, (valorDeNombre(e, n) as { lista: ListaId }).lista)}`));

const DESDE_CERO = 'Las posiciones se cuentan desde 0.';
const cuenta = (longitud: number, indice: number, posicion: number) =>
  indice < 0 ? `${longitud} + (${indice}) = ${posicion}: la longitud más el índice da la posición.` : DESDE_CERO;

/** Por qué no existe un índice: con uno no negativo basta nombrar las posiciones; con uno negativo, el rango. */
function fuera(nombre: string, longitud: number, indice: number): string {
  const validos = `los índices válidos van de -${longitud} a ${longitud - 1}`;
  if (indice < 0) return validos;
  const posiciones = Array.from({ length: longitud }, (_, n) => String(n));
  return `${nombre} tiene ${longitud === 1 ? 'solo la posición' : 'las posiciones'} ${enumerar(posiciones)}; ${validos}`;
}

/** El porqué que la frase no dice y qué pasó con la memoria. La salida se trata aparte. */
function razonYMemoria(i: Instruccion, d: DetalleBase, antes: Estado, despues: Estado): Omit<Explicado, 'consola'> {
  const fallo = despues.excepcion;
  const esUn = fallo ? `Es un ${fallo.clase}: ` : '';
  switch (d.clase) {
    case 'asignar-escalar':
      return { razon: null, memoria: `se agrega el nombre ${d.nombre}.` };
    case 'crear-lista':
      return { razon: null, memoria: `ahora existen la lista ${d.lista}, ${contenido(despues, d.lista)}, y el nombre ${d.nombre}.` };
    case 'repetir-texto': {
      const { origen, destino } = i as De<'repetir'>;
      return {
        razon: /^\d+$/.test(d.texto) ? 'Una cadena de dígitos no se convierte sola en número.' : null,
        memoria: `queda ${destino} con ${texto(d.resultado)}, de tipo str; ${origen} sigue en ${texto(d.texto)}.`,
      };
    }
    case 'convertir-multiplicar': {
      const { origen, destino } = i as De<'convertir-multiplicar'>;
      return fallo
        ? {
            razon: `${esUn}int() exige que todo el texto represente un entero.`,
            memoria: `${destino} no existe y ${origen} sigue en ${texto(d.texto)}.`,
          }
        : {
            razon: `Así * multiplica dos enteros, ${d.entero} * ${d.factor}, y no repite texto.`,
            memoria: `queda ${destino} con ${d.resultado}, de tipo int; ${origen} sigue siendo el texto ${texto(d.texto)}.`,
          };
    }
    case 'leer-indice': {
      const { destino, lista } = i as De<'leer-indice'>;
      if (d.posicion === null)
        return {
          razon: d.longitud
            ? `${esUn}${fuera(lista, d.longitud, d.indice)}.`
            : `${esUn}no hay posiciones que contar, ni desde el inicio ni desde el final.`,
          memoria: `${destino} no existe y ${siguenEn(despues, [lista])}.`,
        };
      return {
        razon: cuenta(d.longitud, d.indice, d.posicion),
        memoria: `queda ${destino} con ${valorDe(despues, destino)}; la lista ${d.lista} no cambia.`,
      };
    }
    case 'compartir':
      return { razon: null, memoria: `se agrega el nombre ${d.destino}, sin crear otra lista: la lista ${d.lista} sigue en ${contenido(despues, d.lista)}.` };
    case 'copiar':
      return {
        razon: null,
        memoria: `ahora existen la lista ${d.a}, ${contenido(despues, d.a)}, y el nombre ${d.destino}; la lista ${d.de} no cambia.`,
      };
    case 'escribir-indice': {
      if (d.posicion === null) {
        const { lista } = i as De<'escribir-indice'>;
        const [una, ...demas] = despues.listas.map((l) => ({ id: l.id, en: contenido(despues, l.id) }));
        return {
          // El rango sin nombrar las posiciones: la tarjeta de cierre no tiene sitio para ambos.
          razon: `${esUn}${fuera(lista, d.longitud, -1)}, y asignar por índice no añade elementos.`,
          memoria: demas.length
            ? `ninguna lista cambia: ${enumerar([`${una!.id} sigue en ${una!.en}`, ...demas.map((l) => `${l.id} en ${l.en}`)])}.`
            : `la lista ${una!.id} sigue en ${una!.en}.`,
        };
      }
      const otras = despues.listas.filter((l) => l.id !== d.lista);
      return {
        razon: cuenta(d.longitud, d.indice, d.posicion),
        memoria:
          (contenido(antes, d.lista) === contenido(despues, d.lista)
            ? `la lista ${d.lista} sigue en ${contenido(despues, d.lista)}`
            : `la lista ${d.lista} pasa de ${contenido(antes, d.lista)} a ${contenido(despues, d.lista)}`) +
          otras.map((l) => `; la lista ${l.id} sigue en ${contenido(despues, l.id)}`).join('') +
          '.',
      };
    }
    case 'imprimir': {
      const { tipo } = valorDeNombre(despues, d.nombre)!;
      return {
        razon: tipo === 'float' ? `print() muestra ${d.texto} con punto (en español, ${d.texto.replace('.', ',')}).` : muestra(tipo, d.texto),
        // Un arreglo o una serie se citan enteros en «Salida»: repetirlos aquí alargaría el texto sin decir nada nuevo.
        memoria: ['ndarray', 'Series'].includes(tipo) ? 'sin cambios.' : `sin cambios; ${d.nombre} sigue con ${guarda(despues, d.nombre)}.`,
      };
    }
    case 'crear-diccionario':
      return { razon: null, memoria: `se agrega ${d.nombre}, con ${guarda(despues, d.nombre).replace('el diccionario ', '')}.` };
    case 'leer-clave': {
      const { destino, diccionario } = i as De<'leer-clave'>;
      return d.tupla === null
        ? {
            razon: `${esUn}las claves de ${diccionario} son ${enumerar(d.claves.map(texto))}, y Python no elige otra.`,
            memoria: `${destino} no existe y ${diccionario} no cambia.`,
          }
        : {
            razon: 'Entre los corchetes de un diccionario va una clave, no una posición.',
            memoria: `queda ${destino}, otro nombre para la tupla ${enTupla(despues, d.tupla)}; ${diccionario} no cambia.`,
          };
    }
    case 'leer-posicion': {
      const { destino, tupla } = i as De<'leer-posicion'>;
      const sigue = `${tupla} sigue en ${enTupla(despues, (valorDeNombre(despues, tupla) as { tupla: string }).tupla)}`;
      return d.posicion === null
        ? { razon: `${esUn}${fuera(tupla, d.longitud, d.indice)}.`, memoria: `${destino} no existe y ${sigue}.` }
        : { razon: cuenta(d.longitud, d.indice, d.posicion), memoria: `queda ${destino} con ${valorDe(despues, destino)}; ${sigue}.` };
    }
    case 'tomar': {
      const previo = valorDeNombre(antes, d.nombre);
      const nuevo = formatear(d.valor, 'repr');
      const nombre = !previo
        ? `se agrega el nombre ${d.nombre}`
        : formatear(previo, 'repr') === nuevo
          ? `${d.nombre} sigue en ${nuevo}`
          : `${d.nombre} pasa de ${formatear(previo, 'repr')} a ${nuevo}`;
      return { razon: 'for toma los elementos en orden, uno por vuelta.', memoria: `${nombre}; ninguna lista cambia.` };
    }
    case 'agotar': {
      const { variable } = i as De<'para'>;
      const listas = receptoras(i);
      const ultimo = d.vueltas ? `${variable} sigue en ${valorDe(despues, variable)}` : `no se crea ${variable}`;
      return { razon: null, memoria: `sin cambios; ${enumerar([ultimo, ...(listas.length ? [siguenEn(despues, listas)] : [])])}.` };
    }
    case 'comparar': {
      const listas = receptoras(i);
      const incluye = d.operador === '>=';
      const sigue = listas.length ? `; ${siguenEn(despues, listas)}` : '';
      return {
        razon:
          d.valor.valor !== d.umbral
            ? null
            : incluye
              ? 'Los dos números son iguales, y >= incluye la igualdad.'
              : 'Los dos números son iguales, y > deja fuera la igualdad.',
        memoria:
          d.resultado && listas.length
            ? `sin cambios todavía${sigue}. Cambiará al ejecutar append, no al comparar.`
            : `sin cambios${sigue}.`,
      };
    }
    case 'comprobar-vacia':
      return {
        razon: d.resultado
          ? 'Una lista sin elementos cuenta como falsa, y not da lo contrario: verdadero.'
          : 'Una lista con elementos cuenta como verdadera, y not da lo contrario: falso.',
        memoria: `sin cambios; ${siguenEn(despues, [d.nombre])}.`,
      };
    case 'agregar':
      return {
        razon: 'append() cambia la misma lista: no crea otra ni reemplaza elementos.',
        memoria: `${d.nombre} pasa de ${contenido(antes, d.lista)} a ${contenido(despues, d.lista)}.`,
      };
    case 'definir':
      return { razon: null, memoria: `se agrega el nombre ${d.funcion}, que guarda la función.` };
    case 'llamar':
      return {
        razon: 'Al llamar no se copia la lista: la función la recibe tal como está.',
        memoria: `dentro de ${d.funcion}() se crea el nombre ${d.parametro}, para la lista ${d.lista}, ${contenido(despues, d.lista)}.`,
      };
    case 'devolver':
      return {
        razon: d.media
          ? `${d.media.suma} es la suma de ${(i as De<'devolver-media'>).lista} y ${d.media.cantidad}, su cantidad; / da siempre un número con decimales.`
          : `return entrega el valor a la línea que llamó a ${d.funcion}(), pero no lo muestra en la salida.`,
        memoria: `queda ${formatear(d.valor, 'repr')} como valor devuelto, todavía sin nombre fuera de la función.`,
      };
    case 'recibir':
      return {
        razon: `Al volver de ${d.funcion}(), los nombres de la función dejan de existir.`,
        memoria: `se agrega ${d.nombre}, con ${formatear(d.valor, 'repr')}, y ${enumerar(antes.marco!.nombres.map((v) => v.nombre))} ya no existe.`,
      };
  }
}

function consolaDe(antes: Estado, despues: Estado): string {
  const nuevas = despues.salida.slice(antes.salida.length).map(enLinea);
  if (nuevas.length)
    return antes.salida.length
      ? `después de lo anterior aparece ${enumerar(nuevas)}.`
      : `antes vacía; ahora tiene ${enumerar(nuevas)}.`;
  return antes.salida.length ? `sigue con ${enumerar(antes.salida)}.` : 'sigue vacía.';
}

/** Anuncia la próxima sentencia sin decir su resultado. */
function proxima({ instruccion: s, didactico }: Siguiente, i: Instruccion, estado: Estado): string {
  if (didactico) return `Ahora la línea ${linea(s)} recibirá lo que devolvió la función.`;
  switch (s.op) {
    case 'asignar-literal':
      return `Ahora se asignará ${literal(s.valor)} a ${s.nombre}.`;
    case 'imprimir': {
      const v = valorDeNombre(estado, s.nombre);
      if (i.op === 'escribir-indice' && v?.tipo === 'ref' && v.lista === 'A' && estado.listas.length > 1) return 'Ahora se imprimirá la lista original.';
      return `Ahora se imprimirá ${s.nombre}.`;
    }
    default: {
      const fuente = codigo(s);
      return `Ahora se ejecutará ${s.id}: ${fuente}${fuente.endsWith(':') ? '' : '.'}`;
    }
  }
}

/** La visita que viene después en la traza: nunca se deduce del número de línea. */
export interface Siguiente {
  readonly instruccion: Instruccion;
  readonly didactico: boolean;
}

export function narrar(
  i: Instruccion,
  d: Detalle,
  antes: Estado,
  despues: Estado,
  vuelta: number | null,
  siguiente: Siguiente | undefined,
): Narracion {
  const fin = despues.excepcion
    ? `El programa se detuvo en la línea ${i.id.slice(1)}. No se ejecutan más líneas.`
    : 'El programa terminó.';
  return {
    ...(esDetalleDeDatos(d)
      ? narrarDatos(i, d, despues)
      : { ...actual(i, d, antes, despues), frase: frase(i, d, despues, vuelta), ...razonYMemoria(i, d, antes, despues) }),
    consola: consolaDe(antes, despues),
    siguiente: despues.excepcion || !siguiente ? fin : proxima(siguiente, i, despues),
  };
}
