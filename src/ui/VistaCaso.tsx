import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  estadoEn, generarTraza, limite, operacionEn,
  type AccionSesion, type ModoId, type Sesion,
} from '../domain';
import { capitulos, listado } from '../content';
import Escenario from './Escenario';
import Codigo from './Codigo';
import PanelPrediccion from './PanelPrediccion';
import { AntesDespues, Ampliacion, AyudaDocente, Glosario, Historial, Inspector } from './Paneles';
import { describirEstado } from './descripcion';
import Icono from './iconos';
import Dialogo from './Dialogo';

interface Props {
  sesion: Sesion;
  despachar(a: AccionSesion): void;
  enlace: string;
  aviso: string | null;
  irACapitulo(id: string): void;
}

const MODOS: readonly [ModoId, string][] = [
  ['presentacion', 'Presentación'],
  ['exploracion', 'Exploración'],
  ['evaluacion', 'Evaluación formativa'],
];
const TAMANOS = [85, 100, 115, 140];
type Cajon = 'ampliar' | 'ayuda' | 'glosario';
const SIN_COPIA = 'No se pudo copiar. Selecciona el enlace y cópialo.';
let tamanoRecordado = 100;

export default function VistaCaso({ sesion, despachar, enlace, aviso, irACapitulo }: Props) {
  const { capituloId, varianteId, cursor, modo, reproduciendo, velocidad } = sesion;
  const capitulo = capitulos.find((c) => c.id === capituloId);
  const variante = capitulo?.variantes.find((v) => v.id === varianteId);
  if (!capitulo || !variante) throw new Error('El capítulo o la variante de la sesión no existen');

  const traza = useMemo(() => generarTraza(capituloId, varianteId), [capituloId, varianteId]);
  const lineas = useMemo(() => listado(capituloId, varianteId), [capituloId, varianteId]);
  const estado = estadoEn(traza, cursor);
  const operacion = operacionEn(traza, cursor);
  const bloqueada = sesion.evaluacion === 'bloqueada';
  const total = traza.pasos.length;
  const maximo = limite(sesion);
  const alFinal = !bloqueada && total > 0 && cursor >= total;
  const puedeAvanzar = cursor < maximo;
  const prediccion = variante.prediccion;
  const enPausaDePrediccion =
    !bloqueada && modo !== 'evaluacion' && sesion.pausarEnPrediccion && !reproduciendo &&
    cursor > 0 && operacion?.sentencia === prediccion.pausaTras;

  const [tamano, setTamano] = useState(tamanoRecordado);
  const [cajon, setCajon] = useState<Cajon | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enlaceManual, setEnlaceManual] = useState(false);
  const abridor = useRef<HTMLElement | null>(null);
  const copiarRef = useRef<HTMLButtonElement>(null);
  const panelPrediccion = useRef<HTMLDivElement>(null);
  const [recienRevelada, setRecienRevelada] = useState(false);
  const [avisoVisible, setAvisoVisible] = useState<string | null>(null);
  const claveCaso = `${capituloId}/${varianteId}`;
  const previa = useRef({ claveCaso, capituloId, modo, evaluacion: sesion.evaluacion });

  // Cambios dentro del mismo caso: anunciar la revelación una sola vez y llevar el foco al entrar en evaluación.
  useEffect(() => {
    const antes = previa.current;
    previa.current = { claveCaso, capituloId, modo, evaluacion: sesion.evaluacion };
    setRecienRevelada(antes.claveCaso === claveCaso && antes.evaluacion === 'bloqueada' && sesion.evaluacion === 'revelada');
    if (antes.capituloId === capituloId && antes.modo !== 'evaluacion' && modo === 'evaluacion' && bloqueada) {
      panelPrediccion.current?.querySelector<HTMLElement>('.pregunta-prediccion')?.focus();
    }
  }, [claveCaso, capituloId, modo, sesion.evaluacion, bloqueada, cursor]);

  // Atrás a otro capítulo con el panel o el enlace abiertos: sus controles desaparecen y el foco va al título.
  const capituloPrevio = useRef(capituloId);
  useLayoutEffect(() => {
    if (capituloPrevio.current === capituloId) return;
    capituloPrevio.current = capituloId;
    const dialogo = document.querySelector<HTMLDialogElement>('dialog.cajon');
    if (!dialogo && !document.activeElement?.closest('.enlace-manual')) return;
    abridor.current = null;
    dialogo?.close();
    document.querySelector<HTMLElement>('h1')?.focus();
  }, [capituloId]);

  // La región viva existe antes de recibir el texto.
  useEffect(() => setAvisoVisible(modo === 'evaluacion' ? aviso : null), [aviso, modo]);

  useEffect(() => {
    setCajon(null);
    setConfirmando(false);
    setMensaje(null);
    setEnlaceManual(false);
  }, [capituloId, varianteId, modo, sesion.evaluacion]);

  useEffect(() => {
    if (!mensaje) return;
    const id = window.setTimeout(() => setMensaje(null), 4000);
    return () => window.clearTimeout(id);
  }, [mensaje]);

  useEffect(() => {
    if (!reproduciendo) return;
    const id = window.setInterval(() => despachar({ tipo: 'tic' }), 1800 / velocidad);
    return () => window.clearInterval(id);
  }, [reproduciendo, velocidad, despachar]);

  const cerrarCajon = () => {
    // Fuera del diálogo todo está inerte: primero se cierra y después se devuelve el foco.
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    setCajon(null);
    abridor.current?.focus();
  };
  const abrir = (cual: Cajon) => (e: React.MouseEvent<HTMLButtonElement>) => {
    abridor.current = e.currentTarget;
    if (reproduciendo) despachar({ tipo: 'pausar' });
    setCajon(cual);
  };
  const cerrarEnlace = () => {
    setEnlaceManual(false);
    setMensaje(null);
    copiarRef.current?.focus();
  };
  const alternarPantalla = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setMensaje('La pantalla completa no está disponible. Usa la tecla F11 del navegador.');
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setMensaje('Enlace copiado.');
      setEnlaceManual(false);
    } catch {
      setMensaje(SIN_COPIA);
      setEnlaceManual(true);
    }
  };
  const alternarReproduccion = () => despachar({ tipo: reproduciendo ? 'pausar' : 'reproducir' });

  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  teclas.current = (e) => {
    // Con el diálogo abierto mandan sus propias teclas.
    if (cajon || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      if (enlaceManual) cerrarEnlace();
      setConfirmando(false);
      return;
    }
    const destino = e.target instanceof Element ? e.target : null;
    if (destino?.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (e.key === ' ') {
      if (destino?.closest('button, a, summary')) return;
      e.preventDefault();
      if (!e.repeat) alternarReproduccion();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      despachar({ tipo: 'avanzar' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      despachar({ tipo: 'retroceder' });
    } else if (e.key === 'r' || e.key === 'R') despachar({ tipo: 'reiniciar' });
    else if (e.key === 'f' || e.key === 'F') void alternarPantalla();
  };
  useEffect(() => {
    const oir = (e: KeyboardEvent) => teclas.current(e);
    window.addEventListener('keydown', oir);
    return () => window.removeEventListener('keydown', oir);
  }, []);

  const n = operacion?.narracion;
  const anuncio = recienRevelada
    ? 'Se reveló la respuesta.'
    : reproduciendo || !operacion
    ? ''
    : bloqueada
      ? `Se ejecutó ${operacion.sentencia}`
      : `Se ejecutó ${operacion.sentencia}. ${describirEstado(estado)}`;
  const indiceVariante = capitulo.variantes.indexOf(variante);
  const exploracion = modo === 'exploracion';

  const inspeccion = (
    <>
      <Inspector estado={estado} />
      <AntesDespues antes={cursor > 0 ? estadoEn(traza, cursor - 1) : null} despues={estado} />
      <Historial pasos={traza.pasos.slice(0, cursor)} />
    </>
  );

  return (
    <div className={`dspl caso t-${tamano} modo-${modo}`}>
      <header className="cabecera">
        <div className="titulo">
          <a className="volver" href="#/">
            <Icono nombre="volver" />
            Volver al índice
          </a>
          <h1 tabIndex={-1}>{capitulo.titulo}</h1>
        </div>
        <div className="ajustes">
          <label>
            <span>Capítulo</span>
            <select value={capituloId} onChange={(e) => irACapitulo(e.target.value)}>
              {capitulos.map((c) => (
                <option key={c.id} value={c.id}>{c.titulo}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Variante</span>
            {/* El valor es el ordinal: ningún atributo delata la variante. */}
            <select
              value={indiceVariante}
              onChange={(e) => {
                const elegida = capitulo.variantes[Number(e.target.value)];
                if (elegida) despachar({ tipo: 'variante', id: elegida.id });
              }}
            >
              {capitulo.variantes.map((v, i) => (
                <option key={i} value={i}>{bloqueada ? v.etiquetaNeutra : v.etiqueta}</option>
              ))}
            </select>
          </label>
          <fieldset role="radiogroup" aria-label="Modo" className="modos" disabled={bloqueada}>
            {MODOS.map(([id, nombre]) => (
              <label key={id}>
                <input type="radio" name="modo" checked={modo === id} onChange={() => despachar({ tipo: 'modo', id })} />
                <span>{nombre}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </header>

      <div className="herramientas">
        <div className={enlaceManual || bloqueada || (aviso && modo === 'evaluacion') ? 'pregunta secundario' : 'pregunta'}>
          {enlaceManual ? (
            // Ocupa el sitio de la pregunta: no tapa controles ni desplaza la escena.
            <div className="enlace-manual">
              <span>No se pudo copiar:</span>
              <input readOnly value={enlace} aria-label="Enlace a esta página" onFocus={(e) => e.target.select()} autoFocus />
              <button type="button" onClick={cerrarEnlace}>Cerrar enlace</button>
            </div>
          ) : aviso && modo === 'evaluacion' ? null : bloqueada ? (
            <p>El modo queda fijo hasta revelar la respuesta.</p>
          ) : (
            <p>{capitulo.pregunta}</p>
          )}
          <div role="status">
            {avisoVisible && !enlaceManual && <p className="aviso-linea">{avisoVisible}</p>}
            {/* El fallo al copiar ya se ve en el formulario; cualquier otro aviso va debajo, sin taparlo. */}
            {mensaje && (
              <p className={!enlaceManual ? 'mensaje' : mensaje === SIN_COPIA ? 'sr-only' : 'aviso-linea'}>{mensaje}</p>
            )}
          </div>
        </div>
        <div className="botones">
          {!bloqueada && (
            <>
              <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'ampliar'} onClick={abrir('ampliar')}>Ampliar</button>
              <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'ayuda'} onClick={abrir('ayuda')}>Ayuda docente</button>
              <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'glosario'} onClick={abrir('glosario')}>Glosario</button>
            </>
          )}
          <label className="tamano">
            <span>Tamaño de texto</span>
            <select
              value={tamano}
              onChange={(e) => {
                tamanoRecordado = Number(e.target.value);
                setTamano(tamanoRecordado);
              }}
            >
              {TAMANOS.map((t) => (
                <option key={t} value={t}>{t} %</option>
              ))}
            </select>
          </label>
          <button type="button" ref={copiarRef} onClick={copiar}>Copiar enlace</button>
          <button type="button" onClick={alternarPantalla}>Pantalla completa</button>
        </div>
      </div>

      {cajon && !bloqueada && (
        <Dialogo key={cajon} nombre={cajon === 'ampliar' ? 'Ampliación' : cajon === 'ayuda' ? 'Ayuda para el docente' : 'Términos'} onCerrar={cerrarCajon}>
          {cajon === 'ampliar' && (
            <>
              <Ampliacion capitulo={capitulo} />
              {!exploracion && inspeccion}
            </>
          )}
          {cajon === 'ayuda' && <AyudaDocente capitulo={capitulo} proposito={variante.proposito} />}
          {cajon === 'glosario' && <Glosario />}
        </Dialogo>
      )}

      <main className={modo === 'evaluacion' ? `principal-caso con-prediccion ${sesion.evaluacion}` : 'principal-caso'}>
        <Escenario
          key={`${capituloId}/${indiceVariante}`}
          estado={estado}
          operacion={bloqueada ? null : operacion}
          datosPrevistos={variante.datosPrevistos}
          verPrevistos={cursor === 0}
          verEvidencia={cursor === maximo}
          capitulo={capituloId}
          evidencia={bloqueada ? prediccion.evidenciaVisible : null}
          verMetricas={!bloqueada}
        />
        <div className="lateral" ref={panelPrediccion}>
          <Codigo
            lineas={lineas}
            activa={operacion?.sentencia ?? null}
            error={estado.excepcion?.sentencia ?? null}
            anotacion={
              !bloqueada && operacion && variante.anotaciones[operacion.sentencia]
                ? `${variante.anotaciones[operacion.sentencia]}${operacion.desenlace === 'excepcion' ? ' No se completó.' : ''}`
                : null
            }
          />
          {modo === 'evaluacion' && (
            <PanelPrediccion
              key={claveCaso}
              prediccion={prediccion}
              sesion={sesion}
              despachar={despachar}
              confirmando={confirmando}
              setConfirmando={setConfirmando}
              quedanPasos={puedeAvanzar}
            />
          )}
        </div>

        <section className={enPausaDePrediccion ? 'explicacion en-prediccion' : 'explicacion'} aria-label="Explicación">
          {bloqueada ? (
            <p>{operacion ? `Se ejecutó ${operacion.sentencia}. Observa el estado` : 'Todavía no se ha ejecutado ninguna línea.'}</p>
          ) : enPausaDePrediccion ? (
            <div className="pausa">
              <h2>Predicción</h2>
              <p className="pregunta-prediccion">{prediccion.pregunta}</p>
              {operacion && <p className="secundario">Se ejecutó {operacion.sentencia}. Observa el diagrama.</p>}
            </div>
          ) : n ? (
            <dl className="narracion">
              <div><dt>Qué ocurrió</dt><dd>{n.ocurrio}</dd></div>
              <div><dt>Por qué</dt><dd>{n.porque}</dd></div>
              <div><dt>Qué cambió</dt><dd>{n.cambio}</dd></div>
              <div><dt>Qué sigue</dt><dd>{n.siguiente}</dd></div>
            </dl>
          ) : (
            <p>El programa está en pausa y no se ha ejecutado ninguna línea. Antes de avanzar, lee el código y anticipa el primer cambio.</p>
          )}
        </section>
        <p className="sr-only" aria-live="polite">{anuncio}</p>
      </main>

      {exploracion && (
        <div className="exploracion">
          {inspeccion}
        </div>
      )}

      <footer className="controles">
        <div className="botones">
          <button type="button" onClick={() => (cursor > 0 || reproduciendo) && despachar({ tipo: 'reiniciar' })} aria-disabled={cursor === 0 && !reproduciendo}>
            <Icono nombre="reiniciar" />Reiniciar
          </button>
          <button type="button" onClick={() => cursor > 0 && despachar({ tipo: 'retroceder' })} aria-disabled={cursor === 0}>
            <Icono nombre="retroceder" />Retroceder
          </button>
          <button type="button" className="principal reproductor" onClick={() => (reproduciendo || alFinal || puedeAvanzar) && alternarReproduccion()} aria-disabled={!reproduciendo && !alFinal && !puedeAvanzar}>
            <Icono nombre={reproduciendo ? 'pausar' : alFinal ? 'repetir' : 'reproducir'} />
            {reproduciendo ? 'Pausar' : alFinal ? 'Repetir' : 'Reproducir'}
          </button>
          <button type="button" onClick={() => puedeAvanzar && despachar({ tipo: 'avanzar' })} aria-disabled={!puedeAvanzar}>
            <Icono nombre="avanzar" />Avanzar
          </button>
        </div>
        <label className="paso">
          <span aria-hidden="true">{bloqueada ? `Paso ${cursor}` : `Paso ${cursor} de ${total}`}</span>
          <input
            type="range"
            aria-label="Paso"
            aria-valuetext={bloqueada ? `Paso ${cursor}` : `Paso ${cursor} de ${total}`}
            min={0}
            max={maximo}
            step={1}
            value={cursor}
            onChange={(e) => despachar({ tipo: 'saltar', paso: Number(e.target.value) })}
          />
        </label>
        <label>
          <span>Velocidad</span>
          <select value={velocidad} onChange={(e) => despachar({ tipo: 'velocidad', valor: Number(e.target.value) as 0.5 | 1 | 2 })}>
            <option value={0.5}>0,5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </label>
        {modo !== 'evaluacion' && (
          <label className="casilla">
            <input
              type="checkbox"
              checked={sesion.pausarEnPrediccion}
              onChange={(e) => despachar({ tipo: 'pausar-en-prediccion', valor: e.target.checked })}
            />
            <span>Pausar en la predicción</span>
          </label>
        )}
        <p className="simulacion">Simulación de Python; los 11 programas se contrastaron con CPython</p>
      </footer>

    </div>
  );
}
