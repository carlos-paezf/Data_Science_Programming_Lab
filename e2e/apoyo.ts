import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { casos as casos1dsp, casos2, casos3, pasosReferencia as referenciaDsp1, referencia2, referencia3, type PasoReferencia as Paso1, type VisitaReferencia } from '../tests/apoyo';
import { casosBanco, esDelBanco, referenciaBanco, versionesBanco } from './casos-banco';

export { expect };
export const BASES = ['', 'cursos/dsp/'] as const;

// ---- Las 31 variantes: paso no es línea ----
// Las líneas salen de las matrices escritas a mano (DSP-1 y DSP-3) y de la traza de la matriz de DSP-2, nunca del motor.

export interface Visita {
  linea: number;
  vuelta: number | null;
  /** «recibir»: la línea de la llamada vuelve a marcarse al recibir el valor. CPython no la emite (diseño P4). */
  didactico: boolean;
}
export interface Caso {
  capitulo: string;
  variante: string;
  nombre: string;
  codigo: string[];
  /** Un elemento por cada paso de la interfaz. */
  visitas: Visita[];
  pasos: number;
  /** Paso tras el que se pregunta. */
  pausa: number;
  salida: string[];
  excepcion: { clase: string; linea: number; mensaje: string } | null;
}
export interface PasoReferencia extends Paso1 {
  vuelta?: number | null;
  tuplas?: VisitaReferencia['tuplas'];
  diccionarios?: VisitaReferencia['diccionarios'];
  local?: VisitaReferencia['local'];
}

/** La línea que llama: el primer paso de CPython con ámbito local. */
const lineaQueLlama = (pasos: readonly VisitaReferencia[]) => pasos.find((p) => p.local !== null)!.linea;
const deReferencia = (capitulo: string, variante: string) =>
  [...referencia2.variantes, ...referencia3.variantes].find((x) => x.capitulo === capitulo && x.variante === variante) ?? referenciaBanco(capitulo, variante);

export const casos1: Caso[] = casos1dsp.map((c) => ({
  ...c,
  visitas: Array.from({ length: c.pasos }, (_, i) => ({ linea: i + 1, vuelta: null, didactico: false })),
}));
/** Las 9 variantes de DSP-3, con NumPy y pandas: lineales, sin excepciones. */
export const conDatos: Caso[] = casos3.map((c) => ({
  ...c,
  visitas: c.lineas.map((linea) => ({ linea, vuelta: null, didactico: false })),
  pasos: c.lineas.length,
  excepcion: null,
}));
/** Las 11 variantes de DSP-2 y las 9 de DSP-3. */
export const nuevos: Caso[] = [...casos2.map((c) => {
  const visitas: Visita[] = c.lineas.map((linea, i) => ({ linea, vuelta: c.vueltas[i]!, didactico: false }));
  const r = deReferencia(c.capitulo, c.variante)!;
  if (r.alVolver) {
    const volver = (r.alVolver as unknown as { siguiente: number }).siguiente;
    visitas.splice(c.lineas.indexOf(volver), 0, { linea: lineaQueLlama(r.pasos), vuelta: null, didactico: true });
  }
  return { ...c, visitas, pasos: visitas.length, pausa: c.pausa.paso };
}), ...conDatos];
export const casos: Caso[] = [...casos1, ...nuevos];
/** Publicados y banco: la disposición, el movimiento, las fugas y la presentación los recorren igual (diseno-2 R16.6). */
export const todos: Caso[] = [...casos, ...casosBanco];
export const nuevosYBanco: Caso[] = [...nuevos, ...casosBanco];
export { casosBanco, esDelBanco };
export const caso = (nombre: string) => todos.find((c) => c.nombre === nombre)!;
/** En el banco bastan las ventanas que revelaron fallos en el ensayo de publicación. */
export const enBanco = (ancho: number, alto: number) => ['320×640', '390×844', '1280×720'].includes(`${ancho}×${alto}`);
/** Variantes hermanas: mismo capítulo y mismo código al tapar literales y signos (solo difieren en los datos). */
const formaCodigo = (c: Caso) => `${c.capitulo}\n${c.codigo.join('\n').replace(/\[[^\]]*\]|"[^"]*"|-?\d+|>=|>/g, '_')}`;
export const hermanadas: Caso[][] = [...new Set([...casos, ...casosBanco].map(formaCodigo))]
  .map((f) => [...casos, ...casosBanco].filter((c) => formaCodigo(c) === f))
  .filter((g) => g.length > 1);

/** La salida visible tras `p` pasos es exactamente la que CPython había producido hasta ahí (R15.3). */
export async function esperarSalida(page: Page, c: Caso, p: number, mensaje = `salida en el paso ${p}`) {
  const salida = p ? pasosReferencia(c.capitulo, c.variante)[p - 1]!.salida : [];
  const pre = region(page, 'Salida').locator('pre');
  if (salida.length) await expect.poll(async () => (await pre.allTextContents()).join(), { message: mensaje }).toBe(salida.join('\n'));
  else await expect(pre, mensaje).toHaveCount(0);
}

/** Estado tras cada paso de la interfaz, según CPython. */
export function pasosReferencia(capitulo: string, variante: string): PasoReferencia[] {
  const r = deReferencia(capitulo, variante);
  if (!r) return referenciaDsp1(capitulo, variante);
  const paso = (v: VisitaReferencia) =>
    ({ ...v, listas: Object.fromEntries(Object.entries(v.listas).map(([id, elementos]) => [id, { elementos }])) }) as unknown as PasoReferencia;
  const pasos = r.pasos.map(paso);
  if (r.alVolver) {
    const volver = (r.alVolver as unknown as { siguiente: number }).siguiente;
    pasos.splice(
      r.pasos.findIndex((p) => p.linea === volver),
      0,
      paso({ ...r.alVolver, linea: lineaQueLlama(r.pasos), vuelta: null, excepcion: null }),
    );
  }
  return pasos;
}

/** Sin `for`, `if` ni `def` (diseño P7): el contador dice «Línea N de M». */
export const lineal = (c: Caso) => !c.codigo.some((l) => /^\s*(for|if|def)\b/.test(l));
/** Cuántos elementos tiene la primera lista que escribe el programa. */
const datosDe = (codigo: readonly string[]) => {
  const escrito = /= \[(.*)\]$/.exec(codigo.find((l) => /= \[/.test(l)) ?? '')?.[1];
  return escrito ? escrito.split(',').length : 0;
};
/** Máximo del deslizador con la predicción pendiente, escrito desde el diseño (R3): no distingue variantes. */
export function maximoPendiente(c: Caso): number {
  // El barrido no escribe máximos: salen del diseño (R3) y del largo de la lista más larga entre sus variantes, sin
  // ejecutar nada. Filtro: datos, resultado, tres líneas por dato, el for que se agota y print(). Ciclo: dos por dato.
  if (c.capitulo.startsWith('barrido-') && !lineal(c)) {
    const n = Math.max(...casosBanco.filter((x) => x.capitulo === c.capitulo).map((x) => datosDe(x.codigo)));
    if (c.codigo.some((l) => l.startsWith('def '))) return 7;
    return c.codigo.length === 6 ? 3 * n + 4 : 2 * n + 2;
  }
  const escrito = ({
    demoras: 16, promedio: 7,
    // Banco (R16.6).
    vivero: 16, 'balance-de-bodega': 16, estacion: 7, ferreteria: 8, 'recorrido-largo': 8,
  } as Record<string, number>)[c.capitulo];
  if (escrito === undefined && !lineal(c))
    throw new Error(`Caso ${c.capitulo}: sus pasos no son sus líneas; escribe su máximo de pasos pendiente en maximoPendiente (e2e/apoyo.ts)`);
  return escrito ?? c.codigo.length;
}
/** En Presentación no hay compuerta (DSP-2.1 P10): el deslizador llega al último paso; si el programa falla, no lo delata. */
export const maximoPresentacion = (c: Caso) => (c.excepcion ? maximoPendiente(c) : c.pasos);
export const contadorDe = (c: Caso, p: number) => {
  if (p === 0) return `Sin ejecutar · ${c.codigo.length} líneas`;
  const v = c.visitas[p - 1]!;
  if (lineal(c)) return `Línea ${v.linea} de ${c.codigo.length}`;
  return `Paso ${p} · línea ${v.linea}${v.vuelta === null ? '' : ` · vuelta ${v.vuelta}`}`;
};
/** Rótulo de la acción principal que lleva al paso `p` (desde 1). */
export const rotuloAvance = (c: Caso, p: number) => {
  const v = c.visitas[p - 1]!;
  return v.didactico ? `Volver a la línea ${v.linea}` : `Ejecutar línea ${v.linea}`;
};

/** Versiones de docs/diseno-1.1.md §2: el número no predice el fallo. */
export const VERSIONES: Record<string, string> = {
  'tipos/texto': '01', 'tipos/invalido': '02', 'tipos/entero': '03',
  'indices/ultimo': '01', 'indices/vacia': '02', 'indices/fuera': '03', 'indices/primero': '04',
  'referencias/alias-fuera': '01', 'referencias/copia': '02', 'referencias/alias': '03', 'referencias/copia-fuera': '04',
  'coordenadas/sur-vertical': '01', 'coordenadas/norte-vertical': '02', 'coordenadas/sur-horizontal': '03', 'coordenadas/sede-ausente': '04', 'coordenadas/posicion-ausente': '05',
  'demoras/mayor': '01', 'demoras/mayor-igual': '02', 'demoras/sin-datos': '03',
  'promedio/varias': '01', 'promedio/ninguna': '02', 'promedio/un-cero': '03',
  'vector/lista-doble': '01', 'vector/arreglo-doble': '02', 'vector/arreglo-cero': '03',
  'ejes/eje-0': '01', 'ejes/eje-1': '02', 'ejes/sin-eje': '03',
  'seleccion/desde-80': '01', 'seleccion/sobre-80': '02', 'seleccion/desde-95': '03',
  ...versionesBanco,
};

/** Enlace con versión y modo explícito. `exploracion` es Estudiar (con compuerta); el valor por defecto de las pruebas es
 *  Presentación, que mueve libre, no pregunta nada ni toca lo guardado (DSP-2.1).
 *  Enlace actual (S12): `modo` y `v`. Los antiguos con `variante` se prueban escritos a mano en enlaces.spec.ts. */
export const ruta = (capitulo: string, variante?: string, modo = 'presentacion', base = '') =>
  `./${esDelBanco(capitulo) ? 'banco/' : ''}${base}#/caso/${capitulo}?modo=${modo}${variante ? `&v=${VERSIONES[`${capitulo}/${variante}`]}` : ''}`;

/** Lo único que deja en el registro abortar a propósito la vista diferida. */
export const ERRORES_DEL_ABORTO = [
  /^solicitud fallida: http:\/\/127\.0\.0\.1:\d+\/(cursos\/dsp\/)?assets\/VistaCaso-[\w-]+\.js$/,
  /^consola error: Failed to load resource: net::ERR_FAILED @ .*\/assets\/VistaCaso-[\w-]+\.js$/,
  // React anota el error que recoge el límite; el nombre de la clase queda minificado.
  /^consola error: \w+: No se pudo cargar la vista del caso\n/,
];

/** Registra en `problemas` todo lo que una prueba no debe producir en un contexto de navegador. */
export async function vigilarContexto(context: BrowserContext, baseURL: string) {
  const problemas: string[] = [];
  const origen = new URL(baseURL).origin;
  context.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(origen) && !url.startsWith('data:') && !url.startsWith('about:')) problemas.push(`solicitud externa: ${url}`);
  });
  context.on('requestfailed', (r) => problemas.push(`solicitud fallida: ${r.url()}`));
  context.on('response', (r) => {
    if (r.status() >= 400) problemas.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  context.on('console', (m) => {
    // Con el archivo de origen: «Failed to load resource» no lo dice en el texto.
    if (m.type() === 'error' || m.type() === 'warning') problemas.push(`consola ${m.type()}: ${m.text()} @ ${m.location().url}`);
  });
  context.on('weberror', (e) => problemas.push(`excepción: ${e.error().message}`));
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`));
  });
  return problemas;
}

/** Toda prueba exige: sin errores de consola, sin solicitudes fuera del origen y sin infracciones de CSP. */
export const test = base.extend<{ vigilar: void; tolerar: { patrones: RegExp[] } }>({
  // Problemas que una prueba provoca a propósito (p. ej. abortar una descarga).
  tolerar: [{ patrones: [] }, { option: true }],
  vigilar: [
    async ({ context, baseURL, tolerar }, use) => {
      const problemas = await vigilarContexto(context, baseURL!);
      await use();
      const inesperados = problemas.filter((p) => !tolerar.patrones.some((t) => t.test(p)));
      expect(inesperados, 'errores, solicitudes externas o infracciones CSP').toEqual([]);
    },
    { auto: true },
  ],
});

export const boton = (page: Page, nombre: string) => page.getByRole('button', { name: nombre, exact: true });
export const combo = (page: Page, nombre: string) => page.getByRole('combobox', { name: nombre, exact: true });
export const modo = (page: Page, nombre: string) =>
  page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio', { name: nombre, exact: true });
/** El panel abierto: todos los de DSP-1.1 son diálogos modales. */
export const panel = (page: Page) => page.locator('dialog:modal');
export const paso = (page: Page) => page.getByRole('slider', { name: 'Paso' });
export const region = (page: Page, nombre: string) => page.getByRole('region', { name: nombre, exact: true });
export const lineaActiva = (page: Page) =>
  page.locator('[data-linea][aria-current="step"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-linea')));
export const cursor = async (page: Page) => Number(await paso(page).inputValue());

/** La vista del caso es diferida: antes de usar el teclado hay que esperar a que exista. */
export async function abrir(page: Page, url: string) {
  await page.goto(url);
  await expect(paso(page)).toBeVisible();
}

// ---- DSP-1.2: nombres accesibles de docs/diseno-1.2.md §5 ----
export const PANELES = ['Ayuda', 'Ayuda docente', 'Opciones'] as const;
/** La acción principal: la única con clase `principal` fuera de los diálogos, con cualquiera de sus rótulos. */
export const principal = (page: Page) => page.locator('.principal:not(dialog *):visible');
/** La principal cuando es «Ejecutar línea N». Sirve también dentro de la comparación. */
export const ejecutar = (page: Page) => page.getByRole('button', { name: /^Ejecutar línea \d+$/ });
/** La principal cuando avanza, también en «recibir» (promedio). No usar con la comparación abierta. */
export const avanzar = (page: Page) => principal(page).filter({ hasText: /^(Ejecutar|Volver a la) línea \d+$/ });
/** Avanza exactamente al paso `p` comprobando que la acción nombra la línea que toca. */
export async function avanzarA(page: Page, c: Caso, p: number) {
  await expect(principal(page)).toHaveText(rotuloAvance(c, p));
  await principal(page).click();
  await expect(page.getByRole('slider', { name: 'Paso' })).toHaveValue(String(p));
}
/** En Presentación el sitio de la pregunta lo ocupa el propósito de la variante (DSP-2.1 P18). */
export const objetivo = (page: Page) => region(page, 'Objetivo');
/** La única pregunta vigente. */
export const pregunta = (page: Page) => page.locator('.pregunta-vigente');
export const opciones = (page: Page) => page.getByRole('radiogroup', { name: 'Tu predicción' });
export const comprobarRespuesta = (page: Page) => boton(page, 'Comprobar mi respuesta');
export const elegir = (page: Page, texto: string) => opciones(page).getByRole('radio', { name: texto, exact: true }).check();
/** Abre la explicación sin responder. Antes llamado «revelar». */
export async function revelar(page: Page) {
  await boton(page, 'Ver explicación').click();
  await expect(boton(page, 'Volver a intentar')).toBeVisible();
}

export async function tamano(page: Page, valor: string) {
  await enOpciones(page, () => combo(page, 'Tamaño de texto').selectOption(valor));
}
export async function cerrar(page: Page) {
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
}
export async function abrirOpciones(page: Page) {
  // La vista del caso es diferida.
  await page.locator('input[type="range"]').waitFor({ state: 'attached' });
  await boton(page, 'Opciones').click();
  await expect(panel(page)).toHaveCount(1);
}
/** Abre «Opciones», ejecuta la acción y lo cierra. */
export async function enOpciones(page: Page, accion: () => Promise<unknown>) {
  await abrirOpciones(page);
  await accion();
  await cerrar(page);
}
export const velocidad = (page: Page, v: '0.5' | '1' | '2') => enOpciones(page, () => combo(page, 'Velocidad').selectOption(v));
/** Deja «Opciones» abierto: el aviso y el campo manual salen dentro del diálogo. */
export async function copiarEnlace(page: Page) {
  await abrirOpciones(page);
  await boton(page, 'Copiar enlace').click();
}
export async function ponerModo(page: Page, nombre: 'Estudiar' | 'Presentación') {
  await abrirOpciones(page);
  await modo(page, nombre).check();
  if (await panel(page).count()) await cerrar(page);
}
/** Entra en autoevaluación desde «Opciones». */
export async function iniciar(page: Page) {
  await abrirOpciones(page);
  await boton(page, 'Autoevaluarme').click();
  if (await panel(page).count()) await cerrar(page);
  await expect(boton(page, 'Volver a estudiar')).toBeVisible();
}
/** Abre los `<details>` del caso cuyo resumen coincide. */
export async function abrirDetalles(page: Page, resumen: RegExp = /^Ver detalles/) {
  const d = page.locator('main details').filter({ has: page.locator('summary', { hasText: resumen }) });
  if ((await d.getAttribute('open')) === null) await d.locator('summary').first().click();
}
export const reposar = (page: Page) =>
  page.evaluate(async () => {
    const dos = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await dos();
    document.getAnimations().forEach((a) => a.finish());
    await dos();
  });

/** Una frase con «sin comillas» y «entero» no puede servir de regla para `1e3` o `True`: o exige dígitos o nombra el entero del programa. */
export function comprobarSinComillas(texto: string, i: number) {
  for (const frase of texto.split(/\n|(?<=\.)\s+/).filter((f) => /sin comillas/i.test(f) && /entero/i.test(f))) {
    if (!/d[ií]gitos/i.test(frase)) expect(frase).toMatch(new RegExp(`^Sin comillas, ${i} es un número entero\\b`));
  }
}

/**
 * El programa tal como se lee en pantalla, reconstruido como Python: la sangría se dibuja con estilo y se
 * anuncia en un texto aparte, así que se recompone desde ese anuncio y se compara línea a línea.
 */
export async function esperarCodigo(page: Page, codigo: readonly string[]) {
  await expect
    .poll(() =>
      page.locator('[data-linea] code').evaluateAll((els) =>
        els.map((e) => {
          // El anuncio de la sangría va justo antes de <code>: el texto del código sigue siendo el del programa.
          const aparte = e.previousElementSibling?.matches('.sr-only') ? e.previousElementSibling : null;
          const nivel = Number(aparte?.textContent?.match(/nivel (\d+)/)?.[1] ?? 0);
          return '    '.repeat(nivel) + e.textContent;
        }),
      ),
    )
    .toEqual([...codigo]);
}
