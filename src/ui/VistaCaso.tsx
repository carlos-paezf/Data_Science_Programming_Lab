import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import {
  comparacionDisponible, estadoEn, faseDe, generarTraza, indicesNegativosVisibles, limite, lineasDe, operacionEn, principalDe, puntoPrediccion,
  type AccionSesion, type Sesion,
} from '../domain';
import { capitulos, listado } from '../content';
import { AyudaCaso, AyudaDocente } from './Ayuda';
import Barra from './Barra';
import Cabecera, { type Cajon } from './Cabecera';
import Codigo from './Codigo';
import Comparador from './Comparador';
import { describirEstado } from './descripcion';
import Detalles from './Detalles';
import Dialogo from './Dialogo';
import { esTactil, usarGuardaDoble } from './doble';
import Escenario from './Escenario';
import Opciones from './Opciones';
import PanelFase from './PanelFase';
import { esperaTrasPaso, PRIMER_PASO_MS } from './ritmo';
import { mostrarConLoMinimo, todoALaVista, useAlaVista, useMedida } from './useAlaVista';
import ZonaPregunta from './ZonaPregunta';

interface Props {
  sesion: Sesion;
  despachar(a: AccionSesion): void;
  enlace: string;
}

const NOMBRES_CAJON: Record<Cajon, string> = { ayuda: 'Ayuda', docente: 'Ayuda para el docente', opciones: 'Opciones' };
const SIN_COPIA = 'No se pudo copiar. Selecciona el enlace y cópialo.';
const ELIGE = 'Elige una opción para comprobarla.';
let tamanoRecordado = 100;
/** Cuánto debe llevar ofrecida una acción que abandona el ejercicio para que un gesto la active. */
const ESPERA_CAMBIO_MS = 700;

const todos = (selector: string) => Array.from(document.querySelectorAll(selector));
const DATOS_CAMBIADOS = '.caso > main .escenario :is(.celda.cambio, .celda.fantasma, .nombre.nuevo, .salida.cambio, .excepcion)';

export default function VistaCaso({ sesion, despachar, enlace }: Props) {
  const { capituloId, varianteId, cursor, modo, reproduciendo, velocidad } = sesion;
  const capitulo = capitulos.find((c) => c.id === capituloId);
  const variante = capitulo?.variantes.find((v) => v.id === varianteId);
  if (!capitulo || !variante) throw new Error('El capítulo o la variante de la sesión no existen');

  const traza = useMemo(() => generarTraza(capituloId, varianteId), [capituloId, varianteId]);
  const lineas = useMemo(() => listado(capituloId, varianteId), [capituloId, varianteId]);
  const estado = estadoEn(traza, cursor);
  const operacion = operacionEn(traza, cursor);
  const previo = cursor > 0 ? estadoEn(traza, cursor - 1) : null;
  const fase = faseDe(sesion);
  const principal = principalDe(sesion);
  const punto = puntoPrediccion(capituloId, varianteId);
  const total = traza.pasos.length;
  const programa = lineasDe(sesion);
  const maximo = limite(sesion);
  const alFinal = total > 0 && cursor >= total;
  const evaluacion = modo === 'evaluacion';
  // La predicción sigue sin resolver: no se cuentan cosas ni se anticipan cambios.
  const pendiente = cursor <= punto && (modo === 'presentacion' || sesion.resolucion === 'pendiente');
  const resuelta = modo === 'presentacion' ? cursor > punto : sesion.resolucion !== 'pendiente';
  const enPausa = fase === 'pregunta';
  const negativos = indicesNegativosVisibles(traza, cursor);
  const comparable = variante.comparacion !== undefined && comparacionDisponible(sesion);

  usarGuardaDoble();
  const [tamano, setTamano] = useState(tamanoRecordado);
  const [cajon, setCajon] = useState<Cajon | null>(null);
  const [comparando, setComparando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enlaceManual, setEnlaceManual] = useState(false);
  /** Paso al que se llegó avanzando: solo ese se anima. */
  const [animado, setAnimado] = useState<string | null>(null);
  /** Paso avanzado cuyo dato cambiado aún no se ha visto entero. */
  const [sinVer, setSinVer] = useState<string | null>(null);
  /** Datos de ese paso que ya se vieron o a los que ya se llevó, cada uno por separado. */
  const [vistos, setVistos] = useState<{ clave: string; cuales: readonly number[] }>({ clave: '', cuales: [] });
  /** Cierre cuya idea clave ya se vio entera: la acción principal no vuelve a ofrecerla. */
  const [ideaVista, setIdeaVista] = useState<string | null>(null);
  const abridor = useRef<HTMLElement | null>(null);
  const compararRef = useRef<HTMLButtonElement>(null);
  const focoPedido = useRef<'pregunta' | 'respuesta' | null>(null);
  /** Tanda de pulsaciones seguidas en curso sobre la acción principal: cuándo fue la última y con qué clase de acción empezó. */
  const tanda = useRef({ t: -Infinity, clase: '' });
  /** Desde cuándo se ofrece la acción principal actual, y qué había al apoyar el dedo o la tecla. */
  const ofrecida = useRef({ clave: '', desde: 0 });
  const apoyo = useRef<{ texto: string; madura: boolean } | null>(null);
  const compararConFoco = useRef(false);

  const clavePaso = `${capituloId}/${varianteId}/${cursor}`;
  const animar = animado === clavePaso && !cajon && !comparando;

  const enviar = (a: AccionSesion) => {
    if (a.tipo === 'avanzar' || a.tipo === 'tic') {
      if (cursor < maximo) {
        const clave = `${capituloId}/${varianteId}/${cursor + 1}`;
        setAnimado(clave);
        setSinVer(clave);
        setVistos({ clave: '', cuales: [] });
      }
    } else if (a.tipo !== 'pausar' && a.tipo !== 'velocidad' && a.tipo !== 'elegir' && a.tipo !== 'pedir-pista' && a.tipo !== 'pausar-en-prediccion') {
      setAnimado(null);
      setSinVer(null);
    }
    if (a.tipo === 'comprobar' || a.tipo === 'ver-explicacion') focoPedido.current = 'respuesta';
    else if (a.tipo === 'reintentar' || a.tipo === 'volver-a-estudiar') focoPedido.current = 'pregunta';
    if (a.tipo !== 'pausar') setMensaje(null);
    if (document.activeElement === compararRef.current) compararConFoco.current = true;
    despachar(a);
  };
  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;

  /** Cambia de ejercicio y lleva el foco a la pregunta, con la página arriba. */
  const cambiarEjercicio = (a: AccionSesion) => {
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    setCajon(null);
    focoPedido.current = 'pregunta';
    enviar(a);
  };

  useLayoutEffect(() => {
    // El botón de comparar desaparece al retroceder: su foco pasa al diagrama que lo contenía.
    if (compararConFoco.current) {
      compararConFoco.current = false;
      if (!compararRef.current?.isConnected && document.activeElement === document.body) document.querySelector<HTMLElement>('.caso .escenario')?.focus({ preventScroll: true });
    }
    const destino = focoPedido.current;
    if (!destino) return;
    focoPedido.current = null;
    if (destino === 'pregunta') {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('.pregunta-vigente')?.focus({ preventScroll: true });
    } else {
      document.querySelector<HTMLElement>('.panel-fase .eleccion')?.focus({ preventScroll: true });
      mostrarConLoMinimo(todos('.panel-fase [data-clave]'));
    }
  }, [sesion]);

  // Atrás o una dirección nueva cierran cualquier diálogo, también si el ejercicio es el mismo. Los cambios
  // hechos dentro de la página reescriben la dirección sin este aviso. El foco va al título: el control que
  // abrió el diálogo puede no existir en la vista de destino.
  useEffect(() => {
    const alNavegar = () => {
      const dialogo = document.querySelector<HTMLDialogElement>('dialog.cajon');
      if (!dialogo) return;
      abridor.current = null;
      dialogo.close();
      flushSync(() => {
        setCajon(null);
        setComparando(false);
        setMensaje(null);
        setEnlaceManual(false);
      });
      document.querySelector<HTMLElement>('h1')?.focus();
    };
    window.addEventListener('hashchange', alNavegar);
    return () => window.removeEventListener('hashchange', alNavegar);
  }, []);

  useEffect(() => {
    setCajon(null);
    setComparando(false);
    setMensaje(null);
    setEnlaceManual(false);
  }, [capituloId, varianteId, evaluacion]);

  useEffect(() => {
    if (!mensaje || cajon) return;
    const id = window.setTimeout(() => setMensaje(null), 5000);
    return () => window.clearTimeout(id);
  }, [mensaje, cajon]);

  const huboTic = useRef(false);
  useEffect(() => {
    if (!reproduciendo) {
      huboTic.current = false;
      return;
    }
    const espera = huboTic.current ? esperaTrasPaso(operacion?.narracion.frase ?? '', velocidad) : PRIMER_PASO_MS;
    const id = window.setTimeout(() => {
      huboTic.current = true;
      enviarRef.current({ tipo: 'tic' });
    }, espera);
    return () => window.clearTimeout(id);
  }, [reproduciendo, velocidad, cursor, operacion]);

  const opcionesALaVista = useAlaVista(() => todos('.caso .panel-fase .opcion').slice(1, 2));
  const ideaALaVista = useAlaVista(() => todos('.caso [data-idea]'));
  // Sin memoria, tabular hasta la acción principal desplaza la página, oculta la idea y nunca se llega a la variante siguiente.
  useEffect(() => {
    if (fase !== 'cierre') setIdeaVista(null);
    else if (ideaVista !== clavePaso && todoALaVista(todos('.caso [data-idea]'))) setIdeaVista(clavePaso);
  }, [fase, ideaVista, clavePaso, ideaALaVista]);
  // Un carácter por dato cambiado: «1» si se ve entero. Puede que no quepan juntos, así que cada uno cuenta aparte.
  const aLaVista = useMedida(() => todos(DATOS_CAMBIADOS).map((e) => (todoALaVista([e]) ? '1' : '0')).join(''), '');
  const yaVistos = vistos.clave === clavePaso ? vistos.cuales : [];
  const darPorVistos = (nuevos: readonly number[]) => {
    const cuales = [...new Set([...yaVistos, ...nuevos])];
    if (cuales.length >= todos(DATOS_CAMBIADOS).length) setSinVer(null);
    else if (cuales.length > yaVistos.length) setVistos({ clave: clavePaso, cuales });
  };
  // Se mide de nuevo: el estado del gancho puede ser del paso anterior.
  useEffect(() => {
    if (sinVer === clavePaso) darPorVistos(todos(DATOS_CAMBIADOS).flatMap((e, i) => (todoALaVista([e]) ? [i] : [])));
  }, [sinVer, clavePaso, aLaVista, vistos]);
  const verCambio =
    sinVer === clavePaso && fase !== 'pregunta' && fase !== 'inicio' && [...aLaVista].some((v, i) => v === '0' && !yaVistos.includes(i));
  const irAlCambio = () => {
    const datos = todos(DATOS_CAMBIADOS);
    const i = datos.findIndex((e, n) => !yaVistos.includes(n) && !todoALaVista([e]));
    if (i < 0) return;
    datos[i]!.scrollIntoView({ block: 'center' });
    document.querySelector<HTMLElement>('.caso .escenario')?.focus({ preventScroll: true });
    // Llevado allí cuenta como visto, aunque el dato sea más alto que el hueco.
    darPorVistos([i]);
  };

  // Rótulos que la medida de la pantalla puede intercambiar. La barra reserva el alto de todos: si cambiara
  // de alto al cambiar de rótulo, la medida se desharía a sí misma sin fin.
  const rotulos =
    principal.tipo === 'comprobar'
      ? ['Ir a las opciones', 'Comprobar mi respuesta']
      : fase === 'cierre'
        ? ['Ver la idea clave', principal.tipo === 'siguiente' ? principal.texto : 'Elegir otro caso']
        : [];

  // La acción principal: una por estado, decidida por el motor. La vista solo añade dos pasos de lectura.
  const accion: { tipo: string; texto: string; hacer(): void } =
    principal.tipo === 'comprobar' && principal.falta && !opcionesALaVista
      ? {
          tipo: 'ir-opciones',
          texto: 'Ir a las opciones',
          hacer: () => {
            const radios = todos('.panel-fase .opcion input') as HTMLInputElement[];
            radios[0]?.focus({ preventScroll: true });
            radios[0]?.closest('[role="radiogroup"]')?.scrollIntoView({ block: 'nearest' });
            radios[1]?.closest('label')?.scrollIntoView({ block: 'nearest' });
          },
        }
      : principal.tipo === 'comprobar'
        ? {
            tipo: 'comprobar',
            texto: 'Comprobar mi respuesta',
            hacer: () => {
              if (!principal.falta) return enviar({ tipo: 'comprobar' });
              setMensaje(ELIGE);
              document.querySelector<HTMLInputElement>('.panel-fase .opcion input')?.focus();
            },
          }
        : principal.tipo === 'avanzar'
          ? { tipo: 'avanzar', texto: `Ejecutar línea ${principal.linea}`, hacer: () => enviar({ tipo: 'avanzar' }) }
          : fase === 'cierre' && !ideaALaVista && ideaVista !== clavePaso
            ? {
                tipo: 'ver-idea',
                texto: 'Ver la idea clave',
                hacer: () => {
                  const idea = document.querySelector<HTMLElement>('.caso [data-idea]');
                  idea?.focus({ preventScroll: true });
                  idea?.scrollIntoView({ block: 'nearest' });
                  // Aunque sea más alta que el hueco, ya se llevó allí: el botón cede el paso.
                  setIdeaVista(clavePaso);
                },
              }
            : principal.tipo === 'siguiente'
              ? { tipo: 'siguiente', texto: principal.texto, hacer: () => cambiarEjercicio({ tipo: 'variante', id: principal.varianteId }) }
              : {
                  tipo: 'otro-caso',
                  texto: 'Elegir otro caso',
                  hacer: () => {
                    window.location.hash = '#/';
                  },
                };
  const claveAccion = `${capituloId}/${varianteId}/${accion.tipo}`;
  useLayoutEffect(() => {
    if (ofrecida.current.clave !== claveAccion) ofrecida.current = { clave: claveAccion, desde: performance.now() };
  }, [claveAccion]);
  const madura = () => performance.now() - ofrecida.current.desde >= ESPERA_CAMBIO_MS;
  const apoyarPrincipal = () => {
    apoyo.current = { texto: accion.texto, madura: madura() };
  };
  const activarPrincipal = (clics: number) => {
    const alApoyar = apoyo.current;
    apoyo.current = null;
    // Una tanda de pulsaciones seguidas solo hace lo mismo con lo que empezó: ni comprobar encadena ejecutar, ni
    // ejecutar cruza la pausa o cambia de ejercicio. Para otra cosa hay que parar. El navegador cuenta los clics
    // seguidos del ratón; con el dedo no siempre, así que se mide el tiempo desde el toque anterior.
    const ahora = performance.now();
    const clase = `${accion.tipo}/${enPausa}`;
    const sigue = clics > 1 || (clics > 0 && esTactil() && ahora - tanda.current.t < 500);
    tanda.current = { t: ahora, clase: sigue ? tanda.current.clase : clase };
    if (tanda.current.clase !== clase) return;
    // El botón puede cambiar de acción entre apoyar y soltar: entonces el gesto no iba por lo que ahora dice.
    if (alApoyar && alApoyar.texto !== accion.texto) return;
    // Cambiar de ejercicio no tiene vuelta: solo si ya llevaba un rato ofreciéndose.
    if ((accion.tipo === 'siguiente' || accion.tipo === 'otro-caso') && !(alApoyar ? alApoyar.madura : madura())) return;
    accion.hacer();
  };

  const cerrarCajon = () => {
    // Fuera del diálogo todo está inerte: primero se cierra y después se devuelve el foco.
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    setCajon(null);
    setMensaje(null);
    setEnlaceManual(false);
    abridor.current?.focus();
  };
  const abrir = (cual: Cajon) => (e: MouseEvent<HTMLButtonElement>) => {
    abridor.current = e.currentTarget;
    if (reproduciendo) despachar({ tipo: 'pausar' });
    setAnimado(null);
    setMensaje(null);
    setEnlaceManual(false);
    setCajon(cual);
  };
  const cerrarComparacion = () => {
    document.querySelector<HTMLDialogElement>('dialog.cajon')?.close();
    // El botón está dentro del diagrama, oculto mientras se compara: hay que mostrarlo antes de enfocarlo.
    flushSync(() => setComparando(false));
    compararRef.current?.focus();
  };
  const alternarPantalla = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setMensaje(
        window.matchMedia('(pointer: coarse)').matches
          ? 'La pantalla completa no está disponible. Gira el dispositivo o reduce el tamaño del texto.'
          : 'La pantalla completa no está disponible. Usa la tecla F11 del navegador.',
      );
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
    // Con un diálogo abierto mandan sus propias teclas.
    if (cajon || comparando || e.ctrlKey || e.altKey || e.metaKey) return;
    const destino = e.target instanceof Element ? e.target : null;
    if (destino?.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (e.key === ' ') {
      if (destino?.closest('button, a, summary')) return;
      e.preventDefault();
      if (!e.repeat) alternarReproduccion();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      // Una tecla mantenida no cruza la pausa de predicción.
      if (!(e.repeat && enPausa)) enviar({ tipo: 'avanzar' });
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

  const contador = cursor === 0 ? `Sin ejecutar · ${programa} líneas` : `Línea ${cursor} de ${programa}`;

  // La región viva se construye con la misma fase que lo visible.
  const elegida = variante.prediccion.opciones.find((o) => o.id === sesion.opcionElegida);
  const ejecutada = operacion ? `Se ejecutó la línea ${operacion.sentencia.slice(1)}.` : '';
  const anuncio = reproduciendo
    ? ''
    : fase === 'pregunta'
      ? `${ejecutada} ${variante.prediccion.pregunta}`.trim()
      : fase === 'respuesta'
        ? elegida
          ? elegida.correcta ? 'Correcta.' : 'No es correcta.'
          : 'Viste la explicación sin responder.'
        : !operacion
          ? ''
          : fase === 'cierre'
            ? `${ejecutada} ${estado.excepcion ? 'El programa se detuvo.' : 'Programa terminado.'} ${describirEstado(estado, negativos)}`
            : `${ejecutada} ${describirEstado(estado, negativos)}`;

  const activa = operacion?.sentencia ?? null;
  const par = cursor === 0 ? 0 : cursor >= programa ? programa - 2 : cursor - 1;

  return (
    <div
      className={`dspl caso t-${tamano} modo-${modo}`}
      // Una tecla mantenida no repite ni encadena botones.
      onKeyDownCapture={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target as Element).closest('button, a, summary')) e.preventDefault();
      }}
    >
      <Cabecera
        capitulo={capitulo}
        variante={variante}
        sesion={sesion}
        cajon={cajon}
        abrir={abrir}
        despachar={enviar}
        onVolverAEstudiar={() => cambiarEjercicio({ tipo: 'volver-a-estudiar' })}
      />

      {cajon && (
        <Dialogo key={cajon} nombre={NOMBRES_CAJON[cajon]} onCerrar={cerrarCajon}>
          {cajon === 'ayuda' && <AyudaCaso capitulo={capitulo} variante={variante} resuelta={resuelta} />}
          {cajon === 'docente' && <AyudaDocente capitulo={capitulo} proposito={variante.proposito} comparable={variante.comparacion !== undefined} />}
          {cajon === 'opciones' && (
            <Opciones
              sesion={sesion}
              despachar={enviar}
              onAutoevaluar={() => cambiarEjercicio({ tipo: 'modo', id: 'evaluacion' })}
              tamano={tamano}
              onTamano={(t) => {
                tamanoRecordado = t;
                setTamano(t);
              }}
              onCopiar={copiar}
              onPantalla={alternarPantalla}
              mensaje={mensaje}
              enlace={enlace}
              enlaceManual={enlaceManual}
            />
          )}
        </Dialogo>
      )}

      {comparando && !evaluacion && variante.comparacion && <Comparador sesion={sesion} onCerrar={cerrarComparacion} />}

      <main>
        <div className="rejilla">
          <ZonaPregunta capitulo={capitulo} variante={variante} sesion={sesion} />
          <Codigo
            key={`${capituloId}/${varianteId}`}
            lineas={lineas}
            activa={comparando ? null : activa}
            proxima={cursor === 0 && !comparando ? 'L1' : null}
            error={comparando ? null : (estado.excepcion?.sentencia ?? null)}
            anotacion={
              !(evaluacion && sesion.resolucion === 'pendiente') && activa && variante.anotaciones[activa]
                ? `${variante.anotaciones[activa]}${operacion?.desenlace === 'excepcion' ? ' No se completó.' : ''}`
                : null
            }
            par={par}
            anotaciones={variante.anotaciones}
          />
          <Escenario
            key={`${capituloId}/${capitulo.variantes.indexOf(variante)}`}
            capitulo={capituloId}
            estado={estado}
            operacion={operacion}
            neutro={enPausa}
            negativos={negativos}
            animar={animar}
            velocidad={velocidad}
            cubierto={comparando}
            accion={
              !comparable ? (
                // El sitio se guarda desde el principio: al aparecer el botón nada se desplaza.
                variante.comparacion && !evaluacion && <span className="hueco-comparar medida" data-hueco={variante.comparacion.texto} aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  ref={compararRef}
                  className="comparar"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setAnimado(null);
                    setComparando(true);
                  }}
                >
                  {variante.comparacion!.texto}
                </button>
              )
            }
          />
          <PanelFase
            key={`${varianteId}/${fase}`}
            fase={fase}
            capitulo={capitulo}
            variante={variante}
            sesion={sesion}
            estado={estado}
            operacion={operacion}
            principal={principal}
            comparable={comparable}
            despachar={enviar}
          />
          {!(evaluacion && sesion.resolucion === 'pendiente') && (
            <Detalles estado={estado} antes={previo} pasos={traza.pasos.slice(0, cursor)} lineas={lineas} pendiente={pendiente} ritmo={{ animar, velocidad, operacion }} />
          )}
        </div>
        <p className="sr-only" aria-live="polite">{anuncio}</p>
      </main>

      <Barra
        principal={{ texto: accion.texto, icono: accion.tipo === 'avanzar', onApoyar: apoyarPrincipal, onActivar: activarPrincipal, reservas: rotulos.filter((r) => r !== accion.texto) }}
        onRetroceder={() => cursor > 0 && enviar({ tipo: 'retroceder' })}
        sinAtras={cursor === 0}
        contador={contador}
        onVerCambio={verCambio ? irAlCambio : null}
        onReiniciar={() => (cursor > 0 || reproduciendo) && enviar({ tipo: 'reiniciar' })}
        sinReinicio={cursor === 0 && !reproduciendo}
        reproduciendo={reproduciendo}
        alFinal={alFinal}
        sinReproduccion={!reproduciendo && !alFinal && cursor >= maximo}
        onReproducir={() => (reproduciendo || alFinal || cursor < maximo) && alternarReproduccion()}
        maximo={programa}
        cursor={cursor}
        onSaltar={(paso) => enviar({ tipo: 'saltar', paso })}
        enPausa={enPausa}
        aviso={cajon ? null : mensaje}
        oculta={comparando}
      />
    </div>
  );
}
