import { formatear, type Escalar } from '../domain';

/** Lo que entrega return, dentro del ámbito local hasta que la llamada lo recibe. */
export default function Devuelto({ valor, reciente }: { valor: Escalar | null; reciente: boolean }) {
  return (
    <div className={valor ? (reciente ? 'devuelto cambio' : 'devuelto') : 'devuelto ausente'}>
      {valor && (
        <>
          <span className="rotulo rotulo-cambio">Devuelto</span>
          <code>{formatear(valor, 'repr')}</code>
          <span className="tipo">{valor.tipo}</span>
        </>
      )}
    </div>
  );
}
