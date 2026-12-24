import { useState, type JSX } from 'react';
import type { SentenciaId } from '../domain';
import Icono from './iconos';

const PATRON = /("[^"]*"|'[^']*')|(\b\d+\b)|(\b(?:int|print)\b)|(\.[a-z_]+(?=\())|([=*+-])/g;
const CLASES = ['cadena', 'numero', 'funcion', 'funcion', 'operador'];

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
  versiones?: readonly { rotulo: string; codigo: string }[];
}
interface Props {
  lineas: readonly Linea[];
  activa: SentenciaId | null;
  /** Antes de empezar: la línea que se ejecutará, sin marcarla como paso actual. */
  proxima?: SentenciaId | null;
  error: SentenciaId | null;
  anotacion: string | null;
  /** Permite recoger el programa en columna estrecha: índice de la primera de las dos líneas visibles. */
  par?: number;
  /** Notas de todas las líneas: solo para reservar su alto. */
  anotaciones?: Readonly<Partial<Record<SentenciaId, string>>>;
}

export default function Codigo({ lineas, activa, proxima = null, error, anotacion, par, anotaciones = {} }: Props) {
  const [entero, setEntero] = useState(false);
  const recogible = par !== undefined && lineas.length > 2;
  const desde = recogible ? Math.max(0, Math.min(par, lineas.length - 2)) : 0;
  return (
    <section className={recogible ? (entero ? 'codigo entero' : 'codigo recogido') : 'codigo'} aria-label="Código">
      <div className="titulo-codigo">
        <h2>Programa en Python</h2>
        {recogible && (
          <button type="button" className="ver-lineas" aria-expanded={entero} onClick={() => setEntero(!entero)}>
            {entero ? 'Ver menos líneas' : `Ver las ${lineas.length} líneas`}
          </button>
        )}
      </div>
      <div className="listado">
        <ol>
          {lineas.map((l, i) => (
            <li
              key={l.id}
              data-linea={l.id}
              className={[l.id === activa && 'activa', l.id === proxima && 'proxima', l.id === error && 'con-error', recogible && (i < desde || i > desde + 1) && 'lejana'].filter(Boolean).join(' ')}
              aria-current={l.id === activa ? 'step' : undefined}
            >
              <span className="marca">{l.id === activa && <Icono nombre={l.id === error ? 'error' : 'linea'} />}</span>
              <span className="numero">{l.numero}</span>
              {l.versiones ? (
                <span className="versiones">
                  {l.versiones.map((v) => (
                    <span key={v.rotulo}>
                      <code>{resaltar(v.codigo)}</code> <span className="secundario">{v.rotulo}</span>
                    </span>
                  ))}
                </span>
              ) : (
                <code>{resaltar(l.codigo)}</code>
              )}
              {l.id === proxima && <span className="marca-proxima">próxima</span>}
              {l.id === (activa ?? proxima) && anotacion && <p className="anotacion">{anotacion}</p>}
            </li>
          ))}
        </ol>
        {/* En columna estrecha se reserva el par de líneas más alto, con la nota en cualquiera de las dos:
            el diagrama no se mueve. El aviso de fallo se reserva en todas y no delata cuál falla. */}
        {recogible &&
          lineas.slice(1).flatMap((segunda, i) =>
            [0, 1].map((anotada) => (
              <div key={`${segunda.id}-${anotada}`} className="par-reservado" aria-hidden="true">
                {[lineas[i]!, segunda].map((x, j) => (
                  <div key={x.id} className="fila-reservada">
                    <span />
                    <span />
                    <code data-hueco={x.codigo} />
                    {j === anotada && <p className="anotacion" data-hueco={`${anotaciones[x.id] ?? ''} No se completó.`} />}
                  </div>
                ))}
              </div>
            )),
          )}
      </div>
    </section>
  );
}
