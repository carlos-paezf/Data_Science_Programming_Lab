import type { Capitulo } from '../content';
import { Etiqueta } from './comunes';
import { INCOGNITA, vistaPrevia } from './vistaPrevia';

/** Un caso en el índice. Toda la tarjeta es un enlace: dentro no puede haber otro control. */
export default function TarjetaCaso({ capitulo: c }: { capitulo: Capitulo }) {
  const programa = c.variantes.find((v) => v.id === c.variantePredeterminada)!.instrucciones;
  const { codigo, incognita } = vistaPrevia(programa).previa;
  return (
    // Se nombra con el título y se describe con la pregunta: leer el código y las etiquetas en cada salto cansaría.
    <a className="tarjeta" href={`#/caso/${c.id}`} aria-labelledby={`caso-${c.id}`} aria-describedby={`pregunta-${c.id}`}>
      <h3 id={`caso-${c.id}`}>{c.titulo}</h3>
      <p className="invitacion" id={`pregunta-${c.id}`}>{c.invitacion}</p>
      <div className="previa">
        {codigo.map((linea, i) => (
          <p key={i}>
            <code>{linea}</code>
            {incognita && i === codigo.length - 1 && <span className="secundario">{INCOGNITA}</span>}
          </p>
        ))}
      </div>
      <ul className="etiquetas">
        {c.conceptos.map((concepto) => (
          <li key={concepto}><Etiqueta>{concepto}</Etiqueta></li>
        ))}
      </ul>
      <p className="abrir">Abrir simulación <span aria-hidden="true">→</span></p>
    </a>
  );
}
