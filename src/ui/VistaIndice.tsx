import { capitulos, type Capitulo } from '../content';
import { codigo, literal } from '../content/codigo';
import type { Instruccion } from '../domain';
import { ACERCA } from './acerca';

/** Vista previa sin resolver, sacada de las instrucciones de la variante predeterminada. */
function VistaPrevia({ capitulo }: { capitulo: Capitulo }) {
  const programa = capitulo.variantes.find((v) => v.id === capitulo.variantePredeterminada)!.instrucciones;
  const de = <Op extends Instruccion['op']>(op: Op) => programa.find((i): i is Extract<Instruccion, { op: Op }> => i.op === op);
  const dato = de('asignar-literal');
  const repeticion = de('repetir');
  if (dato && repeticion)
    return (
      <p className="previa">
        <code>{literal(dato.valor)}</code> <code>*</code> <code>{repeticion.veces}</code> <code>= ?</code>
      </p>
    );
  const lista = de('asignar-lista');
  const lectura = de('leer-indice');
  if (dato && lista && lectura)
    return (
      <div className="previa">
        <ol className="previa-celdas">
          {lista.elementos.map((e, i) => (
            <li key={i}>
              <code>{literal(e)}</code>
              <span>{i}</span>
            </li>
          ))}
        </ol>
        <code>{lectura.lista}[{dato.valor}]</code>
      </div>
    );
  const vinculo = de('compartir');
  const escritura = de('escribir-indice');
  return (
    <p className="previa">
      {vinculo && <code>{codigo(vinculo)}</code>}
      {escritura && <code>{codigo(escritura)}</code>}
    </p>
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
      <p className="entrada">Predice qué hará cada línea, mírala cambiar los datos y explica por qué.</p>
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
