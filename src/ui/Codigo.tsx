import { useState, type CSSProperties, type JSX } from 'react';
import type { SentenciaId } from '../domain';
import Icono from './iconos';
import { useProyeccionBaja } from './useAlaVista';

const PATRON = /("[^"]*"|'[^']*')|(\b\d+\b)|(\b(?:int|print|sum|len)\b)|(\.[a-z_]+(?=\())|(\b(?:def|for|in|if|not|return|None)\b)|([=*+<>/-])/g;
const CLASES = ['cadena', 'numero', 'funcion', 'funcion', 'clave', 'operador'];

function resaltar(codigo: string) {
  const partes: (string | JSX.Element)[] = [];
  let fin = 0;
  for (const m of codigo.matchAll(PATRON)) {
    partes.push(codigo.slice(fin, m.index));
    const grupo = m.slice(1).findIndex((g) => g !== undefined);
    partes.push(
      <span key={m.index} className={`s-${CLASES[grupo]}`}>
        {m[0]}
      </span>,
    );
    fin = m.index + m[0].length;
  }
  partes.push(codigo.slice(fin));
  return partes;
}

interface Linea {
  id: SentenciaId;
  numero: number;
  codigo: string;
  nivel?: number;
  versiones?: readonly { rotulo: string; codigo: string }[];
}
interface Props {
  lineas: readonly Linea[];
  activa: SentenciaId | null;
  /** Antes de empezar: la línea que se ejecutará, sin marcarla como paso actual. */
  proxima?: SentenciaId | null;
  error: SentenciaId | null;
  anotacion: string | null;
  /** Permite recoger el programa en columna estrecha, a la línea en curso y a la que sigue según la traza. */
  recogible?: boolean;
  siguiente?: SentenciaId | null;
  /** Lo más largo de cada línea en el capítulo: solo para reservar el alto del programa recogido. */
  reservas?: readonly { codigo: string; otros: readonly string[]; nivel: number; anotacion: string }[];
  /** Los pares que de verdad se llegan a ver, «primera-segunda-anotada», en la unión de las variantes. */
  pares?: ReadonlySet<string> | null;
}

/** Índices de las dos líneas que se ven recogidas, en orden de fuente. */
export function visibles(n: number, activa: number, siguiente: number): readonly [number, number] {
  if (activa < 0) return [0, 1];
  if (siguiente >= 0 && siguiente !== activa) return siguiente < activa ? [siguiente, activa] : [activa, siguiente];
  const desde = Math.min(activa, n - 2);
  return [desde, desde + 1];
}

const sangria = (nivel: number | undefined) => (nivel ? ({ '--nivel': nivel } as CSSProperties) : undefined);

export default function Codigo({ lineas, activa, proxima = null, error, anotacion, recogible: pedido = false, siguiente = null, reservas = [], pares = null }: Props) {
  const proyeccionBaja = useProyeccionBaja();
  const [entero, setEntero] = useState(false);
  const recogible = pedido && lineas.length > 2;
  // Con bloques la línea que sigue no siempre es la de debajo; un programa lineal nunca rotula «sigue».
  const conBloques = reservas.some((r) => r.nivel > 0);
  const indice = (id: SentenciaId | null) => lineas.findIndex((l) => l.id === id);
  const par = visibles(lineas.length, indice(activa), indice(siguiente));
  const salto = recogible && par[1] - par[0] > 1;
  // Se rotula la que sigue cuando no es simplemente la de debajo.
  const sigue = recogible && siguiente !== null && activa !== null && indice(siguiente) !== indice(activa) + 1 ? siguiente : null;
  return (
    <section
      className={['codigo', recogible && (entero ? 'entero' : 'recogido'), conBloques && 'con-bloques'].filter(Boolean).join(' ')}
      aria-label="Código"
    >
      <div className="titulo-codigo">
        <h2 className={proyeccionBaja ? 'sr-only' : undefined}>Programa en Python</h2>
        {recogible && (
          <button type="button" className="ver-lineas" aria-expanded={entero} onClick={() => setEntero(!entero)}>
            {entero ? 'Ver menos líneas' : `Ver las ${lineas.length} líneas`}
          </button>
        )}
      </div>
      <div className="listado">
        <ol>
          {lineas.map((l, i) => [
            salto && i === par[1] && (
              <li key="salto" className="salto" aria-hidden="true">⋯</li>
            ),
            <li
              key={l.id}
              data-linea={l.id}
              // La línea más larga entre las variantes, igual en todas (el documento no las distingue): reserva su alto.
              data-reserva={reservas[i]?.codigo}
              style={sangria(l.nivel)}
              className={[l.id === activa && 'activa', l.id === proxima && 'proxima', l.id === error && 'con-error', recogible && !par.includes(i) && 'lejana'].filter(Boolean).join(' ')}
              aria-current={l.id === activa ? 'step' : undefined}
            >
              <span className="marca">{l.id === activa && <Icono nombre={l.id === error ? 'error' : 'linea'} />}</span>
              <span className="numero">{l.numero}</span>
              {reservas[i]?.otros.map((t) => <span key={t} className="reserva-codigo" aria-hidden="true" data-hueco={t} />)}
              {l.versiones ? (
                <span className="versiones">
                  {l.versiones.map((v) => (
                    <span key={v.rotulo}>
                      <code style={sangria(l.nivel)}>{resaltar(v.codigo)}</code> <span className="secundario">{v.rotulo}</span>
                    </span>
                  ))}
                </span>
              ) : (
                <>
                  {/* Fuera de <code>: el texto de la línea sigue siendo el del programa. */}
                  {l.nivel ? <span className="sr-only">Con sangría de nivel {l.nivel}: </span> : null}
                  <code style={sangria(l.nivel)}>{resaltar(l.codigo)}</code>
                </>
              )}
              {l.id === proxima && <span className="marca-proxima">próxima</span>}
              {l.id === sigue && <span className="marca-proxima marca-sigue">sigue</span>}
              {l.id === (activa ?? proxima) && anotacion && (
                <p className="anotacion" data-reserva={conBloques ? reservas[i]?.anotacion : undefined}>
                  <span>{anotacion}</span>
                </p>
              )}
            </li>,
          ])}
        </ol>
        {/* En columna estrecha se reserva el par de líneas más alto, con la nota en cualquiera de las dos y
            el rótulo «sigue» en la otra: el diagrama no se mueve. El aviso de fallo se reserva en todas. */}
        {recogible &&
          reservas.flatMap((primera, i) =>
            reservas.slice(i + 1).flatMap((segunda, j) =>
              [0, 1].filter((a) => !pares || pares.has(`${i}-${i + j + 1}-${a}`)).map((anotada) => (
                <div key={`${i}-${j}-${anotada}`} className="par-reservado" aria-hidden="true">
                  {[primera, segunda].map((x, k) => [
                    k === 1 && j > 0 && conBloques && <div key="salto" className="salto">⋯</div>,
                    <div key={k} className="fila-reservada">
                      <span />
                      <span />
                      <code style={sangria(x.nivel)} data-hueco={x.codigo} />
                      {x.otros.map((t) => <span key={t} className="reserva-codigo" style={sangria(x.nivel)} data-hueco={t} />)}
                      {k === anotada && <p className="anotacion" data-hueco={`${x.anotacion} No se completó.`} />}
                      {/* Antes de la línea 1 la rotulada es «próxima»; después, la que sigue. */}
                      {k !== anotada && conBloques && reservas.length > 3 && <span className="marca-proxima marca-sigue">sigue</span>}
                    </div>,
                  ])}
                </div>
              )),
            ),
          )}
      </div>
    </section>
  );
}
