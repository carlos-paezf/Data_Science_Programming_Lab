import { capitulos, type Capitulo } from '../content';
import { ACERCA } from './acerca';
import { vistaPrevia } from './vistaPrevia';

/** Vista previa sin resolver, sacada de la variante predeterminada. Cada forma conserva su disposición. */
function VistaPrevia({ capitulo }: { capitulo: Capitulo }) {
  const programa = capitulo.variantes.find((v) => v.id === capitulo.variantePredeterminada)!.instrucciones;
  const {
    forma,
    previa: { celdas, codigo, incognita },
  } = vistaPrevia(programa);
  const fin = incognita && <code>= ?</code>;
  if (!celdas && forma !== 'diccionario')
    return (
      <p className="previa">
        {codigo.map((c, i) => (
          <code key={i}>{c}</code>
        ))}
        {fin}
      </p>
    );
  // En el diccionario, cada entrada en su renglón y la consulta al final.
  const sueltos = forma === 'diccionario' ? codigo.slice(0, -1) : [];
  const pie = codigo.slice(sueltos.length);
  return (
    <div className="previa">
      {celdas && (
        <ol className="previa-celdas">
          {celdas.map((e, i) => (
            <li key={i}>
              <code>{e}</code>
              <span>{i}</span>
            </li>
          ))}
        </ol>
      )}
      {sueltos.map((c, i) => (
        <code key={i}>{c}</code>
      ))}
      {forma === 'lectura' ? (
        <code>{pie[0]}</code>
      ) : (
        <p className="previa-codigo">
          <code>{pie[0]}</code> {fin}
        </p>
      )}
    </div>
  );
}

function Tarjetas({ lista }: { lista: readonly Capitulo[] }) {
  return (
    <ul className="tarjetas">
      {lista.map((c) => (
        <li key={c.id}>
          <h2>
            <a href={`#/caso/${c.id}`}>{c.titulo}</a>
          </h2>
          <p className="invitacion">{c.invitacion}</p>
          <VistaPrevia capitulo={c} />
          <p className="secundario">{c.conceptos.join(' · ')}</p>
        </li>
      ))}
    </ul>
  );
}

export default function VistaIndice() {
  const temas = [...new Set(capitulos.map((c) => c.tema))];
  return (
    <main className="dspl indice t-100">
      <h1 tabIndex={-1}>Data Science Programming Lab</h1>
      <p className="entrada">Sigue el programa paso a paso y observa cómo cambian los datos. Para practicar, elige Estudiar en Opciones.</p>
      <p>Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos».</p>
      {temas.length > 1 ? (
        temas.map((tema) => (
          <section key={tema} className="tema">
            <p className="rotulo-tema">{tema}</p>
            <Tarjetas lista={capitulos.filter((c) => c.tema === tema)} />
          </section>
        ))
      ) : (
        <Tarjetas lista={capitulos} />
      )}
      <details className="acerca">
        <summary>Acerca del simulador</summary>
        <p>{ACERCA}</p>
      </details>
    </main>
  );
}
