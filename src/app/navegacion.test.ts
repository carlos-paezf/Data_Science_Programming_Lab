// Apartado 3 de docs/diseno-1.2.md. T3: la ruta pedida gana siempre; no hay bloqueo, aviso ni conflicto.
// referencias: alias-fuera 01, copia 02, alias 03 (predeterminada), copia-fuera 04.
import { describe, expect, it } from 'vitest';
import { type AccionSesion, type ModoId, type Sesion } from '../domain';
import { crearAlmacen, type Almacen, type Soporte } from './almacen';
import { claveDeVista, conGuardado, persistir, reducirVista, resolverVista, type Vista } from './navegacion';
import { construirEnlace } from './ruta';

const RUTA = '#/caso/referencias';
const estudiar = (v: string) => `${RUTA}?modo=exploracion&v=${v}`;

function caso(vista: Vista) {
  if (vista.tipo !== 'caso') throw new Error(`Se esperaba un caso y es «${vista.tipo}»`);
  return vista.sesion;
}

/** Como App: resuelve, guarda tras cada acción y anota la dirección que queda en la barra. */
function pestana(almacen: Almacen) {
  const aplicar = (vista: Vista) => {
    const sesion = caso(vista);
    persistir(sesion, almacen);
    return { sesion, hash: construirEnlace(sesion) };
  };
  return {
    abrir: (hash: string) => aplicar(resolverVista(hash, almacen)),
    hacer: (e: { sesion: Sesion }, ...acciones: AccionSesion[]) =>
      acciones.reduce(
        ({ sesion }, accion) =>
          aplicar(reducirVista({ tipo: 'caso', sesion }, { tipo: 'sesion', accion: conGuardado(accion, sesion, almacen) })),
        { sesion: e.sesion, hash: construirEnlace(e.sesion) },
      ),
  };
}
const resuelta: AccionSesion[] = [{ tipo: 'elegir', opcion: 'o2' }, { tipo: 'comprobar' }, { tipo: 'avanzar' }];
const limpia = { resolucion: 'pendiente', opcionElegida: null, pistas: 0 };

describe('recarga', () => {
  it.each(['exploracion', 'evaluacion'])('%s: continúa el mismo ejercicio con la dirección completa', (modo) => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(`${RUTA}?modo=${modo}&v=02`), { tipo: 'pedir-pista' }, ...resuelta);
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });

  it('«Volver a estudiar» abre la versión que se ve, también tras recargar', () => {
    const tab = pestana(crearAlmacen(null));
    const estudio = tab.hacer(tab.abrir(estudiar('02')), ...resuelta);
    const eva = tab.hacer(estudio, { tipo: 'modo', id: 'evaluacion' }, { tipo: 'variante', id: 'alias' });
    for (const vista of [eva, tab.abrir(eva.hash)])
      expect(tab.hacer(vista, { tipo: 'volver-a-estudiar' }).sesion).toMatchObject({ ...limpia, varianteId: 'alias', cursor: 2 });
    expect(tab.abrir(estudio.hash).sesion).toEqual(estudio.sesion);
  });

  it.each([
    ['la tarjeta del índice (Presentación)', RUTA, 'alias'],
    ['otra versión', estudiar('01'), 'alias-fuera'],
    ['Presentación', `${RUTA}?modo=presentacion&v=03`, 'alias'],
  ])('%s empieza de nuevo lo pedido', (_, hash, varianteId) => {
    const tab = pestana(crearAlmacen(null));
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    expect(tab.abrir(hash).sesion).toMatchObject({ ...limpia, varianteId });
  });

  it('practicar otra versión no reemplaza nada', () => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const otra = tab.hacer(tab.abrir(estudiar('01')), { tipo: 'avanzar' });
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
    expect(tab.abrir(otra.hash).sesion).toEqual(otra.sesion);
  });

  it('cada capítulo guarda lo suyo', () => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    tab.abrir('#/caso/tipos?v=01');
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });

  it('P3: Presentación no lee, guarda ni reemplaza', () => {
    const prohibido = () => {
      throw new Error('Presentación tocó el almacén');
    };
    const almacen = { leer: prohibido, guardar: prohibido };
    let vista = resolverVista(`${RUTA}?v=02`, almacen);
    const acciones: AccionSesion[] = [
      { tipo: 'avanzar' }, { tipo: 'reproducir' }, { tipo: 'tic' }, { tipo: 'saltar', paso: 9 },
      { tipo: 'variante', id: 'alias' }, { tipo: 'modo', id: 'presentacion' },
    ];
    for (const accion of acciones) {
      vista = reducirVista(vista, { tipo: 'sesion', accion: conGuardado(accion, caso(vista), almacen) });
      persistir(caso(vista), almacen);
    }
  });

  it('P7: ver la demostración deja intacto el intento', () => {
    const almacen = crearAlmacen(null);
    const tab = pestana(almacen);
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const antes = almacen.leer('referencias');
    tab.hacer(tab.abrir(`${RUTA}?v=02`), { tipo: 'saltar', paso: 4 });
    tab.hacer(tab.abrir(RUTA), { tipo: 'saltar', paso: 4 });
    expect(almacen.leer('referencias')).toEqual(antes);
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });

  it('de Estudiar a Presentación y de vuelta recupera el estudio', () => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const visto = tab.hacer(fin, { tipo: 'modo', id: 'presentacion' }, { tipo: 'saltar', paso: 1 });
    expect(visto.sesion).toMatchObject({ ...limpia, modo: 'presentacion', cursor: 1 });
    expect(tab.hacer(visto, { tipo: 'modo', id: 'exploracion' }).sesion).toEqual(fin.sesion);
  });

  it('de Presentación a una práctica sin nada guardado empieza de cero', () => {
    const tab = pestana(crearAlmacen(null));
    const visto = tab.hacer(tab.abrir(`${RUTA}?v=02`), { tipo: 'saltar', paso: 4 });
    expect(tab.hacer(visto, { tipo: 'modo', id: 'exploracion' }).sesion).toMatchObject({ ...limpia, cursor: 0 });
  });

  it('P5 también por enlace: cada modo retoma lo suyo', () => {
    const tab = pestana(crearAlmacen(null));
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const evaluacion = tab.abrir(`${RUTA}?modo=evaluacion&v=03`);
    expect(evaluacion.sesion).toMatchObject({ ...limpia, cursor: 2 });
    expect(tab.abrir(estudiar('03')).sesion).toMatchObject({ cursor: 3, resolucion: 'comprobada' });
  });

  it('P2: un enlace de práctica sin versión continúa la predeterminada', () => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    expect(tab.abrir(`${RUTA}?modo=exploracion`).sesion).toEqual(fin.sesion);
  });

  it('una ruta no válida muestra el error y no toca lo guardado', () => {
    const almacen = crearAlmacen(null);
    const tab = pestana(almacen);
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const antes = almacen.leer('referencias');
    expect(resolverVista(`${RUTA}?v=2`, almacen).tipo).toBe('error');
    expect(almacen.leer('referencias')).toEqual(antes);
  });

  it('con setItem fallando, el estado dura mientras no se recargue', () => {
    const roto: Soporte = {
      getItem: () => null, setItem: () => { throw new Error('cuota'); }, removeItem: () => {},
    };
    const tab = pestana(crearAlmacen(roto));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });
});

describe('vista', () => {
  const nada = crearAlmacen(null);

  it('una acción sin efecto devuelve la misma vista', () => {
    const vista = resolverVista(RUTA, nada);
    expect(reducirVista(vista, { tipo: 'sesion', accion: { tipo: 'retroceder' } })).toBe(vista);
  });

  it('la clave no cambia con la variante ni el modo, y sí con el capítulo y el tipo de vista', () => {
    const clave = (hash: string) => claveDeVista(resolverVista(hash, nada));
    expect(clave('#/caso/tipos?variante=entero&modo=evaluacion')).toBe(clave('#/caso/tipos'));
    expect(new Set(['#/', '#/caso/tipos', '#/caso/indices', '#/caso/tipos?modo=x'].map(clave)).size).toBe(4);
  });

  it.each(['#/caso/tipos', '#/caso/indices', RUTA])('cambiar a %s parte en pausa y en el paso 0', (hash) => {
    const previa = reducirVista(resolverVista('#/caso/tipos', nada), { tipo: 'sesion', accion: { tipo: 'reproducir' } });
    const nueva = reducirVista(previa, { tipo: 'ir', vista: resolverVista(hash, nada) });
    expect(caso(nueva)).toMatchObject({ reproduciendo: false, cursor: 0 });
  });
});

/** Una pestaña con historial, como App: cada vista se guarda y deja su dirección en la barra. */
function navegador(almacen: Almacen) {
  const historial = ['#/'];
  let i = 0;
  let sesion: Sesion | null = null;
  const fijar = (vista: Vista) => {
    sesion = caso(vista);
    persistir(sesion, almacen);
    historial[i] = construirEnlace(sesion);
    return sesion;
  };
  const cargar = () => fijar(resolverVista(historial[i]!, almacen));
  return {
    sesion: () => sesion!,
    ir(hash: string) {
      historial.splice(i + 1, Infinity, hash);
      i += 1;
      return cargar();
    },
    adelante() {
      if (i < historial.length - 1) i += 1;
      return cargar();
    },
    atras() {
      if (i > 1) i -= 1;
      return cargar();
    },
    recargar: cargar,
    hacer(...acciones: AccionSesion[]) {
      for (const accion of acciones)
        fijar(reducirVista({ tipo: 'caso', sesion: sesion! }, {
          tipo: 'sesion', accion: conGuardado(accion, sesion!, almacen),
        }));
      return sesion!;
    },
  };
}
const enlace = (modo: string, v: string) => `${RUTA}?modo=${modo}&v=${v}`;
const aModo = (id: ModoId): AccionSesion => ({ tipo: 'modo', id });
const VOLVER: AccionSesion = { tipo: 'volver-a-estudiar' };
const responder: AccionSesion[] = [{ tipo: 'saltar', paso: 9 }, { tipo: 'elegir', opcion: 'o2' }, { tipo: 'comprobar' }];
const respondida = { resolucion: 'comprobada', opcionElegida: 'o2' };

describe('recorridos que perdían una respuesta', () => {
  it.each([
    ['la tarjeta y el selector', (n: ReturnType<typeof navegador>) => (n.ir(RUTA), n.hacer(aModo('exploracion')))],
    ['un enlace de Estudiar', (n: ReturnType<typeof navegador>) => n.ir(enlace('exploracion', '03'))],
    ['la tarjeta, el selector y Atrás', (n: ReturnType<typeof navegador>) => (n.ir(RUTA), n.hacer(aModo('exploracion')), n.atras())],
  ])('A: con la autoevaluación resuelta, %s empieza limpio y la respuesta sigue en su enlace', (_, seguir) => {
    const n = navegador(crearAlmacen(null));
    n.ir(enlace('evaluacion', '03'));
    n.hacer(...responder);
    seguir(n);
    expect(n.ir(enlace('exploracion', '03'))).toMatchObject({ ...limpia, cursor: 0 });
    expect(n.ir(enlace('evaluacion', '03'))).toMatchObject(respondida);
  });

  it.each([
    ['el selector', (n: ReturnType<typeof navegador>) => (n.ir(RUTA), n.hacer(aModo('evaluacion')))],
    ['un enlace', (n: ReturnType<typeof navegador>) => n.ir(enlace('evaluacion', '03'))],
  ])('B: el estudio sobrevive a autoevaluar otra variante y volver por %s', (_, volver) => {
    const n = navegador(crearAlmacen(null));
    n.ir(enlace('exploracion', '03'));
    n.hacer(...responder, aModo('evaluacion'), { tipo: 'variante', id: 'copia' });
    n.ir(RUTA);
    volver(n);
    expect(n.hacer(VOLVER)).toMatchObject({ ...respondida, varianteId: 'alias', modo: 'exploracion' });
  });

  it('C: mirar otra variante sin hacer nada no reemplaza el intento, tampoco al recargar', () => {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(enlace('exploracion', '02'));
    n.hacer(...responder);
    const antes = almacen.leer('referencias')?.copia;
    n.ir(RUTA);
    n.hacer(aModo('exploracion'));
    n.recargar();
    n.ir(enlace('evaluacion', '01'));
    expect(almacen.leer('referencias')?.copia).toEqual(antes);
    expect(n.ir(enlace('exploracion', '02'))).toMatchObject(respondida);
  });

  it.each([
    ['dar un paso', [{ tipo: 'avanzar' }]],
    ['pedir una pista', [{ tipo: 'pedir-pista' }]],
    ['un paso y vuelta atrás', [{ tipo: 'avanzar' }, { tipo: 'retroceder' }]],
  ] as [string, AccionSesion[]][])('P7: actuar en otra variante (%s) no reemplaza', (_, acciones) => {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(enlace('exploracion', '02'));
    n.hacer(...responder);
    n.ir(enlace('exploracion', '03'));
    n.hacer(...acciones);
    expect(n.ir(enlace('exploracion', '02'))).toMatchObject(respondida);
  });

  it.each([
    ['reiniciar', [{ tipo: 'reiniciar' }], { cursor: 0, resolucion: 'comprobada' }],
    ['reintentar', [{ tipo: 'reintentar' }], { cursor: 2, resolucion: 'pendiente' }],
    ['reintentar y reiniciar', [{ tipo: 'reintentar' }, { tipo: 'reiniciar' }], { cursor: 0, resolucion: 'pendiente', pistas: 0 }],
  ] as [string, AccionSesion[], object][])('P7: %s el mismo intento se guarda', (_, acciones, esperado) => {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(enlace('exploracion', '03'));
    n.hacer({ tipo: 'pedir-pista' }, ...responder, ...acciones);
    expect(almacen.leer('referencias')?.alias?.exploracion).toMatchObject(esperado);
  });
});

describe('propiedad: ninguna secuencia pierde una respuesta comprobada', () => {
  const VARIANTES = [['alias', '03'], ['copia', '02'], ['alias-fuera', '01']] as const;
  const PRACTICAS = ['exploracion', 'evaluacion'] as const;
  const MODOS = ['presentacion', ...PRACTICAS] as const;
  type Navegador = ReturnType<typeof navegador>;
  type Gesto = [nombre: string, hacer: (n: Navegador) => void];
  const accion = (nombre: string, ...acciones: AccionSesion[]): Gesto => [nombre, (n) => void n.hacer(...acciones)];
  const RESPONDER = accion('responder', ...responder);
  const GESTOS: Gesto[] = [
    ['tarjeta', (n) => void n.ir(RUTA)],
    ...MODOS.flatMap((m) => VARIANTES.map(([, v]): Gesto => [`enlace ${m} v${v}`, (n) => void n.ir(enlace(m, v))])),
    ...MODOS.map((m) => accion(`modo ${m}`, aModo(m))),
    ...VARIANTES.map(([id]) => accion(`selector ${id}`, { tipo: 'variante', id })),
    accion('Volver a estudiar', VOLVER),
    ['Atrás', (n) => void n.atras()],
    ['Adelante', (n) => void n.adelante()],
    ['recargar', (n) => void n.recargar()],
    RESPONDER, RESPONDER, RESPONDER,
    accion('avanzar', { tipo: 'avanzar' }),
    accion('retroceder', { tipo: 'retroceder' }),
    accion('ir al final', { tipo: 'saltar', paso: 9 }),
    accion('reiniciar', { tipo: 'reiniciar' }),
    accion('elegir', { tipo: 'elegir', opcion: 'o1' }),
    accion('comprobar', { tipo: 'comprobar' }),
    accion('pedir pista', { tipo: 'pedir-pista' }),
    accion('ver explicación', { tipo: 'ver-explicacion' }),
    accion('reintentar', { tipo: 'reintentar' }),
  ];

  /** Primer gesto tras el que abrir una versión y un modo ya comprobados no devuelve su respuesta; y cuántas hubo. */
  function recorrer(gestos: readonly Gesto[]) {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(RUTA);
    const dadas = new Map<string, string | null>();
    const en = gestos.findIndex(([nombre, hacer]) => {
      // Reintentar es el único acto que retira una respuesta: la de ese intento.
      const { modo, varianteId } = n.sesion();
      if (nombre === 'reintentar') dadas.delete(`${modo} ${VARIANTES.find(([id]) => id === varianteId)![1]}`);
      hacer(n);
      const s = n.sesion();
      const v = VARIANTES.find(([id]) => id === s.varianteId)![1];
      if (s.modo !== 'presentacion' && s.resolucion === 'comprobada') dadas.set(`${s.modo} ${v}`, s.opcionElegida);
      return [...dadas].some(([clave, opcion]) => {
        const [m, version] = clave.split(' ') as [string, string];
        const abierta = caso(resolverVista(enlace(m, version), almacen));
        return abierta.resolucion !== 'comprobada' || abierta.opcionElegida !== opcion;
      });
    });
    return { en, respuestas: dadas.size };
  }

  /** Quita gestos mientras siga fallando. */
  function minima(gestos: Gesto[]): string {
    let corta = gestos;
    for (let k = corta.length - 1; k >= 0; k -= 1) {
      const sin = corta.filter((_, j) => j !== k);
      if (recorrer(sin).en >= 0) corta = sin;
    }
    return corta.map(([nombre]) => nombre).join(' → ');
  }

  it.each([20261228, 1, 7])('semilla %d', (inicial) => {
    let semilla = inicial;
    const azar = (n: number) => (semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) % 997 % n;
    const fallos = new Set<string>();
    let conVarias = 0;
    for (let k = 0; k < 1500; k += 1) {
      const gestos = Array.from({ length: 4 + azar(16) }, () => GESTOS[azar(GESTOS.length)]!);
      const { en, respuestas } = recorrer(gestos);
      if (en >= 0) fallos.add(minima(gestos.slice(0, en + 1)));
      if (respuestas > 1) conVarias += 1;
    }
    expect([...fallos].sort((a, b) => a.length - b.length).slice(0, 12)).toEqual([]);
    // La propiedad no pasa en vacío.
    expect(conVarias).toBeGreaterThan(50);
  }, 60_000);
});

describe('recorridos que la revisión encontró', () => {
  const abrirEn = (modo: string, v: string) => {
    const n = navegador(crearAlmacen(null));
    n.ir(enlace(modo, v));
    return n;
  };

  it('G1: responder en otra versión y «Volver a estudiar» conserva esa respuesta', () => {
    const n = abrirEn('exploracion', '01');
    n.hacer({ tipo: 'avanzar' });
    n.ir(enlace('evaluacion', '03'));
    n.hacer(...responder);
    expect(n.hacer(VOLVER)).toMatchObject({ ...respondida, varianteId: 'alias', modo: 'exploracion' });
    expect(n.ir(enlace('evaluacion', '03'))).toMatchObject(respondida);
    expect(n.ir(enlace('exploracion', '01'))).toMatchObject({ cursor: 1 });
  });

  it('G2: Estudiar, Autoevaluarme, comprobar, volver y Autoevaluarme conserva la autoevaluación', () => {
    const n = abrirEn('exploracion', '03');
    n.hacer(aModo('evaluacion'), ...responder, VOLVER);
    expect(n.hacer(aModo('evaluacion'))).toMatchObject(respondida);
  });

  it('G3: con un estudio empezado, la autoevaluación comprobada sobrevive a la tarjeta y Estudiar', () => {
    const n = abrirEn('exploracion', '03');
    n.hacer({ tipo: 'avanzar' });
    n.ir(enlace('evaluacion', '03'));
    n.hacer(...responder);
    n.ir(RUTA);
    expect(n.hacer(aModo('exploracion'))).toMatchObject({ cursor: 1, resolucion: 'pendiente' });
    expect(n.ir(enlace('evaluacion', '03'))).toMatchObject(respondida);
  });

  it('G4: el selector muestra el estudio comprobado aunque haya una autoevaluación a medias', () => {
    const n = abrirEn('exploracion', '01');
    n.hacer(...responder);
    n.ir(enlace('evaluacion', '03'));
    n.hacer({ tipo: 'elegir', opcion: 'o1' });
    n.ir(enlace('exploracion', '03'));
    expect(n.hacer({ tipo: 'variante', id: 'alias-fuera' })).toMatchObject(respondida);
  });

  it('G5: recargar no cambia a dónde lleva «Volver a estudiar»', () => {
    const destino = (recargar: boolean) => {
      const n = abrirEn('exploracion', '01');
      n.hacer(aModo('evaluacion'), { tipo: 'variante', id: 'alias' });
      if (recargar) n.recargar();
      return n.hacer(VOLVER);
    };
    expect(destino(true)).toEqual(destino(false));
    expect(destino(false)).toMatchObject({ varianteId: 'alias', modo: 'exploracion' });
  });
});

describe('P5 y P7: lo abierto y no tocado no reemplaza el intento', () => {
  const partir = () => {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(enlace('exploracion', '03'));
    n.hacer(...responder);
    return { n, almacen };
  };
  const recupera = (n: ReturnType<typeof navegador>) => expect(n.ir(enlace('exploracion', '03'))).toMatchObject(respondida);

  it('cambiar de modo desde una práctica sin empezar', () => {
    const { n } = partir();
    n.ir(enlace('exploracion', '01'));
    n.hacer(aModo('evaluacion'));
    recupera(n);
  });

  it('pedir Autoevaluarme en otra variante con una autoevaluación respondida', () => {
    const { n, almacen } = partir();
    n.ir(enlace('evaluacion', '02'));
    n.hacer(...responder);
    const antes = almacen.leer('referencias')?.copia;
    n.ir(enlace('evaluacion', '01'));
    expect(almacen.leer('referencias')?.copia).toEqual(antes);
    expect(n.ir(enlace('evaluacion', '02'))).toMatchObject(respondida);
  });

  it.each(['exploracion', 'evaluacion'] as const)('el selector en %s recupera entero el intento de su variante y modo', (modo) => {
    const almacen = crearAlmacen(null);
    const n = navegador(almacen);
    n.ir(enlace(modo, '03'));
    const fin = n.hacer({ tipo: 'pedir-pista' }, ...responder);
    const antes = almacen.leer('referencias')?.alias;
    expect(n.hacer({ tipo: 'variante', id: 'copia' })).toMatchObject({ ...limpia, varianteId: 'copia' });
    expect(n.hacer({ tipo: 'variante', id: 'alias' })).toEqual(fin);
    expect(almacen.leer('referencias')?.alias).toEqual(antes);
  });

  it('el selector no traslada el intento de otro modo', () => {
    const { n } = partir();
    n.hacer(aModo('evaluacion'), { tipo: 'variante', id: 'copia' });
    expect(n.hacer({ tipo: 'variante', id: 'alias' })).toMatchObject({ resolucion: 'pendiente', opcionElegida: null, pistas: 0 });
    expect(n.hacer(VOLVER)).toMatchObject(respondida);
  });

  it('el selector no traslada la respuesta a Estudiar, y Autoevaluarme conserva la suya', () => {
    const n = navegador(crearAlmacen(null));
    n.ir(enlace('evaluacion', '03'));
    n.hacer(...responder);
    n.ir(enlace('exploracion', '01'));
    expect(n.hacer({ tipo: 'variante', id: 'alias' })).toMatchObject({ ...limpia, cursor: 0, modo: 'exploracion' });
    expect(n.hacer(aModo('evaluacion'))).toMatchObject(respondida);
  });

  it('Autoevaluarme en otra variante y Estudiar sin responder no reemplaza nada', () => {
    const n = navegador(crearAlmacen(null));
    n.ir(enlace('evaluacion', '03'));
    n.hacer(...responder);
    n.ir(enlace('evaluacion', '01'));
    expect(n.hacer(aModo('exploracion'))).toMatchObject({ ...limpia, cursor: 2, varianteId: 'alias-fuera' });
    expect(n.ir(enlace('evaluacion', '03'))).toMatchObject(respondida);
  });
});
