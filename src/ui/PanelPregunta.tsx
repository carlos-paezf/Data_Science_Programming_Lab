import { useLayoutEffect, useRef } from 'react';
import { generarTraza, siguienteDe, type AccionSesion, type Sesion } from '../domain';
import type { Prediccion } from '../content';

interface Props {
  prediccion: Prediccion;
  sesion: Sesion;
  despachar(a: AccionSesion): void;
}

/** La predicción pendiente: elegir, pedir pistas o abrir la explicación. */
export default function PanelPregunta({ prediccion: p, sesion, despachar }: Props) {
  const lista = useRef<HTMLOListElement>(null);
  const pedida = useRef(false);
  // Con la última pista desaparece el botón que tenía el foco: pasa a la pista.
  useLayoutEffect(() => {
    if (!pedida.current) return;
    pedida.current = false;
    if (sesion.pistas >= p.pistas.length) (lista.current?.lastElementChild as HTMLElement | null)?.focus();
  }, [sesion.pistas, p]);
  if (sesion.modo === 'presentacion') {
    return (
      <>
        <h2>Predicción</h2>
        <p>
          Comenta tu respuesta antes de ejecutar la línea{' '}
          {siguienteDe(generarTraza(sesion.capituloId, sesion.varianteId), sesion.cursor)?.sentencia.slice(1)}.
        </p>
      </>
    );
  }
  const total = p.pistas.length;
  return (
    <>
      <div role="radiogroup" aria-labelledby="rotulo-prediccion" className="opciones">
        <h2 id="rotulo-prediccion">Tu predicción · {p.opciones.length} opciones</h2>
        {p.opciones.map((o) => (
          <label key={o.id} className="opcion">
            <input
              type="radio"
              name="prediccion"
              value={o.id}
              checked={sesion.opcionElegida === o.id}
              onChange={() => despachar({ tipo: 'elegir', opcion: o.id })}
            />
            <span>{o.texto}</span>
          </label>
        ))}
      </div>
      <div className="botones">
        {sesion.pistas < total && (
          <button
            type="button"
            onClick={() => {
              pedida.current = true;
              despachar({ tipo: 'pedir-pista' });
            }}
          >
            Pedir una pista
          </button>
        )}
        <button type="button" onClick={() => despachar({ tipo: 'ver-explicacion' })}>
          Ver explicación
        </button>
      </div>
      <ol className="pistas" aria-live="polite" ref={lista}>
        {p.pistas.slice(0, sesion.pistas).map((pista, i) => (
          <li key={pista} tabIndex={-1}>
            <strong>
              Pista {i + 1} de {total}.
            </strong>{' '}
            {pista}
          </li>
        ))}
      </ol>
    </>
  );
}
