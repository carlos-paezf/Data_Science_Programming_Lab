import { explicarIndice, type Estado, type Operacion, type Paso } from '../domain';
import Icono from './iconos';

/** Lo que acompaña a la salida: transformación, explicación del índice y excepción. */
export default function Notas({ operacion, estado, hayI }: { operacion: Operacion | null; estado: Estado; hayI: boolean }) {
  return (
    <>
      {operacion && <Transformacion key={operacion.ordinal} operacion={operacion} hayI={hayI} />}
      {estado.excepcion && (
        <div className="excepcion">
          <Icono nombre="error" />
          <div>
            <strong>Excepción del programa de ejemplo</strong>
            <p>
              <code>
                {estado.excepcion.clase}: {estado.excepcion.mensaje}
              </code>{' '}
              en la línea {estado.excepcion.sentencia.slice(1)}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

/** El mismo alto que las notas de un paso, sin su texto en el documento: para reservarlo de antemano. */
export function HuecoNotas({ paso: { operacion, estado } }: { paso: Paso }) {
  const d = operacion.detalle;
  const indice = d.clase === 'leer-indice' || d.clase === 'escribir-indice' ? explicarIndice(d) : null;
  const e = estado.excepcion;
  if (indice === null && !e) return null;
  return (
    <div className="notas-paso medida" aria-hidden="true">
      {indice !== null && (
        <div className="limite">
          <p className="explica-indice">
            <span className="icono" />
            <span data-hueco={indice} />
          </p>
          <div className="hueco-resumen" data-hueco="Ver la comprobación del rango" />
        </div>
      )}
      {e && (
        <div className="excepcion">
          <span className="icono" />
          <div>
            <strong data-hueco="Excepción del programa de ejemplo" />
            <p data-hueco={`${e.clase}: ${e.mensaje} en la línea ${e.sentencia.slice(1)}`} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Dibuja la transformación de la operación ejecutada, solo con los datos de `detalle`. */
function Transformacion({ operacion, hayI }: { operacion: Operacion; hayI: boolean }) {
  const d = operacion.detalle;
  if (d.clase === 'repetir-texto') {
    return (
      <div className="transformacion">
        <p>
          <code>'{d.texto}' * {d.veces}</code> repite el texto
        </p>
        <div className="fila">
          {Array.from({ length: d.veces }, (_, i) => (
            <code className="bloque" key={i} data-bloque={i}>'{d.texto}'</code>
          ))}
          <span aria-hidden="true">→</span>
          <code className="bloque resultado">'{d.resultado}'</code>
          <span className="tipo">str</span>
        </div>
      </div>
    );
  }
  if (d.clase === 'convertir-multiplicar') {
    return (
      <div className="transformacion">
        <p>{d.entero === null ? 'La conversión falla y no hay producto' : 'Primero convierte, después multiplica'}</p>
        <div className="fila">
          <code className="bloque">
            {d.invalido ? (
              <>
                '{d.texto.slice(0, d.invalido.desde)}
                <mark>{d.texto.slice(d.invalido.desde, d.invalido.hasta)}</mark>
                {d.texto.slice(d.invalido.hasta)}'
              </>
            ) : (
              `'${d.texto}'`
            )}
          </code>
          <span>int()</span>
          {d.entero === null ? (
            <span className="rechazo">
              <Icono nombre="invalido" /> no es un entero
            </span>
          ) : (
            <>
              <code className="bloque">{d.entero}</code>
              <code>× {d.factor} =</code>
              <code className="bloque resultado">{d.resultado}</code>
              <span className="tipo">int</span>
            </>
          )}
        </div>
      </div>
    );
  }
  if (d.clase === 'leer-indice' || d.clase === 'escribir-indice') {
    const { indice: i, longitud: n, posicion } = d;
    // Solo se nombra `i` cuando el programa tiene esa variable.
    const nombre = hayI ? 'i' : 'índice';
    return (
      <div className={posicion === null ? 'limite rechazado' : 'limite'}>
        <p className="explica-indice">
          <Icono nombre={posicion === null ? 'invalido' : 'valido'} />
          <span>{explicarIndice(d)}</span>
        </p>
        <details>
          <summary>Ver la comprobación del rango</summary>
          <p>La longitud n es la cantidad de elementos.</p>
          <p>
            <code>-n &lt;= {nombre} &lt; n</code>: <code>{-n} &lt;= {i} &lt; {n}</code>{' '}
            <strong>{posicion === null ? 'no se cumple' : 'se cumple'}</strong>
          </p>
          {posicion !== null && i < 0 && (
            <p>
              Posición <code>n + {nombre} = {n} + ({i}) = {posicion}</code>
            </p>
          )}
        </details>
      </div>
    );
  }
  return null;
}
