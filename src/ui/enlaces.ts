import type { Estado, Valor } from '../domain';

const destino = (v: Valor) => (v.tipo === 'ref' ? v.lista : v.tipo === 'dict' ? v.diccionario : v.tipo === 'tuple' ? v.tupla : null);

/** A qué caja llega cada nombre, con su ámbito: un local puede llamarse como uno de fuera. */
function enlaces(e: Estado): Map<string, string> {
  const vinculos = [
    ...e.nombres.map((v) => [v.nombre, destino(v.valor)] as const),
    ...(e.marco?.nombres ?? []).map((v) => [`${e.marco!.funcion}.${v.nombre}`, destino(v.valor)] as const),
  ];
  return new Map(vinculos.flatMap(([clave, caja]) => (caja === null ? [] : [[clave, caja] as const])));
}

/** Algún nombre estrena flecha entre los dos estados, sea cual sea la operación: primero el nombre y después su flecha.
 *  Lo usan el diagrama y los contadores, que cambian cuando aparece lo que cuentan. */
export function estrenaEnlace(antes: Estado, ahora: Estado): boolean {
  const previos = enlaces(antes);
  return [...enlaces(ahora)].some(([clave, caja]) => previos.get(clave) !== caja);
}
