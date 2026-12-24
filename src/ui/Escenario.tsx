import { useEffect, useId, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { formatear, type Estado, type Operacion, type Paso } from '../domain';
import { capitulos } from '../content';
import { ajustarDiagrama } from './ajustarDiagrama';
import { describirEstado } from './descripcion';
import Lista from './Lista';
import { medidasDe, notasDe } from './medidas';
import Notas, { HuecoNotas } from './Notas';
import { useFlechas } from './useFlechas';

interface Props {
  /** Decide el espacio reservado: es igual en todas las variantes del capítulo. */
  capitulo: string;
  estado: Estado;
  operacion: Operacion | null;
  /** En fase de pregunta no se rotula «mismo objeto» ni «copia de». */
  neutro?: boolean;
  /** Los índices negativos solo se rotulan desde que se ejecuta un acceso por índice. */
  negativos: boolean;
  /** Secuencia en tres fases: solo al avanzar un paso. El estilo base ya es el estado final. */
  animar: boolean;
  velocidad: 0.5 | 1 | 2;
  /** Tapado por la comparación: no se dibuja, para que no conviva con el diagrama del diálogo. */
  cubierto?: boolean;
  /** Sitio fijo junto al título. */
  accion?: ReactNode;
  /** Pasos cuyas notas pueden aparecer aquí: se reserva el alto de la mayor. */
  reserva?: readonly Paso[];
}

export default function Escenario({ capitulo, estado, operacion, neutro = false, negativos, animar, velocidad, cubierto = false, accion, reserva }: Props) {
  const detalle = operacion?.detalle ?? null;
  const escena = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const marcador = useId();
  const { forma, variables, notas } = useMemo(() => {
    const c = capitulos.find((x) => x.id === capitulo)!;
    return { ...medidasDe(c), notas: notasDe(c) };
  }, [capitulo]);
  const { flechas, medir } = useFlechas(lienzo, estado);

  const redibujar = () => {
    if (escena.current && lienzo.current) ajustarDiagrama(escena.current, lienzo.current);
    medir();
  };
  useLayoutEffect(redibujar);
  const actual = useRef(redibujar);
  actual.current = redibujar;
  useEffect(() => {
    const alCambiar = () => actual.current();
    // Cambiar solo el alto de la ventana no redimensiona el lienzo, pero sí su escala.
    window.addEventListener('resize', alCambiar);
    // Una fuente que llega tarde cambia el alto de la cabecera sin redimensionar el lienzo.
    document.fonts?.addEventListener('loadingdone', alCambiar);
    let cuadro = 0;
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(alCambiar);
    });
    if (lienzo.current) observador?.observe(lienzo.current);
    escena.current?.closest('.caso')?.querySelectorAll(':scope > .cabecera, :scope > .pie-controles').forEach((e) => observador?.observe(e));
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
  const clases = [
    'escenario',
    `v${velocidad * 10}`,
    animar && 'anima',
    detalle?.clase === 'leer-indice' && 'lectura',
    (detalle?.clase === 'compartir' || detalle?.clase === 'copiar' || detalle?.clase === 'crear-lista') && 'enlaza',
    cubierto && 'cubierto',
  ];

  return (
    <section className={clases.filter(Boolean).join(' ')} aria-label="Diagrama" tabIndex={-1} ref={escena} style={{ '--notas': notas } as CSSProperties}>
      <p className="sr-only">{describirEstado(estado, negativos)}</p>
      <div className="titulo-memoria">
        <h2>En memoria</h2>
        {accion}
      </div>
      <div className={`lienzo ${forma}`} ref={lienzo} style={variables as CSSProperties} aria-hidden="true">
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
        {forma !== 'escalares' && (
          <ul className="listas">
            {estado.listas.map((lista) => (
              <Lista key={lista.id} lista={lista} operacion={operacion} negativos={negativos} neutra={neutro} />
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
      <section className={detalle?.clase === 'imprimir' ? 'salida cambio' : 'salida'} aria-label="Salida">
        <h2>Salida</h2>
        {/* El aviso de «sin salida» reserva su sitio: al imprimir, la caja no encoge ni sube. */}
        <div className="apilado-reservado">
          {estado.salida.length === 0 ? (
            <p className="sin-datos">{estado.excepcion ? 'Sin salida' : 'Sin salida todavía'}</p>
          ) : (
            <pre>{estado.salida.join('\n')}</pre>
          )}
          <span className="hueco-salida medida" data-hueco="Sin salida todavía" aria-hidden="true" />
        </div>
      </section>
      <div className={reserva ? 'notas apilado-reservado' : 'notas'}>
        <div className="notas-paso">
          <Notas operacion={operacion} estado={estado} hayI={estado.nombres.some((v) => v.nombre === 'i')} />
        </div>
        {reserva?.map((p, i) => <HuecoNotas key={i} paso={p} />)}
      </div>
    </section>
  );
}
