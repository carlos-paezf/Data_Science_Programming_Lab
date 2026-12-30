import { formatear, formatearDato, formatearDiccionario, metricas, type Estado, type Operacion, type Paso, type Tabla, type Vinculo } from '../domain';
import { enUnaLinea } from './descripcion';
import type { Forma } from './medidas';
import Icono from './iconos';
import { estrenaEnlace } from './enlaces';

/** El tipo y el contenido de lo que guarda un nombre. */
function descrito(estado: Estado, { valor }: Vinculo): { tipo: string; valor: string } {
  switch (valor.tipo) {
    case 'ref':
      return { tipo: 'list', valor: formatear(valor, 'repr') };
    case 'tuple':
      return { tipo: 'tuple', valor: formatear(estado.tuplas.find((t) => t.id === valor.tupla)!, 'repr') };
    case 'dict':
      return { tipo: 'dict', valor: formatearDiccionario(estado, estado.diccionarios.find((d) => d.id === valor.diccionario)!) };
    case 'ndarray':
    case 'Series':
      return { tipo: valor.tipo, valor: enUnaLinea([formatearDato(estado.datos.find((d) => d.id === valor.dato)!, 'str')]) };
    case 'DataFrame': {
      const tabla = estado.datos.find((d) => d.id === valor.dato) as Tabla;
      return { tipo: valor.tipo, valor: tabla.columnas.map((c) => `${c.nombre}: ${c.valores.join(', ')}`).join('; ') };
    }
    case 'int64':
      return { tipo: valor.tipo, valor: formatear(valor, 'str') };
    default:
      return { tipo: valor.tipo, valor: formatear(valor, 'repr') };
  }
}

/** Todos los nombres, con su ámbito en la clave: «datos, dentro de promedio()». */
function vinculos(estado: Estado) {
  const { marco } = estado;
  const dentro = marco ? `, dentro de ${marco.funcion}()` : '';
  return [
    ...estado.nombres.map((v) => ({ nombre: v.nombre, clave: v.nombre, ...descrito(estado, v) })),
    ...(marco?.nombres ?? []).map((v) => ({ nombre: v.nombre, clave: `${v.nombre}${dentro}`, ...descrito(estado, v) })),
    ...(marco?.devuelto
      ? [{ nombre: 'devuelto', clave: `devuelto${dentro}`, tipo: marco.devuelto.tipo, valor: formatear(marco.devuelto, 'repr') }]
      : []),
  ];
}

/** La tupla es un objeto: se dice de qué clave es, para ver que dos nombres llegan a la misma. */
const claveDeTupla = (estado: Estado, id: string) => estado.diccionarios.flatMap((d) => d.entradas).find((e) => e.tupla === id)?.clave;

function objetos(estado: Estado) {
  return [
    ...estado.listas.map((l) => ({ clave: `lista ${l.id}`, tipo: 'list', valor: formatear(l, 'repr') })),
    ...estado.tuplas.map((t) => {
      const clave = claveDeTupla(estado, t.id);
      return {
        clave: clave === undefined ? `tupla ${t.id}` : `tupla de la clave ${formatear({ tipo: 'str', valor: clave }, 'repr')}`,
        tipo: 'tuple',
        valor: formatear(t, 'repr'),
      };
    }),
  ];
}

/** Cómo se nombra un tipo en los casos con ciclo, función o diccionario: en español, salvo el nombre que el caso define. */
function nombrarTipo(tipo: string, definido: (palabra: string) => boolean): string {
  const objetos: Record<string, string> = { list: 'lista', tuple: 'tupla', dict: 'diccionario', function: 'función', module: 'módulo', ndarray: 'arreglo', DataFrame: 'tabla', Series: 'serie' };
  const simples: Record<string, string> = { int: 'entero', float: 'decimal', str: 'texto' };
  return objetos[tipo] ?? (definido(tipo) ? tipo : (simples[tipo] ?? tipo));
}

function Inspector({ estado, vocabulario }: { estado: Estado; vocabulario: string | null }) {
  // Las formas de DSP-1 no traen vocabulario: conservan los nombres de Python y su encabezado.
  const tipo = (t: string) => (vocabulario === null ? t : nombrarTipo(t, (p) => new RegExp(`(^|[^\\p{L}])${p}($|[^\\p{L}])`, 'u').test(vocabulario)));
  return (
    <section className="panel" aria-label="Inspector">
      <h2>Inspector</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Tipo</th>
            <th scope="col">Valor</th>
          </tr>
        </thead>
        <tbody>
          {vinculos(estado).map((v) => (
            <tr key={v.clave}>
              <th scope="row">{v.clave === v.nombre ? <code>{v.nombre}</code> : <><code>{v.nombre}</code>{v.clave.slice(v.nombre.length)}</>}</th>
              <td>{tipo(v.tipo)}</td>
              <td><code>{v.valor}</code></td>
            </tr>
          ))}
          {objetos(estado).map((o) => (
            <tr key={o.clave}>
              <th scope="row">{o.clave}</th>
              <td>{tipo(o.tipo)}</td>
              <td><code>{o.valor}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Salida: <code>{enUnaLinea(estado.salida) || 'ninguna'}</code></p>
      <p>Excepción: <code>{estado.excepcion ? `${estado.excepcion.clase}: ${estado.excepcion.mensaje}` : 'ninguna'}</code></p>
    </section>
  );
}

/** Filas del programa, que no son variables: sus claves viven aparte de las de cualquier nombre. */
const DEL_PROGRAMA = ['salida', 'excepción'];

/** Cada fila con su rótulo, por clave: una variable llamada `salida` no pisa la salida impresa. */
function resumen(estado: Estado): Map<string, { rotulo: string; valor: string }> {
  const filas = new Map<string, { rotulo: string; valor: string }>();
  for (const v of vinculos(estado)) {
    filas.set(`nombre ${v.clave}`, { rotulo: DEL_PROGRAMA.includes(v.clave) ? `variable ${v.clave}` : v.clave, valor: v.valor });
  }
  for (const o of objetos(estado)) filas.set(`objeto ${o.clave}`, { rotulo: o.clave, valor: o.valor });
  const [salida, excepcion] = DEL_PROGRAMA as [string, string];
  filas.set(`programa ${salida}`, { rotulo: salida, valor: enUnaLinea(estado.salida) || 'ninguna' });
  filas.set(`programa ${excepcion}`, { rotulo: excepcion, valor: estado.excepcion?.clase ?? 'ninguna' });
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
              <th scope="col">Qué</th>
              <th scope="col">Antes</th>
              <th scope="col">Después</th>
            </tr>
          </thead>
          <tbody>
            {/* Lo que deja de existir (un ámbito que se cierra) también se cuenta. */}
            {[...actual, ...[...previo].filter(([k]) => !actual.has(k)).map(([k, f]): [string, { rotulo: string; valor: string }] => [k, { rotulo: f.rotulo, valor: 'ya no existe' }])].map(([clave, { rotulo, valor }]) => {
              const distinto = conCambio && previo.get(clave)?.valor !== valor;
              return (
                <tr key={clave} className={distinto ? 'distinto' : undefined}>
                  <th scope="row">{rotulo}{distinto && <span className="rotulo rotulo-cambio">cambió</span>}</th>
                  <td><code>{previo.get(clave)?.valor ?? 'no existe'}</code></td>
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
  const linea = (o: Operacion) => `Línea ${o.sentencia.slice(1)}${o.vuelta === null ? '' : ` · vuelta ${o.vuelta}`}`;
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
                <>{linea(o)} · <code>{lineas.find((l) => l.id === o.sentencia)?.codigo}</code></>
              ) : (
                <>
                  {linea(o)}: {o.accion}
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

const SINGULAR = { nombres: 'nombre', listas: 'lista', tuplas: 'tupla', diccionarios: 'diccionario', impresiones: 'impresión' } as const;
type Metrica = keyof typeof SINGULAR;
/**
 * Lo que el diagrama hace aparecer con retardo (nombres y salida). Listas, tuplas y diccionarios se dibujan
 * desde el primer fotograma, así que su contador no espera.
 */
const CON_ENTRADA: readonly Metrica[] = ['nombres', 'impresiones'];

/** Los diccionarios y sus tuplas solo se cuentan en los programas que los crean. */
const contar = (estado: Estado) => ({ ...metricas(estado), tuplas: estado.tuplas.length, diccionarios: estado.diccionarios.length });

/** Cuándo aparece en el diagrama lo que se cuenta: el contador cambia en ese mismo momento. */
export interface Ritmo { animar: boolean; velocidad: 0.5 | 1 | 2; operacion: Operacion | null }

function Contadores({ estado, antes, forma, ritmo: { animar, velocidad, operacion } }: { estado: Estado; antes: Estado | null; forma: Forma; ritmo: Ritmo }) {
  const cuenta = contar(estado);
  const previa = antes && contar(antes);
  const claves: readonly Metrica[] =
    forma === 'diccionario'
      ? ['nombres', 'diccionarios', 'tuplas', 'impresiones']
      // Una forma sin listas no cuenta lo que nunca puede haber.
      : forma === 'escalares' || forma === 'datos' ? ['nombres', 'impresiones'] : ['nombres', 'listas', 'impresiones'];
  const clase = operacion?.detalle.clase;
  const clases = [
    'panel contadores',
    `v${velocidad * 10}`,
    animar && 'anima',
    clase === 'leer-indice' && 'lectura',
    antes !== null && estrenaEnlace(antes, estado) && 'enlaza',
  ];
  return (
    <section className={clases.filter(Boolean).join(' ')} aria-label="Contadores">
      <h2>Contadores</h2>
      <dl className="metricas">
        {claves.map((clave) => {
          // Lo que había antes se sigue viendo hasta que aparece lo nuevo. El texto accesible es el final.
          // Desde el segundo print la salida nueva no se hace esperar: su contador tampoco.
          const yaEstaba = clave === 'impresiones' && previa !== null && previa.impresiones > 0;
          const anterior = !yaEstaba && CON_ENTRADA.includes(clave) && previa && previa[clave] !== cuenta[clave] ? previa[clave] : null;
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
  /** Forma del programa: decide qué puede haber y, por tanto, qué se cuenta. */
  forma: Forma;
  /** Términos y definiciones del caso, en las formas con ciclo, función o diccionario; null en las demás. */
  vocabulario: string | null;
}

export default function Detalles({ estado, antes, pasos, lineas, pendiente, ritmo, forma, vocabulario }: Props) {
  return (
    <details className="detalles">
      <summary>Ver detalles: inspector, antes y después, historial y contadores</summary>
      <div className="paneles">
        {/* Primero: lo que hay debajo crece con cada paso y no los mueve. */}
        {!pendiente && <Contadores estado={estado} antes={antes} ritmo={ritmo} forma={forma} />}
        <Inspector estado={estado} vocabulario={vocabulario} />
        <AntesDespues antes={antes} despues={estado} conCambio={!pendiente} />
        <Historial pasos={pasos} pendiente={pendiente} lineas={lineas} />
      </div>
    </details>
  );
}
