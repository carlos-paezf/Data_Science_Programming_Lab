import type { Variante } from '../content';
import Expresion from './Expresion';
import Reto from './Reto';

interface Props {
  variante: Variante;
  frase: string;
  excepcion: boolean;
  /** Solo donde hubo predicción resuelta que repetir. */
  onReintentar: (() => void) | null;
  /** La acción principal ya lleva al índice: no se repite el enlace. */
  conEnlace: boolean;
  /** Al proyectar, el estado ya encabeza la caja: el rótulo queda solo para el lector de pantalla. */
  proyeccion: boolean;
}

export default function PanelCierre({ variante, frase, excepcion, onReintentar, conEnlace, proyeccion }: Props) {
  return (
    <>
      <div className="estado-cierre">
        <h2>{excepcion ? 'El programa se detuvo' : 'Programa terminado'}</h2>
        {excepcion && <p className="secundario">Es una excepción esperada del ejemplo, no un fallo del sitio.</p>}
      </div>
      <h3 className={proyeccion ? 'sr-only' : undefined}>Qué ocurrió</h3>
      <p className="frase">{frase}</p>
      <div className="idea" data-idea tabIndex={-1}>
        <h3>Idea clave</h3>
        <p>{variante.cierre.idea}</p>
      </div>
      {variante.expresion && <Expresion expresion={variante.expresion} proyeccion={proyeccion} />}
      <div className="fin">
        <Reto key={variante.id} reto={variante.transferencia} />
        <div className="botones">
          {onReintentar && <button type="button" onClick={onReintentar}>Volver a intentar</button>}
          {conEnlace && <a className="enlace-toque" href="#/">Elegir otro caso</a>}
        </div>
      </div>
    </>
  );
}
