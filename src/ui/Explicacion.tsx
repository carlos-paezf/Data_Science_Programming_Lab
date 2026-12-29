import type { Ampliacion } from '../content';
import type { Explicacion } from '../domain';

/** Presentación: lo que pasó en el paso visible, en el mismo orden en que se anuncia (`textoDe`). */
export default function TextoExplicacion({ explicacion: e }: { explicacion: Explicacion }) {
  const porque = [e.razon, e.matiz].filter(Boolean).join(' ');
  return (
    <>
      {/* Dos grupos: en el cierre proyectado cada uno corre seguido. */}
      <div className="explicado">
        <p className="frase">{e.frase}</p>
        {porque && <p>{porque}</p>}
      </div>
      <div className="explicado">
        <p><strong>Memoria:</strong> {e.memoria}</p>
        <p className="salida-del-paso"><strong>Salida:</strong> {e.consola}</p>
      </div>
    </>
  );
}

export function Reglas({ ampliacion }: { ampliacion: Ampliacion }) {
  return (
    <dl>
      <dt>Regla</dt>
      <dd>{ampliacion.regla}</dd>
      <dt>Error frecuente</dt>
      <dd>{ampliacion.errorFrecuente}</dd>
      <dt>Ejemplo</dt>
      <dd><pre>{ampliacion.ejemplo}</pre></dd>
    </dl>
  );
}
