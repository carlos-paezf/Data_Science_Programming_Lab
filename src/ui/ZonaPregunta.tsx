import { generarTraza, puntoPrediccion, type Sesion } from '../domain';
import { listado, type Capitulo, type Variante } from '../content';
import Terminos from './Terminos';

interface Props {
  capitulo: Capitulo;
  variante: Variante;
  sesion: Sesion;
}

const datos = (v: Variante) => v.datosPrevistos.map((d) => `${d.nombre} = ${d.texto}`);

/** Situación, datos, la pregunta vigente (u objetivo, al presentar) y los términos. */
export default function ZonaPregunta({ capitulo, variante, sesion }: Props) {
  const evaluacion = sesion.modo === 'evaluacion';
  // Al presentar, en el sitio de la pregunta va el objetivo: la pregunta no se monta.
  const presentacion = sesion.modo === 'presentacion';
  const enPrediccion = evaluacion || sesion.cursor >= puntoPrediccion(capitulo.id, variante.id);
  // Un término ligado al código solo se ofrece si ese texto está en el programa.
  const lineas = listado(capitulo.id, variante.id);
  const ofrecidos = (filas: readonly { codigo: string }[]) =>
    capitulo.terminos.filter((t) => t.enCodigo === undefined || filas.some((l) => l.codigo.includes(t.enCodigo!)));
  const terminos = ofrecidos(lineas);
  const traza = generarTraza(capitulo.id, variante.id);
  const { pasos } = traza;
  const enCurso = sesion.cursor === 0 ? ['L1', 'L2'] : [pasos[sesion.cursor - 1]?.operacion.sentencia, pasos[sesion.cursor]?.operacion.sentencia].flatMap((l) => l ?? []);
  // Grupos posibles entre todas las variantes: el alto reservado no cambia con el paso ni delata la variante.
  const grupos = new Map<string, readonly string[]>();
  for (const v of capitulo.variantes) {
    const hechos = generarTraza(capitulo.id, v.id).pasos;
    const lineasDe = hechos.map((p) => p.operacion.sentencia);
    const pares = [
      { lineas: ['L1', 'L2'], error: null as string | null },
      ...lineasDe.map((l, i) => ({ lineas: [l, lineasDe[i + 1] ?? l], error: hechos[i]!.estado.excepcion?.clase ?? null })),
    ];
    for (const par of pares) {
      const grupo = ofrecidos(listado(capitulo.id, v.id))
        .filter((t) => t.termino === par.error || t.lineas?.some((l) => par.lineas.includes(l)))
        .map((t) => t.termino)
        .sort((a, b) => Number(b === par.error) - Number(a === par.error));
      grupos.set(grupo.join('|'), grupo);
    }
  }
  const error = sesion.cursor > 0 ? (pasos[sesion.cursor - 1]?.estado.excepcion?.clase ?? null) : null;
  // En columna estrecha la situación y los datos se ven al empezar y en la autoevaluación.
  const recogido = !evaluacion && sesion.cursor > 0;
  // El alto se reserva con lo más largo del capítulo: ni el paso ni la variante mueven lo de debajo.
  const preguntas = [...new Set(capitulo.variantes.flatMap((v) => (presentacion ? [v.proposito] : [v.consigna, v.prediccion.pregunta])))];
  const reservaDatos = [...new Map(capitulo.variantes.map((v) => [datos(v).join('; '), v.datosPrevistos])).entries()];

  return (
    <section className={recogido ? 'zona-pregunta recogida' : 'zona-pregunta'} aria-label={presentacion ? 'Objetivo' : 'Pregunta'}>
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
          {presentacion ? variante.proposito : enPrediccion ? variante.prediccion.pregunta : variante.consigna}
        </p>
        {preguntas.map((t) => (
          <p key={t} className="hueco-pregunta medida" data-hueco={t} aria-hidden="true" />
        ))}
      </div>
      <Terminos key={variante.id} terminos={terminos} enCurso={enCurso} reservas={[...grupos.values()]} nombres={capitulo.terminos.map((t) => t.termino)} error={error} />
    </section>
  );
}
