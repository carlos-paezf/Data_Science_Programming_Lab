// DSP-2.2: identidad visual. Tarjetas y temas del índice, marca de la línea activa y barra que no tapa nada.
// Todo recorre el catálogo publicado y el banco; ninguna prueba depende de un caso.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { capitulos as delBanco } from './banco/capitulos';
import { abrir, boton, casos, expect, panel, paso, principal, reposar, revelar, ruta, test, todos } from './apoyo';
import { auditar } from './auditoria';

const VENTANAS = [[1280, 720], [390, 844]] as const;
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const CATALOGOS = [['publicado', './', capitulos], ['banco', './banco/', delBanco]] as const;
const desborde = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Un caso por capítulo: el primero de su lista. */
const unoPorCapitulo = todos.filter((c, i) => todos.findIndex((x) => x.capitulo === c.capitulo) === i);

for (const [nombre, url, lista] of CATALOGOS) {
  test(`índice ${nombre}: toda la tarjeta es un enlace a su caso, sin otro control dentro`, { tag: '@critico' }, async ({ page }) => {
    test.setTimeout(20_000 + lista.length * 3_000);
    await page.goto(url);
    const tarjetas = page.locator('.tarjetas > li');
    await expect(tarjetas).toHaveCount(lista.length);
    for (const c of lista) {
      const enlace = page.getByRole('link', { name: c.titulo, exact: true });
      await expect(enlace, c.id).toHaveAccessibleDescription(c.invitacion);
      await expect(enlace.locator('a, button, input, select, summary, [tabindex]'), c.id).toHaveCount(0);
      for (const concepto of c.conceptos) await expect(enlace.getByText(concepto, { exact: true }), c.id).toBeVisible();
      const [caja, marco] = [(await enlace.boundingBox())!, (await tarjetas.filter({ has: enlace }).boundingBox())!];
      expect([caja.width, caja.height].map(Math.round), `${c.id}: el enlace ocupa la tarjeta`).toEqual([marco.width, marco.height].map(Math.round));
      // Lejos del título: la esquina inferior derecha.
      await enlace.click({ position: { x: caja.width - 12, y: caja.height - 12 } });
      await expect(page).toHaveURL(new RegExp(`#/caso/${c.id}\\?modo=presentacion&v=\\d\\d$`));
      await expect(page.getByRole('heading', { level: 1, name: c.titulo, exact: true })).toBeVisible();
      await page.goBack();
    }
  });

  test(`índice ${nombre}: cada tema dice cuántas tarjetas tiene`, { tag: '@critico' }, async ({ page }) => {
    await page.goto(url);
    const temas = [...new Set(lista.map((c) => c.tema))];
    await expect(page.locator('.encabezado-tema')).toHaveCount(temas.length);
    for (const tema of temas) {
      const suyas = lista.filter((c) => c.tema === tema).length;
      const seccion = page.getByRole('region', { name: tema, exact: true });
      await expect(seccion.locator('.tarjetas > li')).toHaveCount(suyas);
      await expect(seccion.locator('.encabezado-tema .etiqueta')).toHaveText(suyas === 1 ? '1 caso' : `${suyas} casos`);
    }
  });

  for (const [ancho, alto] of [...VENTANAS, [320, 640]] as const) {
    test.describe(`índice ${nombre} ${ancho}×${alto}`, () => {
      test.use({ bypassCSP: true });
      test('legible, con contraste y sin desborde, también con fuente ancha y «Acerca» abierto', async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await page.goto(url);
        await expect(page.locator('.tarjetas > li').first()).toBeVisible();
        expect.soft(await auditar(page)).toEqual([]);
        await page.getByText('Acerca del simulador').click();
        await page.addStyleTag({ content: ANCHA });
        expect.soft(await auditar(page), 'fuente ancha').toEqual([]);
        expect(await desborde(page)).toBeLessThanOrEqual(0);
      });
    });
  }
}

test('índice compacto: cabecera baja en escritorio y primera tarjeta arriba en teléfono', { tag: '@critico' }, async ({ page }) => {
  await page.goto('./');
  const cabecera = page.locator('.cabecera-indice');
  expect((await cabecera.boundingBox())!.height).toBeLessThanOrEqual(90);
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.locator('.tarjeta').first().boundingBox())!.y).toBeLessThan(200);
  // «Acerca» comparte fila con el título y no se mueve al abrirse.
  const boton = page.locator('.acerca summary');
  const antes = (await boton.boundingBox())!;
  const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  expect(titulo.y).toBeLessThan(antes.y + antes.height);
  await boton.click();
  expect(await boton.boundingBox()).toEqual(antes);
});

// Con la fuente ancha se cubre Linux: allí «Probar con tres paradas y el índice 0» partía en tres renglones y la barra crecía.
for (const ancha of [false, true]) {
  test.describe(ancha ? 'barra con fuente ancha' : 'barra con fuente del sistema', () => {
    test.use({ bypassCSP: ancha });
    for (const c of todos) {
      test(`contador en un renglón y controles en una fila a 1280×720: ${c.nombre}`, { tag: casos.includes(c) ? '@critico' : [] }, async ({ page }) => {
        await abrir(page, ruta(c.capitulo, c.variante));
        if (ancha) {
          await page.addStyleTag({ content: ANCHA });
          // DejaVu pide 2 px más que Verdana, la que hay en Windows: se le quitan aquí al botón, con otros 2 de margen.
          await page.addStyleTag({ content: '.barra .principal { width: calc(15em - 4px) !important }' });
        }
        for (let p = 0; p <= c.pasos; p += 1) {
          await paso(page).fill(String(p));
          const medida = await page.locator('.sitio-contador > .contador:not(.medida)').evaluate((e) => {
            const r = document.createRange();
            r.selectNodeContents(e);
            const cajas = [...r.getClientRects()].filter((x) => x.width > 0);
            const sitio = e.parentElement!.getBoundingClientRect();
            return { renglones: new Set(cajas.map((x) => Math.round(x.top))).size, sobra: Math.max(...cajas.map((x) => x.right)) - sitio.right, letra: parseFloat(getComputedStyle(e).fontSize) };
          });
          expect(medida.renglones, `paso ${p}`).toBe(1);
          expect(medida.sobra, `paso ${p}: cabe en su sitio`).toBeLessThanOrEqual(0.5);
          expect(medida.letra).toBeGreaterThanOrEqual(12);
          const [barra, recorrido] = [(await page.locator('.barra').boundingBox())!, (await page.locator('.recorrido').boundingBox())!];
          expect(Math.abs(barra.y - recorrido.y), `paso ${p}: los tres grupos, en una fila`).toBeLessThanOrEqual(1);
          expect(barra.height, `paso ${p}: la barra no pasa del alto de toque`).toBeCloseTo(44, 1);
        }
      });
    }
  });
}

for (const [ancho, alto] of VENTANAS) {
  for (const c of todos) {
    test(`línea activa ${ancho}×${alto}: icono, rótulo y borde, y solo en ella (${c.nombre})`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante));
      const activas = page.locator('.rejilla [data-linea][aria-current="step"]');
      await expect(activas, 'antes de empezar no hay ninguna').toHaveCount(0);
      await expect(page.locator('.rejilla .etiqueta.activa')).toHaveCount(0);
      const borde = (selector: string) => page.locator(selector).evaluate((e) => [getComputedStyle(e).borderTopStyle, getComputedStyle(e).borderTopColor]);
      const proxima = await borde('.rejilla [data-linea="L1"]');
      expect(proxima[0], 'la próxima, con trazo discontinuo').toBe('dashed');
      for (let p = 1; p <= c.pasos; p += 1) {
        await paso(page).fill(String(p));
        await expect(activas).toHaveCount(1);
        await expect(activas).toHaveAttribute('data-linea', `L${c.visitas[p - 1]!.linea}`);
        await expect(activas.locator('.marca .icono')).toBeVisible();
        await expect(activas.locator('.etiqueta.activa')).toHaveText('activa');
        await expect(activas.locator('.etiqueta.activa')).toBeVisible();
        await expect(page.locator('.rejilla .etiqueta.activa')).toHaveCount(1);
        const activa = await borde('.rejilla [data-linea][aria-current="step"]');
        expect(activa[0], `paso ${p}`).toBe('solid');
        expect(activa[1], `paso ${p}`).not.toBe(proxima[1]);
      }
    });
  }
}

for (const [ancho, alto] of VENTANAS) {
  for (const modoCaso of ['exploracion', 'evaluacion'] as const) {
    for (const c of unoPorCapitulo) {
      test(`contraste de la práctica y los diálogos ${ancho}×${alto} (${c.capitulo}, ${modoCaso})`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, ruta(c.capitulo, c.variante, modoCaso));
        if (modoCaso === 'exploracion') for (let p = 0; p < c.pausa; p += 1) await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(c.pausa));
        await reposar(page);
        expect.soft(await auditar(page), 'pregunta').toEqual([]);
        for (const nombre of ['Opciones', 'Ayuda']) {
          await boton(page, nombre).click();
          await expect(panel(page)).toHaveCount(1);
          await reposar(page);
          // Lo de fuera del diálogo queda bajo su telón: se audita con él cerrado.
          const problemas = (await auditar(page)).filter((x) => x.startsWith('contraste'));
          expect.soft(problemas, nombre).toEqual([]);
          await page.keyboard.press('Escape');
          await expect(panel(page)).toHaveCount(0);
        }
        await revelar(page);
        await reposar(page);
        expect.soft(await auditar(page), 'respuesta').toEqual([]);
        await paso(page).fill(String(c.pasos));
        await expect(page.locator('.panel-fase')).toHaveAttribute('data-fase', 'cierre');
        await reposar(page);
        expect.soft(await auditar(page), 'cierre').toEqual([]);
      });
    }
  }
}

/** Lo que tapa el pie fijo del elemento con foco, en píxeles. */
const tapadoDelFoco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement!;
    const pie = document.querySelector('.pie-controles')!;
    const fijo = getComputedStyle(pie).display === 'contents' ? document.querySelector('.barra')! : pie;
    if (fijo.contains(e) || !e.closest('.caso')) return 0;
    return Math.round(Math.max(0, e.getBoundingClientRect().bottom - fijo.getBoundingClientRect().top));
  });

for (const [ancho, alto] of VENTANAS) {
  for (const modoCaso of ['presentacion', 'exploracion'] as const) {
    for (const c of unoPorCapitulo) {
      test(`la barra no tapa foco ni contenido ${ancho}×${alto} (${c.capitulo}, ${modoCaso})`, { tag: casos.includes(c) ? '@critico' : [] }, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, ruta(c.capitulo, c.variante, modoCaso));
        const hasta = modoCaso === 'presentacion' ? c.pasos : c.pausa;
        for (let p = 1; p <= hasta; p += 1) {
          await principal(page).click();
          await expect(paso(page)).toHaveValue(String(p));
          expect(await desborde(page), `paso ${p}: desborde horizontal`).toBeLessThanOrEqual(0);
        }
        await page.locator('summary').filter({ hasText: /^Ver detalles/ }).click();
        await reposar(page);
        // Todos los controles, con el teclado y de arriba abajo.
        await page.evaluate(() => {
          window.scrollTo(0, 0);
          (document.activeElement as HTMLElement | null)?.blur();
        });
        await page.locator('.cabecera a').first().focus();
        let vistos = 0;
        for (let i = 0; i < 60; i += 1) {
          await page.keyboard.press('Tab');
          if (await page.evaluate(() => !document.activeElement?.closest('.caso > main'))) {
            if (vistos) break;
            continue;
          }
          vistos += 1;
          expect.soft(await tapadoDelFoco(page), await page.evaluate(() => document.activeElement!.textContent!.slice(0, 40))).toBe(0);
        }
        expect(vistos, 'el recorrido pasó por el contenido').toBeGreaterThan(1);
        // Al final de la página, lo último queda entero sobre la barra: su alto está reservado.
        const sobra = await page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight);
          const pie = document.querySelector('.pie-controles')!;
          const fijo = getComputedStyle(pie).display === 'contents' ? document.querySelector('.barra')! : pie;
          return document.querySelector('.rejilla')!.getBoundingClientRect().bottom - fijo.getBoundingClientRect().top;
        });
        expect(sobra).toBeLessThanOrEqual(1);
      });
    }
  }
}
