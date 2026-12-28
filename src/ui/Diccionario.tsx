import { formatear, type Estado, type Operacion } from '../domain';
import type { Estructura } from './medidas';

interface Props {
  estado: Estado;
  operacion: Operacion | null;
  sitios: Estructura;
}

const Libre = () => (
  <li className="celda libre">
    <span className="pos" />
    <span className="valor" />
    <div className="marca-celda" />
  </li>
);

/** El diccionario: cada clave encabeza la tupla a la que lleva, con sus posiciones. */
export default function Diccionario({ estado, operacion, sitios }: Props) {
  const d = operacion?.detalle;
  const dic = estado.diccionarios[0];
  const consulta = d?.clase === 'leer-clave' ? d : null;
  const lectura = d?.clase === 'leer-posicion' ? d : null;
  const ausente = consulta && consulta.tupla === null ? consulta : null;

  return (
    <div className={dic ? 'caja-dic' : 'caja-dic ausente'}>
      {/* La flecha al diccionario entra arriba, lejos de las que llegan a sus tuplas. */}
      <span className="ancla" data-caja={dic?.id} />
      <p className="titulo-lista">diccionario</p>
      {Array.from({ length: sitios.entradas }, (_, n) => {
        const entrada = dic?.entradas[n];
        const tupla = entrada && estado.tuplas.find((t) => t.id === entrada.tupla);
        const elegida = entrada !== undefined && consulta?.clave === entrada.clave;
        const leida = tupla && lectura?.tupla === tupla.id ? lectura : null;
        return (
          <div key={n} className={elegida ? 'entrada lee' : 'entrada'}>
            <p className="clave">
              {entrada && (
                <>
                  clave <code>{formatear({ tipo: 'str', valor: entrada.clave }, 'repr')}</code>
                  {elegida && <span className="rotulo rotulo-lee">lee</span>}
                </>
              )}
            </p>
            <div className="fila-tupla">
              <ol className="celdas tupla" data-caja={tupla?.id}>
                {tupla
                  ? tupla.elementos.map((e, i) => (
                      <li key={i} className={leida?.posicion === i ? 'celda lee' : 'celda'} data-celda={i}>
                        <span className="pos">{i}</span>
                        <span className="valor">{formatear(e, 'repr')}</span>
                        <div className="marca-celda">{leida?.posicion === i && <span className="rotulo rotulo-lee">lee</span>}</div>
                      </li>
                    ))
                  : Array.from({ length: sitios.posiciones }, (_, i) => <Libre key={i} />)}
              </ol>
              {sitios.posicionAusente && (
                <ul className="sitio-ausente">
                  {leida && leida.posicion === null ? (
                    <li className="celda fantasma" data-celda="fantasma">
                      <span className="pos">{leida.indice}</span>
                      <span className="valor">no existe</span>
                      <div className="marca-celda" />
                    </li>
                  ) : (
                    <Libre />
                  )}
                </ul>
              )}
            </div>
          </div>
        );
      })}
      {sitios.claveAusente && (
        <div className={ausente ? 'entrada sin-clave' : 'entrada libre'}>
          <p className="clave">
            {ausente && (
              <>
                clave <code>{formatear({ tipo: 'str', valor: ausente.clave }, 'repr')}</code>
              </>
            )}
          </p>
          <ul className="fila-tupla">
            <li className={ausente ? 'celda fantasma ancha' : 'celda libre ancha'}>
              <span className="valor">{ausente ? 'no existe' : ''}</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
