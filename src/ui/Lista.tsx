import { formatear, type Escalar, type Lista as DatosLista, type Operacion } from '../domain';

interface Props {
  lista: DatosLista;
  operacion: Operacion | null;
  negativos: boolean;
  /** Durante la pregunta no se rotula si es el mismo objeto o una copia. */
  neutra: boolean;
}

/** Una lista en memoria: sus celdas, los índices y la celda que no existe. */
export default function Lista({ lista, operacion, negativos, neutra }: Props) {
  const d = operacion?.detalle;
  const acceso = d && (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.lista === lista.id ? d : null;
  const n = lista.elementos.length;
  const fantasma = acceso && acceso.posicion === null ? (acceso.indice < 0 && n > 0 ? 'antes' : 'despues') : null;
  const escritura = acceso?.clase === 'escribir-indice' ? acceso : null;
  const celdaFantasma = acceso && (
    <li className={`celda fantasma ${fantasma}`} data-celda="fantasma">
      <span className="pos">{acceso.indice}</span>
      <span className="valor">no existe</span>
      <span className="pos" />
      <div className="marca-celda" />
    </li>
  );
  return (
    <li className="lista" data-lista={lista.id}>
      <p className="titulo-lista">
        lista {lista.id}
        {!neutra && d?.clase === 'copiar' && d.a === lista.id && <span className="rotulo rotulo-cambio">copia de {d.de}</span>}
        {!neutra && d?.clase === 'compartir' && d.lista === lista.id && <span className="rotulo rotulo-lee">mismo objeto</span>}
      </p>
      <ol className="celdas" data-caja={lista.id}>
        {fantasma === 'antes' && celdaFantasma}
        {n === 0 && <li className="hueco">lista sin elementos</li>}
        {lista.elementos.map((elemento: Escalar, i) => {
          const objetivo = acceso?.posicion === i;
          const clase = objetivo ? (escritura ? 'celda cambio' : 'celda lee') : 'celda';
          return (
            <li key={i} className={clase} data-celda={i}>
              <span className="pos">{i}</span>
              {/* El valor anterior se dibuja por CSS encima hasta que llega el nuevo. */}
              <span className="valor" data-antes={objetivo && escritura?.antes ? formatear(escritura.antes, 'repr') : undefined}>
                {formatear(elemento, 'repr')}
              </span>
              <span className="pos">{negativos ? i - n : null}</span>
              {/* Fila propia y siempre reservada: el rótulo nunca cae sobre lo que hay debajo. */}
              <div className="marca-celda">
                {objetivo && !escritura && <span className="rotulo rotulo-lee">lee</span>}
                {objetivo && escritura?.antes && (
                  <span className="rotulo rotulo-cambio">
                    cambió {formatear(escritura.antes, 'repr')} → {formatear(escritura.despues, 'repr')}
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {fantasma === 'despues' && celdaFantasma}
      </ol>
    </li>
  );
}
