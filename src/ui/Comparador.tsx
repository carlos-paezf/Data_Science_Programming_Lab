import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  crearComparacion, estadoEn, formatear, indicesNegativosVisibles, ladosEn, operacionEn, reducirComparacion,
  type AccionComparacion, type Sesion, type Traza,
} from '../domain';
import { listado } from '../content';
import Codigo from './Codigo';
import Dialogo from './Dialogo';
import Escenario from './Escenario';
import Icono from './iconos';
import TablaComparacion from './TablaComparacion';

interface Props {
  sesion: Sesion;
  onCerrar(): void;
}

/** Las dos ejecuciones con un cursor común. No despacha nada a la sesión de origen. */
export default function Comparador({ sesion, onCerrar }: Props) {
  // Se crea una vez al abrir: la sesión de origen no cambia mientras el diálogo es modal.
  const [c, setC] = useState(() => crearComparacion(sesion));
  const [animar, setAnimar] = useState(false);
  const lineas = useMemo(() => {
    const [izquierda, derecha] = [c.izquierda, c.derecha].map((t) => listado(t.capituloId, t.varianteId));
    return izquierda!.map((l, i) =>
      l.codigo === derecha![i]!.codigo
        ? l
        : {
            ...l,
            versiones: [
              { rotulo: c.definicion.rotulosCodigo[0], codigo: l.codigo },
              { rotulo: c.definicion.rotulosCodigo[1], codigo: derecha![i]!.codigo },
            ],
          },
    );
  }, [c.izquierda, c.derecha, c.definicion]);

  const fin = c.momentos.length;
  const activa = c.momentos[c.cursor - 1]?.sentencia ?? null;
  const lados = ladosEn(c);
  const falloIzquierda = estadoEn(c.izquierda, lados.izquierda.paso).excepcion?.sentencia;
  const fallan = activa !== null && falloIzquierda === activa && estadoEn(c.derecha, lados.derecha.paso).excepcion?.sentencia === activa ? activa : null;
  const siguiente = c.momentos[c.cursor];
  const [rotuloIzquierda, rotuloDerecha] = c.definicion.rotulos;
  const enviar = (a: AccionComparacion) => {
    const nueva = reducirComparacion(c, a);
    if (nueva === c) return;
    setAnimar(a.tipo === 'avanzar');
    setC(nueva);
  };

  const terminado = c.cursor >= fin;
  const volver = useRef<HTMLButtonElement>(null);
  // Al final desaparece la acción que tenía el foco: pasa a «Volver a la línea 2».
  useLayoutEffect(() => {
    const activo = document.activeElement;
    if (terminado && (!activo || activo === document.body || activo.matches('dialog'))) volver.current?.focus();
  }, [terminado]);
  // Cada frase ocupa el alto de la más larga de las dos ejecuciones: al avanzar no salta nada.
  const frases = useMemo(
    () => [...c.izquierda.pasos, ...c.derecha.pasos].map((p) => p.operacion.narracion.frase),
    [c.izquierda, c.derecha],
  );

  const pasos = useMemo(() => [...c.izquierda.pasos, ...c.derecha.pasos], [c.izquierda, c.derecha]);
  /** La línea que no llega a ejecutarse en alguna de las dos: su aviso se reserva en ambas. */
  const bloqueo = useMemo(() => {
    const fallo = pasos.find((p) => p.estado.excepcion)?.estado.excepcion;
    const linea = fallo ? Number(fallo.sentencia.slice(1)) : 0;
    return fallo && linea < lineas.length ? `La línea ${linea + 1} no se ejecuta porque la línea ${linea} lanzó ${fallo.clase}.` : null;
  }, [pasos, lineas]);

  // Si lo que difiere es una condición, se tabula la regla de cada lado.
  const condicion = lineas.find((l) => 'versiones' in l && l.codigo.startsWith('if '));
  const reglas = condicion && 'versiones' in condicion ? condicion.versiones.map((v) => v.codigo.slice(3, -1)) : null;
  const omisiones = c.momentos.some((m) => m.izquierda.omite || m.derecha.omite);
  const momento = c.momentos[c.cursor - 1];
  const aviso = (linea: string, vuelta: number | null) =>
    `La línea ${linea.slice(1)} no se ejecuta ${vuelta === null ? 'en este lado' : 'en esta vuelta'}.`;

  const lado = (nombre: string, traza: Traza, cursor: number, omite: boolean) => {
    const estado = estadoEn(traza, cursor);
    const operacion = operacionEn(traza, cursor);
    return (
      <section className="lado" aria-label={nombre}>
        <h3>{nombre}</h3>
        <div className="apilado-reservado">
          <p className="frase">{operacion?.narracion.frase ?? 'Todavía no se ha ejecutado ninguna línea.'}</p>
          {frases.map((texto, i) => (
            <p key={i} className="frase medida" data-hueco={texto} aria-hidden="true" />
          ))}
        </div>
        {/* Su sitio se guarda en los dos lados: al aparecer no mueve los diagramas. */}
        {omisiones &&
          (omite && momento ? (
            <p className="omitida">{aviso(momento.sentencia, momento.vuelta)}</p>
          ) : (
            <p className="omitida medida" data-hueco={aviso(`L${lineas.length}`, 1)} aria-hidden="true" />
          ))}
        {bloqueo &&
          (estado.excepcion ? <p className="secundario">{bloqueo}</p> : <p className="secundario medida" data-hueco={bloqueo} aria-hidden="true" />)}
        <p className="sr-only">
          {estado.listas.map((l) => `Lista ${l.id}: ${formatear(l, 'repr')}.`).join(' ')}
        </p>
        <Escenario
          capitulo={traza.capituloId}
          estado={estado}
          operacion={operacion}
          previo={cursor > 0 ? estadoEn(traza, cursor - 1) : null}
          negativos={indicesNegativosVisibles(traza, cursor)}
          // El lado que omite este momento no dio ningún paso: no repite la animación del anterior.
          animar={animar && cursor > 0 && !omite}
          velocidad={sesion.velocidad}
          reserva={pasos}
        />
      </section>
    );
  };

  return (
    <Dialogo
      nombre={c.definicion.nombre}
      clase="comparador"
      cerrarTexto="Cerrar comparación"
      onCerrar={onCerrar}
      onTecla={(e) => {
        if (e.ctrlKey || e.altKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        e.preventDefault();
        enviar({ tipo: e.key === 'ArrowRight' ? 'avanzar' : 'retroceder' });
      }}
      barra={
        <>
          <button type="button" ref={volver} className={terminado ? 'principal' : undefined} aria-disabled={c.cursor === c.retorno} onClick={() => enviar({ tipo: 'volver-al-retorno' })}>
            <Icono nombre="reiniciar" />{c.definicion.textoRetorno}
          </button>
          <button type="button" aria-disabled={c.cursor === 0} onClick={() => enviar({ tipo: 'retroceder' })}>
            <Icono nombre="retroceder" />Retroceder
          </button>
          {/* El botón y el texto final comparten sitio: la fila no cambia de alto al terminar. */}
          <div className="apilado-reservado sitio-final">
            {terminado ? (
              <p className="estado-final" role="status">No quedan pasos en ninguna de las dos ejecuciones.</p>
            ) : (
              <button type="button" data-foco className="principal" onClick={() => enviar({ tipo: 'avanzar' })}>
                <Icono nombre="avanzar" />Ejecutar línea {siguiente!.sentencia.slice(1)}
              </button>
            )}
            <span className="hueco-final medida" data-hueco="No quedan pasos en ninguna de las dos ejecuciones." aria-hidden="true" />
            <span className="hueco-comparar medida" data-hueco={`▶ Ejecutar línea ${lineas.length}`} aria-hidden="true" />
          </div>
        </>
      }
    >
      {/* El código es de los dos lados: la línea se marca como error solo si fallan ambos en ella. */}
      <Codigo lineas={lineas} activa={activa} error={fallan} anotacion={null} />
      <TablaComparacion
        lados={[
          { rotulo: rotuloIzquierda, traza: c.izquierda, cursor: lados.izquierda.paso, omite: lados.izquierda.omite },
          { rotulo: rotuloDerecha, traza: c.derecha, cursor: lados.derecha.paso, omite: lados.derecha.omite },
        ]}
        filas={c.definicion.filas}
        reglas={reglas}
        linea={momento ? Number(momento.sentencia.slice(1)) : null}
      />
      <div className="lados">
        {lado(rotuloIzquierda, c.izquierda, lados.izquierda.paso, lados.izquierda.omite)}
        {lado(rotuloDerecha, c.derecha, lados.derecha.paso, lados.derecha.omite)}
      </div>
    </Dialogo>
  );
}
