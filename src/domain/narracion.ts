import { codigo, literal } from '../content/codigo';
import { formatear } from './formato';
import type { Detalle, Estado, Instruccion, ListaId, Narracion } from './tipos';

type Actual = Omit<Narracion, 'siguiente' | 'frase'>;

const nombresDe = (e: Estado, lista: ListaId): string[] =>
  e.nombres.filter((v) => v.valor.tipo === 'ref' && v.valor.lista === lista).map((v) => v.nombre);

const contenido = (e: Estado, lista: ListaId): string => formatear(e.listas.find((l) => l.id === lista)!, 'repr');

const valorDe = (e: Estado, nombre: string): string => formatear(e.nombres.find((v) => v.nombre === nombre)!.valor, 'repr');

/** `simbolo` es la variable del programa que guarda el índice; sin ella se dice «índice». */
function rango(n: number, simbolo?: string): string {
  return n === 0
    ? 'La lista está vacía: ningún índice es válido.'
    : `La longitud es ${n}. ${simbolo ? 'Se exige' : 'El índice debe cumplir'} -${n} <= ${simbolo ?? 'índice'} < ${n}. ` +
        `El último índice es ${n - 1}, no ${n}.`;
}

function actual(i: Instruccion, d: Detalle, antes: Estado, despues: Estado): Actual {
  const fallo = despues.excepcion;
  const sinCambio = 'No cambió ningún dato. Se registró la excepción.';
  switch (d.clase) {
    case 'asignar-escalar':
      return {
        ocurrio: `Se asignó ${formatear(d.valor, 'repr')} a ${d.nombre}.`,
        porque:
          d.valor.tipo === 'str'
            ? 'Las comillas indican texto, aunque contenga dígitos.'
            : `${d.valor.valor} está escrito solo con ${d.valor.valor < 0 ? 'signo y ' : ''}dígitos: es un entero (int).`,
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
        ocurrio: `El texto ${formatear({ tipo: 'str', valor: d.texto }, 'repr')} se repitió ${d.veces} veces.`,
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
          porque: rango(d.longitud, lectura.indice),
          cambio: `${sinCambio} No se creó ${lectura.destino}.`,
        };
      return {
        ocurrio: `Se leyó la posición ${d.posicion} de la lista ${d.lista} con el índice ${d.indice}.`,
        porque:
          `Aquí los corchetes consultan una posición: no crean una lista. ${rango(d.longitud, lectura.indice)}` +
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
      const tipo = despues.nombres.find((v) => v.nombre === d.nombre)!.valor.tipo;
      return {
        ocurrio: `print() mostró el valor de ${d.nombre}.`,
        porque: {
          str: 'print() muestra un texto sin las comillas que lo delimitan.',
          int: 'print() muestra un entero con sus dígitos.',
          ref: 'print() muestra una lista tal como se escribe: entre corchetes y con comas.',
        }[tipo],
        cambio: `La salida recibe ${d.texto}.`,
      };
    }
  }
}

/** Una sola oración: la causa y el efecto de la línea ejecutada, con los valores del estado. */
function frase(i: Instruccion, d: Detalle, despues: Estado): string {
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
          : `Una lista de ${d.longitud} elementos no tiene índice ${d.indice}, así que no se crea ${destino}.`;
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
      const v = despues.nombres.find((n) => n.nombre === d.nombre)!.valor;
      const lee = v.tipo === 'ref' ? `lee la lista ${v.lista}` : `lee ${d.nombre}`;
      return `print(${d.nombre}) ${lee}, así que la salida muestra ${d.texto}.`;
    }
  }
}

/** Anuncia la próxima sentencia sin decir su resultado. */
function proxima(s: Instruccion, i: Instruccion, estado: Estado): string {
  switch (s.op) {
    case 'asignar-literal':
      return `Ahora se asignará ${literal(s.valor)} a ${s.nombre}.`;
    case 'imprimir': {
      const v = estado.nombres.find((n) => n.nombre === s.nombre)?.valor;
      if (i.op === 'escribir-indice' && v?.tipo === 'ref' && v.lista === 'A' && estado.listas.length > 1) return 'Ahora se imprimirá la lista original.';
      return `Ahora se imprimirá ${s.nombre}.`;
    }
    default:
      return `Ahora se ejecutará ${s.id}: ${codigo(s)}.`;
  }
}

export function narrar(
  i: Instruccion,
  d: Detalle,
  antes: Estado,
  despues: Estado,
  siguiente: Instruccion | undefined,
): Narracion {
  const fin = despues.excepcion
    ? `El programa se detuvo en la línea ${i.id.slice(1)}. No se ejecutan más líneas.`
    : 'El programa terminó.';
  return {
    ...actual(i, d, antes, despues),
    frase: frase(i, d, despues),
    siguiente: despues.excepcion || !siguiente ? fin : proxima(siguiente, i, despues),
  };
}
