import type { AccionSesion, Sesion } from '../domain';
import { ACERCA } from './acerca';

export const TAMANOS = [85, 100, 115, 140];
const MODOS = [
  ['exploracion', 'Estudiar'],
  ['presentacion', 'Presentación'],
] as const;

interface Props {
  sesion: Sesion;
  despachar(a: AccionSesion): void;
  onAutoevaluar(): void;
  tamano: number;
  onTamano(t: number): void;
  onCopiar(): void;
  onPantalla(): void;
  /** Resultado de copiar o de la pantalla completa. */
  mensaje: string | null;
  enlace: string;
  enlaceManual: boolean;
}

export default function Opciones({ sesion, despachar, onAutoevaluar, tamano, onTamano, onCopiar, onPantalla, mensaje, enlace, enlaceManual }: Props) {
  const evaluacion = sesion.modo === 'evaluacion';
  return (
    <div className="panel opciones-panel">
      <h2>Opciones</h2>
      {!evaluacion && (
        <>
          <fieldset role="radiogroup" aria-label="Modo" className="modos">
            {MODOS.map(([id, nombre]) => (
              <label key={id}>
                <input type="radio" name="modo" checked={sesion.modo === id} onChange={() => despachar({ tipo: 'modo', id })} />
                <span>{nombre}</span>
              </label>
            ))}
          </fieldset>
          <button type="button" onClick={onAutoevaluar}>Autoevaluarme</button>
          <ul className="vistas">
            <li><strong>Estudiar:</strong> ejecutas línea a línea, predices qué pasará y lees la explicación.</li>
            <li><strong>Presentación:</strong> para proyectar en clase; la predicción se comenta en voz alta y hay ayuda para el docente.</li>
            <li><strong>Autoevaluarme:</strong> empiezas en la pregunta, con nombres que no adelantan la respuesta, para comprobar lo que sabes.</li>
          </ul>
        </>
      )}
      <label>
        <span>Tamaño de texto</span>
        <select value={tamano} onChange={(e) => onTamano(Number(e.target.value))}>
          {TAMANOS.map((t) => (
            <option key={t} value={t}>{t} %</option>
          ))}
        </select>
      </label>
      <label>
        <span>Velocidad</span>
        <select value={sesion.velocidad} onChange={(e) => despachar({ tipo: 'velocidad', valor: Number(e.target.value) as 0.5 | 1 | 2 })}>
          <option value={0.5}>0,5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
        </select>
      </label>
      {sesion.modo === 'presentacion' && (
        <label>
          <input type="checkbox" checked={sesion.pausarEnPrediccion} onChange={(e) => despachar({ tipo: 'pausar-en-prediccion', valor: e.target.checked })} />
          <span>Pausar en la predicción</span>
        </label>
      )}
      <button type="button" onClick={onCopiar}>Copiar enlace</button>
      {enlaceManual && (
        <input className="enlace-manual" readOnly value={enlace} aria-label="Enlace a esta página" onFocus={(e) => e.target.select()} autoFocus />
      )}
      <button type="button" onClick={onPantalla}>Pantalla completa</button>
      <p role="status">{mensaje}</p>
      <h3>Atajos de teclado</h3>
      <ul>
        <li>Espacio: reproducir o pausar</li>
        <li>Flecha derecha: ejecutar la línea siguiente</li>
        <li>Flecha izquierda: retroceder</li>
        <li>R: reiniciar</li>
        <li>F: pantalla completa</li>
        <li>Esc: cerrar</li>
      </ul>
      <h3>Acerca del simulador</h3>
      <p>{ACERCA}</p>
    </div>
  );
}
