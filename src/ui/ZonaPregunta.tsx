import { puntoPrediccion, type Sesion } from '../domain';
import { listado, type Capitulo, type Variante } from '../content';
import Terminos from './Terminos';

interface Props {
  capitulo: Capitulo;
  variante: Variante;
  sesion: Sesion;
}

const datos = (v: Variante) => v.datosPrevistos.map((d) => `${d.nombre} = ${d.texto}`);

/** La única zona de pregunta: situación, datos, la pregunta vigente y los términos. */
export default function ZonaPregunta({ capitulo, variante, sesion }: Props) {
  const evaluacion = sesion.modo === 'evaluacion';
  const enPrediccion = evaluacion || sesion.cursor >= puntoPrediccion(capitulo.id, variante.id);
  // Un término ligado al código solo se ofrece si ese texto está en el programa.
  const lineas = listado(capitulo.id, variante.id);
  const terminos = capitulo.terminos.filter((t) => t.enCodigo === undefined || lineas.some((l) => l.codigo.includes(t.enCodigo!)));
  // En columna estrecha la situación y los datos se ven al empezar y en la autoevaluación.
  const recogido = !evaluacion && sesion.cursor > 0;
  // El alto se reserva con lo más largo del capítulo: ni el paso ni la variante mueven lo de debajo.
  const preguntas = [...new Set(capitulo.variantes.flatMap((v) => [v.consigna, v.prediccion.pregunta]))];
  const reservaDatos = [...new Map(capitulo.variantes.map((v) => [datos(v).join('; '), v.datosPrevistos])).entries()];

  return (
    <section className={recogido ? 'zona-pregunta recogida' : 'zona-pregunta'} aria-label="Pregunta">
      <div className="contexto">
        <p>{capitulo.situacion}</p>
        <div className="apilado-reservado">
          <div className="datos">
            <h3>Datos de entrada</h3>
            <ul>
              {variante.datosPrevistos.map((d) => (
                <li key={d.nombre}>
                  <code>{d.nombre}</code> = <code>{d.texto}</code>
                </li>
              ))}
            </ul>
          </div>
          {/* La misma estructura que los datos visibles: envuelve igual y reserva exactamente su alto. */}
          {reservaDatos.map(([clave, previstos]) => (
            <div key={clave} className="datos medida" aria-hidden="true">
              <h3 data-hueco="Datos de entrada" />
              <ul>
                {previstos.map((d) => (
                  <li key={d.nombre}>
                    <code data-hueco={d.nombre} /> = <code data-hueco={d.texto} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="apilado-reservado enunciado">
        <p className="pregunta-vigente" role="heading" aria-level={2} tabIndex={-1}>
          {enPrediccion ? variante.prediccion.pregunta : variante.consigna}
        </p>
        {preguntas.map((t) => (
          <p key={t} className="hueco-pregunta medida" data-hueco={t} aria-hidden="true" />
        ))}
      </div>
      <Terminos key={variante.id} terminos={terminos} />
    </section>
  );
}
