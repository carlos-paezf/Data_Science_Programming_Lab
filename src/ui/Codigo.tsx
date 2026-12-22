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
  lineas: readonly { id: SentenciaId; numero: number; codigo: string }[];
  activa: SentenciaId | null;
  error: SentenciaId | null;
  anotacion: string | null;
}

export default function Codigo({ lineas, activa, error, anotacion }: Props) {
  return (
    <section className="codigo" aria-label="Código">
      <h2>Programa en Python</h2>
      <ol>
        {lineas.map((l) => (
          <li
            key={l.id}
            data-linea={l.id}
            className={[l.id === activa && 'activa', l.id === error && 'con-error'].filter(Boolean).join(' ')}
            aria-current={l.id === activa ? 'step' : undefined}
          >
            <span className="marca">{l.id === activa && <Icono nombre={l.id === error ? 'error' : 'linea'} />}</span>
            <span className="numero">{l.numero}</span>
            <code>{resaltar(l.codigo)}</code>
            {l.id === activa && anotacion && <p className="anotacion">{anotacion}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
