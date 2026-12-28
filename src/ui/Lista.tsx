import { formatear, ladoAusente, type Escalar, type Lista as DatosLista, type Operacion } from '../domain';

interface Props {
  lista: DatosLista;
  operacion: Operacion | null;
  negativos: boolean;
  /** Durante la pregunta no se rotula si es el mismo objeto o una copia. */
  neutra: boolean;
  /** Celdas reservadas: las libres guardan su sitio sin dibujarse. */
  capacidad?: number;
  /** Posición que el ciclo lee en este paso. */
  tomada?: number | null;
  /** Posición de la vuelta en curso, ya leída: se recuerda sin decir que se lee. */
  enCurso?: number | null;
  /** Posición que acaba de agregar append(). */
  agregada?: number | null;
}

/** Una lista en memoria: sus celdas, los índices y la celda que no existe. */
export default function Lista({ lista, operacion, negativos, neutra, capacidad = 0, tomada = null, enCurso = null, agregada = null }: Props) {
  const d = operacion?.detalle;
  const acceso = d && (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.lista === lista.id ? d : null;
  const n = lista.elementos.length;
  const fantasma = acceso && acceso.posicion === null ? ladoAusente(acceso.indice, n) : null;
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
        {!neutra && d?.clase === 'compartir' && d.lista === lista.id && <span className="rotulo rotulo-lee">misma lista</span>}
      </p>
      {/* Una lista que nunca pasa de un elemento es más estrecha que su aviso de vacía: se le guarda ese ancho. */}
      <ol className={capacidad === 1 ? 'celdas angosta' : 'celdas'} data-caja={lista.id}>
        {fantasma === 'antes' && celdaFantasma}
        {n === 0 && <li className="hueco">lista sin elementos</li>}
        {/* La lista estaba vacía antes de este paso: su aviso se ve hasta que llega la primera celda (solo CSS). */}
        {n === 1 && agregada === 0 && <li className="hueco saliente" />}
        {lista.elementos.map((elemento: Escalar, i) => {
          const objetivo = acceso?.posicion === i;
          const lee = (objetivo && !escritura) || tomada === i;
          const curso = enCurso === i;
          const clase = agregada === i ? 'celda cambio recien' : objetivo && escritura ? 'celda cambio' : lee ? 'celda lee' : curso ? 'celda curso' : 'celda';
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
                {lee && <span className="rotulo rotulo-lee">lee</span>}
                {curso && <span className="rotulo rotulo-curso">en curso</span>}
                {agregada === i && <span className="rotulo rotulo-cambio">nuevo</span>}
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
        {Array.from({ length: Math.max(0, capacidad - n) }, (_, i) => (
          <li key={`libre-${i}`} className="celda libre">
            <span className="pos" />
            <span className="valor" />
            <span className="pos" />
            <div className="marca-celda" />
          </li>
        ))}
      </ol>
    </li>
  );
}
