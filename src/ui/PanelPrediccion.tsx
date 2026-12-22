import { useEffect, useRef } from 'react';
import type { AccionSesion, Sesion } from '../domain';
import type { Prediccion } from '../content';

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
  const revelar = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const previo = useRef({ revelada, confirmando });
  /** Destino del foco pedido con un botón de este panel; los selectores no lo piden. */
  const pedido = useRef(false);

  // El foco sigue al cambio que acaba de hacer la persona; al montar no se mueve.
  useEffect(() => {
    const antes = previo.current;
    previo.current = { revelada, confirmando };
    if (!pedido.current || (antes.revelada === revelada && antes.confirmando === confirmando)) return;
    if (revelada !== antes.revelada) (revelada ? respuesta : pregunta).current?.focus();
    else if (!revelada) (confirmando ? cancelar : revelar).current?.focus();
    pedido.current = confirmando;
  }, [revelada, confirmando]);

  return (
    <section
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
        <ul className="pistas">
          {p.pistas.map((pista) => (
            <li key={pista}>{pista}</li>
          ))}
        </ul>
      )}
      {/* Revelada, los comentarios se recorren aquí sin empujar la respuesta. */}
      <div
        className="zona-opciones"
        tabIndex={revelada ? 0 : undefined}
        role={revelada ? 'group' : undefined}
        aria-label={revelada ? 'Comentarios por opción' : undefined}
      >
      <div role="radiogroup" aria-label="Tu predicción" className="opciones">
        {p.opciones.map((o) => (
          <label key={o.id} className={revelada ? (o.correcta ? 'opcion correcta' : 'opcion incorrecta') : 'opcion'}>
            <input
              type="radio"
              name="prediccion"
              value={o.id}
              checked={sesion.opcionElegida === o.id}
              disabled={revelada}
              onChange={() => despachar({ tipo: 'elegir', opcion: o.id })}
            />
            <span>
              {o.texto}
              {revelada && (
                <span className="comentario">
                  <strong>
                    {o.correcta ? 'Correcta. ' : 'No es correcta. '}
                    {sesion.opcionElegida === o.id && 'Fue tu elección. '}
                  </strong>
                  {o.explicacion}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      </div>
      {revelada ? (
        <>
          <h3 className="respuesta" tabIndex={-1} ref={respuesta}>
            <strong>Respuesta:</strong> {p.respuesta}
          </h3>
          <p><strong>Justificación:</strong> {p.justificacion}</p>
          <div className="botones">
            <button type="button" className="principal" aria-disabled={!quedanPasos} onClick={() => quedanPasos && despachar({ tipo: 'avanzar' })}>
              Comprobar paso a paso
            </button>
            <button type="button" onClick={() => {
              pedido.current = true;
              despachar({ tipo: 'nueva-prediccion' });
            }}>Nueva predicción</button>
          </div>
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
              onClick={(e) => {
                if (e.detail > 1) return; // segundo clic de un doble clic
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
