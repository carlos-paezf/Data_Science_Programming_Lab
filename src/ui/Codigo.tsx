import type { JSX } from 'react';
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

interface Props {
  lineas: readonly { id: SentenciaId; numero: number; codigo: string; versiones?: readonly { rotulo: string; codigo: string }[] }[];
  activa: SentenciaId | null;
  /** Antes de empezar: la línea que se ejecutará, sin marcarla como paso actual. */
  proxima?: SentenciaId | null;
  error: SentenciaId | null;
  anotacion: string | null;
  /** Todas las anotaciones posibles: en móvil su alto queda reservado y nada de debajo se mueve. */
  reserva?: readonly string[];
}

export default function Codigo({ lineas, activa, proxima = null, error, anotacion, reserva = [] }: Props) {
  return (
    <section className="codigo" aria-label="Código">
      <h2>Programa en Python</h2>
      <ol>
        {lineas.map((l) => (
          <li
            key={l.id}
            data-linea={l.id}
            className={[l.id === activa && 'activa', l.id === proxima && 'proxima', l.id === error && 'con-error'].filter(Boolean).join(' ')}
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
            {l.id === (activa ?? proxima) && (anotacion || reserva.length > 0) && (
              <p className={anotacion ? 'anotacion' : 'anotacion sin-texto'}>
                {anotacion && <span>{anotacion}</span>}
                {reserva.map((texto, i) => (
                  <span key={i} className="medida" data-hueco={texto} aria-hidden="true" />
                ))}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
