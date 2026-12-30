import type { AccionSesion, Estado, Explicacion, Fase, Operacion, Principal, Sesion } from '../domain';
import type { Capitulo, Variante } from '../content';
import { Rotulo } from './comunes';
import TextoExplicacion from './Explicacion';
import PanelCierre from './PanelCierre';
import PanelPregunta from './PanelPregunta';
import PanelRespuesta from './PanelRespuesta';

interface Props {
  fase: Fase;
  capitulo: Capitulo;
  variante: Variante;
  sesion: Sesion;
  estado: Estado;
  operacion: Operacion | null;
  /** Solo en Presentación y desde el primer paso. */
  explicacion: Explicacion | null;
  principal: Principal;
  /** La comparación ya se puede abrir: se avisa de lo que mostrará. */
  comparable: boolean;
  despachar(a: AccionSesion): void;
}

/** Lo que aparecerá en memoria con la primera sentencia, sin adelantar valores derivados. */
function primerCambio(v: Variante) {
  const i = v.instrucciones[0]!;
  if (i.op === 'asignar-lista') return `Al ejecutar la línea 1, en memoria aparecerá una lista y el nombre ${i.nombre}, con una flecha hasta ella.`;
  if (i.op === 'asignar-literal') return `Al ejecutar la línea 1, en memoria aparecerá el nombre ${i.nombre} con su valor y su tipo.`;
  if (i.op === 'asignar-diccionario')
    return `Al ejecutar la línea 1, en memoria aparecerá un diccionario y el nombre ${i.nombre}, con una flecha hasta él.`;
  if (i.op === 'definir')
    return `Al ejecutar la línea 1, en memoria aparecerá el nombre ${i.funcion}, que guarda una función. Las líneas con sangría todavía no se ejecutan.`;
  return 'Ejecuta la línea 1 y mira qué aparece en memoria.';
}

export default function PanelFase({ fase, capitulo, variante, sesion, estado, operacion, explicacion, principal, comparable, despachar }: Props) {
  const prediccion = fase === 'pregunta' || fase === 'respuesta';
  const frase = operacion?.narracion.frase ?? '';
  const reintentar = () => despachar({ tipo: 'reintentar' });
  return (
    <section className={prediccion ? 'panel-fase prediccion' : 'panel-fase explicacion'} aria-label={prediccion ? 'Predicción' : 'Explicación'} data-fase={fase}>
      {fase === 'inicio' && (
        <>
          {/* En Presentación el objetivo ya está arriba. */}
          {sesion.modo === 'presentacion' ? (
            <Rotulo>Qué observar</Rotulo>
          ) : (
            <>
              <Rotulo>Qué vas a lograr</Rotulo>
              <p>{capitulo.objetivo}</p>
              <Rotulo nivel={3}>Qué observar</Rotulo>
            </>
          )}
          <p>{primerCambio(variante)}</p>
        </>
      )}
      {fase === 'avance' && (
        <>
          <Rotulo>Qué ocurrió</Rotulo>
          {explicacion ? <TextoExplicacion explicacion={explicacion} /> : <p className="frase">{frase}</p>}
          {principal.tipo === 'avanzar' && (
            <p className="secundario sigue-linea">
              Sigue: {principal.vuelve ? 'volver a' : 'ejecutar'} la línea {principal.linea}.
            </p>
          )}
        </>
      )}
      {fase === 'pregunta' && <PanelPregunta prediccion={variante.prediccion} sesion={sesion} despachar={despachar} />}
      {fase === 'respuesta' && (
        <PanelRespuesta
          prediccion={variante.prediccion}
          ampliacion={capitulo.ampliacion}
          sesion={sesion}
          ejecutado={operacion && { linea: Number(operacion.sentencia.slice(1)), frase }}
          onReintentar={reintentar}
          expresion={variante.expresion}
        />
      )}
      {fase === 'cierre' && (
        <PanelCierre
          variante={variante}
          ampliacion={capitulo.ampliacion}
          frase={frase}
          explicacion={explicacion}
          excepcion={Boolean(estado.excepcion)}
          onReintentar={sesion.modo !== 'presentacion' && sesion.resolucion !== 'pendiente' ? reintentar : null}
          conEnlace={principal.tipo !== 'otro-caso'}
        />
      )}
      {comparable && <p className="secundario nota-comparar">Al comparar verás el resultado de los dos programas.</p>}
    </section>
  );
}
