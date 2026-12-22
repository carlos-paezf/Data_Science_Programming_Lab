import { useEffect, useLayoutEffect, useRef, useState, useId } from 'react';
import { formatear, metricas, type Escalar, type Estado, type Lista, type Operacion } from '../domain';
import Icono from './iconos';
import { describirEstado } from './descripcion';

interface Props {
  /** Decide el espacio reservado: es igual en todas las variantes del capítulo. */
  capitulo: string;
  estado: Estado;
  /** Operación ya ejecutada que se puede anotar; null al inicio y durante una predicción bloqueada. */
  operacion: Operacion | null;
  datosPrevistos: readonly { nombre: string; texto: string }[] | null;
  evidencia: string | null;
  /** Fuera de su paso, el texto se oculta pero conserva su sitio. */
  verPrevistos: boolean;
  verEvidencia: boolean;
  verMetricas: boolean;
}

const SINGULAR = { nombres: 'nombre', listas: 'lista', impresiones: 'impresión' } as const;

interface Flecha { nombre: string; d: string }

export default function Escenario({ capitulo, estado, operacion, datosPrevistos, evidencia, verPrevistos, verEvidencia, verMetricas }: Props) {
  const detalle = operacion?.detalle ?? null;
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
        const x = Math.min(x1, x2) - 14;
        const r = sube ? -7 : 7;
        d = `M${x1} ${y1}H${x + 7}Q${x} ${y1} ${x} ${y1 + r}V${y2 - r}Q${x} ${y2} ${x + 7} ${y2}H${x2}`;
      }
      nuevas.push({ nombre: v.nombre, d: d.replace(/-?\d+\.\d+/g, (n) => Number(n).toFixed(1)) });
    }
    setFlechas((previas) =>
      previas.length === nuevas.length && previas.every((f, i) => f.d === nuevas[i]?.d && f.nombre === nuevas[i]?.nombre)
        ? previas
        : nuevas,
    );
  };

  // Escala y posición del diagrama. Solo dependen de la ventana, el modo y el espacio reservado
  // por capítulo, nunca del paso: así nada cambia de tamaño ni se desplaza al ejecutar.
  const ajustar = () => {
    const base = lienzo.current;
    const escena = base?.closest<HTMLElement>('.escenario');
    const nombres = base?.querySelector<HTMLElement>('.nombres');
    if (!base || !escena || !nombres) return;
    base.style.setProperty('--z', '1');
    base.style.marginTop = '0px';
    base.classList.remove('apilado');
    const listas = base.querySelector<HTMLElement>('.listas');
    const ancho = base.clientWidth;
    const necesario = nombres.offsetWidth + (listas ? listas.offsetWidth + parseFloat(getComputedStyle(base).columnGap) : 0);
    if (necesario > ancho) {
      base.classList.add('apilado');
      return;
    }
    if (window.innerWidth < 700) return;
    const px = (selector: string, propiedad: 'minHeight' | 'height') => {
      const e = document.querySelector<HTMLElement>(selector);
      return e ? parseFloat(getComputedStyle(e)[propiedad]) || 0 : 0;
    };
    const unidad = parseFloat(getComputedStyle(base).fontSize);
    const debajo = document.querySelector('.con-prediccion')
      ? unidad * 14
      : px('.explicacion', 'minHeight') + unidad * 1.6;
    const libre =
      window.innerHeight - (base.getBoundingClientRect().top + window.scrollY) -
      px('.pie', 'minHeight') - px('.controles', 'height') - debajo - unidad * 0.7;
    const alto = base.offsetHeight;
    const z = Math.max(1, Math.min(1.8, (ancho - 4) / necesario, libre / alto));
    base.style.setProperty('--z', z.toFixed(2));
    // En evaluación no sobra alto: sin margen de centrado.
    if (!document.querySelector('.con-prediccion')) base.style.marginTop = `${Math.max(0, Math.floor((libre - base.offsetHeight) / 2))}px`;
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
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(alCambiar);
    if (lienzo.current) observador?.observe(lienzo.current);
    return () => {
      window.removeEventListener('resize', alCambiar);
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

  return (
    <section className="escenario" aria-label="Diagrama">
      <p className="sr-only">{describirEstado(estado)}</p>

      {datosPrevistos && (
        <div className={verPrevistos ? 'previstos' : 'previstos reservado'}>
          <h2>Datos previstos</h2>
          <ul>
            {datosPrevistos.map((dato) => (
              <li key={dato.nombre}>
                <code>{dato.nombre}</code> <code>{dato.texto}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      {evidencia &&
        (verEvidencia ? (
          <p className="evidencia">{evidencia}</p>
        ) : (
          // Conserva el alto sin dejar en el texto una afirmación que aún no se cumple.
          <p className="evidencia reservado" data-hueco={evidencia} aria-hidden="true" />
        ))}

      <div className="memoria">
        <h2>En memoria</h2>
        <div className={`lienzo cap-${capitulo}`} ref={lienzo} aria-hidden="true">
          {estado.nombres.length === 0 && <p className="sin-datos">Vacía: todavía no existe ningún nombre.</p>}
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
                <Contenedor key={lista.id} lista={lista} operacion={operacion} />
              ))}
            </ul>
          )}
          <svg className="flechas">
            <defs>
              <marker id={marcador} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M0 0L10 5L0 10z" />
              </marker>
            </defs>
            {flechas.map((f) => (
              <path
                key={f.nombre}
                className={nuevo === f.nombre ? 'trazo nuevo' : 'trazo'}
                data-flecha={f.nombre}
                d={f.d}
                pathLength={1}
                markerEnd={`url(#${marcador})`}
              />
            ))}
          </svg>
        </div>
      </div>

      <div className={`pie pie-${capitulo}`}>
      <div className="notas">
      {operacion && <Transformacion operacion={operacion} />}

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
            {(['nombres', 'listas', 'impresiones'] as const).map((clave) => (
              <div key={clave} data-metrica={clave}>
                <dt>{cuenta[clave] === 1 ? SINGULAR[clave] : clave}</dt>
                <dd>{cuenta[clave]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      </div>
    </section>
  );
}

function Contenedor({ lista, operacion }: { lista: Lista; operacion: Operacion | null }) {
  const d = operacion?.detalle;
  const acceso = d && (d.clase === 'leer-indice' || d.clase === 'escribir-indice') && d.lista === lista.id ? d : null;
  const n = lista.elementos.length;
  const fantasma = acceso && acceso.posicion === null ? (acceso.indice < 0 && n > 0 ? 'antes' : 'despues') : null;
  const escritura = acceso?.clase === 'escribir-indice' ? acceso : null;
  const celdaFantasma = acceso && (
    <li className={`celda fantasma ${fantasma}`} data-celda="fantasma">
      <span className="pos">{acceso.indice}</span>
      <span className="valor">no existe</span>
      <span className="pos">{'\u00a0'}</span>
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
              <span className="valor">{formatear(elemento, 'repr')}</span>
              <span className="pos">{i - n}</span>
              {objetivo && !escritura && <span className="rotulo rotulo-lee">lee</span>}
              {objetivo && escritura?.antes && (
                <span className="rotulo rotulo-cambio">
                  cambió {formatear(escritura.antes, 'repr')} → {formatear(escritura.despues, 'repr')}
                </span>
              )}
            </li>
          );
        })}
        {fantasma === 'despues' && celdaFantasma}
      </ol>
    </li>
  );
}

/** Dibuja la transformación de la operación ejecutada, solo con los datos de `detalle`. */
function Transformacion({ operacion }: { operacion: Operacion }) {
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
          <code className="bloque">'{d.texto}'</code>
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
    return (
      <div className={posicion === null ? 'limite rechazado' : 'limite'}>
        <p>
          <Icono nombre={posicion === null ? 'invalido' : 'valido'} />
          Comprobación <code>-n &lt;= i &lt; n</code>: <code>{-n} &lt;= {i} &lt; {n}</code>{' '}
          <strong>{posicion === null ? 'no se cumple' : 'se cumple'}</strong>
        </p>
        {posicion !== null && i < 0 && (
          <p>
            Posición <code>n + i = {n} + ({i}) = {posicion}</code>
          </p>
        )}
      </div>
    );
  }
  return null;
}
