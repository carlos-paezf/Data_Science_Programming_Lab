import { useMemo, useState } from 'react';
import {
  crearComparacion, estadoEn, formatear, operacionEn, reducirComparacion,
  type AccionComparacion, type Sesion, type Traza,
} from '../domain';
import { listado } from '../content';
import Codigo from './Codigo';
import Dialogo from './Dialogo';
import Escenario from './Escenario';
import Icono from './iconos';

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
  const activa = operacionEn(c.izquierda, c.cursor)?.sentencia ?? null;
  const enviar = (a: AccionComparacion) => {
    const nueva = reducirComparacion(c, a);
    if (nueva === c) return;
    setAnimar(a.tipo === 'avanzar');
    setC(nueva);
  };

  // Cada frase ocupa el alto de la más larga de las dos ejecuciones: al avanzar no salta nada.
  const frases = useMemo(
    () => [...c.izquierda.pasos, ...c.derecha.pasos].map((p) => p.operacion.narracion.frase),
    [c.izquierda, c.derecha],
  );

  const lado = (nombre: string, traza: Traza) => {
    const estado = estadoEn(traza, c.cursor);
    const operacion = operacionEn(traza, c.cursor);
    return (
      <section className="lado" aria-label={nombre}>
        <h3>{nombre}</h3>
        <div className="frase-reservada">
          <p className="frase">{operacion?.narracion.frase ?? 'Todavía no se ha ejecutado ninguna línea.'}</p>
          {frases.map((texto, i) => (
            <p key={i} className="frase medida" data-hueco={texto} aria-hidden="true" />
          ))}
        </div>
        <p className="sr-only">
          {estado.listas.map((l) => `Lista ${l.id}: ${formatear(l, 'repr')}.`).join(' ')}
        </p>
        <Escenario
          capitulo={traza.capituloId}
          estado={estado}
          operacion={operacion}
          datosPrevistos={null}
          evidencia={null}
          verPrevistos={false}
          verEvidencia={false}
          verMetricas={false}
          negativos={c.cursor >= 3}
          animar={animar}
          velocidad={sesion.velocidad}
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
        <div className="botones barra-comparador">
          <button type="button" aria-disabled={c.cursor === 2} onClick={() => enviar({ tipo: 'volver-a-l2' })}>
            <Icono nombre="reiniciar" />Volver a L2
          </button>
          <button type="button" aria-disabled={c.cursor === 0} onClick={() => enviar({ tipo: 'retroceder' })}>
            <Icono nombre="retroceder" />Retroceder
          </button>
          <button type="button" data-foco className="principal ejecutar" aria-disabled={c.cursor >= fin} onClick={() => enviar({ tipo: 'avanzar' })}>
            {c.cursor < fin && <Icono nombre="avanzar" />}
            {c.cursor < fin ? `Ejecutar línea ${c.cursor + 1}` : 'Programa terminado'}
          </button>
        </div>
      }
    >
      <Codigo lineas={lineas} activa={activa} error={null} anotacion={null} />
      <div className="lados">
        {lado('Asignación directa', c.izquierda)}
        {lado('Copia superficial', c.derecha)}
      </div>
    </Dialogo>
  );
}
