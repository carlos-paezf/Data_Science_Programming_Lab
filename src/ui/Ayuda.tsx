import { glosario, type Capitulo, type Variante } from '../content';

/** Situación, objetivo y términos; regla y glosario solo cuando ya se resolvió. */
export function AyudaCaso({ capitulo, variante, resuelta }: { capitulo: Capitulo; variante: Variante; resuelta: boolean }) {
  const a = capitulo.ampliacion;
  return (
    <>
      <div className="panel">
        <h2>Ayuda</h2>
        <p>{capitulo.situacion}</p>
        <h3>Objetivo</h3>
        <p>{capitulo.objetivo}</p>
        <h3>Datos de entrada</h3>
        <ul>
          {variante.datosPrevistos.map((d) => (
            <li key={d.nombre}><code>{d.nombre} = {d.texto}</code></li>
          ))}
        </ul>
        <h3>Términos</h3>
        <dl>
          {capitulo.terminos.map((t) => (
            <div key={t.termino}>
              <dt>{t.termino}</dt>
              <dd>{t.definicion}</dd>
            </div>
          ))}
        </dl>
        {resuelta ? (
          <dl>
            <dt>Regla</dt>
            <dd>{a.regla}</dd>
            <dt>Error frecuente</dt>
            <dd>{a.errorFrecuente}</dd>
            <dt>Ejemplo</dt>
            <dd><pre>{a.ejemplo}</pre></dd>
          </dl>
        ) : (
          <p className="secundario">La regla, el ejemplo y el glosario aparecen después de la predicción.</p>
        )}
      </div>
      {resuelta && (
        <div className="panel">
          <h2>Glosario</h2>
          <dl>
            {glosario.map((g) => (
              <div key={g.termino}>
                <dt>{g.termino} <span className="secundario" lang="en">({g.ingles})</span></dt>
                <dd>{g.definicion}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  );
}

export function AyudaDocente({ capitulo, proposito, comparable }: { capitulo: Capitulo; proposito: string; comparable: boolean }) {
  return (
    <div className="panel">
      <h2>Ayuda docente</h2>
      <p>{proposito}</p>
      {comparable && <p>Al comparar verás el resultado de los dos programas.</p>}
      <ul>
        {capitulo.ayudaDocente.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
