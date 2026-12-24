import { useEffect, useRef } from 'react';
import Icono from './iconos';

interface Props {
  principal: { texto: string; icono: boolean; reservas: readonly string[]; onApoyar(): void; onActivar(clics: number): void };
  onRetroceder(): void;
  sinAtras: boolean;
  contador: string;
  /** El dato que cambió no se ve entero sobre la barra. */
  onVerCambio: (() => void) | null;
  onReiniciar(): void;
  sinReinicio: boolean;
  reproduciendo: boolean;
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

  return (
    <div className="pie-controles" ref={pie} aria-hidden={p.oculta || undefined}>
      <footer className="barra" ref={barra}>
        <div className="aviso-barra" role="status">
          {p.aviso && <p>{p.aviso}</p>}
        </div>
        <button type="button" onClick={p.onRetroceder} aria-disabled={p.sinAtras}>
          <Icono nombre="retroceder" />Retroceder
        </button>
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
          {p.principal.icono && <Icono nombre="avanzar" />}
          <span className="rotulos">
            <span>{p.principal.texto}</span>
            {p.principal.reservas.map((r) => (
              <span key={r} className="medida" data-hueco={r} aria-hidden="true" />
            ))}
          </span>
        </button>
        <div className="sitio-contador">
          {/* Reserva el alto de «Ver qué cambió»: la barra mide lo mismo con él y sin él. */}
          <span className="hueco-ver medida" data-hueco="Ver qué cambió" aria-hidden="true" />
          {p.onVerCambio ? (
            <button type="button" className="ver-cambio" onClick={p.onVerCambio}>Ver qué cambió</button>
          ) : (
            <span className="contador" aria-hidden="true">{p.contador}</span>
          )}
        </div>
      </footer>
      <div className="recorrido">
        <button type="button" onClick={p.onReiniciar} aria-disabled={p.sinReinicio}>
          <Icono nombre="reiniciar" />Reiniciar
        </button>
        <button type="button" className="reproductor" onClick={p.onReproducir} aria-disabled={p.sinReproduccion}>
          <Icono nombre={p.reproduciendo ? 'pausar' : p.alFinal ? 'repetir' : 'reproducir'} />
          {p.reproduciendo ? 'Pausar' : p.alFinal ? 'Repetir' : 'Reproducir'}
        </button>
        <input
          className="paso"
          type="range"
          aria-label="Paso"
          aria-valuetext={p.contador}
          min={0}
          max={p.maximo}
          step={1}
          value={p.cursor}
          onKeyDown={(e) => {
            if (e.repeat && p.enPausa && ['ArrowRight', 'ArrowUp', 'PageUp', 'End'].includes(e.key)) e.preventDefault();
          }}
          onChange={(e) => p.onSaltar(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
