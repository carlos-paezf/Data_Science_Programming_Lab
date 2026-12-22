import { codigo, literal } from '../content/codigo';
import { formatear } from './formato';
import type { Detalle, Estado, Instruccion, ListaId, Narracion } from './tipos';

type Actual = Omit<Narracion, 'siguiente'>;

const nombresDe = (e: Estado, lista: ListaId): string[] =>
  e.nombres.filter((v) => v.valor.tipo === 'ref' && v.valor.lista === lista).map((v) => v.nombre);

const contenido = (e: Estado, lista: ListaId): string => formatear(e.listas.find((l) => l.id === lista)!, 'repr');

const valorDe = (e: Estado, nombre: string): string => formatear(e.nombres.find((v) => v.nombre === nombre)!.valor, 'repr');

function rango(n: number): string {
  return n === 0
    ? 'La lista está vacía: ningún índice es válido.'
    : `La longitud es ${n}. Se exige -${n} <= i < ${n}. El último índice es ${n - 1}, no ${n}.`;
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
        porque: 'Los corchetes crean una lista nueva.',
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
          ocurrio: `${fallo.clase} en ${i.id}: int() no pudo convertir ${texto}.`,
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
          ocurrio: `${fallo!.clase} en ${i.id}: no existe el índice ${d.indice}.`,
          porque: rango(d.longitud),
          cambio: `${sinCambio} No se creó ${lectura.destino}.`,
        };
      return {
        ocurrio: `Se leyó la posición ${d.posicion} de la lista ${d.lista} con el índice ${d.indice}.`,
        porque:
          d.indice < 0
            ? `${rango(d.longitud)} Al ser negativo: ${d.longitud} + (${d.indice}) = ${d.posicion}.`
            : rango(d.longitud),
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
          ocurrio: `${fallo!.clase} en ${i.id}: no existe el índice ${d.indice}.`,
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
    case 'imprimir':
      return {
        ocurrio: `print() mostró el valor de ${d.nombre}.`,
        porque: 'Solo print() escribe en la salida, sin las comillas de un texto.',
        cambio: `La salida recibe ${d.texto}.`,
      };
  }
}

/** Anuncia la próxima sentencia sin decir su resultado. */
function proxima(s: Instruccion, i: Instruccion, estado: Estado): string {
  switch (s.op) {
    case 'asignar-literal':
      return `Ahora se asignará ${literal(s.valor)} a ${s.nombre}.`;
    case 'imprimir': {
      const v = estado.nombres.find((n) => n.nombre === s.nombre)?.valor;
      if (i.op === 'escribir-indice' && v?.tipo === 'ref' && v.lista === 'A') return 'Ahora se imprimirá la lista original.';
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
    ? `El programa se detuvo en ${i.id}. No se ejecutan más líneas.`
    : 'El programa terminó.';
  return {
    ...actual(i, d, antes, despues),
    siguiente: despues.excepcion || !siguiente ? fin : proxima(siguiente, i, despues),
  };
}
