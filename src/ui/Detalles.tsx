import { formatear, metricas, type Estado, type Operacion, type Paso } from '../domain';
import Icono from './iconos';

function vinculos(estado: Estado) {
  return estado.nombres.map(({ nombre, valor }) => ({
    nombre,
    tipo: valor.tipo === 'ref' ? 'list' : valor.tipo,
    valor: formatear(valor, 'repr'),
  }));
}

function Inspector({ estado }: { estado: Estado }) {
  return (
    <section className="panel" aria-label="Inspector">
      <h2>Inspector</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Tipo</th>
            <th scope="col">Valor o referencia</th>
          </tr>
        </thead>
        <tbody>
          {vinculos(estado).map((v) => (
            <tr key={v.nombre}>
              <th scope="row"><code>{v.nombre}</code></th>
              <td>{v.tipo}</td>
              <td><code>{v.valor}</code></td>
            </tr>
          ))}
          {estado.listas.map((l) => (
            <tr key={l.id}>
              <th scope="row">lista {l.id}</th>
              <td>list</td>
              <td><code>{formatear(l, 'repr')}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Salida: <code>{estado.salida.join(' / ') || 'ninguna'}</code></p>
      <p>Excepción: <code>{estado.excepcion ? `${estado.excepcion.clase}: ${estado.excepcion.mensaje}` : 'ninguna'}</code></p>
    </section>
  );
}

function resumen(estado: Estado): Map<string, string> {
  const filas = new Map<string, string>();
  for (const v of vinculos(estado)) filas.set(v.nombre, v.valor);
  for (const l of estado.listas) filas.set(`lista ${l.id}`, formatear(l, 'repr'));
  filas.set('salida', estado.salida.join(' / ') || 'ninguna');
  filas.set('excepción', estado.excepcion?.clase ?? 'ninguna');
  return filas;
}

function AntesDespues({ antes, despues, conCambio }: { antes: Estado | null; despues: Estado; conCambio: boolean }) {
  const previo = antes ? resumen(antes) : null;
  const actual = resumen(despues);
  return (
    <section className="panel" aria-label="Antes y después">
      <h2>Antes y después</h2>
      {!previo ? (
        <p className="secundario">Ejecuta una operación para comparar.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Elemento</th>
              <th scope="col">Antes</th>
              <th scope="col">Después</th>
            </tr>
          </thead>
          <tbody>
            {[...actual].map(([clave, valor]) => {
              const distinto = conCambio && previo.get(clave) !== valor;
              return (
                <tr key={clave} className={distinto ? 'distinto' : undefined}>
                  <th scope="row">{clave}{distinto && <span className="rotulo rotulo-cambio">cambió</span>}</th>
                  <td><code>{previo.get(clave) ?? 'no existe'}</code></td>
                  <td><code>{valor}</code></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Con la predicción pendiente solo se listan las sentencias: ni la acción ni el cambio. */
function Historial({ pasos, pendiente, lineas }: { pasos: readonly Paso[]; pendiente: boolean; lineas: readonly { id: string; codigo: string }[] }) {
  return (
    <section className="panel" aria-label="Historial">
      <h2>Historial</h2>
      {pasos.length === 0 ? (
        <p className="secundario">Aún no hay operaciones.</p>
      ) : (
        <ol>
          {pasos.map(({ operacion: o }) => (
            <li key={o.ordinal} className={o.desenlace === 'excepcion' ? 'fallida' : undefined}>
              {pendiente ? (
                <>Línea {o.sentencia.slice(1)} · <code>{lineas.find((l) => l.id === o.sentencia)?.codigo}</code></>
              ) : (
                <>
                  Línea {o.sentencia.slice(1)}: {o.accion}
                  {o.desenlace === 'excepcion' ? (
                    <span className="fallo">
                      <Icono nombre="error" /> No se completó
                    </span>
                  ) : (
                    o.cambio && <span className="secundario"> {o.cambio}</span>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const SINGULAR = { nombres: 'nombre', listas: 'lista', impresiones: 'impresión' } as const;

/** Cuándo aparece en el diagrama lo que se cuenta: el contador cambia en ese mismo momento. */
export interface Ritmo { animar: boolean; velocidad: 0.5 | 1 | 2; operacion: Operacion | null }

function Contadores({ estado, antes, ritmo: { animar, velocidad, operacion } }: { estado: Estado; antes: Estado | null; ritmo: Ritmo }) {
  const cuenta = metricas(estado);
  const previa = antes && metricas(antes);
  const clase = operacion?.detalle.clase;
  const clases = [
    'panel contadores',
    `v${velocidad * 10}`,
    animar && 'anima',
    clase === 'leer-indice' && 'lectura',
    (clase === 'compartir' || clase === 'copiar' || clase === 'crear-lista') && 'enlaza',
  ];
  return (
    <section className={clases.filter(Boolean).join(' ')} aria-label="Contadores">
      <h2>Contadores</h2>
      <dl className="metricas">
        {(['nombres', 'listas', 'impresiones'] as const).map((clave) => {
          // Lo que había antes se sigue viendo hasta que aparece lo nuevo. El texto accesible es el final.
          // Una lista nueva se dibuja desde el primer fotograma: su contador no espera.
          const anterior = clave !== 'listas' && previa && previa[clave] !== cuenta[clave] ? previa[clave] : null;
          return (
            <div key={`${clave}-${operacion?.ordinal ?? 0}`} data-metrica={clave}>
              <dt data-plural={clave} data-antes={anterior === null ? undefined : anterior === 1 ? SINGULAR[clave] : clave}>{cuenta[clave] === 1 ? SINGULAR[clave] : clave}</dt>
              <dd data-antes={anterior ?? undefined}>{cuenta[clave]}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

interface Props {
  estado: Estado;
  antes: Estado | null;
  pasos: readonly Paso[];
  lineas: readonly { id: string; codigo: string }[];
  /** Predicción sin resolver. */
  pendiente: boolean;
  ritmo: Ritmo;
}

export default function Detalles({ estado, antes, pasos, lineas, pendiente, ritmo }: Props) {
  return (
    <details className="detalles">
      <summary>Ver detalles: inspector, antes y después, historial y contadores</summary>
      <div className="paneles">
        {/* Primero: lo que hay debajo crece con cada paso y no los mueve. */}
        {!pendiente && <Contadores estado={estado} antes={antes} ritmo={ritmo} />}
        <Inspector estado={estado} />
        <AntesDespues antes={antes} despues={estado} conCambio={!pendiente} />
        <Historial pasos={pasos} pendiente={pendiente} lineas={lineas} />
      </div>
    </details>
  );
}
