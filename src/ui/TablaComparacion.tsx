import { estadoEn, formatear, type Traza } from '../domain';

/** Cada traza se acota por separado: la que se detuvo muestra su última memoria válida. */
const en = (traza: Traza, cursor: number) => estadoEn(traza, Math.min(cursor, traza.pasos.length));

/** En columna estrecha: el dato original y la consola de las dos ejecuciones, antes de los diagramas. */
export default function TablaComparacion({ lados, cursor, nombre }: {
  lados: readonly { rotulo: string; traza: Traza }[];
  cursor: number;
  /** El nombre del dato original. */
  nombre: string;
}) {
  const estados = lados.map((l) => en(l.traza, cursor));
  return (
    // Papeles explícitos: en estrecho las filas se recolocan y algunos navegadores perderían los nativos.
    <table className="tabla-comparacion" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <td role="cell" />
          {lados.map((l) => (
            <th key={l.rotulo} scope="col" role="columnheader">{l.rotulo}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr role="row">
          <th scope="row" role="rowheader"><code>{nombre}</code></th>
          {estados.map((e, i) => {
            const valor = e.nombres.find((v) => v.nombre === nombre)?.valor;
            const lista = valor?.tipo === 'ref' ? e.listas.find((l) => l.id === valor.lista) : undefined;
            return (
              <td key={i} role="cell"><code>{lista ? formatear(lista, 'repr') : 'sin crear'}</code></td>
            );
          })}
        </tr>
        <tr role="row">
          <th scope="row" role="rowheader">Consola</th>
          {estados.map((e, i) => (
            <td key={i} role="cell"><code>{e.salida.join(' / ') || (e.excepcion ? e.excepcion.clase : 'sin salida')}</code></td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
