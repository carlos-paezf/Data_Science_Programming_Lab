import type { Sesion } from '../domain';
import type { Ampliacion, Expresion as DatosExpresion, Prediccion } from '../content';
import Expresion from './Expresion';

interface Props {
  prediccion: Prediccion;
  ampliacion: Ampliacion;
  sesion: Sesion;
  /** La línea ya ejecutada cuando se hizo la pregunta. Antes de responder este panel no existe. */
  ejecutado: { linea: number; frase: string } | null;
  onReintentar(): void;
  expresion?: DatosExpresion;
}

/** La predicción resuelta: lo elegido, su explicación y qué observar. */
export default function PanelRespuesta({ prediccion: p, ampliacion, sesion, ejecutado, onReintentar, expresion }: Props) {
  const elegida = p.opciones.find((o) => o.id === sesion.opcionElegida);
  const demas = p.opciones.filter((o) => o !== elegida && !o.correcta);
  return (
    <>
      <h2>Predicción</h2>
      <div className={elegida?.correcta ? 'eleccion correcta' : 'eleccion'} tabIndex={-1} data-clave>
        {elegida ? (
          <>
            <p><strong>Elegiste:</strong> {elegida.texto}</p>
            <p><strong className="veredicto">{elegida.correcta ? 'Correcta.' : 'No es correcta.'}</strong> {elegida.explicacion}</p>
          </>
        ) : (
          <p>Viste la explicación sin responder.</p>
        )}
      </div>
      {!elegida?.correcta && (
        <p data-clave>
          <strong>Respuesta:</strong> {p.respuesta.replace(/\.$/, '')}. {p.justificacion}
        </p>
      )}
      {ejecutado && (
        <p>
          {/* Algunas frases ya nombran su línea. */}
          {!ejecutado.frase.startsWith('La línea ') && <strong>Línea {ejecutado.linea}: </strong>}
          {ejecutado.frase}
        </p>
      )}
      <p><strong>Qué observar:</strong> {p.comprobacion}</p>
      {expresion && <Expresion expresion={expresion} />}
      <div className="botones">
        <button type="button" onClick={onReintentar}>Volver a intentar</button>
      </div>
      <details>
        <summary>Ver más</summary>
        <ul className="alternativas">
          {demas.map((o) => (
            <li key={o.id}>
              <strong>{o.texto}</strong>
              <span>{o.explicacion}</span>
            </li>
          ))}
        </ul>
        <dl>
          <dt>Regla</dt>
          <dd>{ampliacion.regla}</dd>
          <dt>Error frecuente</dt>
          <dd>{ampliacion.errorFrecuente}</dd>
          <dt>Ejemplo</dt>
          <dd><pre>{ampliacion.ejemplo}</pre></dd>
        </dl>
      </details>
    </>
  );
}
