import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Termino } from '../content';

interface Props {
  terminos: readonly Termino[];
  /** La línea en curso y la que sigue: sus términos van primero. */
  enCurso: readonly string[];
  /** Todos los grupos que pueden quedar primero, en cualquier variante: reservan el alto en una columna. */
  reservas: readonly (readonly string[])[];
  /** Los del capítulo entero, iguales en todas las variantes: se miden para saber cuántos caben. */
  nombres: readonly string[];
  /** La clase de la excepción ya ejecutada en este paso: su término va el primero y entra siempre. */
  error: string | null;
}

/** Sin líneas declaradas, cuántos términos se muestran todos: los que usa el capítulo publicado con más. */
const SIN_LINEAS_A_LA_VISTA = 10;

/** Definiciones neutrales, una a la vez, disponibles desde el paso 0. */
export default function Terminos({ terminos, enCurso, reservas, nombres, error }: Props) {
  const [abierto, setAbierto] = useState<string | null>(null);
  /** En una columna la lista empieza plegada; en dos, está siempre a la vista. */
  const [desplegado, setDesplegado] = useState(false);
  const [todos, setTodos] = useState(false);
  const id = useId();
  const definicion = terminos.find((t) => t.termino === abierto)?.definicion;
  // Sin líneas declaradas se ofrecen todos, como siempre; un capítulo con más de los que caben en dos renglones
  // se trata como los demás: los que caben y «Más términos». Sale del contenido, no de una medida que la propia
  // decisión cambiaría.
  const declaradas = terminos.some((t) => t.lineas);
  const porLinea = declaradas || nombres.length > SIN_LINEAS_A_LA_VISTA;
  // Por prioridad: el abierto, que no se va al cambiar de paso; los de la línea en curso y los de la siguiente.
  const prioridad = [
    ...new Set([
      ...terminos.filter((t) => t.termino === error),
      // Con la lista entera a la vista no se mueve: el botón pulsado conserva sitio y foco.
      ...terminos.filter((t) => !todos && t.termino === abierto),
      ...enCurso.flatMap((l) => terminos.filter((t) => t.lineas?.some((x) => x === l))),
      ...(declaradas ? [] : terminos),
    ]),
  ];
  /** En dos columnas la fila es de un renglón: cuáles caben. Null: sin límite (una columna). */
  const [caben, setCaben] = useState<readonly string[] | null>(null);
  /** Sin líneas declaradas: el rótulo cede su sitio cuando solo así los términos caben en un renglón. */
  const [sinRotulo, setSinRotulo] = useState(false);
  const zona = useRef<HTMLDivElement>(null);
  const medidor = useRef<HTMLUListElement>(null);
  const medir = () => {
    const base = zona.current;
    const medida = medidor.current;
    if (!base || !medida) return;
    const desplegar = base.querySelector('.terminos-desplegar');
    if (!porLinea) {
      let cede = false;
      if (desplegar && getComputedStyle(desplegar).display === 'none') {
        const separacion = parseFloat(getComputedStyle(medida).columnGap) || 0;
        // Se miden los botones a la vista: el medidor solo lleva el rótulo, sin nombres en atributos.
        const rotulo = medida.children[0]!.getBoundingClientRect().width + separacion;
        const botones = Array.from(base.querySelectorAll('ul:not(.medida) > li:not(.terminos-rotulo)'))
          .reduce((a, e) => a + e.getBoundingClientRect().width + separacion, -separacion);
        cede = botones <= base.clientWidth && botones + rotulo > base.clientWidth;
      }
      setSinRotulo(cede);
      return;
    }
    let nuevos: string[] | null = null;
    if (desplegar && getComputedStyle(desplegar).display === 'none') {
      const separacion = parseFloat(getComputedStyle(medida).columnGap) || 0;
      const anchos = Array.from(medida.children, (e) => (e as HTMLElement).getBoundingClientRect().width);
      // El primero es el rótulo y el último, «Menos términos», el más ancho de los dos textos del botón.
      let libre = base.clientWidth - anchos[0]! - anchos.at(-1)! - separacion;
      nuevos = [];
      for (const t of prioridad) {
        const ancho = anchos[nombres.indexOf(t.termino) + 1]! + separacion;
        if (ancho > libre && t.termino !== error) continue;
        libre -= ancho;
        nuevos.push(t.termino);
      }
    }
    setCaben((antes) => (antes?.join('|') === nuevos?.join('|') ? antes : nuevos));
  };
  useLayoutEffect(medir);
  const actual = useRef(medir);
  actual.current = medir;
  useEffect(() => {
    const alCambiar = () => actual.current();
    window.addEventListener('resize', alCambiar);
    document.fonts?.addEventListener('loadingdone', alCambiar);
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(alCambiar);
    if (zona.current) observador?.observe(zona.current);
    return () => {
      window.removeEventListener('resize', alCambiar);
      document.fonts?.removeEventListener('loadingdone', alCambiar);
      observador?.disconnect();
    };
  }, []);
  if (terminos.length === 0) return null;
  const aLaVista = porLinea
    ? terminos.filter((t) => (caben ? caben.includes(t.termino) : prioridad.includes(t)))
    : terminos;
  const primeros = [...aLaVista.filter((t) => t.termino === error), ...aLaVista.filter((t) => t.termino !== error)];
  const demas = terminos.filter((t) => !primeros.includes(t));
  const chip = (t: Termino) => (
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
  );
  const lista = (
    <ul id={`${id}-lista`} className={todos ? 'todos' : undefined}>
      <li className={sinRotulo ? 'terminos-rotulo sr-only' : 'terminos-rotulo'}>¿Qué significa?</li>
      {primeros.map(chip)}
      {porLinea && (demas.length > 0 || todos) && (
        <li>
          <button type="button" className="mas-terminos" aria-expanded={todos} onClick={() => setTodos(!todos)}>
            {todos ? 'Menos términos' : 'Más términos'}
          </button>
        </li>
      )}
      {todos && demas.map(chip)}
    </ul>
  );
  return (
    <div className={desplegado ? 'terminos desplegado' : 'terminos'} ref={zona}>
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
      {porLinea ? (
        <div className="apilado-reservado lista-terminos">
          {lista}
          {reservas.map((grupo, i) => (
            <ul key={i} className="medida" aria-hidden="true">
              <li className="terminos-rotulo" data-hueco="¿Qué significa?" />
              {[...grupo, 'Menos términos'].map((t) => (
                <li key={t}>
                  <span className="hueco-termino" data-hueco={t} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      ) : (
        lista
      )}
      <div className="medidor medida" aria-hidden="true">
          <ul ref={medidor}>
            <li className="terminos-rotulo" data-hueco="¿Qué significa?" />
            {porLinea && [...nombres, 'Menos términos'].map((t) => (
              <li key={t}>
                <span className="hueco-termino" data-hueco={t} />
              </li>
            ))}
          </ul>
      </div>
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
