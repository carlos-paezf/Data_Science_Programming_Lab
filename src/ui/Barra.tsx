import { Fragment, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import Icono from './iconos';

interface Props {
  principal: { texto: string; icono: boolean; /** El icono ausente guarda su sitio: el rótulo parte igual en todos los pasos. */ sitioIcono: boolean; reservas: readonly string[]; onApoyar(): void; onActivar(clics: number): void };
  onRetroceder(): void;
  sinAtras: boolean;
  contador: string;
  /** Los textos posibles del contador: la barra reserva el alto del mayor. */
  formasContador: readonly string[];
  /** El dato que cambió no se ve entero sobre la barra. */
  onVerCambio: (() => void) | null;
  onReiniciar(): void;
  sinReinicio: boolean;
  reproduciendo: boolean;
  /** Presentación en una columna: al reproducir la página se mueve, así que «Pausar» va en la parte fija. */
  reproductorFijo: boolean;
  alFinal: boolean;
  sinReproduccion: boolean;
  onReproducir(): void;
  maximo: number;
  cursor: number;
  onSaltar(paso: number): void;
  /** La pausa de predicción: una tecla mantenida no la cruza. */
  enPausa: boolean;
  aviso: string | null;
  /** Bajo la comparación queda inerte y tampoco se anuncia. */
  oculta: boolean;
}

/** En pantalla estrecha el contador solo se parte tras el punto medio o entre palabras, nunca entre una palabra y su
 *  número: `tramos` da las piezas enteras y `atado` hace lo mismo en el texto de los huecos. */
const tramos = (t: string) => t.split(/(?<!Paso|línea|vuelta) (?!·|líneas)/);
const atado = (t: string) => t.replace(/ ·/g, '\u00a0·').replace(/(Paso|línea|vuelta) (?=\d)/g, '$1\u00a0').replace(/(\d) (?=líneas)/g, '$1\u00a0');

export default function Barra(p: Props) {
  const pie = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLElement>(null);

  // La altura de lo que queda fijo abajo se mide: de ella sale el margen de desplazamiento.
  useEffect(() => {
    const medir = () => {
      const alto = pie.current?.offsetHeight || barra.current?.offsetHeight || 0;
      document.documentElement.style.setProperty('--barra', `${alto}px`);
    };
    medir();
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    if (pie.current) observador?.observe(pie.current);
    if (barra.current) observador?.observe(barra.current);
    return () => {
      observador?.disconnect();
      document.documentElement.style.removeProperty('--barra');
    };
  }, []);

  // Un solo botón, en la barra o junto al deslizador según quién quede a la vista. Al cambiar de sitio (girar el
  // teléfono) React lo crea de nuevo: si tenía el foco, lo recupera.
  const boton = useRef<HTMLButtonElement>(null);
  const conFoco = useRef(false);
  conFoco.current = boton.current !== null && document.activeElement === boton.current;
  useLayoutEffect(() => {
    if (conFoco.current && document.activeElement !== boton.current) boton.current?.focus({ preventScroll: true });
  }, [p.reproductorFijo]);
  const reproductor = (
    <button ref={boton} type="button" className="reproductor" onClick={p.onReproducir} aria-disabled={p.sinReproduccion}>
      <Icono nombre={p.reproduciendo ? 'pausar' : p.alFinal ? 'repetir' : 'reproducir'} />
      <span>{p.reproduciendo ? 'Pausar' : p.alFinal ? 'Repetir' : 'Reproducir'}</span>
    </button>
  );

  return (
    <div className="pie-controles" ref={pie} aria-hidden={p.oculta || undefined}>
      <footer className="barra" ref={barra}>
        <div className="aviso-barra" role="status">
          {p.aviso && <p>{p.aviso}</p>}
        </div>
        <button type="button" onClick={p.onRetroceder} aria-disabled={p.sinAtras}>
          <Icono nombre="retroceder" />Retroceder
        </button>
        {p.reproductorFijo && reproductor}
        <button
          type="button"
          className="principal"
          onClick={(e) => p.principal.onActivar(e.detail)}
          // Se anota qué ofrecía el botón al empezar el gesto.
          onPointerDown={p.principal.onApoyar}
          onKeyDown={(e) => !e.repeat && (e.key === 'Enter' || e.key === ' ') && p.principal.onApoyar()}
          // El segundo clic de un doble no le quita el foco a lo que abrió el primero.
          onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
        >
          {(p.principal.icono || p.principal.sitioIcono) && <Icono nombre="avanzar" oculto={!p.principal.icono} />}
          <span className="rotulos">
            <span>{p.principal.texto}</span>
            {p.principal.reservas.map((r) => (
              <span key={r} className="medida" data-hueco={r} aria-hidden="true" />
            ))}
          </span>
        </button>
        <div className="sitio-contador">
          {/* Reserva el alto de «Ver qué cambió»: la barra mide lo mismo con él y sin él. Hasta 360 px, también el del
              contador más alto del capítulo. */}
          <span className="hueco-ver medida" data-hueco="Ver qué cambió" aria-hidden="true" />
          {p.formasContador.map((f) => (
            <span key={f} className="contador medida" data-hueco={atado(f)} aria-hidden="true" />
          ))}
          {p.onVerCambio ? (
            <button type="button" className="ver-cambio" onClick={p.onVerCambio}>Ver qué cambió</button>
          ) : (
            <span className="contador" aria-hidden="true">
              {tramos(p.contador).map((t, i) => (
                <Fragment key={i}>{i > 0 && ' '}<span className="tramo">{t}</span></Fragment>
              ))}
            </span>
          )}
        </div>
      </footer>
      <div className="recorrido">
        <button type="button" onClick={p.onReiniciar} aria-disabled={p.sinReinicio}>
          <Icono nombre="reiniciar" />Reiniciar
        </button>
        {!p.reproductorFijo && reproductor}
        <span className="separador" aria-hidden="true" />
        <input
          className="paso"
          type="range"
          aria-label="Paso"
          aria-valuetext={p.contador}
          min={0}
          max={p.maximo}
          step={1}
          value={p.cursor}
          // La parte recorrida se pinta hasta el botón del deslizador.
          style={{ '--avance': p.maximo ? p.cursor / p.maximo : 0 } as CSSProperties}
          onKeyDown={(e) => {
            if (e.repeat && p.enPausa && ['ArrowRight', 'ArrowUp', 'PageUp', 'End'].includes(e.key)) e.preventDefault();
          }}
          onChange={(e) => p.onSaltar(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
