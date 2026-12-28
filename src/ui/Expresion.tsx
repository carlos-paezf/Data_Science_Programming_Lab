import { useState } from 'react';
import type { Expresion as Datos } from '../content';

/** Varias consultas en una sola expresión: cada tramo dice qué selecciona. Solo se ofrece ya resuelta. */
export default function Expresion({ expresion: { intro, tramos }, proyeccion = false }: { expresion: Datos; proyeccion?: boolean }) {
  const [elegido, setElegido] = useState<number | null>(null);
  const tramo = elegido === null ? null : tramos[elegido];
  return (
    <div className="expresion">
      {/* En proyección las partes hablan solas y el cierre cabe: la frase queda para el lector de pantalla. */}
      <p className={proyeccion ? 'intro sr-only' : 'intro'}>{intro}</p>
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
