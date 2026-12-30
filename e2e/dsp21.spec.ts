// Aceptación de DSP-2.1 (docs/diseno-2.1.md): Presentación por defecto con explicación continua.
// Solo comportamiento observable. El catálogo se recorre por datos; los valores salen de CPython, nunca del motor.
import type { Locator, Page } from '@playwright/test';
import { capitulos } from '../src/content';
import {
  abrir, abrirOpciones, boton, casos, cerrar, combo, copiarEnlace, cursor, elegir, esDelBanco, expect, enBanco, iniciar, modo, opciones, panel, paso,
  pasosReferencia, ponerModo, principal, region, reposar, ruta, tamano, test, todos, velocidad, VERSIONES, type Caso, type PasoReferencia,
} from './apoyo';
import { capituloDe, formaDe, textoOpcion, varianteDe } from './contenido';

const CRITICO = { tag: '@critico' };
/** Una variante por forma de programa: la forma sale de las operaciones, nunca del id. */
const porForma = [...new Map([...todos].reverse().map((c) => [formaDe(c.capitulo, c.variante), c])).values()].reverse();
const critico = (c: Caso) => (porForma.includes(c) ? CRITICO : {});
const unCritico = porForma[0]!;
const predeterminada = (capituloId: string) => {
  const c = capituloDe(capituloId);
  return todos.find((x) => x.capitulo === capituloId && x.variante === c.variantePredeterminada)!;
};
const version = (c: Caso) => varianteDe(c.capitulo, c.variante).version;
const prefijo = (capituloId: string) => (esDelBanco(capituloId) ? './banco/' : './');
const canonica = (c: Caso, m = 'presentacion') => new RegExp(`#/caso/${c.capitulo}\\?modo=${m}&v=${version(c)}$`);
const irA = (page: Page, hash: string) => page.evaluate((h) => (location.hash = h), hash);
const almacenado = (page: Page) => page.evaluate(() => JSON.stringify(Object.entries(sessionStorage).sort()));
const llano = (s: string) => s.replace(/\s+/g, ' ').trim();

test('el catálogo publicado entero está en las matrices y tiene versión', CRITICO, () => {
  const publicadas = capitulos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`));
  expect(casos.map((c) => c.nombre).sort()).toEqual([...publicadas].sort());
  for (const c of todos) expect(VERSIONES[c.nombre], c.nombre).toBe(version(c));
});

// ---- Lo que no puede estar en Presentación ----

/** Todo lo legible del documento: texto, atributos (también data-hueco) y árbol de accesibilidad. */
async function legible(page: Page) {
  const dom = await page.evaluate(() =>
    [document.documentElement.textContent ?? '', ...[...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => a.value))].join('\n'),
  );
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const ax = nodes.flatMap((n) => [n.name?.value, n.description?.value, n.value?.value]).filter((v) => typeof v === 'string');
  return llano(`${dom}\n${ax.join('\n')}`);
}

const PEDIR_PREDICCION =
  /\bpredice\b|predicci[oó]n|predecir|comenta tu respuesta|tu respuesta|¿qu[eé] (crees|pasar[áa])|comprobar mi respuesta|ver explicaci[oó]n|pedir una pista|volver a intentar|\b(pide|pedid|pregunta|anticipa|adivina)\b[^.]{0,80}antes de (ejecutar|avanzar)|antes de (ejecutar|avanzar)[^.]{0,80}\b(pide|pedid|pregunta|anticipa|adivina)\b/i;

const DESCRIPCION_AUTOEVALUACION = 'Si ya te autoevaluaste en esta versión, sigues donde lo dejaste y puedes volver a intentarlo.';

/** Textos de práctica de todo el capítulo que no coinciden con lo que la Presentación sí puede mostrar. */
function textosDePractica(capituloId: string) {
  const c = capituloDe(capituloId);
  const impreso = new Set(todos.filter((x) => x.capitulo === capituloId).flatMap((x) => x.salida.map(llano)));
  const permitido = llano(
    [c.titulo, c.objetivo, c.situacion, ...c.terminos.map((t) => t.definicion), ...c.ayudaDocente, ...Object.values(c.ampliacion),
      ...c.variantes.flatMap((v) => [v.proposito, v.cierre.idea, v.etiqueta, ...v.datosPrevistos.map((d) => d.texto)])].join('\n'),
  );
  return c.variantes
    .flatMap((v) => [
      v.consigna, v.prediccion.pregunta, ...v.prediccion.pistas, ...v.prediccion.opciones.map((o) => o.texto),
      v.transferencia.pregunta, v.transferencia.situacion,
    ])
    .map(llano)
    // Una opción como «[4]» o «None» también es un valor legítimo del programa: esas se vigilan por sus controles.
    .filter((t) => !impreso.has(t))
    .filter((t) => t.length >= 20 && t.includes(' ') && !permitido.includes(t));
}

async function sinPractica(page: Page, capituloId: string, donde = '') {
  const todo = await legible(page);
  expect(textosDePractica(capituloId).filter((t) => todo.includes(t)), `textos de práctica ${donde}`).toEqual([]);
  // Opciones describe los otros modos («predices», «volver a intentarlo»); pedirlo es otra cosa. Solo se aparta esa
  // frase exacta: las mismas palabras en cualquier otro sitio siguen fallando.
  expect(todo.replaceAll(DESCRIPCION_AUTOEVALUACION, ''), `petición de predecir ${donde}`).not.toMatch(PEDIR_PREDICCION);
  await expect(page.locator('input[name="prediccion"]'), donde).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: /predicción/i }), donde).toHaveCount(0);
  await expect(page.getByRole('region', { name: /^(Predicción|Pregunta)$/ }), donde).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Comprobar|Ver explicación|Pedir una pista|Volver a intentar|Ir a las opciones)/ }), donde).toHaveCount(0);
  await expect(page.getByText(/^Reto\b|¿Lo aplicas/i), donde).toHaveCount(0);
}

// ---- La explicación de cada paso, contra CPython ----

interface Dato {
  tipo: string;
  valor?: unknown;
}
const escrito = (d: Dato) =>
  d.tipo === 'NoneType' ? 'None' : d.tipo === 'float' && Number.isInteger(d.valor) ? `${d.valor}.0` : String(d.valor);
type Nombres = PasoReferencia['nombres'];
const nombresDe = (p: PasoReferencia | undefined): Nombres => [...(p?.nombres ?? []), ...((p?.local?.nombres ?? []) as Nombres)];

/** Los valores que aparecen o cambian en ese paso según CPython. */
function valoresDelPaso(c: Caso, p: number): string[] {
  const referencia = pasosReferencia(c.capitulo, c.variante);
  const antes = referencia[p - 2];
  const ahora = referencia[p - 1]!;
  const valores: string[] = [];
  for (const n of nombresDe(ahora)) {
    const previo = nombresDe(antes).find((x) => x.nombre === n.nombre);
    const dato = n as Dato & { tupla?: string };
    if (['int', 'float', 'str', 'NoneType'].includes(n.tipo) && (!previo || (previo as Dato).valor !== dato.valor)) valores.push(escrito(dato));
    if (dato.tupla && !previo) valores.push(...((ahora.tuplas?.[dato.tupla] ?? []) as unknown as Dato[]).map(escrito));
  }
  for (const [id, lista] of Object.entries(ahora.listas)) {
    const previa = antes?.listas[id]?.elementos ?? [];
    lista.elementos.forEach((e, i) => {
      if (!previa[i] || previa[i]!.valor !== e.valor) valores.push(escrito(e));
    });
  }
  valores.push(...ahora.salida.slice(antes?.salida.length ?? 0).flatMap((s) => s.split('\n')));
  if (ahora.excepcion) valores.push(ahora.excepcion.clase);
  return valores.filter(Boolean);
}

const explicacion = (page: Page) => region(page, 'Explicación');

async function esperarExplicacion(page: Page, c: Caso, p: number) {
  const zona = explicacion(page);
  const donde = `${c.nombre}, paso ${p}`;
  await expect(zona, donde).toBeVisible();
  if (p === 0) {
    await expect(zona, donde).toContainText('Qué observar');
    await expect(zona, donde).not.toContainText('Qué vas a lograr');
    return;
  }
  await expect(zona, donde).toContainText('Memoria:');
  await expect(zona, donde).toContainText('Salida:');
  const texto = llano(await zona.innerText());
  // «Qué ocurrió» no está vacío y memoria y salida dicen algo.
  expect(texto, donde).toMatch(/Memoria: ?\S.*Salida: ?\S/);
  // `texto` llega con los espacios seguidos reunidos: la alineación de NumPy se comprueba en la Salida.
  for (const valor of valoresDelPaso(c, p)) expect(texto.replaceAll('"', "'"), `${donde}: valor ${valor}`).toContain(llano(valor).replaceAll('"', "'"));
  if (p < c.pasos) {
    const sigue = c.visitas[p]!;
    expect(texto, donde).toMatch(new RegExp(`Sigue\\b[^.]*${sigue.didactico ? 'volver a' : 'ejecutar'} la línea ${sigue.linea}\\b`));
  } else {
    await expect(zona, donde).toContainText('Idea clave');
    expect(texto, donde).not.toMatch(/Sigue:/);
  }
}

const anuncio = (page: Page) => page.locator('main p.sr-only[aria-live]');

async function avanzarUno(page: Page, p: number) {
  await principal(page).click();
  await expect(paso(page)).toHaveValue(String(p));
}

// ---- a) Se abre en Presentación ----

async function esperarInicio(page: Page, c: Caso) {
  await expect(page).toHaveURL(canonica(c));
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await expect(boton(page, 'Pausar')).toHaveCount(0);
  await expect(region(page, 'Objetivo')).toContainText(varianteDe(c.capitulo, c.variante).proposito);
  await esperarExplicacion(page, c, 0);
}

test.describe('a) modo inicial', () => {
  for (const [i, capitulo] of capitulos.entries()) {
    const c = predeterminada(capitulo.id);
    test(`tarjeta del índice y enlace sin parámetros: ${capitulo.id}`, i < 2 ? CRITICO : {}, async ({ page }) => {
      await page.goto('./');
      await page.getByRole('link', { name: capitulo.titulo, exact: true }).click();
      await esperarInicio(page, c);
      await sinPractica(page, capitulo.id);
      await abrirOpciones(page);
      await expect(modo(page, 'Presentación')).toBeChecked();
      await sinPractica(page, capitulo.id, 'en Opciones');
      await cerrar(page);
      await page.goto('about:blank');
      await abrir(page, `./#/caso/${capitulo.id}`);
      await esperarInicio(page, c);
    });
  }

  for (const c of todos) {
    test(`enlace solo con versión: ${c.nombre}`, async ({ page }) => {
      await abrir(page, `${prefijo(c.capitulo)}#/caso/${c.capitulo}?v=${version(c)}`);
      await esperarInicio(page, c);
      await sinPractica(page, c.capitulo);
    });
  }

  test('volver al índice desde Estudiar y elegir otro caso, o el mismo, abre Presentación', CRITICO, async ({ page }) => {
    const [uno, otro] = [predeterminada(capitulos[0]!.id), predeterminada(capitulos[1]!.id)];
    await abrir(page, ruta(uno.capitulo, uno.variante, 'exploracion'));
    await principal(page).click();
    await page.getByRole('link', { name: 'Volver al índice' }).click();
    for (const c of [otro, uno]) {
      await page.getByRole('link', { name: capituloDe(c.capitulo).titulo, exact: true }).click();
      await esperarInicio(page, c);
      await page.getByRole('link', { name: 'Volver al índice' }).click();
    }
  });

  test('recarga, atrás, adelante y enlace copiado siguen en Presentación', CRITICO, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const c = predeterminada(capitulos[0]!.id);
    await page.goto('./');
    await page.getByRole('link', { name: capituloDe(c.capitulo).titulo, exact: true }).click();
    await avanzarUno(page, 1);
    await page.reload();
    await esperarInicio(page, c);
    await page.goBack();
    await expect(page.getByRole('link', { name: capituloDe(c.capitulo).titulo, exact: true })).toBeVisible();
    await page.goForward();
    await esperarInicio(page, c);
    await copiarEnlace(page);
    await expect(page.getByText('Enlace copiado').first()).toBeVisible();
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiado).toMatch(canonica(c));
    await cerrar(page);
    await page.goto('about:blank');
    await page.goto(copiado);
    await esperarInicio(page, c);
  });

  test('los enlaces explícitos y los antiguos con «variante» conservan su modo', CRITICO, async ({ page }) => {
    const c = predeterminada(capitulos[0]!.id);
    for (const m of ['presentacion', 'exploracion', 'evaluacion']) {
      for (const consulta of [`modo=${m}&v=${version(c)}`, `modo=${m}&variante=${c.variante}`, `variante=${c.variante}&modo=${m}`]) {
        await page.goto('about:blank');
        await abrir(page, `./#/caso/${c.capitulo}?${consulta}`);
        await expect(page).toHaveURL(canonica(c, m));
        await expect(boton(page, 'Volver a estudiar')).toHaveCount(m === 'evaluacion' ? 1 : 0);
        await expect(opciones(page)).toHaveCount(m === 'evaluacion' ? 1 : 0);
      }
    }
    await page.goto('about:blank');
    await abrir(page, `./#/caso/${c.capitulo}?variante=${c.variante}`);
    await esperarInicio(page, c);
  });

  test('parámetros inválidos o repetidos: error recuperable que lleva a Presentación', async ({ page }) => {
    const c = predeterminada(capitulos[0]!.id);
    const v = version(c);
    for (const consulta of ['v=99', 'v=', `v=${v}&v=${v}`, 'modo=zzz', 'modo=', `modo=presentacion&modo=exploracion&v=${v}`, 'variante=zzz', `v=${v}&variante=${c.variante}`, `V=${v}`]) {
      await page.goto('about:blank');
      await page.goto(`./#/caso/${c.capitulo}?${consulta}`);
      await expect(page.getByRole('alert'), consulta).toBeVisible();
      await expect(page.getByRole('slider'), consulta).toHaveCount(0);
      await page.getByRole('link', { name: /con los valores predeterminados/ }).click();
      await esperarInicio(page, c);
    }
  });

  test('índice y Opciones describen los tres modos en orden', async ({ page }) => {
    await page.goto('./');
    // DSP-2.2: el subtítulo y la orientación son dos textos; se siguen viendo ambos.
    await expect(page.getByText('Sigue el programa paso a paso y observa cómo cambian los datos.')).toBeVisible();
    await expect(page.getByText('Para practicar, elige Estudiar en Opciones.')).toBeVisible();
    await page.getByRole('link', { name: capitulos[0]!.titulo, exact: true }).click();
    await abrirOpciones(page);
    await expect(panel(page)).toContainText(/sigue la ejecución y lee la explicación de cada paso\./i);
    await expect(panel(page).getByRole('checkbox', { name: /predicción/i })).toHaveCount(0);
    const orden = await panel(page)
      .locator('[role="radiogroup"] label, button')
      .evaluateAll((els) => els.map((e) => e.textContent!.trim()).filter((t) => ['Presentación', 'Estudiar', 'Autoevaluarme'].includes(t)));
    expect(orden).toEqual(['Presentación', 'Estudiar', 'Autoevaluarme']);
  });
});

// ---- b) Cada variante y cada paso ----

test.describe('b) explicación continua', () => {
  // Por tramos: una traza larga entera no cabe en el plazo de una sola prueba con todos los procesos ocupados.
  const TRAMO = 10;
  for (const c of todos) {
    const tramos = Math.ceil((c.pasos + 1) / TRAMO);
    for (let t = 0; t < tramos; t += 1) {
      const desde = t * TRAMO;
      const hasta = Math.min(c.pasos, desde + TRAMO - 1);
      const cuales = tramos > 1 ? ` (pasos ${desde} a ${hasta})` : '';
      test(`cada paso explicado y sin pregunta: ${c.nombre}${cuales}`, critico(c), async ({ page }) => {
        await abrir(page, ruta(c.capitulo, c.variante));
        if (desde) await paso(page).fill(String(desde - 1));
        for (let p = desde; p <= hasta; p += 1) {
          if (p) await avanzarUno(page, p);
          await sinPractica(page, c.capitulo, `en el paso ${p}`);
          await esperarExplicacion(page, c, p);
          await expect(region(page, 'Objetivo')).toContainText(varianteDe(c.capitulo, c.variante).proposito);
          if (p) await expect(anuncio(page), `región viva, paso ${p}`).toContainText('Memoria:');
        }
      });
    }
  }

  for (const c of capitulos.map((x) => predeterminada(x.id))) {
    test(`Ayuda, Ayuda docente y Opciones no piden predecir: ${c.capitulo}`, async ({ page }) => {
      await abrir(page, ruta(c.capitulo, c.variante));
      for (const p of [0, c.pausa, c.pasos]) {
        await paso(page).fill(String(p));
        for (const nombre of ['Ayuda', 'Ayuda docente', 'Opciones']) {
          await boton(page, nombre).click();
          await expect(panel(page)).toHaveCount(1);
          await sinPractica(page, c.capitulo, `en ${nombre}, paso ${p}`);
          if (nombre === 'Ayuda') {
            await expect(panel(page)).toContainText(varianteDe(c.capitulo, c.variante).proposito);
            await expect(panel(page)).not.toContainText(/aparecen después/);
            // Una definición describe; no puede leerse como una consigna para quien está mirando.
            const definiciones = await panel(page).locator('dd').allTextContents();
            expect(definiciones.length).toBeGreaterThan(0);
            expect(definiciones.filter((t) => /(^|[.:;?!]\s+)(Responde|Elige|Predice|Señala)(?![\p{L}])/u.test(t.trim()))).toEqual([]);
          }
          if (nombre === 'Ayuda docente') await expect(panel(page)).not.toContainText(/predic|pregunt|respuesta|paus/i);
          await cerrar(page);
        }
      }
    });
  }
});

// ---- c) Reproducción y movimiento ----

/** Adelanta el reloj simulado hasta que la reproducción llegue al paso pedido. */
async function correrHasta(page: Page, p: number, tramo = 2_000) {
  // Si la reproducción se detiene sola antes de llegar, no hay nada más que esperar.
  for (let i = 0; i < 1_500 && (await cursor(page)) < p && (await boton(page, 'Pausar').count()); i += 1) await page.clock.runFor(tramo);
  await expect(paso(page), 'la reproducción llega sin detenerse').toHaveValue(String(p));
}

test.describe('c) reproducción sin intervención', () => {
  for (const c of todos) {
    for (const v of ['0.5', '1', '2'] as const) {
      test(`hasta el final a ${v.replace('.', ',')}×: ${c.nombre}`, c === unCritico ? CRITICO : {}, async ({ page }) => {
        await page.clock.install();
        await abrir(page, ruta(c.capitulo, c.variante));
        await velocidad(page, v);
        await boton(page, 'Reproducir').click();
        await correrHasta(page, c.pasos, 10_000);
        await expect(boton(page, 'Repetir')).toBeVisible();
        await esperarExplicacion(page, c, c.pasos);
        await sinPractica(page, c.capitulo, `tras reproducir a ${v}×`);
      });
    }
  }

  for (const c of porForma) {
    test(`pausar en el antiguo punto y moverse conserva la explicación: ${c.nombre}`, c === unCritico ? CRITICO : {}, async ({ page }) => {
      await page.clock.install();
      await abrir(page, ruta(c.capitulo, c.variante));
      await boton(page, 'Reproducir').click();
      await correrHasta(page, c.pausa, 500);
      await boton(page, 'Pausar').click();
      await page.clock.runFor(60_000);
      await expect(paso(page)).toHaveValue(String(c.pausa));
      await esperarExplicacion(page, c, c.pausa);
      await sinPractica(page, c.capitulo, 'pausado');
      await boton(page, 'Retroceder').click();
      await expect(paso(page)).toHaveValue(String(c.pausa - 1));
      await esperarExplicacion(page, c, c.pausa - 1);
      await page.keyboard.press('ArrowRight');
      await esperarExplicacion(page, c, c.pausa);
      await page.keyboard.press('ArrowLeft');
      await esperarExplicacion(page, c, c.pausa - 1);
      for (const p of [c.pasos, 1, c.pausa]) {
        await paso(page).fill(String(p));
        await esperarExplicacion(page, c, p);
      }
      // Con el foco en el deslizador los atajos de letra no actúan.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.keyboard.press('r');
      await esperarExplicacion(page, c, 0);
      await paso(page).fill(String(c.pausa));
      const hermana = todos.find((x) => x.capitulo === c.capitulo && x !== c);
      if (hermana) {
        await combo(page, 'Variante').selectOption({ label: varianteDe(hermana.capitulo, hermana.variante).etiqueta });
        await expect(page).toHaveURL(canonica(hermana));
        await esperarExplicacion(page, hermana, await cursor(page));
        await sinPractica(page, c.capitulo, 'tras cambiar de variante');
      }
    });

    test(`de una pregunta abierta con opción elegida a Presentación: ${c.nombre}`, c === unCritico ? CRITICO : {}, async ({ page }) => {
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      await paso(page).fill(String(c.pausa));
      await elegir(page, textoOpcion(c.capitulo, c.variante));
      await ponerModo(page, 'Presentación');
      await expect(page).toHaveURL(canonica(c));
      await expect(paso(page)).toHaveValue(String(c.pausa));
      await esperarExplicacion(page, c, c.pausa);
      await sinPractica(page, c.capitulo, 'al venir de Estudiar');
    });
  }
});

// ---- d) El progreso no se toca ----

const pistas = (page: Page) => page.locator('.pistas li');

/** Recorre la demostración entera por todos sus caminos: nada se escribe ni se proyecta. */
async function presentarEntero(page: Page, c: Caso, antes: string) {
  await irA(page, `#/caso/${c.capitulo}?v=${version(c)}`);
  await expect(page).toHaveURL(canonica(c));
  await expect(paso(page)).toHaveValue('0');
  for (let p = 1; p <= c.pasos; p += 1) {
    await avanzarUno(page, p);
    await sinPractica(page, c.capitulo, `presentando, paso ${p}`);
  }
  expect(await almacenado(page), 'hasta el cierre').toBe(antes);
  await boton(page, 'Reiniciar').click();
  expect(await almacenado(page), 'tras reiniciar').toBe(antes);
  await page.reload();
  await expect(paso(page)).toHaveValue('0');
  expect(await almacenado(page), 'tras recargar').toBe(antes);
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(await almacenado(page), 'en el índice').toBe(antes);
}

const PRACTICAS = [
  ['exploracion', 'Estudiar'],
  ['evaluacion', 'Autoevaluarme'],
] as const;

async function retomarDesdeOpciones(page: Page, c: Caso, nombre: 'Estudiar' | 'Autoevaluarme') {
  await irA(page, `#/caso/${c.capitulo}?v=${version(c)}`);
  await expect(page).toHaveURL(canonica(c));
  if (nombre === 'Autoevaluarme') await iniciar(page);
  else await ponerModo(page, 'Estudiar');
}

test.describe('d) progreso', () => {
  for (const c of porForma) {
    for (const [m, nombre] of PRACTICAS) {
      test(`intento con pista y opción en ${nombre}: se conserva entero: ${c.nombre}`, c === unCritico ? CRITICO : {}, async ({ page }) => {
        const elegida = textoOpcion(c.capitulo, c.variante, false);
        const marcada = () => opciones(page).getByRole('radio', { name: elegida, exact: true });
        await abrir(page, ruta(c.capitulo, c.variante, m));
        if (m === 'exploracion') await paso(page).fill(String(c.pausa));
        await boton(page, 'Pedir una pista').click();
        await elegir(page, elegida);
        const antes = await almacenado(page);
        const retomado = async () => {
          await expect(page).toHaveURL(canonica(c, m));
          await expect(paso(page)).toHaveValue(String(c.pausa));
          await expect(marcada()).toBeChecked();
          await expect(pistas(page)).toHaveCount(1);
          expect(await almacenado(page)).toBe(antes);
        };
        await presentarEntero(page, c, antes);
        await irA(page, `#/caso/${c.capitulo}?modo=${m}&v=${version(c)}`);
        await retomado();
        await retomarDesdeOpciones(page, c, nombre);
        await retomado();
      });
    }
  }

  for (const [m, nombre] of PRACTICAS) {
    test(`intento ya comprobado en ${nombre}: se conserva entero`, CRITICO, async ({ page }) => {
      const c = unCritico;
      await abrir(page, ruta(c.capitulo, c.variante, m));
      if (m === 'exploracion') await paso(page).fill(String(c.pausa));
      await elegir(page, textoOpcion(c.capitulo, c.variante));
      await boton(page, 'Comprobar mi respuesta').click();
      await expect(region(page, 'Predicción')).toContainText('Correcta.');
      const antes = await almacenado(page);
      await presentarEntero(page, c, antes);
      await irA(page, `#/caso/${c.capitulo}?modo=${m}&v=${version(c)}`);
      await expect(region(page, 'Predicción')).toContainText('Correcta.');
      expect(await almacenado(page)).toBe(antes);
      await retomarDesdeOpciones(page, c, nombre);
      await expect(region(page, 'Predicción')).toContainText('Correcta.');
      expect(await almacenado(page)).toBe(antes);
    });
  }

  test('abrir el enlace de Presentación no borra ni reescribe el intento', CRITICO, async ({ page }) => {
    const c = unCritico;
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await principal(page).click();
    const antes = await almacenado(page);
    await irA(page, `#/caso/${c.capitulo}?modo=presentacion&v=${version(c)}`);
    await expect(page).toHaveURL(canonica(c));
    expect(await almacenado(page), 'el intento sigue guardado').toBe(antes);
  });

  test('presentar otra variante del capítulo tampoco reemplaza el intento', CRITICO, async ({ page }) => {
    const c = unCritico;
    const hermana = todos.find((x) => x.capitulo === c.capitulo && x !== c)!;
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await principal(page).click();
    const antes = await almacenado(page);
    await presentarEntero(page, hermana, antes);
  });

  test('Estudiar pedido sobre una autoevaluación recupera el estudio de origen, y al revés', async ({ page }) => {
    const c = unCritico;
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await paso(page).fill(String(c.pausa));
    await boton(page, 'Pedir una pista').click();
    await retomarDesdeOpciones(page, c, 'Autoevaluarme');
    await expect(pistas(page), 'autoevaluación nueva').toHaveCount(0);
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
    await irA(page, `#/caso/${c.capitulo}?v=${version(c)}`);
    await expect(page).toHaveURL(canonica(c));
    await irA(page, `#/caso/${c.capitulo}?modo=exploracion&v=${version(c)}`);
    await expect(pistas(page), 'origen recuperado').toHaveCount(1);
    await expect(paso(page)).toHaveValue(String(c.pausa));
    await retomarDesdeOpciones(page, c, 'Autoevaluarme');
    await boton(page, 'Volver a estudiar').click();
    await expect(pistas(page), '«Volver a estudiar» lo devuelve').toHaveCount(1);
  });

  for (const [m, nombre] of PRACTICAS) {
    test(`sin intento previo, ${nombre} tras ver la demostración empieza de cero`, m === 'exploracion' ? CRITICO : {}, async ({ page }) => {
      const c = unCritico;
      await abrir(page, ruta(c.capitulo, c.variante));
      for (let p = 1; p <= c.pasos; p += 1) await avanzarUno(page, p);
      if (nombre === 'Autoevaluarme') await iniciar(page);
      else await ponerModo(page, 'Estudiar');
      await expect(paso(page)).toHaveValue(String(m === 'evaluacion' ? c.pausa : 0));
      if (m === 'exploracion') await paso(page).fill(String(c.pausa));
      await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
      await expect(pistas(page)).toHaveCount(0);
      await expect(page.getByText(/Correcta\.|No es correcta|Viste la explicación/)).toHaveCount(0);
      await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
    });
  }
});

// ---- d2) Navegar sin practicar no pierde una respuesta ----

async function responder(page: Page, c: Caso, m: 'exploracion' | 'evaluacion') {
  await abrir(page, ruta(c.capitulo, c.variante, m));
  if (m === 'exploracion') await paso(page).fill(String(c.pausa));
  await elegir(page, textoOpcion(c.capitulo, c.variante));
  await boton(page, 'Comprobar mi respuesta').click();
  await expect(region(page, 'Predicción')).toContainText('Correcta.');
}

async function tarjeta(page: Page, c: Caso) {
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await page.getByRole('link', { name: capituloDe(c.capitulo).titulo, exact: true }).click();
  await expect(boton(page, 'Volver a estudiar')).toHaveCount(0);
  await expect(paso(page)).toHaveValue('0');
}

/** El intento guardado de una versión y un modo. */
const intento = (page: Page, c: Caso, m: 'exploracion' | 'evaluacion') =>
  page.evaluate(
    ([capitulo, variante, modo]) => JSON.parse(sessionStorage.getItem('dspl:estudio')!)[capitulo!]?.[variante!]?.[modo!],
    [c.capitulo, c.variante, m],
  );

const comprobada = (page: Page) => expect(region(page, 'Predicción')).toContainText('Correcta.');

test.describe('d2) navegar sin practicar', () => {
  const inicial = predeterminada(unCritico.capitulo);
  const otra = todos.find((x) => x.capitulo === inicial.capitulo && x !== inicial)!;

  for (const camino of ['selector', 'enlace', 'selector y Atrás'] as const) {
    test(`autoevaluación resuelta, tarjeta y Estudiar por ${camino}: empieza limpio y la respuesta sigue en su enlace`, CRITICO, async ({ page }) => {
      await responder(page, inicial, 'evaluacion');
      await tarjeta(page, inicial);
      if (camino === 'enlace') await irA(page, `#/caso/${inicial.capitulo}?modo=exploracion&v=${version(inicial)}`);
      else await ponerModo(page, 'Estudiar');
      if (camino === 'selector y Atrás') {
        await page.goBack();
        await irA(page, `#/caso/${inicial.capitulo}?modo=exploracion&v=${version(inicial)}`);
      }
      await expect(paso(page)).toHaveValue('0');
      await expect(page.getByText('Correcta.')).toHaveCount(0);
      await irA(page, `#/caso/${inicial.capitulo}?modo=evaluacion&v=${version(inicial)}`);
      await comprobada(page);
    });
  }

  for (const camino of ['selector', 'enlace'] as const) {
    test(`autoevaluar otra variante y volver por ${camino} no pierde el estudio`, CRITICO, async ({ page }) => {
      await responder(page, inicial, 'exploracion');
      await iniciar(page);
      await combo(page, 'Variante').selectOption({ label: varianteDe(otra.capitulo, otra.variante).etiquetaNeutra });
      await expect(page).toHaveURL(canonica(otra, 'evaluacion'));
      await tarjeta(page, inicial);
      if (camino === 'enlace') await irA(page, `#/caso/${inicial.capitulo}?modo=evaluacion&v=${version(inicial)}`);
      else await iniciar(page);
      await boton(page, 'Volver a estudiar').click();
      await expect(page).toHaveURL(canonica(inicial, 'exploracion'));
      await comprobada(page);
    });
  }

  for (const [m, nombre] of PRACTICAS) {
    test(`${nombre}: volver con el selector a la variante respondida recupera la respuesta`, CRITICO, async ({ page }) => {
      await responder(page, inicial, m);
      const antes = await intento(page, inicial, m);
      // Solo una autoevaluación sin resolver (la de la otra variante) nombra las opciones con su etiqueta neutra.
      for (const [c, etiqueta] of [[otra, 'etiqueta'], [inicial, m === 'evaluacion' ? 'etiquetaNeutra' : 'etiqueta']] as const) {
        await combo(page, 'Variante').selectOption({ label: varianteDe(c.capitulo, c.variante)[etiqueta] });
        await expect(page).toHaveURL(canonica(c, m));
        if (c === otra) await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
      }
      await comprobada(page);
      expect(await intento(page, inicial, m)).toEqual(antes);
    });
  }

  test('cada versión y modo conserva lo suyo al responder en otros', CRITICO, async ({ page }) => {
    await responder(page, inicial, 'evaluacion');
    await responder(page, otra, 'exploracion');
    await boton(page, 'Opciones').click();
    await boton(page, 'Autoevaluarme').click();
    await irA(page, `#/caso/${inicial.capitulo}?modo=evaluacion&v=${version(inicial)}`);
    await comprobada(page);
    await boton(page, 'Volver a estudiar').click();
    await expect(page).toHaveURL(canonica(inicial, 'exploracion'));
    await comprobada(page);
    await irA(page, `#/caso/${otra.capitulo}?modo=exploracion&v=${version(otra)}`);
    await comprobada(page);
  });

  test('mirar la variante predeterminada en Estudiar sin hacer nada no reemplaza el intento', CRITICO, async ({ page }) => {
    await responder(page, otra, 'exploracion');
    const antes = await intento(page, otra, 'exploracion');
    await tarjeta(page, otra);
    await ponerModo(page, 'Estudiar');
    await expect(page).toHaveURL(canonica(inicial, 'exploracion'));
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
    expect(await intento(page, otra, 'exploracion'), 'sin practicar allí no cambia').toEqual(antes);
    await page.reload();
    await expect(paso(page)).toHaveValue('0');
    expect(await intento(page, otra, 'exploracion'), 'tras recargar').toEqual(antes);
    await irA(page, `#/caso/${otra.capitulo}?modo=exploracion&v=${version(otra)}`);
    await comprobada(page);
  });
});

// ---- e) La práctica sigue igual ----

test.describe('e) Estudiar y Autoevaluarme con modo explícito', () => {
  for (const c of porForma) {
    for (const [m, nombre] of PRACTICAS) {
      test(`${nombre}: pregunta, pista, comprobación, explicación y reintento: ${c.nombre}`, async ({ page }) => {
        const v = varianteDe(c.capitulo, c.variante);
        await abrir(page, ruta(c.capitulo, c.variante, m));
        if (m === 'exploracion') await paso(page).fill(String(c.pausa));
        await expect(page.getByText(v.prediccion.pregunta, { exact: true }).locator('visible=true').first()).toBeVisible();
        await expect(opciones(page).getByRole('radio')).toHaveCount(v.prediccion.opciones.length);
        await boton(page, 'Pedir una pista').click();
        await expect(pistas(page).first()).toContainText(v.prediccion.pistas[0]!);
        await elegir(page, textoOpcion(c.capitulo, c.variante));
        await boton(page, 'Comprobar mi respuesta').click();
        await expect(region(page, 'Predicción')).toContainText('Correcta.');
        await boton(page, 'Volver a intentar').click();
        await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
        await boton(page, 'Ver explicación').click();
        await expect(region(page, 'Predicción')).toContainText('Viste la explicación sin responder.');
        // Tras acertar basta la explicación de la opción; la justificación se da a quien no respondió.
        await expect(region(page, 'Predicción')).toContainText(v.prediccion.justificacion);
      });
    }
  }
});

test('Autoevaluarme: lo respondido en Estudiar no cuenta; al volver, Opciones avisa y se recupera, con reintento', CRITICO, async ({ page }) => {
  const c = unCritico;
  const v = varianteDe(c.capitulo, c.variante);
  await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
  // Lo respondido en Estudiar no cuenta como autoevaluación: se empieza en la pregunta, como dice Opciones.
  await paso(page).fill(String(c.pausa));
  await elegir(page, textoOpcion(c.capitulo, c.variante));
  await boton(page, 'Comprobar mi respuesta').click();
  await iniciar(page);
  await expect(opciones(page).getByRole('radio')).toHaveCount(v.prediccion.opciones.length);
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
  await elegir(page, textoOpcion(c.capitulo, c.variante));
  await boton(page, 'Comprobar mi respuesta').click();
  await expect(region(page, 'Predicción')).toContainText('Correcta.');
  await boton(page, 'Volver a estudiar').click();
  await abrirOpciones(page);
  await expect(panel(page)).toContainText('Si ya te autoevaluaste en esta versión, sigues donde lo dejaste y puedes volver a intentarlo.');
  await boton(page, 'Autoevaluarme').click();
  await expect(boton(page, 'Volver a estudiar')).toBeVisible();
  await expect(region(page, 'Predicción')).toContainText('Correcta.');
  await boton(page, 'Volver a intentar').click();
  await expect(page.getByText(v.prediccion.pregunta, { exact: true }).locator('visible=true').first()).toBeVisible();
  await expect(opciones(page).getByRole('radio')).toHaveCount(v.prediccion.opciones.length);
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
});

// ---- f) Disposición ----

const VENTANAS = [
  [1280, 720, '100'],
  [1280, 720, '140'],
  [390, 844, '100'],
  [320, 640, '100'],
] as const;

/** Cuánto sobresale de la franja libre sobre la barra; 0 si se ve entero (el comienzo, con `soloInicio`). */
const fuera = (el: Locator, soloInicio = false) =>
  el.evaluate((e, inicio) => {
    const r = e.getBoundingClientRect();
    const techo = document.querySelector('.caso .barra')!.getBoundingClientRect().top;
    const abajo = inicio ? r.top + Math.min(r.height, 16) : r.bottom;
    return Math.round(Math.max(0, -r.top, abajo - techo));
  }, soloInicio);

test.describe('f) disposición', () => {
  for (const [ancho, alto, texto] of VENTANAS) {
    for (const c of todos.filter((x) => !esDelBanco(x.capitulo) || enBanco(ancho, alto))) {
      test(`${ancho}×${alto} al ${texto} %: ${c.nombre}`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, ruta(c.capitulo, c.variante));
        if (texto !== '100') await tamano(page, texto);
        // En una columna solo la barra es fija; «Reiniciar» y el deslizador van en el flujo de la página.
        const controles = [principal(page), boton(page, 'Retroceder'), ...(ancho >= 700 ? [boton(page, 'Reiniciar'), paso(page)] : [])];
        const sitios = async () => Promise.all(controles.map(async (e) => JSON.stringify(await e.boundingBox())));
        await reposar(page);
        const inicial = await sitios();
        const amplia = ancho === 1280 && texto === '100';
        for (let p = 1; p <= c.pasos; p += 1) {
          await avanzarUno(page, p);
          await reposar(page);
          const donde = `paso ${p}`;
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `desborde, ${donde}`).toBeLessThanOrEqual(0);
          const zona = explicacion(page);
          const titulo = zona.getByRole('heading', { name: /^(Qué ocurrió|Programa terminado|El programa se detuvo)$/ }).locator('visible=true').first();
          await expect.poll(() => fuera(titulo, true), { message: `comienzo de la explicación, ${donde}` }).toBeLessThanOrEqual(1);
          if (amplia) {
            for (const parte of [/Memoria:/, /Salida:/]) {
              expect(await fuera(zona.getByText(parte).first()), `${parte} sin desplazar, ${donde}`).toBeLessThanOrEqual(1);
            }
            expect(await fuera(region(page, 'Diagrama').getByRole('heading', { name: 'En memoria' })), `diagrama, ${donde}`).toBeLessThanOrEqual(1);
            expect(await page.evaluate(() => scrollY), `sin desplazamiento, ${donde}`).toBe(0);
          }
          expect(await sitios(), `controles quietos, ${donde}`).toEqual(inicial);
        }
      });
    }
  }
});
