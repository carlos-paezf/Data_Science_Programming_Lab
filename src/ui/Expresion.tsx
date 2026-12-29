import { useState } from 'react';
import type { Expresion as Datos } from '../content';

interface Props {
  expresion: Datos;
  /** Proyectada nadie pulsa: cada tramo va junto a lo que selecciona. */
  leida?: boolean;
}

/** Varias consultas en una sola expresión: cada tramo dice qué selecciona. Solo se ofrece ya resuelta. */
export default function Expresion({ expresion: { intro, tramos }, leida = false }: Props) {
  const [elegido, setElegido] = useState<number | null>(null);
  const tramo = elegido === null ? null : tramos[elegido];
  if (leida)
    return (
      <div className="expresion">
        <p className="intro">{intro}</p>
        <ol className="tramos-leidos" aria-label="Partes de la línea">
          {tramos.map((t, i) => (
            <li key={i}><code>{t.codigo}</code> <span>{t.selecciona}</span></li>
          ))}
        </ol>
      </div>
    );
  return (
    <div className="expresion">
      <p className="intro">{intro}</p>
      <div className="tramos" role="group" aria-label="Partes de la línea">
        {tramos.map((t, i) => (
          <button key={i} type="button" aria-pressed={elegido === i} onClick={() => setElegido(elegido === i ? null : i)}>
            {t.codigo}
          </button>
        ))}
      </div>
      <p role="status">{tramo?.selecciona}</p>
    </div>
  );
}
