import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import {
  comparacionDisponible, contadorDe, decisionEn, estadoEn, explicacionDe, faseDe, generarTraza, indicesNegativosVisibles, limite, operacionEn, principalDe, puntoPrediccion,
  recorridoVisible, resuelta as estaResuelta, siguienteDe, textoDe,
  type AccionSesion, type Sesion,
} from '../domain';
import { capitulos, listado } from '../content';
import { AyudaCaso, AyudaDocente } from './Ayuda';
import Barra from './Barra';
import Cabecera, { type Cajon } from './Cabecera';
import Codigo, { visibles } from './Codigo';
import Comparador from './Comparador';
import { describirEstado } from './descripcion';
import Detalles from './Detalles';
import { ANTES_DE_NAVEGAR } from '../app/foco';
import Dialogo from './Dialogo';
import { esTactil, usarGuardaDoble } from './doble';
import Escenario from './Escenario';
import Opciones from './Opciones';
import PanelFase from './PanelFase';
import { esCompuesta, formaDe } from './medidas';
import { esperaTrasPaso, PRIMER_PASO_MS } from './ritmo';
import { deltaDeDesplazamiento, nucleoDeExplicacion } from './desplazamiento';
import { mostrarConLoMinimo, techoDeBarra, todoALaVista, useAlaVista, useMedida } from './useAlaVista';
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
const DATOS_CAMBIADOS =
  '.caso > main .escenario :is(.celda.cambio, .celda.fantasma, .nombre.nuevo, .devuelto.cambio, .senal.cambio, .salida.cambio, .excepcion)';
/** Lo que el paso lee o cambia, según las marcas del diagrama. */
const MARCAS_DEL_PASO =
  '.caso > main .escenario :is(.lee, .nuevo, .cambio, .rotulo-lee, .rotulo-cambio, .celda.fantasma, .excepcion)';

/**
 * Mide con la maqueta final: las entradas escalan su caja y la medida saldría encogida. Las animaciones se llevan
 * a su final y vuelven a su instante en la misma tarea, así que no se pinta nada intermedio ni se espera.
 */
function enMaquetaFinal<T>(medir: () => T): T {
  const animaciones = (document.getAnimations?.() ?? []).flatMap((a) => {
    const fin = a.effect?.getComputedTiming().endTime;
    return typeof fin === 'number' && Number.isFinite(fin) ? [{ a, fin, antes: a.currentTime ?? 0 }] : [];
  });
  for (const { a, fin } of animaciones) a.currentTime = fin;
  const medida = medir();
  for (const { a, antes } of animaciones) a.currentTime = antes;
  return medida;
}

/** Teclas que desplazan la página: quien las usa está leyendo. */
const TECLAS_DE_LECTURA = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

/**
 * R13: en una columna, tras un paso dado por la persona, el único desplazamiento de la página. Paso corriente:
 * lo marcado en el diagrama y, si cabe, la línea activa. Llegada a la pausa pendiente: la pregunta y la línea
 * y, si caben, las marcas. Al presentar, también en dos columnas: la
 * explicación (entera si cabe con las marcas; si no, su comienzo) y, si cabe, la línea. Sale solo de lo ya
 * dibujado, así que no anticipa nada.
 */
function mostrarLoDelPaso(enPausa: boolean, presentacion: boolean) {
  const escenario = document.querySelector('.caso > main .rejilla > .escenario');
  const barra = document.querySelector('.caso .barra');
  if (!escenario || !barra) return;
  const dosColumnas = getComputedStyle(escenario).gridColumnStart === '2';
  if (dosColumnas && !presentacion) return;
  const tramos = (elementos: Element[]) =>
    elementos
      .filter((e) => e.checkVisibility({ visibilityProperty: true }))
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.height > 1)
      .map((r) => ({ arriba: r.top, abajo: r.bottom }));
  const delta = enMaquetaFinal(() => {
    const marcas = tramos(todos(MARCAS_DEL_PASO));
    const linea = tramos(todos('.caso > main .codigo li.activa'));
    // Al presentar, un respiro sobre la barra para que el último renglón no quede pegado.
    const banda = techoDeBarra() - (presentacion ? 8 : 0);
    if (presentacion) {
      // De «Qué ocurrió»: el encabezado del panel y la frase son el comienzo; «Salida» es su último párrafo.
      const [titulo] = tramos(todos('.caso > main .panel-fase h2'));
      const [frase] = tramos(todos('.caso > main .panel-fase .frase'));
      const [salida] = tramos(todos('.caso > main .panel-fase .salida-del-paso'));
      if (!titulo || !frase || !salida) return deltaDeDesplazamiento(marcas, linea, banda);
      // «Sigue» cierra la explicación: entra si cabe con ella.
      const [sigue] = tramos(todos('.caso > main .panel-fase .sigue-linea'));
      const conSigue = sigue !== undefined && sigue.abajo - titulo.arriba <= banda;
      const entera = { arriba: titulo.arriba, abajo: conSigue ? sigue.abajo : salida.abajo };
      return deltaDeDesplazamiento(nucleoDeExplicacion({ arriba: titulo.arriba, abajo: frase.abajo }, entera, marcas, banda), linea, banda);
    }
    const consigna = enPausa ? [...tramos(todos('.caso > main .pregunta-vigente')), ...linea] : marcas;
    return deltaDeDesplazamiento(consigna, enPausa ? marcas : linea, banda);
  });
  if (delta) window.scrollBy(0, delta);
}

/**
 * En las formas que suelen caber enteras la página solo se mueve al retroceder, y solo si el borde de la
 * ventana dejó a medias una marca: lo justo para verla entera.
 */
function completarMarcaCortada() {
  const escenario = document.querySelector('.caso > main .rejilla > .escenario');
  if (!escenario || getComputedStyle(escenario).gridColumnStart === '2') return;
  const cortadas = enMaquetaFinal(() =>
    todos(MARCAS_DEL_PASO)
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.height > 1 && r.top < -1 && r.bottom > 0),
  );
  if (cortadas.length) window.scrollBy(0, Math.min(...cortadas.map((r) => r.top)) - 4);
}

export default function VistaCaso({ sesion, despachar, enlace }: Props) {
  const { capituloId, varianteId, cursor, modo, reproduciendo, velocidad } = sesion;
  const capitulo = capitulos.find((c) => c.id === capituloId);
  const variante = capitulo?.variantes.find((v) => v.id === varianteId);
  if (!capitulo || !variante) throw new Error('El capítulo o la variante de la sesión no existen');

  const traza = useMemo(() => generarTraza(capituloId, varianteId), [capituloId, varianteId]);
  const lineas = useMemo(() => listado(capituloId, varianteId), [capituloId, varianteId]);
  const estado = estadoEn(traza, cursor);
  const operacion = operacionEn(traza, cursor);
  const hechas = useMemo(() => traza.pasos.slice(0, cursor).map((p) => p.operacion), [traza, cursor]);
  const previo = cursor > 0 ? estadoEn(traza, cursor - 1) : null;
  const fase = faseDe(sesion);
  const principal = principalDe(sesion);
  const punto = puntoPrediccion(capituloId, varianteId);
  const total = traza.pasos.length;
  const maximo = limite(sesion);
  const alFinal = total > 0 && cursor >= total;
  const evaluacion = modo === 'evaluacion';
  const presentacion = modo === 'presentacion';
  const explicacion = presentacion ? explicacionDe(capituloId, varianteId, cursor) : null;
  const explicado = explicacion ? textoDe(explicacion) : '';
  // La predicción sigue sin resolver: no se cuentan cosas ni se anticipan cambios.
  const pendiente = !presentacion && cursor <= punto && sesion.resolucion === 'pendiente';
  const resuelta = estaResuelta(sesion);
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

  /** Qué pidió el último cambio de paso: la persona, la reproducción o nada que lleve a él. */
  const pasoDado = useRef<'persona' | 'tic' | null>(null);
  /** Al reproducir, la página sigue a la explicación hasta que la persona se mueve por su cuenta. */
  const siguiendo = useRef(true);
  useEffect(() => {
    // Gestos, no `scroll`: así el desplazamiento propio nunca se confunde con el de la persona.
    const soltar = (e: Event) => {
      const destino = e.target instanceof Element ? e.target : null;
      if (e.type === 'keydown' && !TECLAS_DE_LECTURA.includes((e as KeyboardEvent).key)) return;
      // El dedo que desliza desplaza la página desde cualquier sitio, también desde la barra; un toque no llega aquí.
      if ((e.type === 'click' || e.type === 'focusin') && !destino?.closest('.caso > main, .caso > .cabecera')) return;
      // La barra de desplazamiento de la ventana.
      if (e.type === 'pointerdown' && destino !== document.documentElement) return;
      siguiendo.current = false;
    };
    const gestos = ['wheel', 'touchmove', 'keydown', 'click', 'focusin', 'pointerdown'];
    for (const g of gestos) window.addEventListener(g, soltar, { capture: true, passive: true });
    return () => {
      for (const g of gestos) window.removeEventListener(g, soltar, { capture: true });
    };
  }, []);

  const cursorPintado = useRef(cursor);

  const enviar = (a: AccionSesion) => {
    // Al presentar, los pasos reproducidos también llevan a lo que explican.
    const pedido = a.tipo === 'avanzar' || a.tipo === 'retroceder' || a.tipo === 'saltar';
    pasoDado.current = pedido ? 'persona' : presentacion && a.tipo === 'tic' ? 'tic' : null;
    if (pedido || a.tipo === 'reproducir') siguiendo.current = true;
    if (a.tipo === 'avanzar' || a.tipo === 'tic') {
      if (cursor < maximo) {
        const clave = `${capituloId}/${varianteId}/${cursor + 1}`;
        setAnimado(clave);
        setSinVer(clave);
        setVistos({ clave: '', cuales: [] });
      }
    } else if (a.tipo !== 'pausar' && a.tipo !== 'velocidad' && a.tipo !== 'elegir' && a.tipo !== 'pedir-pista') {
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
    // Un paso que no movió el cursor (más allá de la pausa) no deja nada pendiente para la acción siguiente.
    const movido = cursorPintado.current !== cursor;
    const atras = cursor < cursorPintado.current;
    cursorPintado.current = cursor;
    const dado = pasoDado.current;
    pasoDado.current = null;
    if (!dado || !movido || (dado === 'tic' && !siguiendo.current)) return;
    // Al presentar, toda forma lleva a su explicación; al practicar, solo las que no caben junto a la pregunta y el código.
    if (presentacion || esCompuesta(formaDe(capitulo))) mostrarLoDelPaso(fase === 'pregunta', presentacion);
    else if (atras) completarMarcaCortada();
  }, [sesion]);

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
  // Se cierra con el aviso previo de la aplicación (ver `ANTES_DE_NAVEGAR`). El título se enfoca después, en
  // `hashchange`, con la vista nueva; si esta vista se desmonta, lo enfoca `FocoDeVista`.
  useEffect(() => {
    let habiaDialogo = false;
    const antesDeNavegar = () => {
      const dialogo = document.querySelector<HTMLDialogElement>('dialog.cajon');
      habiaDialogo = dialogo !== null;
      if (!dialogo) return;
      abridor.current = null;
      dialogo.close();
      flushSync(() => {
        setCajon(null);
        setComparando(false);
        setMensaje(null);
        setEnlaceManual(false);
      });
    };
    const despuesDeNavegar = () => {
      if (habiaDialogo) document.querySelector<HTMLElement>('h1')?.focus();
    };
    window.addEventListener(ANTES_DE_NAVEGAR, antesDeNavegar);
    window.addEventListener('hashchange', despuesDeNavegar);
    return () => {
      window.removeEventListener(ANTES_DE_NAVEGAR, antesDeNavegar);
      window.removeEventListener('hashchange', despuesDeNavegar);
    };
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
    const leido = presentacion ? explicado : (operacion?.narracion.frase ?? '');
    const espera = huboTic.current ? esperaTrasPaso(leido, velocidad) : PRIMER_PASO_MS;
    const id = window.setTimeout(() => {
      huboTic.current = true;
      enviarRef.current({ tipo: 'tic' });
    }, espera);
    return () => window.clearTimeout(id);
  }, [reproduciendo, velocidad, cursor, operacion]);

  // En una columna la barra es lo fijo; en dos va dentro del pie.
  const unaColumna = useMedida(() => {
    const barra = document.querySelector('.caso .barra');
    return barra !== null && getComputedStyle(barra).position === 'sticky';
  }, false);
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
      : // Al presentar, el alto de los rótulos del cierre se guarda desde el principio: los controles no se mueven.
        presentacion || fase === 'cierre'
        ? ['Ver la idea clave', variante.cierre.siguiente?.texto ?? 'Elegir otro caso']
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
          ? { tipo: 'avanzar', texto: principal.vuelve ? `Volver a la línea ${principal.linea}` : `Ejecutar línea ${principal.linea}`, hacer: () => enviar({ tipo: 'avanzar' }) }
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

  const contador = contadorDe(sesion);
  // Las formas del contador de todas las variantes del capítulo, con las cifras a cero: reservan su alto y
  // no distinguen qué variante se ve.
  const formasContador = useMemo(() => {
    const formas = capitulo.variantes.flatMap((v) =>
      Array.from({ length: generarTraza(capituloId, v.id).pasos.length + 1 }, (_, p) =>
        contadorDe({ ...sesion, varianteId: v.id, cursor: p }).replace(/\d/g, '0')));
    return [...new Set(formas)].sort();
  }, [capitulo, capituloId]);

  // La región viva se construye con la misma fase que lo visible.
  const elegida = variante.prediccion.opciones.find((o) => o.id === sesion.opcionElegida);
  // Mientras una llamada sigue en curso, su línea no «se ejecutó»: espera o recibe.
  const clase = operacion?.detalle.clase;
  const ejecutada = !operacion
    ? ''
    : operacion.desenlace === 'excepcion'
      ? `El programa se detuvo en la línea ${operacion.sentencia.slice(1)}.`
      : clase === 'llamar' || clase === 'recibir'
      ? operacion.narracion.ocurrio
      : `Se ejecutó la línea ${operacion.sentencia.slice(1)}.`;
  // Lo que responde una condición, o que el ciclo se agote, no cambia la memoria: se dice con la frase.
  const decidido = clase === 'comparar' || clase === 'comprobar-vacia' || clase === 'agotar' ? ` ${operacion!.narracion.frase}` : '';
  // Una excepción ya cierra la explicación diciendo que el programa se detiene.
  const estadoFinal = fase === 'cierre' && !estado.excepcion ? 'Programa terminado. ' : '';
  const anuncio = reproduciendo
    ? ''
    : presentacion
    ? explicado && estadoFinal + explicado
    : fase === 'pregunta'
      ? `${ejecutada} ${variante.prediccion.pregunta}`.trim()
      : fase === 'respuesta'
        ? elegida
          ? elegida.correcta ? 'Correcta.' : 'No es correcta.'
          : 'Viste la explicación sin responder.'
        : !operacion
          ? ''
          : fase === 'cierre'
            ? `${ejecutada}${decidido} ${estado.excepcion ? '' : 'Programa terminado.'} ${describirEstado(estado, negativos, formaDe(capitulo), hechas)}`
            : `${ejecutada}${decidido} ${describirEstado(estado, negativos, formaDe(capitulo), hechas)}`;

  const activa = operacion?.sentencia ?? null;
  const siguiente = estado.excepcion ? null : (siguienteDe(traza, cursor)?.sentencia ?? null);
  // En las formas compuestas el sitio del botón se guarda con el rótulo más largo del capítulo, también en las
  // variantes que no comparan: si envuelve, todas miden igual. Las demás conservan su reserva de siempre.
  const sitioComparar = esCompuesta(formaDe(capitulo))
    ? capitulo.variantes.reduce((a, v) => ((v.comparacion?.texto.length ?? 0) > a.length ? v.comparacion!.texto : a), '')
    : (variante.comparacion?.texto ?? '');
  // Lo más largo de cada línea entre las variantes: la reserva del programa recogido es la misma en todas.
  const reservas = useMemo(() => {
    const listados = capitulo.variantes.map((v) => listado(capituloId, v.id));
    const masLargo = (textos: string[]) => textos.reduce((a, b) => (b.length > a.length ? b : a), '');
    return listados[0]!.map((l, i) => ({
      nivel: l.nivel,
      codigo: masLargo(listados.map((x) => x[i]!.codigo)),
      // Dos textos igual de largos pueden partir en distinto número de renglones: cada uno guarda el suyo.
      otros: [...new Set(listados.map((x) => x[i]!.codigo))].filter((t) => t !== masLargo(listados.map((x) => x[i]!.codigo))),
      anotacion: masLargo(capitulo.variantes.map((v) => v.anotaciones[l.id] ?? '')),
    }));
  }, [capitulo, capituloId]);
  // Solo se guarda alto para los pares que alguna variante recorre: la unión, igual en todas.
  const pares = useMemo(() => {
    const vistos = new Set<string>();
    for (const v of capitulo.variantes) {
      const t = generarTraza(capituloId, v.id);
      const ids = listado(capituloId, v.id).map((l) => l.id as string);
      for (let p = 0; p <= t.pasos.length; p += 1) {
        const activaDe = operacionEn(t, p)?.sentencia ?? null;
        const sigueDe = estadoEn(t, p).excepcion ? null : (siguienteDe(t, p)?.sentencia ?? null);
        const par = visibles(ids.length, ids.indexOf(activaDe ?? ''), ids.indexOf(sigueDe ?? ''));
        // Con la línea en curso anotada; sin anotación (antes de empezar o al evaluar) ocupa menos.
        vistos.add(`${par[0]}-${par[1]}-${par[0] === ids.indexOf(activaDe ?? '') ? 0 : 1}`);
      }
    }
    return vistos;
  }, [capitulo, capituloId]);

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
          {cajon === 'ayuda' && <AyudaCaso capitulo={capitulo} variante={variante} resuelta={resuelta} objetivo={presentacion ? variante.proposito : capitulo.objetivo} />}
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
            recogible
            siguiente={comparando ? null : siguiente}
            reservas={reservas}
            pares={pares}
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
            decision={decisionEn(traza, cursor)}
            hechas={hechas}
            previo={previo}
            decisionPrevia={cursor > 0 ? decisionEn(traza, cursor - 1) : null}
            accion={
              !comparable ? (
                // El sitio se guarda desde el principio: al aparecer el botón nada se desplaza.
                sitioComparar && !evaluacion && <span className="hueco-comparar medida" data-hueco={sitioComparar} aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  ref={compararRef}
                  className="comparar"
                  aria-haspopup="dialog"
                  // Mide lo que el hueco que lo esperaba, aunque su rótulo sea más corto que el de una hermana.
                  data-sitio={sitioComparar}
                  onClick={() => {
                    setAnimado(null);
                    setComparando(true);
                  }}
                >
                  <span>{variante.comparacion!.texto}</span>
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
            explicacion={explicacion}
            principal={principal}
            comparable={comparable}
            despachar={enviar}
          />
          {!(evaluacion && sesion.resolucion === 'pendiente') && (
            <Detalles estado={estado} antes={previo} pasos={traza.pasos.slice(0, cursor)} lineas={lineas} pendiente={pendiente} ritmo={{ animar, velocidad, operacion }} forma={formaDe(capitulo)} vocabulario={esCompuesta(formaDe(capitulo)) ? capitulo.terminos.map((t) => `${t.termino} ${t.definicion}`).join(' ') : null} />
          )}
        </div>
        <p className="sr-only" aria-live="polite">{anuncio}</p>
      </main>

      <Barra
        formasContador={formasContador}
        principal={{ texto: accion.texto, icono: accion.tipo === 'avanzar', sitioIcono: presentacion, onApoyar: apoyarPrincipal, onActivar: activarPrincipal, reservas: rotulos.filter((r) => r !== accion.texto) }}
        onRetroceder={() => cursor > 0 && enviar({ tipo: 'retroceder' })}
        sinAtras={cursor === 0}
        contador={contador}
        onVerCambio={verCambio ? irAlCambio : null}
        onReiniciar={() => (cursor > 0 || reproduciendo) && enviar({ tipo: 'reiniciar' })}
        sinReinicio={cursor === 0 && !reproduciendo}
        reproduciendo={reproduciendo}
        reproductorFijo={presentacion && unaColumna}
        alFinal={alFinal}
        sinReproduccion={!reproduciendo && !alFinal && cursor >= maximo}
        onReproducir={() => (reproduciendo || alFinal || cursor < maximo) && alternarReproduccion()}
        maximo={recorridoVisible(sesion)}
        cursor={cursor}
        onSaltar={(paso) => enviar({ tipo: 'saltar', paso })}
        enPausa={enPausa}
        aviso={cajon ? null : mensaje}
        oculta={comparando}
      />
    </div>
  );
}
