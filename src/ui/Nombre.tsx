import { formatear, type Vinculo } from '../domain';

interface Props {
  vinculo: Vinculo;
  lee: boolean;
  /** «nuevo»; «recibe» si el ciclo vuelve a darle un valor; null si el paso no lo tocó. */
  marca: 'nuevo' | 'recibe' | null;
  /** El vínculo que ya existía antes de este paso, si el paso lo reasigna: no desaparece mientras llega el nuevo. */
  antes?: Vinculo | undefined;
  /** El paso: cada reasignación repite su relevo. */
  paso?: string;
}

/** Un nombre en memoria. Lo que apunta a un objeto no lleva valor: lo dice su flecha. */
export default function Nombre({ vinculo: { nombre, valor }, lee, marca, antes, paso }: Props) {
  const objeto = valor.tipo === 'ref' || valor.tipo === 'dict' || valor.tipo === 'tuple';
  // El valor y el tipo anteriores se dibujan por CSS encima de los nuevos, como en las celdas.
  const escalar = antes && antes.valor.tipo !== 'ref' && antes.valor.tipo !== 'dict' && antes.valor.tipo !== 'tuple' ? antes.valor : null;
  return (
    <li
      className={['nombre', lee && 'lee', marca && 'nuevo', antes && 'previo', valor.tipo === 'function' && 'de-funcion'].filter(Boolean).join(' ')}
      data-origen={nombre}
      data-nombre={nombre}
    >
      <code className="identificador">{nombre}</code>
      {!objeto && (
        <span key={escalar ? paso : ''} className="escalar">
          <code data-antes={escalar ? formatear(escalar, 'repr') : undefined}><span>{formatear(valor, 'repr')}</span></code>
          {valor.tipo !== 'function' && (
            <span className="tipo" data-antes={escalar && escalar.tipo !== valor.tipo ? escalar.tipo : undefined}><span>{valor.tipo}</span></span>
          )}
        </span>
      )}
      {lee && <span className="rotulo rotulo-lee">lee</span>}
      {marca && <span className="rotulo rotulo-cambio">{marca}</span>}
    </li>
  );
}
