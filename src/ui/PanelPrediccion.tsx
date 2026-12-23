import { useEffect, useRef } from 'react';
import type { AccionSesion, Sesion } from '../domain';
import type { Prediccion } from '../content';
import { esSegundoClic } from './doble';

interface Props {
  prediccion: Prediccion;
  sesion: Sesion;
  despachar(a: AccionSesion): void;
  confirmando: boolean;
  setConfirmando(v: boolean): void;
  quedanPasos: boolean;
}

export default function PanelPrediccion({ prediccion: p, sesion, despachar, confirmando, setConfirmando, quedanPasos }: Props) {
  const revelada = sesion.evaluacion === 'revelada';
  const pregunta = useRef<HTMLParagraphElement>(null);
  const respuesta = useRef<HTMLHeadingElement>(null);
  const eleccion = useRef<HTMLDivElement>(null);
  const revelar = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const previo = useRef({ revelada, confirmando });
  /** Destino del foco pedido con un botón de este panel; los selectores no lo piden. */
  const pedido = useRef(false);

  const seccion = useRef<HTMLElement>(null);
  const elegida = p.opciones.find((o) => o.id === sesion.opcionElegida);
  const demas = p.opciones.filter((o) => o !== elegida && !o.correcta);

  // El foco sigue al cambio que acaba de hacer la persona; al montar no se mueve.
  useEffect(() => {
    const antes = previo.current;
    previo.current = { revelada, confirmando };
    if (!pedido.current || (antes.revelada === revelada && antes.confirmando === confirmando)) return;
    if (revelada !== antes.revelada) {
      if (!revelada) pregunta.current?.focus();
      else {
        // La lectura empieza por la elección y su causa; sin elección, por la respuesta.
        const destino = eleccion.current ?? respuesta.current;
        destino?.focus({ preventScroll: true });
        if (seccion.current) seccion.current.scrollTop = 0;
        destino?.scrollIntoView({ block: 'nearest' });
      }
    }
    else if (!revelada) (confirmando ? cancelar : revelar).current?.focus();
    pedido.current = confirmando;
  }, [revelada, confirmando]);

  return (
    <section
      ref={seccion}
      className="prediccion"
      aria-label="Predicción"
      // Una tecla mantenida no encadena «Revelar» con la confirmación.
      onKeyDown={(e) => {
        if (e.key === 'Escape' && confirmando) pedido.current = true;
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      }}
    >
      <h2>Predicción</h2>
      <p className="pregunta-prediccion" tabIndex={-1} ref={pregunta}>{p.pregunta}</p>
      {!revelada && (
        <>
          <ul className="pistas">
            {p.pistas.map((pista) => (
              <li key={pista}>{pista}</li>
            ))}
          </ul>
          <div role="radiogroup" aria-label="Tu predicción" className="opciones">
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
        </>
      )}
      {revelada ? (
        <>
          {elegida && (
            <div className={elegida.correcta ? 'eleccion correcta' : 'eleccion'} tabIndex={-1} ref={eleccion}>
              <p><strong>Elegiste:</strong> {elegida.texto}</p>
              <p><strong className="veredicto">{elegida.correcta ? 'Correcta.' : 'No es correcta.'}</strong> {elegida.explicacion}</p>
            </div>
          )}
          <h3 className="respuesta" tabIndex={-1} ref={respuesta}>
            <strong>Respuesta:</strong> {p.respuesta}
          </h3>
          <p><strong>Justificación:</strong> {p.justificacion}</p>
          <p><strong>Cómo comprobarlo:</strong> {p.comprobacion}</p>
          <div className="botones">
            <button type="button" className="principal" aria-disabled={!quedanPasos} onClick={() => quedanPasos && !esSegundoClic() && despachar({ tipo: 'avanzar' })}>
              Comprobar paso a paso
            </button>
            <button type="button" onClick={() => {
              pedido.current = true;
              despachar({ tipo: 'nueva-prediccion' });
            }}>Nueva predicción</button>
          </div>
          <details>
            <summary>Ver las demás alternativas</summary>
            <ul className="alternativas">
              {demas.map((o) => (
                <li key={o.id}>
                  <strong>{o.texto}</strong>
                  <span>{o.explicacion}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : confirmando ? (
        <div className="confirmacion">
          <p>Docente: ¿mostrar la respuesta a toda la clase?</p>
          <div className="botones">
            {/* «Cancelar» recibe el foco y ocupa el sitio del botón pulsado. */}
            <button type="button" ref={cancelar} onClick={() => { pedido.current = true; setConfirmando(false); }}>Cancelar</button>
            <button
              type="button"
              className="principal"
              onClick={() => {
                pedido.current = true;
                setConfirmando(false);
                despachar({ tipo: 'revelar' });
              }}
            >
              Confirmar revelación
            </button>
          </div>
        </div>
      ) : (
        <div className="botones">
          <button type="button" className="principal" ref={revelar} onClick={() => { pedido.current = true; setConfirmando(true); }}>Revelar respuesta</button>
        </div>
      )}
    </section>
  );
}
