import type { Ampliacion, Variante } from '../content';
import type { Explicacion } from '../domain';
import { Rotulo } from './comunes';
import TextoExplicacion, { Reglas } from './Explicacion';
import Expresion from './Expresion';
import Reto from './Reto';
import { useProyeccionBaja } from './useAlaVista';

interface Props {
  variante: Variante;
  ampliacion: Ampliacion;
  frase: string;
  /** Presentación: sustituye a la frase sola y el reto deja sitio a «Ver más». */
  explicacion: Explicacion | null;
  excepcion: boolean;
  /** Solo donde hubo predicción resuelta que repetir. */
  onReintentar: (() => void) | null;
  /** La acción principal ya lleva al índice: no se repite el enlace. */
  conEnlace: boolean;
}

export default function PanelCierre({ variante, ampliacion, frase, explicacion, excepcion, onReintentar, conEnlace }: Props) {
  const proyeccionBaja = useProyeccionBaja();
  return (
    <>
      {/* Proyectado, el estado y la explicación corren seguidos; en el resto, el grupo no cuenta. */}
      <div className="relato">
        <div className="estado-cierre">
          <Rotulo>{excepcion ? 'El programa se detuvo' : 'Programa terminado'}</Rotulo>
          {/* Proyectado, el aviso queda para el lector de pantalla: la memoria ya anuncia la excepción. */}
          {excepcion && <p className={proyeccionBaja ? 'sr-only' : 'secundario'}>Es una excepción esperada del ejemplo, no un fallo del sitio.</p>}
        </div>
        {/* Al proyectar, el estado ya encabeza la caja: el rótulo queda solo para el lector de pantalla. */}
        <Rotulo nivel={3} soloLector={explicacion !== null}>Qué ocurrió</Rotulo>
        {explicacion ? <TextoExplicacion explicacion={explicacion} /> : <p className="frase">{frase}</p>}
      </div>
      <div className="idea" data-idea tabIndex={-1}>
        <Rotulo nivel={3}>Idea clave</Rotulo>
        <p>{variante.cierre.idea}</p>
      </div>
      {!explicacion && variante.expresion && <Expresion expresion={variante.expresion} />}
      <div className="fin">
        {explicacion ? (
          <details>
            <summary>Ver más</summary>
            <Reglas ampliacion={ampliacion} />
          </details>
        ) : (
          <Reto key={variante.id} reto={variante.transferencia} />
        )}
        <div className="botones">
          {onReintentar && <button type="button" onClick={onReintentar}>Volver a intentar</button>}
          {conEnlace && <a className="enlace-toque" href="#/">Elegir otro caso</a>}
        </div>
      </div>
      {/* Proyectada no tiene controles: va al final y el pie comparte fila con la idea clave. */}
      {explicacion && variante.expresion && <Expresion expresion={variante.expresion} leida />}
    </>
  );
}
