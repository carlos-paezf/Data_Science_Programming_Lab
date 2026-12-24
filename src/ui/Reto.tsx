import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Transferencia } from '../content';

/** La misma idea en otra situación. No toca la sesión: se puede repetir. */
export default function Reto({ reto }: { reto: Transferencia }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [comprobado, setComprobado] = useState(false);
  const [falta, setFalta] = useState(false);
  const resultado = useRef<HTMLParagraphElement>(null);
  const primera = useRef<HTMLInputElement>(null);
  // El botón pulsado se sustituye: sin destino, quien usa teclado perdería el foco.
  const comprobar = () => {
    flushSync(() => setComprobado(true));
    resultado.current?.focus();
  };
  const repetir = () => {
    flushSync(() => {
      setElegida(null);
      setComprobado(false);
    });
    primera.current?.focus();
  };
  const opcion = reto.opciones.find((o) => o.id === elegida);
  return (
    <details className="reto">
      <summary>Reto: aplica la idea en otra situación</summary>
      <div className="cuerpo-reto">
        <p>{reto.situacion}</p>
        <pre><code>{reto.codigo.join('\n')}</code></pre>
        <div role="radiogroup" aria-label={reto.pregunta} className="opciones">
          <p><strong>{reto.pregunta}</strong></p>
          {reto.opciones.map((o, n) => (
            <label key={o.id} className="opcion">
              <input
                ref={n === 0 ? primera : undefined}
                type="radio"
                name="reto"
                value={o.id}
                checked={elegida === o.id}
                disabled={comprobado}
                onChange={() => {
                  setElegida(o.id);
                  setFalta(false);
                }}
              />
              <span>{o.texto}</span>
            </label>
          ))}
        </div>
        <div role="status">
          {falta && <p>Elige una opción para comprobarla.</p>}
          {comprobado && opcion && (
            <p ref={resultado} tabIndex={-1} className={opcion.correcta ? 'eleccion correcta' : 'eleccion'}>
              <strong className="veredicto">{opcion.correcta ? 'Correcta.' : 'No es correcta.'}</strong> {opcion.explicacion}
            </p>
          )}
        </div>
        <div className="botones">
          {comprobado ? (
            <button key="repetir" type="button" onClick={repetir}>
              Repetir el reto
            </button>
          ) : (
            <button key="comprobar" type="button" onClick={() => (opcion ? comprobar() : setFalta(true))}>
              Comprobar el reto
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
