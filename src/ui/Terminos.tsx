import { useId, useState } from 'react';
import type { Termino } from '../content';

/** Definiciones neutrales, una a la vez, disponibles desde el paso 0. */
export default function Terminos({ terminos }: { terminos: readonly Termino[] }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  /** En una columna la lista empieza plegada; en dos, está siempre a la vista. */
  const [desplegado, setDesplegado] = useState(false);
  const id = useId();
  const definicion = terminos.find((t) => t.termino === abierto)?.definicion;
  if (terminos.length === 0) return null;
  return (
    <div className={desplegado ? 'terminos desplegado' : 'terminos'}>
      <button
        type="button"
        className="terminos-desplegar"
        aria-expanded={desplegado}
        aria-controls={`${id}-lista`}
        onClick={() => {
          setDesplegado(!desplegado);
          setAbierto(null);
        }}
      >
        ¿Qué significa?
      </button>
      <ul id={`${id}-lista`}>
        <li className="terminos-rotulo">¿Qué significa?</li>
        {terminos.map((t) => (
          <li key={t.termino}>
            <button
              type="button"
              aria-label={`¿Qué significa «${t.termino}»?`}
              aria-expanded={abierto === t.termino}
              aria-controls={id}
              onClick={() => setAbierto(abierto === t.termino ? null : t.termino)}
            >
              {t.termino}
            </button>
          </li>
        ))}
      </ul>
      <div id={id} role="status">
        {definicion && (
          <p className="definicion">
            <strong>{abierto}:</strong> {definicion}
          </p>
        )}
      </div>
    </div>
  );
}
