import { Suspense, useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { capitulos } from '../content';
import type { AccionSesion } from '../domain';
import VistaIndice from '../ui/VistaIndice';
import { crearAlmacen } from './almacen';
import { FocoDeVista } from './foco';
import LimiteError from './LimiteError';
import { claveDeVista, estadoHistorial, persistir, reducirVista, resolverVista } from './navegacion';
import { construirEnlace } from './ruta';
import { cargadorVistaCaso } from './vistaCaso';

const PRODUCTO = 'Data Science Programming Lab';
const almacen = crearAlmacen();

// Tras recuperarse de un error, la vista que aparece también recibe el foco.
let recuperando = false;
const alRecuperar = () => {
  cargadorVistaCaso.renovar();
  recuperando = true;
};

const titulo = (capituloId: string) => capitulos.find((c) => c.id === capituloId)?.titulo;
// Sin consulta: variante predeterminada y modo presentación.
const enlaceCapitulo = (id: string) => `#/caso/${encodeURIComponent(id)}`;
const irACapitulo = (id: string) => {
  window.location.hash = enlaceCapitulo(id);
};

function Navegador() {
  // El estado inicial ya aplica el bloqueo guardado: no hay un primer pintado en otro modo.
  const [vista, enviar] = useReducer(reducirVista, null, () =>
    resolverVista(window.location.hash, almacen, window.history.state),
  );

  const despachar = useCallback((accion: AccionSesion) => enviar({ tipo: 'sesion', accion }), []);

  // Cambiar de variante o de modo no cambia de vista: el foco se queda donde está.
  const clave = claveDeVista(vista);
  const claveAnterior = useRef(clave);
  const focoPendiente = useRef(recuperando);
  useLayoutEffect(() => {
    recuperando = false;
    if (claveAnterior.current === clave) return;
    claveAnterior.current = clave;
    focoPendiente.current = true;
  }, [clave]);
  const foco = <FocoDeVista clave={clave} pendiente={focoPendiente} />;

  useEffect(() => {
    const alCambiar = () => {
      // Un fallo de carga ocurrido fuera del caso no debe reaparecer al volver a entrar.
      cargadorVistaCaso.renovar();
      enviar({ tipo: 'ir', vista: resolverVista(window.location.hash, almacen, window.history.state) });
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  useLayoutEffect(() => {
    if (vista.tipo !== 'caso') {
      document.title = vista.tipo === 'error' ? `Dirección no válida · ${PRODUCTO}` : PRODUCTO;
      return;
    }
    persistir(vista.sesion, almacen);
    document.title = `${titulo(vista.sesion.capituloId)} · ${PRODUCTO}`;
    const fragmento = construirEnlace(vista.sesion);
    const estado = estadoHistorial(window.history.state, vista);
    // replaceState no acumula historial ni dispara hashchange.
    if (window.location.hash !== fragmento || JSON.stringify(estado) !== JSON.stringify(window.history.state)) {
      window.history.replaceState(estado, '', fragmento);
    }
  }, [vista]);

  if (vista.tipo === 'indice') {
    return (
      <>
        <VistaIndice />
        {foco}
      </>
    );
  }

  if (vista.tipo === 'error') {
    return (
      <main className="dspl indice t-100">
        {foco}
        <h1 tabIndex={-1}>Dirección no válida</h1>
        <p role="alert">{vista.mensaje}</p>
        {vista.capituloId !== undefined && (
          <p>
            <a href={enlaceCapitulo(vista.capituloId)}>
              Abrir «{titulo(vista.capituloId)}» con los valores predeterminados
            </a>
          </p>
        )}
        <p>
          <a href="#/">Volver al índice</a>
        </p>
      </main>
    );
  }

  const VistaCaso = cargadorVistaCaso.vista();
  const base = window.location.href.split('#')[0];
  const enlace = `${base}${construirEnlace(vista.sesion)}`;
  const conflicto = vista.conflicto && { ...vista.conflicto, enlace: `${base}${vista.conflicto.enlace}` };
  return (
    <Suspense fallback={<p role="status">Cargando el caso…</p>}>
      <VistaCaso
        sesion={vista.sesion}
        despachar={despachar}
        enlace={enlace}
        aviso={vista.aviso}
        conflicto={conflicto}
        irACapitulo={irACapitulo}
      />
      {foco}
    </Suspense>
  );
}

export default function App() {
  return (
    <LimiteError alRecuperar={alRecuperar}>
      <Navegador />
    </LimiteError>
  );
}
