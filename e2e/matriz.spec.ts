// Matriz de ventanas de DSP-1.2, con la barra de desplazamiento visible: 100 y 140 %, fuente del sistema y ancha,
// zoom simulado, orientación y lo que debe verse sin desplazarse.
import type { Locator, Page } from '@playwright/test';
import { abrir, avanzarA, boton, caso, ejecutar, elegir, enBanco, esDelBanco, expect, todos, opciones, paso, pasosReferencia, pregunta, principal, region, reposar, revelar, ruta, tamano, test } from './apoyo';
import { auditar } from './auditoria';
import { formaDe, textoOpcion, varianteDe } from './contenido';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const VENTANAS = [[320, 640], [390, 844], [699, 900], [700, 900], [768, 1024], [820, 1180], [1024, 768], [1099, 800], [1100, 800], [1280, 720], [1366, 768], [1363, 936], [844, 390]] as const;
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const flechas = async (page: Page, n: number) => {
  for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  await reposar(page);
};

async function revisar(page: Page, momento: string) {
  await reposar(page);
  expect.soft(await auditar(page), momento).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${momento}: desborde horizontal`).toBeLessThanOrEqual(0);
}

/** Los estados de referencias (dos listas) y de la excepción de índices. */
async function estados(page: Page, t: string, ancha: boolean) {
  for (const [c, v, p] of [['referencias', 'copia', 2], ['indices', 'vacia', 2]] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta(c, v, 'exploracion'));
    if (ancha) await page.addStyleTag({ content: ANCHA });
    await tamano(page, t);
    await revisar(page, `${c}: inicio`);
    await flechas(page, p);
    await revisar(page, `${c}: pregunta`);
    await elegir(page, textoOpcion(c, v, false));
    await principal(page).click();
    await revisar(page, `${c}: respuesta`);
    await ejecutar(page).click();
    if (c === 'referencias') await ejecutar(page).click();
    await revisar(page, `${c}: cierre`);
    await page.evaluate(() => sessionStorage.clear());
  }
}

for (const ancha of [false, true]) {
  test.describe(ancha ? 'fuente ancha' : 'fuente del sistema', () => {
    // La fuente ancha se inyecta desde la prueba; la CSP del producto se comprueba en el resto.
    test.use({ bypassCSP: ancha });
    for (const [ancho, alto] of VENTANAS) {
      for (const t of ['100', '140']) {
        test(`${ancho}×${alto} al ${t} %: sin solapes, recortes ni desborde`, async ({ page }) => {
          test.slow();
          await page.setViewportSize({ width: ancho, height: alto });
          await estados(page, t, ancha);
        });
      }
    }
  });
}

/** Dentro de la ventana, por encima de la barra y sin nada delante. */
async function aLaVista(l: Locator, nombre: string) {
  await expect.soft(l.first(), nombre).toBeVisible();
  const ok = await l.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const puntos = [[r.left + r.width / 2, r.top + 2], [r.left + r.width / 2, r.bottom - 2]] as const;
    return {
      dentro: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1,
      libre: puntos.every(([x, y]) => {
        const t = document.elementFromPoint(x, y);
        return Boolean(t && (e === t || e.contains(t) || t.contains(e)));
      }),
    };
  });
  expect.soft(ok, nombre).toEqual({ dentro: true, libre: true });
}

// C11: sin desplazar, pregunta, línea y las cuatro opciones enteras sobre la barra, en las 31 variantes.
for (const [ancho, alto] of [[1280, 720], [1024, 768]] as const) {
  for (const caso of todos.filter((c) => !esDelBanco(c.capitulo) || enBanco(ancho, alto))) {
    test(`${ancho}×${alto}: pregunta, línea y todas las opciones a la vista (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      await flechas(page, caso.pausa);
      expect(await page.evaluate(() => scrollY), 'sin desplazar').toBe(0);
      await aLaVista(pregunta(page), 'pregunta');
      await aLaVista(page.locator(`[data-linea="L${caso.visitas[caso.pausa - 1]!.linea}"]`), 'línea');
      const etiquetas = opciones(page).locator('label');
      const cuantas = varianteDe(caso.capitulo, caso.variante).prediccion.opciones.length;
      await expect(etiquetas).toHaveCount(cuantas);
      for (let i = 0; i < cuantas; i += 1) await aLaVista(etiquetas.nth(i), `opción ${i + 1}`);
    });
  }
}

// Lo mismo con la letra de un equipo con Linux (fija de 0,6 em y una de texto ancha), en los programas que van más justos: siete
// líneas o más sin bloques, con varias partidas. Aquí también caben las dos ayudas.
test.describe('1280×720 con letras anchas', () => {
  test.use({ bypassCSP: true });
  for (const caso of todos.filter((c) => c.codigo.length >= 7 && !c.codigo.some((l) => l.startsWith(' ')))) {
    test(`todas las opciones y las dos ayudas a la vista (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      await page.addStyleTag({ content: `${ANCHA} :root, .dspl { --mono: "DejaVu Sans Mono", "Courier New", monospace !important }` });
      await flechas(page, caso.pausa);
      expect(await page.evaluate(() => scrollY), 'sin desplazar').toBe(0);
      const etiquetas = opciones(page).locator('label');
      const cuantas = varianteDe(caso.capitulo, caso.variante).prediccion.opciones.length;
      await expect(etiquetas).toHaveCount(cuantas);
      for (let i = 0; i < cuantas; i += 1) await aLaVista(etiquetas.nth(i), `opción ${i + 1}`);
      for (const ayuda of ['Pedir una pista', 'Ver explicación']) await aLaVista(boton(page, ayuda), ayuda);
    });
  }
});

// En una columna: pregunta, línea, diagrama y acción a 390×844; pregunta, línea y acción a 320×640.
/** Lo que un autor hace si esto falla en su caso (docs/guia-caso.md). */
const REMEDIO = 'queda tapado o fuera: acorta por este orden situacion, consigna, pregunta, lista (docs/guia-caso.md)';
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const caso of todos) {
    test(`${ancho}×${alto}: lo esencial de cada momento sin desplazar (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      for (const p of [0, caso.pausa]) {
        await flechas(page, p);
        await expect(paso(page)).toHaveValue(String(p));
        await aLaVista(pregunta(page), `paso ${p}: pregunta`);
        await aLaVista(page.locator(`[data-linea="L${p ? caso.visitas[p - 1]!.linea : 1}"]`), `paso ${p}: la línea ${REMEDIO}`);
        await aLaVista(principal(page), `paso ${p}: acción`);
        if (ancho !== 390) continue;
        // diseno-2 R13: la forma sale de lo dibujado. Diccionario, ciclo, función y arreglos o tablas no caben enteros junto a la
        // pregunta y el código: al llegar se exige su comienzo (R13.1); el resto, en dsp2-vista.spec.ts.
        const lienzo = region(page, 'Diagrama').locator('.lienzo');
        if (await lienzo.evaluate((e) => ['diccionario', 'ciclo', 'funcion', 'datos'].some((f) => e.classList.contains(f)))) {
          await aLaVista(region(page, 'Diagrama').getByRole('heading', { name: 'En memoria' }), `paso ${p}: el comienzo del diagrama ${REMEDIO}`);
          const [arriba, barra] = await Promise.all([lienzo.boundingBox(), page.locator('.caso .barra').boundingBox()]);
          expect.soft(arriba!.y, `paso ${p}: el dibujo empieza sobre la barra`).toBeLessThan(barra!.y);
        } else await aLaVista(lienzo, `paso ${p}: el diagrama ${REMEDIO}`);
      }
    });
  }
}

test.describe('320×640 con fuente ancha', () => {
  test.use({ bypassCSP: true });
  for (const caso of todos) {
    test(`al empezar, pregunta, primera línea y acción sin desplazar (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      await page.addStyleTag({ content: ANCHA });
      await reposar(page);
      expect(await page.evaluate(() => scrollY), 'sin desplazar').toBe(0);
      await aLaVista(pregunta(page), 'pregunta');
      await aLaVista(page.locator('[data-linea="L1"]'), `la línea 1 ${REMEDIO}`);
      await aLaVista(principal(page), 'acción');
    });
  }
});

test('390×844: en una columna el código muestra dos líneas y deja ver el resto a demanda', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias'));
  const visibles = page.locator('[data-linea]:visible');
  await expect(visibles).toHaveCount(2);
  await boton(page, 'Ver las 4 líneas').click();
  await expect(visibles).toHaveCount(4);
  await boton(page, 'Ver menos líneas').click();
  await flechas(page, 4);
  await expect(visibles).toHaveCount(2);
  await expect(page.locator('[data-linea="L3"]:visible, [data-linea="L4"]:visible')).toHaveCount(2);
});

test('dos columnas: el diagrama no se mueve entre pasos; el alto de la pregunta está reservado', async ({ page }) => {
  for (const [ancho, alto] of [[1024, 768], [1280, 720]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const [c, v, p] of [['tipos', 'entero', 1], ['indices', 'ultimo', 2], ['referencias', 'copia', 2]] as const) {
      await page.goto('about:blank');
      await abrir(page, ruta(c, v, 'exploracion'));
      const sitio = () => region(page, 'Diagrama').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
      const vistos = [await sitio()];
      for (let i = 0; i < p; i += 1) {
        await flechas(page, 1);
        vistos.push(await sitio());
      }
      await revelar(page);
      vistos.push(await sitio());
      while (await ejecutar(page).count()) {
        await ejecutar(page).click();
        await reposar(page);
        vistos.push(await sitio());
      }
      expect.soft(Math.max(...vistos) - Math.min(...vistos), `${c} ${ancho}: ${vistos.join(',')}`).toBeLessThanOrEqual(1);
      await page.evaluate(() => sessionStorage.clear());
    }
  }
});

test('móvil al 140 %: los valores del diagrama crecen al menos 1,2 veces', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [c, v] of [['tipos', 'texto'], ['indices', 'ultimo'], ['referencias', 'copia']] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta(c, v));
    await flechas(page, 2);
    const letra = () => page.locator('.lienzo .valor, .lienzo .escalar > code').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    await tamano(page, '100');
    const antes = await letra();
    await tamano(page, '140');
    expect.soft((await letra()) / antes, c).toBeGreaterThanOrEqual(1.2);
    await tamano(page, '100');
  }
});

// Zoom del navegador SIMULADO: al 200 % el diseño ve una ventana CSS de la mitad y dos píxeles por píxel CSS.
// No es el zoom de la interfaz del navegador ni `Emulation.setPageScaleFactor` (que solo amplía sin reajustar).
for (const [ancho, alto] of [[640, 360], [683, 384], [512, 384]] as const) {
  test.describe(`zoom 200 % simulado sobre ${ancho * 2}×${alto * 2}`, () => {
    test.use({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2 });
    test('recorrido completo sin solapes ni desborde, y la acción operativa', async ({ page }) => {
      test.slow();
      await estados(page, '100', false);
      await expect(principal(page)).toBeInViewport({ ratio: 1 });
    });
  });
}

for (const [c, v, p] of [['referencias', 'alias', 2], ['indices', 'ultimo', 2]] as const) {
  test(`cambio de orientación con el caso abierto (${c})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta(c, v, 'exploracion'));
    await flechas(page, p);
    await elegir(page, textoOpcion(c, v));
    for (const [w, h] of [[844, 390], [390, 844], [1024, 768], [768, 1024]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await revisar(page, `${w}×${h}`);
      await expect(paso(page)).toHaveValue(String(p));
      await expect(opciones(page).getByRole('radio', { name: textoOpcion(c, v), exact: true })).toBeChecked();
      await expect(principal(page)).toBeInViewport({ ratio: 1 });
    }
  });
}

test('orientación con la comparación abierta: sigue abierta y el foco vuelve a su botón', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'copia'));
  await flechas(page, 3);
  await boton(page, 'Comparar con asignación').click();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('dialog:modal')).toHaveCount(1);
  await revisar(page, 'comparación apaisada');
  await page.keyboard.press('Escape');
  await expect(boton(page, 'Comparar con asignación')).toBeFocused();
});

// ---- DSP-2: diccionario y tuplas, ciclo con dos listas de cuatro y ámbito local ----
const VENTANAS_DSP2 = [[320, 640], [390, 844], [768, 1024], [1024, 768], [1280, 720]] as const;
/**
 * Todo lo que no sea de los tres casos lineales de DSP-1, también un caso lineal nuevo ya publicado: ninguna variante
 * se da por equivalente a otra.
 */
const FORMAS = todos.filter((c) => !['tipos', 'indices', 'referencias'].includes(c.capitulo)).map((c) => c.nombre);
/** Celdas que reserva cada lista del capítulo: la lista más larga que CPython llega a ver. */
const capacidadDe = (capitulo: string) =>
  Math.max(
    0,
    ...todos
      .filter((c) => c.capitulo === capitulo)
      .flatMap((c) => c.visitas.flatMap((_, i) => Object.values(pasosReferencia(capitulo, c.variante)[i]?.listas ?? {}).map((l) => (l as { elementos: unknown[] }).elementos.length))),
  );

/** Cada control visible se puede traer a la ventana y nada queda delante de su centro. */
const inalcanzables = (page: Page) =>
  page.evaluate(() => {
    const antes = window.scrollY;
    const malos = [...document.querySelectorAll<HTMLElement>('.caso button, .caso summary, .caso a[href], .caso .opcion, .caso input[type="range"], .caso select')]
      .filter((e) => !e.closest('.medida, [aria-hidden="true"]') && e.checkVisibility({ visibilityProperty: true }))
      .filter((e) => {
        e.scrollIntoView({ block: 'center', inline: 'nearest' });
        const r = e.getBoundingClientRect();
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !(t && (t === e || e.contains(t) || t.contains(e))) || r.left < -1 || r.right > document.documentElement.clientWidth + 1;
      })
      .map((e) => `${e.tagName} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 40)}»`);
    window.scrollTo(0, antes);
    return malos;
  });

/** Cada lista reserva las mismas celdas: todas en una misma fila y enteras dentro del diagrama. */
const filasPartidas = (page: Page, capacidad: number) =>
  page.locator('.lienzo [data-lista]').evaluateAll((listas, n) =>
    listas.flatMap((l) => {
      const celdas = [...l.querySelectorAll('.celdas > li.celda')].map((c) => c.getBoundingClientRect());
      const marco = l.closest('.lienzo')!.getBoundingClientRect();
      const ok = celdas.length === n && celdas.every((c) => Math.abs(c.top - celdas[0]!.top) <= 1 && c.left >= marco.left - 1 && c.right <= marco.right + 1);
      return ok ? [] : [`${l.getAttribute('data-lista')}: ${celdas.map((c) => `${Math.round(c.left)},${Math.round(c.top)}`).join(' ')}`];
    }),
    capacidad,
  );

async function recorrerCaso(page: Page, nombre: string, t: string, ancha: boolean) {
  const c = caso(nombre);
  await page.goto('about:blank');
  await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
  if (ancha) await page.addStyleTag({ content: ANCHA });
  await tamano(page, t);
  const compuesta = ['diccionario', 'ciclo', 'funcion'].includes(formaDe(c.capitulo, c.variante));
  const comprobar = async (momento: string) => {
    await revisar(page, `${nombre}: ${momento}`);
    expect.soft(await inalcanzables(page), `${nombre}: ${momento}, controles`).toEqual([]);
    // La fila única es de las formas compuestas: las de una o dos listas pasan a columna cuando no caben (diseño).
    if (compuesta) expect.soft(await filasPartidas(page, capacidadDe(c.capitulo)), `${nombre}: ${momento}, celdas en una fila`).toEqual([]);
  };
  await comprobar('inicio');
  for (let p = 1; p <= c.pausa; p += 1) {
    await avanzarA(page, c, p);
    await comprobar(`paso ${p}`);
  }
  await opciones(page).getByRole('radio').first().check();
  await principal(page).click();
  await comprobar('respuesta');
  for (let p = c.pausa + 1; p <= c.pasos; p += 1) {
    await avanzarA(page, c, p);
    await comprobar(`paso ${p}`);
  }
  await page.evaluate(() => sessionStorage.clear());
}

for (const ancha of [false, true]) {
  test.describe(`DSP-2, ${ancha ? 'fuente ancha' : 'fuente del sistema'}`, () => {
    test.use({ bypassCSP: ancha });
    for (const [ancho, alto] of VENTANAS_DSP2) {
      for (const t of ['100', '140']) {
        for (const nombre of FORMAS.filter((n) => !esDelBanco(n.split('/')[0]!) || enBanco(ancho, alto))) {
          test(`${nombre} a ${ancho}×${alto} al ${t} %: cada paso sin solapes, desborde ni controles inalcanzables`, async ({ page }) => {
            test.slow();
            await page.setViewportSize({ width: ancho, height: alto });
            expect(await page.evaluate(() => CSS.supports('selector(::-webkit-scrollbar)'))).toBe(true);
            await recorrerCaso(page, nombre, t, ancha);
          });
        }
      }
    }
  });
}

// El cambio de ámbito no puede mover lo que ya estaba: los sitios se reservan desde el principio.
for (const [ancho, alto] of [[1280, 720], [390, 844], [320, 640]] as const) {
  test(`promedio a ${ancho}×${alto}: entrar, devolver y recibir no mueven los ámbitos ni la lista`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const v of ['varias', 'ninguna']) {
      await page.goto('about:blank');
      await abrir(page, ruta('promedio', v));
      const sitios = () =>
        region(page, 'Diagrama').evaluate((d) =>
          [...d.querySelectorAll('.ambito.fuera, .objetos, .ambito.dentro, [aria-label="Salida"]')].map((e) => {
            const r = e.getBoundingClientRect();
            const base = d.getBoundingClientRect();
            return [e.className || 'salida', Math.round(r.left - base.left), Math.round(r.top - base.top), Math.round(r.width), Math.round(r.height)].join(' ').replace(/ (ausente|cambio)/, '');
          }),
        );
      await flechas(page, 1);
      const patron = await sitios();
      for (let p = 2; p <= 7; p += 1) {
        await flechas(page, 1);
        expect.soft(await sitios(), `${v}, paso ${p}`).toEqual(patron);
      }
    }
  });
}

test.describe('DSP-2 con movimiento reducido', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const nombre of FORMAS) {
    test(`sin animaciones y con el estado final en cada paso: ${nombre}`, async ({ page }) => {
      const c = caso(nombre);
      await abrir(page, ruta(c.capitulo, c.variante));
      for (let p = 1; p <= c.pasos; p += 1) {
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
        expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), `paso ${p}`).toBe(0);
      }
      if (c.salida.length) await expect(region(page, 'Salida').locator('pre')).toHaveText(c.salida.join('\n'));
    });
  }
});

test.describe('DSP-2 solo con toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const nombre of FORMAS) {
    test(`predicción, explicación y final a toques: ${nombre}`, async ({ page }) => {
      test.slow();
      const c = caso(nombre);
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      // Una persona lee entre toques: a menos de 500 ms y en el mismo punto sería un doble (E1).
      const tocar = async (l: Locator) => {
        await page.waitForTimeout(550);
        await l.tap();
      };
      for (let p = 1; p <= c.pausa; p += 1) await tocar(principal(page));
      await expect(paso(page)).toHaveValue(String(c.pausa));
      await tocar(opciones(page).locator('label').first());
      await expect(opciones(page).getByRole('radio').first()).toBeChecked();
      await tocar(principal(page));
      for (let p = c.pausa + 1; p <= c.pasos; p += 1) {
        await tocar(principal(page));
        await expect(paso(page)).toHaveValue(String(p));
      }
      await expect(region(page, 'Explicación')).toContainText(c.excepcion ? 'El programa se detuvo' : 'Programa terminado');
      const grupo = page.getByRole('group', { name: 'Partes de la línea' });
      if (varianteDe(c.capitulo, c.variante).expresion) {
        await tocar(grupo.getByRole('button').nth(1));
        await expect(grupo.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true');
      } else await expect(grupo).toHaveCount(0);
    });
  }
});
