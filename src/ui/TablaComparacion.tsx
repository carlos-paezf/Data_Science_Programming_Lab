import { estadoEn, formatear, valorDeNombre, type Estado, type Traza } from '../domain';

function texto(estado: Estado, nombre: string): string {
  const valor = valorDeNombre(estado, nombre);
  if (!valor) return 'sin crear';
  return formatear(valor.tipo === 'ref' ? estado.listas.find((l) => l.id === valor.lista)! : valor, 'repr');
}

/** En columna estrecha: los datos declarados y la consola de las dos ejecuciones, antes de los diagramas. */
export default function TablaComparacion({ lados, filas, reglas, linea }: {
  lados: readonly { rotulo: string; traza: Traza; cursor: number; omite: boolean }[];
  /** Nombres del programa que se tabulan. */
  filas: readonly string[];
  /** La condición de cada lado, cuando es lo que distingue a los dos programas: la tabla se ve entonces siempre. */
  reglas: readonly string[] | null;
  /** Línea del momento que se muestra. */
  linea: number | null;
}) {
  const estados = lados.map((l) => estadoEn(l.traza, l.cursor));
  return (
    // Papeles explícitos: en estrecho las filas se recolocan y algunos navegadores perderían los nativos.
    <table className={reglas ? 'tabla-comparacion fija' : 'tabla-comparacion'} role="table">
      <thead role="rowgroup">
        <tr role="row">
          <td role="cell" />
          {lados.map((l) => (
            <th key={l.rotulo} scope="col" role="columnheader">{l.rotulo}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {reglas && (
          <tr role="row">
            <th scope="row" role="rowheader">Regla</th>
            {reglas.map((r, i) => (
              <td key={i} role="cell"><code>{r}</code></td>
            ))}
          </tr>
        )}
        {filas.map((nombre) => (
          <tr key={nombre} role="row">
            <th scope="row" role="rowheader"><code>{nombre}</code></th>
            {estados.map((e, i) => (
              <td key={i} role="cell"><code>{texto(e, nombre)}</code></td>
            ))}
          </tr>
        ))}
        {reglas && (
          <tr role="row">
            <th scope="row" role="rowheader">{linea === null ? 'Sin ejecutar' : `Línea ${linea}`}</th>
            {lados.map((l) => (
              <td key={l.rotulo} role="cell">{linea === null ? '—' : l.omite ? 'no se ejecuta' : 'se ejecuta'}</td>
            ))}
          </tr>
        )}
        <tr role="row">
          <th scope="row" role="rowheader">Salida</th>
          {estados.map((e, i) => (
            <td key={i} role="cell"><code>{e.salida.join(' / ') || 'sin salida'}</code></td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
