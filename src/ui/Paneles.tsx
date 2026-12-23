import type { ReactNode } from 'react';
import { formatear, type Estado, type Narracion, type Paso } from '../domain';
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

export function Historial({ pasos, conCambio = true }: { pasos: readonly Paso[]; conCambio?: boolean }) {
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
                conCambio && o.cambio && <span className="secundario"> {o.cambio}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Lo que antes estaba repartido entre la franja, «Ampliar» y «Glosario». */
export function GuiaRepaso({ capitulo, narracion, conRegla, children }: {
  capitulo: Capitulo;
  narracion: Narracion | null;
  conRegla: boolean;
  children?: ReactNode;
}) {
  const a = capitulo.ampliacion;
  return (
    <>
      <div className="panel">
        <h2>Guía de repaso</h2>
        <p>{capitulo.objetivo}</p>
        {narracion && (
          <dl className="narracion">
            <div><dt>Qué ocurrió</dt><dd>{narracion.ocurrio}</dd></div>
            <div><dt>Por qué</dt><dd>{narracion.porque}</dd></div>
            <div><dt>Qué cambió</dt><dd>{narracion.cambio}</dd></div>
            <div><dt>Qué sigue</dt><dd>{narracion.siguiente}</dd></div>
          </dl>
        )}
        {conRegla ? (
          <dl>
            <dt>Regla</dt>
            <dd>{a.regla}</dd>
            <dt>Error frecuente</dt>
            <dd>{a.errorFrecuente}</dd>
            <dt>Ejemplo</dt>
            <dd><pre>{a.ejemplo}</pre></dd>
          </dl>
        ) : (
          <p className="secundario">La regla, el ejemplo y el glosario aparecen después de la predicción.</p>
        )}
      </div>
      {conRegla && <Glosario />}
      {children}
    </>
  );
}

export function Opciones({ velocidad, onVelocidad, pausar, onPausar, onPantalla, fallo }: {
  velocidad: 0.5 | 1 | 2;
  onVelocidad(v: 0.5 | 1 | 2): void;
  /** null en evaluación, donde no hay pausa que configurar. */
  pausar: boolean | null;
  onPausar(v: boolean): void;
  onPantalla(): void;
  fallo: string | null;
}) {
  return (
    <div className="panel opciones-panel">
      <h2>Opciones</h2>
      <label>
        <span>Velocidad</span>
        <select value={velocidad} onChange={(e) => onVelocidad(Number(e.target.value) as 0.5 | 1 | 2)}>
          <option value={0.5}>0,5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
        </select>
      </label>
      {pausar !== null && (
        <label>
          <input type="checkbox" checked={pausar} onChange={(e) => onPausar(e.target.checked)} />
          <span>Pausar en la predicción</span>
        </label>
      )}
      <button type="button" onClick={onPantalla}>Pantalla completa</button>
      <p role="status">{fallo}</p>
      <h3>Atajos de teclado</h3>
      <ul>
        <li>Espacio: reproducir o pausar</li>
        <li>Flecha derecha: ejecutar la línea siguiente</li>
        <li>Flecha izquierda: retroceder</li>
        <li>R: reiniciar</li>
        <li>F: pantalla completa</li>
        <li>Esc: cerrar</li>
      </ul>
      <h3>Acerca del simulador</h3>
      <p>{ACERCA}</p>
    </div>
  );
}

export const ACERCA =
  'Reproduce paso a paso programas preparados para la clase. No ejecuta Python. Las pruebas del proyecto contrastan los programas con CPython.';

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
    </div>
  );
}

function Glosario() {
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
