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

/** Lo que se escribe dentro de la etiqueta. Lo demás es un objeto: lo dice su flecha o el dibujo al que rotula. */
const DENTRO: readonly Vinculo['valor']['tipo'][] = ['int', 'str', 'float', 'NoneType', 'function', 'module'];

/** Un nombre en memoria. */
export default function Nombre({ vinculo: { nombre, valor }, lee, marca, antes, paso }: Props) {
  const objeto = !DENTRO.includes(valor.tipo);
  // El valor y el tipo anteriores se dibujan por CSS encima de los nuevos, como en las celdas.
  const escalar = antes && DENTRO.includes(antes.valor.tipo) ? antes.valor : null;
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
          {valor.tipo !== 'function' && valor.tipo !== 'module' && (
            <span className="tipo" data-antes={escalar && escalar.tipo !== valor.tipo ? escalar.tipo : undefined}><span>{valor.tipo}</span></span>
          )}
        </span>
      )}
      {lee && <span className="rotulo rotulo-lee">lee</span>}
      {marca && <span className="rotulo rotulo-cambio">{marca}</span>}
    </li>
  );
}
