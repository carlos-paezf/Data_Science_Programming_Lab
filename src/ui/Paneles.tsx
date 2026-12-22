import { formatear, type Estado, type Paso } from '../domain';
import { glosario, type Capitulo } from '../content';
import Icono from './iconos';

function vinculos(estado: Estado) {
  return estado.nombres.map(({ nombre, valor }) => ({
    nombre,
    tipo: valor.tipo === 'ref' ? 'list' : valor.tipo,
    valor: formatear(valor, 'repr'),
  }));
}

export function Inspector({ estado }: { estado: Estado }) {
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

export function AntesDespues({ antes, despues }: { antes: Estado | null; despues: Estado }) {
  const previo = antes ? resumen(antes) : null;
  const actual = resumen(despues);
  return (
    <section className="panel" aria-label="Antes y después">
      <h2>Antes y después</h2>
      {!previo ? (
        <p className="sin-datos">Ejecuta una operación para comparar.</p>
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
              const igual = previo.get(clave) === valor;
              return (
                <tr key={clave} className={igual ? undefined : 'distinto'}>
                  <th scope="row">{clave}{!igual && <span className="rotulo rotulo-cambio">cambió</span>}</th>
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

export function Historial({ pasos }: { pasos: readonly Paso[] }) {
  return (
    <section className="panel" aria-label="Historial">
      <h2>Historial</h2>
      {pasos.length === 0 ? (
        <p className="sin-datos">Aún no hay operaciones.</p>
      ) : (
        <ol>
          {pasos.map(({ operacion: o }) => (
            <li key={o.ordinal} className={o.desenlace === 'excepcion' ? 'fallida' : undefined}>
              <code>{o.sentencia}</code> {o.accion}
              {o.desenlace === 'excepcion' ? (
                <span className="fallo">
                  <Icono nombre="error" /> No se completó
                </span>
              ) : (
                o.cambio && <span className="secundario"> {o.cambio}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function Ampliacion({ capitulo }: { capitulo: Capitulo }) {
  const a = capitulo.ampliacion;
  return (
    <div className="panel ampliacion">
      <h2>Ampliación</h2>
      <p>{capitulo.objetivo}</p>
      <dl>
        <dt>Regla</dt>
        <dd>{a.regla}</dd>
        <dt>Error frecuente</dt>
        <dd>{a.errorFrecuente}</dd>
        <dt>Ejemplo</dt>
        <dd><pre>{a.ejemplo}</pre></dd>
      </dl>
    </div>
  );
}

export function AyudaDocente({ capitulo, proposito }: { capitulo: Capitulo; proposito: string }) {
  return (
    <div className="panel">
      <h2>Ayuda docente</h2>
      <p>{proposito}</p>
      <ul>
        {capitulo.ayudaDocente.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="secundario">Teclado: Espacio reproduce o pausa, flechas izquierda y derecha recorren, R reinicia, F pantalla completa, Esc cierra.</p>
    </div>
  );
}

export function Glosario() {
  return (
    <div className="panel">
      <h2>Glosario</h2>
      <dl>
        {glosario.map((g) => (
          <div key={g.termino}>
            <dt>{g.termino} <span className="secundario" lang="en">({g.ingles})</span></dt>
            <dd>{g.definicion}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
