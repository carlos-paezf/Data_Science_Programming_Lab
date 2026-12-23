import { useEffect, useLayoutEffect, useRef, useState, useId } from 'react';
import { formatear, metricas, type Escalar, type Estado, type Lista, type Operacion } from '../domain';
import Icono from './iconos';
import { cuentaPrevia } from './ritmo';
import { describirEstado } from './descripcion';

interface Props {
  /** Decide el espacio reservado: es igual en todas las variantes del capítulo. */
  capitulo: string;
  estado: Estado;
  /** Instantánea del paso anterior: las métricas la muestran hasta que llega lo nuevo. */
  previo?: Estado | null;
  /** Operación ya ejecutada que se puede anotar; null al inicio y durante una predicción bloqueada. */
  operacion: Operacion | null;
  datosPrevistos: readonly { nombre: string; texto: string }[] | null;
  evidencia: string | null;
  /** Fuera de su paso, el texto se oculta pero conserva su sitio. */
  verPrevistos: boolean;
  verEvidencia: boolean;
  verMetricas: boolean;
  /** Los índices negativos solo se rotulan desde que se ejecuta un acceso por índice. */
  negativos: boolean;
  /** Secuencia en tres fases: solo al avanzar un paso. El estilo base ya es el estado final. */
  animar: boolean;
  velocidad: 0.5 | 1 | 2;
  /** Tapado por la comparación: no se dibuja, para que no conviva con el diagrama del diálogo. */
  cubierto?: boolean;
  huecosEvidencia?: readonly string[];
}

const SINGULAR = { nombres: 'nombre', listas: 'lista', impresiones: 'impresión' } as const;

interface Flecha { nombre: string; d: string }

/**
 * Desde el borde de los paneles hasta su primera fila: título, encabezado de tabla y una fila, medidos
 * con la fuente en uso. Se parte del título, que no cambia con el paso ni parte en dos líneas.
 */
function altoAsomado(caso: HTMLElement | null) {
  const paneles = caso?.querySelector<HTMLElement>('.exploracion');
  const titulo = paneles?.querySelector<HTMLElement>('.panel h2');
  if (!paneles || !titulo) return 0;
  const hasta = titulo.getBoundingClientRect();
  const linea = hasta.height;
  // Cada fila: su línea, el relleno de la celda y el borde.
  const fila = linea + 6 * (parseFloat(getComputedStyle(paneles).getPropertyValue('--base')) / 16 || 1) + 1;
  return hasta.bottom - paneles.getBoundingClientRect().top + 2 * fila + linea / 4;
}

/** Alto de la primera fila de la rejilla del caso cuando cabe en la ventana. */
function altoDeVentana(principal: HTMLElement) {
  const caja = getComputedStyle(principal);
  const barra = principal.parentElement?.querySelector<HTMLElement>('.controles')?.offsetHeight ?? 0;
  // Segunda fila: en evaluación, el código; si no, lo reservado para la explicación.
  let debajo = 0;
  if (principal.classList.contains('con-prediccion')) {
    const codigo = principal.querySelector<HTMLElement>('.codigo');
    const lineas = codigo?.querySelector('ol');
    if (codigo && lineas) {
      debajo = lineas.getBoundingClientRect().bottom - codigo.getBoundingClientRect().top + parseFloat(getComputedStyle(codigo).paddingBottom);
      // La anotación cambia de línea y de largo con el paso: se cambia la que haya por dos renglones fijos.
      const anotacion = codigo.querySelector<HTMLElement>('.anotacion');
      if (anotacion?.offsetHeight) {
        debajo -= anotacion.getBoundingClientRect().height + parseFloat(getComputedStyle(anotacion).marginTop);
      }
      debajo += 2.8 * parseFloat(getComputedStyle(codigo.querySelector('h2')!).fontSize);
    }
  } else {
    const explicacion = principal.querySelector<HTMLElement>('.explicacion');
    if (explicacion) debajo = parseFloat(getComputedStyle(explicacion).minHeight) || 0;
  }
  // Exploración deja sitio sobre la barra para el título y la primera fila de cada panel.
  const asoma = altoAsomado(principal.parentElement);
  return window.innerHeight - (principal.getBoundingClientRect().top + window.scrollY) - barra - debajo - asoma
    - parseFloat(caja.paddingTop) - parseFloat(caja.paddingBottom) - (parseFloat(caja.rowGap) || 0);
}

export default function Escenario({ capitulo, estado, operacion, datosPrevistos, evidencia, verPrevistos, verEvidencia, verMetricas, negativos, animar, velocidad, previo = null, cubierto = false, huecosEvidencia = [] }: Props) {
  const detalle = operacion?.detalle ?? null;
  const escena = useRef<HTMLElement>(null);
  const memoria = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const [flechas, setFlechas] = useState<readonly Flecha[]>([]);
  const marcador = useId();

  const medir = () => {
    const base = lienzo.current;
    if (!base) return;
    const marco = base.getBoundingClientRect();
    // Cada flecha depende solo de su nombre y su lista: otro nombre no la mueve.
    const acotar = (v: number, desde: number, largo: number) => Math.min(desde + largo * 0.75, Math.max(desde + largo * 0.25, v));
    const nuevas: Flecha[] = [];
    for (const v of estado.nombres) {
      if (v.valor.tipo !== 'ref') continue;
      const origen = base.querySelector(`[data-origen="${v.nombre}"]`)?.getBoundingClientRect();
      const destino = base.querySelector(`[data-caja="${v.valor.lista}"]`)?.getBoundingClientRect();
      if (!origen || !destino) continue;
      let d: string;
      if (destino.left >= origen.right + 8) {
        const x1 = origen.right - marco.left;
        const y1 = origen.top + origen.height / 2 - marco.top;
        const x2 = destino.left - marco.left - 2;
        const y2 = acotar(origen.top + origen.height / 2, destino.top, destino.height) - marco.top;
        const m = (x2 - x1) / 2;
        d = `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`;
      } else {
        // Apilado: se rodea y se entra por el borde izquierdo, para no señalar la columna de ninguna celda
        // ni pasar junto a otro nombre. Desde arriba entra más alto que desde abajo (dos nombres, una lista).
        const sube = destino.bottom <= origen.top;
        const x1 = origen.left - marco.left;
        const y1 = origen.top + origen.height / 2 - marco.top;
        const x2 = destino.left - marco.left - 2;
        const y2 = destino.top + destino.height * (sube ? 0.65 : 0.35) - marco.top;
        // Carril estrecho: a texto grande la caja queda casi pegada al borde.
        // Sin salir del relleno del panel, también a 320 px.
        const x = Math.max(-8, Math.min(x1, x2) - 14);
        const c = Math.min(7, Math.max(2, Math.min(x1, x2) - x));
        const r = sube ? -c : c;
        d = `M${x1} ${y1}H${x + c}Q${x} ${y1} ${x} ${y1 + r}V${y2 - r}Q${x} ${y2} ${x + c} ${y2}H${x2}`;
      }
      nuevas.push({ nombre: v.nombre, d: d.replace(/-?\d+\.\d+/g, (n) => Number(n).toFixed(1)) });
    }
    setFlechas((previas) =>
      previas.length === nuevas.length && previas.every((f, i) => f.d === nuevas[i]?.d && f.nombre === nuevas[i]?.nombre)
        ? previas
        : nuevas,
    );
  };

  // Escala del diagrama. Solo mide este escenario: su ancho y el alto que le sobra a la memoria,
  // con un espacio reservado por capítulo que no depende del paso. Dos instancias conviven.
  const ajustar = () => {
    const base = lienzo.current;
    const hueco = memoria.current;
    const marco = escena.current;
    const nombres = base?.querySelector<HTMLElement>('.nombres');
    if (!base || !hueco || !marco || !nombres) return;
    base.style.setProperty('--z', '1');
    base.classList.remove('apilado');
    const listas = base.querySelector<HTMLElement>('.listas');
    const ancho = base.clientWidth;
    const necesario = nombres.offsetWidth + (listas ? listas.offsetWidth + parseFloat(getComputedStyle(base).columnGap) : 0);
    if (necesario > ancho) {
      base.classList.add('apilado');
      return;
    }
    if (marco.clientWidth < 560) return;
    const caja = getComputedStyle(marco);
    const titulo = hueco.querySelector<HTMLElement>('h2')?.offsetHeight ?? 0;
    const principal = marco.parentElement;
    const enRejilla = principal?.classList.contains('principal-caso') && getComputedStyle(principal).display === 'grid';
    // En rejilla el alto sale de la ventana y de lo que no cambia con el paso, nunca de lo que mida
    // ahora la fila: la escala es la misma se entre por donde se entre.
    let alto = (enRejilla ? altoDeVentana(principal!) : marco.clientHeight) - parseFloat(caja.paddingTop) - parseFloat(caja.paddingBottom) - titulo;
    for (const hijo of marco.children) {
      // Lo que va fuera del flujo (texto para lectores, datos junto al título) no quita alto.
      if (!(hijo instanceof HTMLElement) || hijo === hueco || getComputedStyle(hijo).position === 'absolute') continue;
      let ocupa = hijo.offsetHeight;
      if (hijo.classList.contains('pie')) {
        // A las comprobaciones se les descuenta desde el principio su sitio.
        const estilo = getComputedStyle(hijo);
        const previsto = parseFloat(estilo.getPropertyValue('--pie')) * Math.max(12, parseFloat(estilo.fontSize) * 0.8);
        ocupa = enRejilla ? previsto : Math.max(ocupa, previsto);
      }
      alto -= ocupa + (parseFloat(caja.rowGap) || 0);
    }
    // En Exploración, si no cabe, el diagrama puede bajar un poco del tamaño que tiene a 1280×720
    // (celdas de 50 px, con los valores aún mayores que el código), no más.
    const letra = getComputedStyle(base);
    const base1280 = parseFloat(letra.fontSize) / (parseFloat(letra.getPropertyValue('--k')) || 1);
    const minimo = principal?.parentElement?.querySelector('.exploracion') ? Math.min(1, (0.92 * 16) / base1280) : 1;
    const z = (Math.floor(Math.max(minimo, Math.min(1.8, (ancho - 4) / necesario, alto / base.offsetHeight)) * 100) / 100).toFixed(2);
    base.style.setProperty('--z', z);
  };
  const redibujar = () => {
    ajustar();
    medir();
  };

  useLayoutEffect(redibujar);
  const medirActual = useRef(redibujar);
  medirActual.current = redibujar;
  useEffect(() => {
    const alCambiar = () => medirActual.current();
    // Cambiar solo el alto de la ventana no redimensiona el lienzo, pero sí su escala.
    window.addEventListener('resize', alCambiar);
    // Una fuente que llega tarde cambia el alto de la cabecera sin redimensionar el lienzo.
    document.fonts?.addEventListener('loadingdone', alCambiar);
    let cuadro = 0;
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(alCambiar);
    });
    if (escena.current) observador?.observe(escena.current);
    // La escala de rejilla depende del alto de lo que rodea a la escena: si cambia, se recalcula.
    escena.current?.closest('.caso')?.querySelectorAll(':scope > .cabecera, :scope > .herramientas, :scope > .controles').forEach((e) => observador?.observe(e));
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('resize', alCambiar);
      document.fonts?.removeEventListener('loadingdone', alCambiar);
      observador?.disconnect();
    };
  }, []);

  const leidos = new Set(operacion?.lecturas ?? []);
  const nuevo =
    operacion?.desenlace === 'completada'
      ? detalle?.clase === 'asignar-escalar' || detalle?.clase === 'crear-lista'
        ? detalle.nombre
        : detalle?.clase === 'compartir' || detalle?.clase === 'copiar'
          ? detalle.destino
          : operacion.destino
      : null;
  const cuenta = metricas(estado);
  // Lo que había antes de este paso: se sigue viendo hasta que aparece lo nuevo.
  const anterior = cuentaPrevia(previo && metricas(previo), cuenta);

  return (
    <section className={`escenario v${velocidad * 10}${animar ? ' anima' : ''}${detalle?.clase === 'leer-indice' ? ' lectura' : ''}${detalle?.clase === 'compartir' || detalle?.clase === 'copiar' || detalle?.clase === 'crear-lista' ? ' enlaza' : ''}${cubierto ? ' cubierto' : ''}`} aria-label="Diagrama" ref={escena}>
      <p className="sr-only">{describirEstado(estado, negativos)}</p>

      {datosPrevistos && (
        <div className={verPrevistos ? 'previstos' : 'previstos reservado'}>
          <h2>Datos de entrada</h2>
          <ul>
            {datosPrevistos.map((dato) => (
              <li key={dato.nombre}>
                <code>{dato.nombre}</code> <code>{dato.texto}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      {evidencia && (
        // El hueco es el de la frase más larga del capítulo; antes de su paso, no queda texto que aún no se cumple.
        <div className="frase-reservada">
          {verEvidencia && <p className="evidencia">{evidencia}</p>}
          {huecosEvidencia.map((t) => (
            <p key={t} className="evidencia medida" data-hueco={t} aria-hidden="true" />
          ))}
        </div>
      )}

      <div className="memoria" ref={memoria}>
        <h2>En memoria</h2>
        <div className={`lienzo cap-${capitulo}`} ref={lienzo} aria-hidden="true">
          {estado.nombres.length === 0 && <p className="sin-datos">Todavía no hay variables.</p>}
          <ul className="nombres">
            {estado.nombres.map(({ nombre, valor }) => (
              <li
                key={nombre}
                className={['nombre', leidos.has(nombre) && 'lee', nuevo === nombre && 'nuevo'].filter(Boolean).join(' ')}
                data-origen={nombre}
                data-nombre={nombre}
              >
                <code className="identificador">{nombre}</code>
                {valor.tipo !== 'ref' && (
                  <span className="escalar">
                    <code>{formatear(valor, 'repr')}</code>
                    <span className="tipo">{valor.tipo}</span>
                  </span>
                )}
                {leidos.has(nombre) && <span className="rotulo rotulo-lee">lee</span>}
                {nuevo === nombre && <span className="rotulo rotulo-cambio">nuevo</span>}
              </li>
            ))}
          </ul>
          {capitulo !== 'tipos' && (
            <ul className="listas">
              {estado.listas.map((lista) => (
                <Contenedor key={lista.id} lista={lista} operacion={operacion} negativos={negativos} />
              ))}
            </ul>
          )}
          <svg className="flechas">
            <defs>
              <marker id={marcador} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M0 0L10 5L0 10z" />
              </marker>
            </defs>
            {!cubierto && flechas.map((f) => (
              <path
                key={f.nombre}
                className={nuevo === f.nombre ? 'trazo nuevo' : 'trazo'}
                data-flecha={f.nombre}
                d={f.d}
                pathLength={1}
                markerEnd={`url(#${marcador})`}
              />
            ))}
            {/* El recorrido de una escritura va encima: la flecha que ya existía no se borra ni se redibuja. */}
            {detalle?.clase === 'escribir-indice' &&
              flechas
                .filter((f) => leidos.has(f.nombre))
                .map((f) => <path key={f.nombre} className="realce" d={f.d} pathLength={1} />)}
          </svg>
        </div>
      </div>

      <div className={`pie pie-${capitulo}`}>
      <div className="resultados">
        <section className={detalle?.clase === 'imprimir' ? 'salida cambio' : 'salida'} aria-label="Salida">
          <h2>Salida</h2>
          {estado.salida.length === 0 ? (
            <p className="sin-datos">{estado.excepcion ? 'Sin salida' : 'Sin salida todavía'}</p>
          ) : (
            <pre>{estado.salida.join('\n')}</pre>
          )}
        </section>
        {verMetricas && (
          <dl className="metricas">
            {(['nombres', 'listas', 'impresiones'] as const).map((clave) => {
              const antes = anterior[clave];
              return (
                <div key={`${clave}-${operacion?.ordinal ?? 0}`} data-metrica={clave}>
                  <dt data-plural={clave} data-antes={antes === null ? undefined : antes === 1 ? SINGULAR[clave] : clave}>{cuenta[clave] === 1 ? SINGULAR[clave] : clave}</dt>
                  <dd data-antes={antes ?? undefined}>{cuenta[clave]}</dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>

      <div className="notas">
      {operacion && <Transformacion key={operacion.ordinal} operacion={operacion} hayI={estado.nombres.some((v) => v.nombre === 'i')} />}

      {estado.excepcion && (
        <div className="excepcion">
          <Icono nombre="error" />
          <div>
            <strong>Excepción del programa de ejemplo</strong>
            <p>
              <code>
                {estado.excepcion.clase}: {estado.excepcion.mensaje}
              </code>{' '}
              en {estado.excepcion.sentencia}
            </p>
          </div>
        </div>
      )}

      </div>
      </div>
    </section>
  );
}

function Contenedor({ lista, operacion, negativos }: { lista: Lista; operacion: Operacion | null; negativos: boolean }) {
  const d = operacion?.detalle;
  const acceso = d && (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.lista === lista.id ? d : null;
  const n = lista.elementos.length;
  const fantasma = acceso && acceso.posicion === null ? (acceso.indice < 0 && n > 0 ? 'antes' : 'despues') : null;
  const escritura = acceso?.clase === 'escribir-indice' ? acceso : null;
  const celdaFantasma = acceso && (
    <li className={`celda fantasma ${fantasma}`} data-celda="fantasma">
      <span className="pos">{acceso.indice}</span>
      <span className="valor">no existe</span>
      <span className="pos" />
      <div className="marca-celda" />
    </li>
  );
  return (
    <li className="lista" data-lista={lista.id}>
      <p className="titulo-lista">
        lista {lista.id}
        {d?.clase === 'copiar' && d.a === lista.id && <span className="rotulo rotulo-cambio">copia de {d.de}</span>}
        {d?.clase === 'compartir' && d.lista === lista.id && <span className="rotulo rotulo-lee">mismo objeto</span>}
      </p>
      <ol className="celdas" data-caja={lista.id}>
        {fantasma === 'antes' && celdaFantasma}
        {n === 0 && <li className="hueco">lista sin elementos</li>}
        {lista.elementos.map((elemento: Escalar, i) => {
          const objetivo = acceso?.posicion === i;
          const clase = objetivo ? (escritura ? 'celda cambio' : 'celda lee') : 'celda';
          return (
            <li key={i} className={clase} data-celda={i}>
              <span className="pos">{i}</span>
              {/* El valor anterior se dibuja por CSS encima hasta que llega el nuevo. */}
              <span className="valor" data-antes={objetivo && escritura?.antes ? formatear(escritura.antes, 'repr') : undefined}>
                {formatear(elemento, 'repr')}
              </span>
              <span className="pos">{negativos ? i - n : null}</span>
              {/* Fila propia y siempre reservada: el rótulo nunca cae sobre lo que hay debajo. */}
              <div className="marca-celda">
                {objetivo && !escritura && <span className="rotulo rotulo-lee">lee</span>}
                {objetivo && escritura?.antes && (
                  <span className="rotulo rotulo-cambio">
                    cambió {formatear(escritura.antes, 'repr')} → {formatear(escritura.despues, 'repr')}
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {fantasma === 'despues' && celdaFantasma}
      </ol>
    </li>
  );
}

/** Dibuja la transformación de la operación ejecutada, solo con los datos de `detalle`. */
function Transformacion({ operacion, hayI }: { operacion: Operacion; hayI: boolean }) {
  const d = operacion.detalle;
  if (d.clase === 'repetir-texto') {
    return (
      <div className="transformacion">
        <p>
          <code>'{d.texto}' * {d.veces}</code> repite el texto
        </p>
        <div className="fila">
          {Array.from({ length: d.veces }, (_, i) => (
            <code className="bloque" key={i} data-bloque={i}>'{d.texto}'</code>
          ))}
          <span aria-hidden="true">→</span>
          <code className="bloque resultado">'{d.resultado}'</code>
          <span className="tipo">str</span>
        </div>
      </div>
    );
  }
  if (d.clase === 'convertir-multiplicar') {
    return (
      <div className="transformacion">
        <p>{d.entero === null ? 'La conversión falla y no hay producto' : 'Primero convierte, después multiplica'}</p>
        <div className="fila">
          <code className="bloque">
            {d.invalido ? (
              <>
                '{d.texto.slice(0, d.invalido.desde)}
                <mark>{d.texto.slice(d.invalido.desde, d.invalido.hasta)}</mark>
                {d.texto.slice(d.invalido.hasta)}'
              </>
            ) : (
              `'${d.texto}'`
            )}
          </code>
          <span>int()</span>
          {d.entero === null ? (
            <span className="rechazo">
              <Icono nombre="invalido" /> no es un entero
            </span>
          ) : (
            <>
              <code className="bloque">{d.entero}</code>
              <code>× {d.factor} =</code>
              <code className="bloque resultado">{d.resultado}</code>
              <span className="tipo">int</span>
            </>
          )}
        </div>
      </div>
    );
  }
  if (d.clase === 'leer-indice' || d.clase === 'escribir-indice') {
    const { indice: i, longitud: n, posicion } = d;
    // Solo se nombra `i` cuando el programa tiene esa variable.
    const nombre = hayI ? 'i' : 'índice';
    return (
      <div className={posicion === null ? 'limite rechazado' : 'limite'}>
        <p>
          <Icono nombre={posicion === null ? 'invalido' : 'valido'} />
          Comprobación {!hayI && 'del índice '}<code>-n &lt;= {nombre} &lt; n</code>: <code>{-n} &lt;= {i} &lt; {n}</code>{' '}
          <strong>{posicion === null ? 'no se cumple' : 'se cumple'}</strong>
        </p>
        {posicion !== null && i < 0 && (
          <p>
            Posición <code>n + {nombre} = {n} + ({i}) = {posicion}</code>
          </p>
        )}
      </div>
    );
  }
  return null;
}
