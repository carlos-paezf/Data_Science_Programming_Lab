import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  crearComparacion, estadoEn, formatear, indicesNegativosVisibles, operacionEn, reducirComparacion,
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
              { rotulo: 'asignación', codigo: l.codigo },
              { rotulo: 'copia', codigo: derecha![i]!.codigo },
            ],
          },
    );
  }, [c.izquierda, c.derecha]);

  const fin = Math.max(c.izquierda.pasos.length, c.derecha.pasos.length);
  // Cada traza puede medir distinto: se acota por separado y manda la que llegó más lejos.
  const mayor = c.izquierda.pasos.length >= c.derecha.pasos.length ? c.izquierda : c.derecha;
  const activa = operacionEn(mayor, Math.min(c.cursor, mayor.pasos.length))?.sentencia ?? null;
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
  const dato = c.izquierda.pasos[0]?.operacion.detalle;
  const nombreDato = dato && dato.clase === 'crear-lista' ? dato.nombre : '';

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

  const lado = (nombre: string, traza: Traza) => {
    const cursor = Math.min(c.cursor, traza.pasos.length);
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
        {bloqueo &&
          (estado.excepcion ? <p className="secundario">{bloqueo}</p> : <p className="secundario medida" data-hueco={bloqueo} aria-hidden="true" />)}
        <p className="sr-only">
          {estado.listas.map((l) => `Lista ${l.id}: ${formatear(l, 'repr')}.`).join(' ')}
        </p>
        <Escenario
          capitulo={traza.capituloId}
          estado={estado}
          operacion={operacion}
          negativos={indicesNegativosVisibles(traza, cursor)}
          animar={animar && c.cursor <= traza.pasos.length}
          velocidad={sesion.velocidad}
          reserva={pasos}
        />
      </section>
    );
  };

  return (
    <Dialogo
      nombre="Comparación de asignación y copia"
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
          <button type="button" ref={volver} className={terminado ? 'principal' : undefined} aria-disabled={c.cursor === 2} onClick={() => enviar({ tipo: 'volver-a-l2' })}>
            <Icono nombre="reiniciar" />Volver a la línea 2
          </button>
          <button type="button" aria-disabled={c.cursor === 0} onClick={() => enviar({ tipo: 'retroceder' })}>
            <Icono nombre="retroceder" />Retroceder
          </button>
          {/* El botón y el texto final comparten sitio: la fila no cambia de alto al terminar. */}
          <div className="apilado-reservado sitio-final">
            {terminado ? (
              <p className="estado-final" role="status">Las dos ejecuciones terminaron.</p>
            ) : (
              <button type="button" data-foco className="principal" onClick={() => enviar({ tipo: 'avanzar' })}>
                <Icono nombre="avanzar" />Ejecutar línea {c.cursor + 1}
              </button>
            )}
            <span className="hueco-final medida" data-hueco="Las dos ejecuciones terminaron." aria-hidden="true" />
            <span className="hueco-comparar medida" data-hueco={`▶ Ejecutar línea ${fin}`} aria-hidden="true" />
          </div>
        </>
      }
    >
      <Codigo lineas={lineas} activa={activa} error={null} anotacion={null} />
      <TablaComparacion
        lados={[{ rotulo: 'Asignación directa', traza: c.izquierda }, { rotulo: 'Copia superficial', traza: c.derecha }]}
        cursor={c.cursor}
        nombre={nombreDato}
      />
      <div className="lados">
        {lado('Asignación directa', c.izquierda)}
        {lado('Copia superficial', c.derecha)}
      </div>
    </Dialogo>
  );
}
