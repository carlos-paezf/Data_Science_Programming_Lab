import { useEffect, useId, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Decision as DatosDecision, Estado, Operacion, Paso, Vinculo } from '../domain';
import { capitulos } from '../content';
import { ajustarDiagrama } from './ajustarDiagrama';
import { Rotulo } from './comunes';
import Datos from './Datos';
import Decision from './Decision';
import { describirEstado } from './descripcion';
import Estructuras from './Estructuras';
import Lista from './Lista';
import { medidasDe, notasDe, renglonesDeSalida } from './medidas';
import Nombre from './Nombre';
import Notas, { HuecoNotas } from './Notas';
import { useFlechas } from './useFlechas';
import { estrenaEnlace } from './enlaces';

interface Props {
  /** Decide el espacio reservado: es igual en todas las variantes del capítulo. */
  capitulo: string;
  estado: Estado;
  operacion: Operacion | null;
  /** En fase de pregunta no se rotula «misma lista» ni «copia de». */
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
  /** La franja de la vuelta en curso. Sin ella no se dibuja (comparación). */
  decision?: DatosDecision | null;
  /** Lo que se veía antes del paso: lo que ya existía sigue a la vista hasta que llega lo nuevo. */
  previo?: Estado | null;
  decisionPrevia?: DatosDecision | null;
  /** Lo ejecutado hasta aquí: con arreglos y tablas, la operación que creó cada objeto decide cómo se dibuja. */
  hechas?: readonly Operacion[];
}
const NADA: readonly Operacion[] = [];

export default function Escenario({ capitulo, estado, operacion, neutro = false, negativos, animar, velocidad, cubierto = false, accion, reserva, decision, previo = null, decisionPrevia = null, hechas = NADA }: Props) {
  const detalle = operacion?.detalle ?? null;
  const escena = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const marcador = useId();
  const { forma, soloAntes, variables, estructura, notas, renglones } = useMemo(() => {
    const c = capitulos.find((x) => x.id === capitulo)!;
    return { ...medidasDe(c), notas: notasDe(c), renglones: renglonesDeSalida(c) };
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
  const nombre = (v: Vinculo) => (
    <Nombre
      key={v.nombre}
      vinculo={v}
      lee={leidos.has(v.nombre)}
      marca={nuevo !== v.nombre ? null : detalle?.clase === 'tomar' && detalle.vuelta > 1 ? 'recibe' : 'nuevo'}
      antes={
        nuevo === v.nombre
          ? (estado.nombres.includes(v) ? previo?.nombres : previo?.marco?.nombres)?.find((x) => x.nombre === v.nombre)
          : undefined
      }
      paso={`${operacion?.sentencia}-${operacion?.vuelta}`}
    />
  );
  const clases = [
    'escenario',
    `v${velocidad * 10}`,
    animar && 'anima',
    detalle?.clase === 'leer-indice' && 'lectura',
    // Un nombre sale y otro entra: el recuento no cambia, así que el que entra no espera.
    detalle?.clase === 'recibir' && 'releva',
    previo !== null && estrenaEnlace(previo, estado) && 'enlaza',
    cubierto && 'cubierto',
  ];

  return (
    <section className={clases.filter(Boolean).join(' ')} aria-label="Diagrama" tabIndex={-1} ref={escena} style={{ '--notas': notas.anchas, '--notas-estrechas': notas.estrechas } as CSSProperties}>
      <p className="sr-only">{describirEstado(estado, negativos, forma, hechas)}</p>
      <div className="titulo-memoria">
        <Rotulo>En memoria</Rotulo>
        {accion}
      </div>
      <div
        className={soloAntes ? `lienzo ${forma} fantasma-antes` : `lienzo ${forma}`}
        ref={lienzo}
        style={(estructura?.entradas ? { ...variables, '--clave': estructura.clave } : variables) as CSSProperties} aria-hidden="true">
        {estado.nombres.length === 0 && <p className="sin-datos">Todavía no hay variables.</p>}
        {forma === 'datos' ? (
          <Datos estado={estado} operacion={operacion} hechas={hechas} nombre={nombre} />
        ) : estructura ? (
          <Estructuras forma={forma} sitios={estructura} estado={estado} operacion={operacion} nombre={nombre} />
        ) : (
          <>
            <ul className="nombres">{estado.nombres.map(nombre)}</ul>
            {forma !== 'escalares' && (
              <ul className="listas">
                {estado.listas.map((lista) => (
                  <Lista key={lista.id} lista={lista} operacion={operacion} negativos={negativos} neutra={neutro} />
                ))}
              </ul>
            )}
          </>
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
      {forma === 'ciclo' && decision && <Decision decision={decision} previa={decisionPrevia} clase={detalle?.clase} />}
      {/* Solo aparece la primera salida: con renglones ya escritos, fundir la caja los borraría un momento. */}
      <section className={['salida', detalle?.clase === 'imprimir' && 'cambio', detalle?.clase === 'imprimir' && estado.salida.length > 1 && 'sigue'].filter(Boolean).join(' ')} aria-label="Salida">
        <Rotulo>Salida</Rotulo>
        {/* El aviso de «sin salida» reserva su sitio: al imprimir, la caja no encoge ni sube. */}
        <div className="apilado-reservado">
          {estado.salida.length === 0 ? (
            <p className="sin-datos">{estado.excepcion ? 'Sin salida' : 'Sin salida todavía'}</p>
          ) : (
            <pre>{estado.salida.join('\n')}</pre>
          )}
          <span className="hueco-salida medida" data-hueco="Sin salida todavía" aria-hidden="true" />
          {/* Un ciclo que imprime: el alto de la cota se guarda desde el principio. */}
          {renglones > 1 && <span className="hueco-salida medida" data-hueco={Array<string>(renglones).fill('0').join('\n')} aria-hidden="true" />}
        </div>
      </section>
      <div className={reserva ? 'notas apilado-reservado' : 'notas'}>
        <div className="notas-paso">
          <Notas
            neutra={neutro}
            operacion={operacion}
            estado={estado}
          />
        </div>
        {reserva?.map((p, i) => <HuecoNotas key={i} paso={p} />)}
      </div>
    </section>
  );
}
