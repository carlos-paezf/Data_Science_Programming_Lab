import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  comparacionDisponible, estadoEn, generarTraza, limite, lineasDe, operacionEn, puntoPrediccion,
  type AccionSesion, type ModoId, type Sesion,
} from '../domain';
import { capitulos, listado } from '../content';
import Escenario from './Escenario';
import Codigo from './Codigo';
import PanelPrediccion from './PanelPrediccion';
import { AntesDespues, AyudaDocente, GuiaRepaso, Historial, Inspector, Opciones } from './Paneles';
import Comparador from './Comparador';
import { esperaTrasPaso, PRIMER_PASO_MS } from './ritmo';
import { describirEstado } from './descripcion';
import Icono from './iconos';
import Dialogo from './Dialogo';
import { esSegundoClic, usarGuardaDoble } from './doble';
import useMovil from './useMovil';

interface Props {
  sesion: Sesion;
  despachar(a: AccionSesion): void;
  enlace: string;
  aviso: string | null;
  /** Se pidió la evaluación de otra versión mientras esta sigue bloqueada. */
  conflicto?: { version: string; enlace: string } | null;
  irACapitulo(id: string): void;
}

const MODOS: readonly [ModoId, string][] = [
  ['presentacion', 'Presentación'],
  ['exploracion', 'Exploración'],
];
const TAMANOS = [85, 100, 115, 140];
type Cajon = 'guia' | 'ayuda' | 'opciones';
const NOMBRES_CAJON: Record<Cajon, string> = { guia: 'Guía de repaso', ayuda: 'Ayuda para el docente', opciones: 'Opciones' };
const SIN_COPIA = 'No se pudo copiar. Selecciona el enlace y cópialo.';
let tamanoRecordado = 100;

export default function VistaCaso({ sesion, despachar, enlace, aviso, conflicto = null, irACapitulo }: Props) {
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
  const programa = lineasDe(sesion);
  const maximo = limite(sesion);
  const alFinal = !bloqueada && total > 0 && cursor >= total;
  const puedeAvanzar = cursor < maximo;
  const detenido = alFinal && Boolean(estado.excepcion);
  const rotuloPrincipal = puedeAvanzar
    ? `Ejecutar línea ${cursor + 1}`
    : bloqueada
      ? 'Responde para continuar'
      : detenido
        ? 'Programa detenido'
        : 'Programa terminado';
  const negativos = cursor >= 3;
  const prediccion = variante.prediccion;
  const enPausaDePrediccion =
    !bloqueada && modo !== 'evaluacion' && sesion.pausarEnPrediccion && !reproduciendo &&
    cursor > 0 && operacion?.sentencia === prediccion.pausaTras;

  usarGuardaDoble();
  /** Si el gesto en curso sobre «Ejecutar» empezó en la pausa: su segundo clic no ejecuta otra línea. */
  const gestoEnPausa = useRef(false);
  const movil = useMovil();
  const [tamano, setTamano] = useState(tamanoRecordado);
  const [cajon, setCajon] = useState<Cajon | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enlaceManual, setEnlaceManual] = useState(false);
  const abridor = useRef<HTMLElement | null>(null);
  const copiarRef = useRef<HTMLButtonElement>(null);
  const principalRef = useRef<HTMLButtonElement>(null);
  const compararRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const radios = useRef<HTMLFieldSetElement>(null);
  const salio = useRef(false);
  const [comparando, setComparando] = useState(false);
  const [menu, setMenu] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  /** Paso al que se llegó avanzando: solo ese se anima. */
  const [animado, setAnimado] = useState<string | null>(null);
  const panelPrediccion = useRef<HTMLDivElement>(null);
  const [recienRevelada, setRecienRevelada] = useState(false);
  const [avisoVisible, setAvisoVisible] = useState<string | null>(null);
  const claveCaso = `${capituloId}/${varianteId}`;
  const previa = useRef({ claveCaso, capituloId, modo, evaluacion: sesion.evaluacion });

  const animar = animado === `${claveCaso}/${cursor}` && !cajon && !comparando;
  const enviar = (a: AccionSesion) => {
    if (a.tipo === 'avanzar' || a.tipo === 'tic') {
      if (puedeAvanzar) setAnimado(`${claveCaso}/${cursor + 1}`);
    } else if (a.tipo !== 'pausar' && a.tipo !== 'velocidad' && a.tipo !== 'elegir' && a.tipo !== 'pausar-en-prediccion') {
      setAnimado(null);
    }
    despachar(a);
  };
  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;

  // Cambios dentro del mismo caso: anunciar la revelación una sola vez y llevar el foco al entrar en evaluación.
  useEffect(() => {
    const antes = previa.current;
    previa.current = { claveCaso, capituloId, modo, evaluacion: sesion.evaluacion };
    setRecienRevelada(antes.claveCaso === claveCaso && antes.evaluacion === 'bloqueada' && sesion.evaluacion === 'revelada');
    if (antes.capituloId === capituloId && antes.modo !== 'evaluacion' && modo === 'evaluacion' && bloqueada) {
      panelPrediccion.current?.querySelector<HTMLElement>('.pregunta-prediccion')?.focus();
    }
    if (salio.current && modo === 'presentacion') {
      salio.current = false;
      const radio = radios.current?.querySelector<HTMLInputElement>('input:checked');
      // En móvil el menú se recoge al salir: el foco va a su botón.
      if (radio?.checkVisibility() && !menuRef.current?.checkVisibility()) radio.focus();
      else menuRef.current?.focus();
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
    setComparando(false);
    setFallo(null);
  }, [capituloId, varianteId, modo, sesion.evaluacion]);
  useEffect(() => setMenu(false), [capituloId, modo]);

  useEffect(() => {
    if (!mensaje) return;
    const id = window.setTimeout(() => setMensaje(null), 4000);
    return () => window.clearTimeout(id);
  }, [mensaje]);

  const hubTic = useRef(false);
  useEffect(() => {
    if (!reproduciendo) {
      hubTic.current = false;
      return;
    }
    const espera = hubTic.current ? esperaTrasPaso(operacion?.narracion.frase ?? '', velocidad) : PRIMER_PASO_MS;
    const id = window.setTimeout(() => {
      hubTic.current = true;
      enviarRef.current({ tipo: 'tic' });
    }, espera);
    return () => window.clearTimeout(id);
  }, [reproduciendo, velocidad, cursor, operacion]);

  const cerrarCajon = () => {
    // Fuera del diálogo todo está inerte: primero se cierra y después se devuelve el foco.
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    setCajon(null);
    abridor.current?.focus();
  };
  const abrir = (cual: Cajon) => (e: React.MouseEvent<HTMLButtonElement>) => {
    abridor.current = e.currentTarget;
    if (reproduciendo) despachar({ tipo: 'pausar' });
    setAnimado(null);
    setFallo(null);
    setCajon(cual);
  };
  const abrirComparacion = () => {
    setAnimado(null);
    setComparando(true);
  };
  const cerrarComparacion = () => {
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    setComparando(false);
    compararRef.current?.focus();
  };
  const cerrarEnlace = () => {
    setEnlaceManual(false);
    setMensaje(null);
    // En móvil «Copiar enlace» puede estar recogido en el menú.
    if (copiarRef.current?.checkVisibility()) copiarRef.current.focus();
    else menuRef.current?.focus();
  };
  const alternarPantalla = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      const texto = 'La pantalla completa no está disponible. Usa la tecla F11 del navegador.';
      // Dentro de Opciones y también fuera, para que siga a la vista al cerrarlo.
      setFallo(texto);
      setMensaje(texto);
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
  const alternarReproduccion = () => enviar({ tipo: reproduciendo ? 'pausar' : 'reproducir' });

  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  teclas.current = (e) => {
    // Con el diálogo abierto mandan sus propias teclas.
    if (cajon || comparando || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      if (enlaceManual) cerrarEnlace();
      setConfirmando(false);
      if (menu) {
        setMenu(false);
        menuRef.current?.focus();
      }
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
      // Una tecla mantenida no cruza la pausa de predicción.
      if (!(e.repeat && enPausaDePrediccion)) enviar({ tipo: 'avanzar' });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      enviar({ tipo: 'retroceder' });
    } else if (e.key === 'r' || e.key === 'R') enviar({ tipo: 'reiniciar' });
    else if (e.key === 'f' || e.key === 'F') void alternarPantalla();
  };
  useEffect(() => {
    const oir = (e: KeyboardEvent) => teclas.current(e);
    window.addEventListener('keydown', oir);
    return () => window.removeEventListener('keydown', oir);
  }, []);

  const contador = cursor === 0 ? (bloqueada ? 'Sin ejecutar' : `Sin ejecutar · ${programa} líneas`) : bloqueada ? `Línea ${cursor}` : `Línea ${cursor} de ${programa}`;
  const n = operacion?.narracion;
  const anuncio = recienRevelada
    ? 'Se reveló la respuesta.'
    : reproduciendo || !operacion
    ? ''
    : bloqueada
      ? `Se ejecutó ${operacion.sentencia}`
      : `Se ejecutó ${operacion.sentencia}. ${describirEstado(estado, negativos)}`;
  const indiceVariante = capitulo.variantes.indexOf(variante);
  const enEvaluacion = modo === 'evaluacion';
  const opcionesVariante = enEvaluacion ? [...capitulo.variantes].sort((a, b) => a.version.localeCompare(b.version)) : capitulo.variantes;
  const exploracion = modo === 'exploracion';
  const version = Number(variante.version);
  const conflictoVisible = bloqueada ? conflicto : null;
  const slotOcupado = enlaceManual || conflictoVisible !== null || (aviso !== null && enEvaluacion);
  const ensayo = !enEvaluacion && alFinal && estado.excepcion ? variante.ensayo : undefined;
  const conAcciones = !enEvaluacion && capitulo.variantes.some((v) => v.ensayo || v.comparacion);
  const gesto = detenido
    ? 'Las líneas siguientes no se ejecutan.'
    : alFinal
      ? 'El programa terminó.'
      : `Sigue: ejecutar la línea ${cursor + 1}.`;

  /** Huecos iguales en todas las variantes del capítulo: antes de ejecutar, ninguna se distingue. */
  const reservaCapitulo = (textos: (v: NonNullable<typeof variante>) => string[]) =>
    [...new Set(capitulo!.variantes.flatMap(textos))];

  // Hasta pasar el punto de la predicción, la guía no da reglas ni conclusiones.
  const pasada = cursor > puntoPrediccion(capituloId, varianteId);
  const inspeccion = (conCambio: boolean) => (
    <>
      <Inspector estado={estado} />
      <AntesDespues antes={cursor > 0 ? estadoEn(traza, cursor - 1) : null} despues={estado} />
      <Historial pasos={traza.pasos.slice(0, cursor)} conCambio={conCambio} />
    </>
  );

  return (
    <div
      className={`dspl caso t-${tamano} modo-${modo}${menu ? ' menu-abierto' : ''}`}
      // Una tecla mantenida no repite ni encadena botones.
      onKeyDownCapture={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target as Element).closest('button, a, summary')) e.preventDefault();
      }}
    >
      <header className="cabecera">
        <div className="titulo">
          <a className="volver" href="#/">
            <Icono nombre="volver" />
            Volver al índice
          </a>
          <h1 tabIndex={-1}>{capitulo.titulo}</h1>
        </div>
        {enEvaluacion && <p className="rotulo-evaluacion">Evaluación formativa · Versión {version}</p>}
        <button type="button" ref={menuRef} className="boton-menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          Variante, modo y ayuda
        </button>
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
              value={opcionesVariante.indexOf(variante)}
              onChange={(e) => {
                const elegida = opcionesVariante[Number(e.target.value)];
                if (elegida) enviar({ tipo: 'variante', id: elegida.id });
              }}
            >
              {opcionesVariante.map((v, i) => (
                <option key={i} value={i}>{bloqueada ? v.etiquetaNeutra : v.etiqueta}</option>
              ))}
            </select>
          </label>
          {!enEvaluacion && (
            <>
              <fieldset role="radiogroup" aria-label="Modo" className="modos" ref={radios}>
                {MODOS.map(([id, nombre]) => (
                  <label key={id}>
                    <input type="radio" name="modo" checked={modo === id} onChange={() => enviar({ tipo: 'modo', id })} />
                    <span>{nombre}</span>
                  </label>
                ))}
              </fieldset>
              <button type="button" onClick={() => enviar({ tipo: 'modo', id: 'evaluacion' })}>
                Iniciar evaluación
              </button>
            </>
          )}
          {enEvaluacion && !bloqueada && (
            <button
              type="button"
              onClick={() => {
                salio.current = true;
                enviar({ tipo: 'modo', id: 'presentacion' });
              }}
            >
              Salir de la evaluación
            </button>
          )}
        </div>
      </header>

      <div className="herramientas">
        <div className={enEvaluacion && !slotOcupado ? 'pregunta libre' : 'pregunta'}>
          {enlaceManual ? (
            // Ocupa el sitio de la consigna: no tapa controles ni desplaza la escena.
            <div className="enlace-manual">
              <span>No se pudo copiar:</span>
              <input readOnly value={enlace} aria-label="Enlace a esta página" onFocus={(e) => e.target.select()} autoFocus />
              <button type="button" onClick={cerrarEnlace}>Cerrar enlace</button>
            </div>
          ) : slotOcupado ? null : enEvaluacion ? null : movil ? (
            // En móvil la pregunta de la pausa ocupa el sitio de la consigna, reservado para la más
            // alta de las dos: el código y el diagrama no se mueven.
            <div className="enunciado">
              <p className={enPausaDePrediccion ? 'pregunta-prediccion' : 'consigna'}>
                {enPausaDePrediccion ? prediccion.pregunta : variante.consigna}
              </p>
              {reservaCapitulo((v) => [v.consigna]).map((t) => (
                <p key={t} className="consigna medida" data-hueco={t} aria-hidden="true" />
              ))}
              {reservaCapitulo((v) => [v.prediccion.pregunta]).map((t) => (
                <p key={t} className="pregunta-prediccion medida" data-hueco={t} aria-hidden="true" />
              ))}
            </div>
          ) : (
            <p className={enPausaDePrediccion ? 'consigna reservado' : 'consigna'}>{variante.consigna}</p>
          )}
          <div role="status">
            {conflictoVisible && !enlaceManual && (
              <p className="aviso-linea">
                Se pidió otra evaluación; sigue abierta esta.{' '}
                <a href={conflictoVisible.enlace} target="_blank" rel="noopener">
                  Abrir la evaluación de la Versión {Number(conflictoVisible.version)} en otra pestaña
                </a>
              </p>
            )}
            {avisoVisible && !conflictoVisible && !enlaceManual && <p className="aviso-linea">{avisoVisible}</p>}
            {/* El fallo al copiar ya se ve en el formulario; cualquier otro aviso va debajo, sin taparlo. */}
            {mensaje && (
              <p className={!enlaceManual ? 'mensaje' : mensaje === SIN_COPIA ? 'sr-only' : 'aviso-linea'}>{mensaje}</p>
            )}
          </div>
        </div>
        <div className="botones">
          {!bloqueada && (
            <>
              <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'guia'} onClick={abrir('guia')}>Guía de repaso</button>
              <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'ayuda'} onClick={abrir('ayuda')}>Ayuda docente</button>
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
          <button type="button" aria-haspopup="dialog" aria-expanded={cajon === 'opciones'} onClick={abrir('opciones')}>Opciones</button>
        </div>
      </div>

      {cajon && (!bloqueada || cajon === 'opciones') && (
        <Dialogo key={cajon} nombre={NOMBRES_CAJON[cajon]} onCerrar={cerrarCajon}>
          {cajon === 'guia' && (
            <GuiaRepaso
              capitulo={capitulo}
              narracion={enPausaDePrediccion ? null : (n ?? null)}
              conRegla={pasada}
            >
              {modo === 'presentacion' && inspeccion(pasada)}
            </GuiaRepaso>
          )}
          {cajon === 'ayuda' && <AyudaDocente capitulo={capitulo} proposito={variante.proposito} />}
          {cajon === 'opciones' && (
            <Opciones
              velocidad={velocidad}
              onVelocidad={(valor) => enviar({ tipo: 'velocidad', valor })}
              pausar={enEvaluacion ? null : sesion.pausarEnPrediccion}
              onPausar={(valor) => enviar({ tipo: 'pausar-en-prediccion', valor })}
              onPantalla={alternarPantalla}
              fallo={fallo}
            />
          )}
        </Dialogo>
      )}

      {comparando && !enEvaluacion && variante.comparacion && (
        <Comparador sesion={sesion} onCerrar={cerrarComparacion} />
      )}

      <main className={enEvaluacion ? `principal-caso con-prediccion ${sesion.evaluacion}` : 'principal-caso'}>
        <div className="lateral" ref={panelPrediccion}>
          <Codigo
            lineas={lineas}
            activa={comparando ? null : (operacion?.sentencia ?? null)}
            proxima={cursor === 0 && !comparando ? 'L1' : null}
            error={comparando ? null : (estado.excepcion?.sentencia ?? null)}
            anotacion={
              !bloqueada && operacion && variante.anotaciones[operacion.sentencia]
                ? `${variante.anotaciones[operacion.sentencia]}${operacion.desenlace === 'excepcion' ? ' No se completó.' : ''}`
                : null
            }
            // Las de todo el capítulo, con un renglón de margen para el aviso de una línea fallida:
            // la reserva no cambia con la variante ni dice cómo terminará.
            reserva={bloqueada ? [] : reservaCapitulo((v) => Object.values(v.anotaciones).map((t) => `${t}\n\u00a0`))}
          />
          {enEvaluacion && (
            <PanelPrediccion
              key={claveCaso}
              prediccion={prediccion}
              sesion={sesion}
              despachar={enviar}
              confirmando={confirmando}
              setConfirmando={setConfirmando}
              quedanPasos={puedeAvanzar}
            />
          )}
        </div>
        <Escenario
          key={`${capituloId}/${indiceVariante}`}
          estado={estado}
          previo={cursor > 0 ? estadoEn(traza, cursor - 1) : null}
          operacion={bloqueada ? null : operacion}
          datosPrevistos={variante.datosPrevistos}
          verPrevistos={cursor === 0}
          verEvidencia={cursor === maximo}
          capitulo={capituloId}
          evidencia={bloqueada ? prediccion.evidenciaVisible : null}
          verMetricas={!bloqueada}
          negativos={negativos}
          animar={animar}
          velocidad={velocidad}
          cubierto={comparando}
          huecosEvidencia={reservaCapitulo((v) => [v.prediccion.evidenciaVisible])}
        />

        <section
          className={['explicacion', enPausaDePrediccion && 'en-prediccion', conAcciones && 'con-acciones'].filter(Boolean).join(' ')}
          aria-label="Explicación"
        >
          <div>
            {bloqueada ? (
              <p>{operacion ? `Se ejecutó ${operacion.sentencia}. Observa el estado.` : 'Todavía no se ha ejecutado ninguna línea.'}</p>
            ) : enPausaDePrediccion ? (
              <div className="pausa">
                <h2>Predicción</h2>
                {!movil && <p className="pregunta-prediccion">{prediccion.pregunta}</p>}
                {operacion && <p className="secundario">Se ejecutó {operacion.sentencia}. Observa el diagrama.</p>}
              </div>
            ) : n ? (
              <>
                <p className="frase">{n.frase}</p>
                <p className="secundario">{gesto}</p>
              </>
            ) : (
              <p>Lee el código y anticipa el primer cambio. Después, ejecuta la línea 1.</p>
            )}
          </div>
          {conAcciones && (
            <div className="acciones-linea">
              {ensayo && (
                <button
                  type="button"
                  onClick={() => {
                    enviar({ tipo: 'variante', id: ensayo.varianteId });
                    principalRef.current?.focus();
                  }}
                >
                  {ensayo.texto}
                </button>
              )}
              {variante.comparacion && comparacionDisponible(sesion) && (
                <button type="button" ref={compararRef} aria-haspopup="dialog" onClick={abrirComparacion}>
                  {variante.comparacion.texto}
                </button>
              )}
            </div>
          )}
        </section>
        <p className="sr-only" aria-live="polite">{anuncio}</p>
      </main>

      {exploracion && (
        <div className="exploracion">
          {inspeccion(true)}
        </div>
      )}

      {/* Bajo la comparación queda inerte y tampoco se anuncia. */}
      <footer className="controles" aria-hidden={comparando || undefined}>
        <div className="botones">
          <button type="button" onClick={() => (cursor > 0 || reproduciendo) && enviar({ tipo: 'reiniciar' })} aria-disabled={cursor === 0 && !reproduciendo}>
            <Icono nombre="reiniciar" />Reiniciar
          </button>
          <button type="button" onClick={() => cursor > 0 && enviar({ tipo: 'retroceder' })} aria-disabled={cursor === 0}>
            <Icono nombre="retroceder" />Retroceder
          </button>
          <button type="button" ref={principalRef} className="principal ejecutar" onClick={() => {
              if (!esSegundoClic()) gestoEnPausa.current = enPausaDePrediccion;
              else if (enPausaDePrediccion || gestoEnPausa.current) return;
              if (puedeAvanzar) enviar({ tipo: 'avanzar' });
            }} aria-disabled={!puedeAvanzar}>
            {puedeAvanzar && <Icono nombre="avanzar" />}{rotuloPrincipal}
          </button>
          <button type="button" className="reproductor" onClick={() => (reproduciendo || alFinal || puedeAvanzar) && alternarReproduccion()} aria-disabled={!reproduciendo && !alFinal && !puedeAvanzar}>
            <Icono nombre={reproduciendo ? 'pausar' : alFinal ? 'repetir' : 'reproducir'} />
            {reproduciendo ? 'Pausar' : alFinal ? 'Repetir' : 'Reproducir'}
          </button>
        </div>
        <label className="paso">
          <span aria-hidden="true">{contador}</span>
          <input
            type="range"
            aria-label="Paso"
            aria-valuetext={contador}
            min={0}
            max={bloqueada ? maximo : programa}
            step={1}
            value={cursor}
            onKeyDown={(e) => {
              if (e.repeat && enPausaDePrediccion && ['ArrowRight', 'ArrowUp', 'PageUp', 'End'].includes(e.key)) e.preventDefault();
            }}
            onChange={(e) => enviar({ tipo: 'saltar', paso: Number(e.target.value) })}
          />
        </label>
      </footer>

    </div>
  );
}
