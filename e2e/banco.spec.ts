// Banco (diseño §6): el mismo producto con título largo, definición extensa, valores de anchura dispar y
// explicaciones añadidas. Sin solapes, recortes ni desbordes al recorrer el caso entero.
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { boton, comprobarRespuesta, ejecutar, expect, opciones, paso, principal, region, reposar, tamano, test } from './apoyo';
import { capitulos } from '../src/content';
import { ejemplo } from './banco/ejemplo';
import { auditar } from './auditoria';

const URL_BANCO = './banco/#/caso/indices?modo=exploracion&v=01';

async function revisar(page: Page, momento: string) {
  await reposar(page);
  expect.soft(await auditar(page), momento).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${momento}: desborde horizontal`).toBeLessThanOrEqual(0);
}

for (const ancho of [320, 390, 768, 1280]) {
  for (const t of ['100', '140']) {
    test(`banco ${ancho}px al ${t} %: recorrido completo sin solapes ni desbordes`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: ancho, height: ancho < 700 ? 844 : 800 });
      await page.goto(URL_BANCO);
      await expect(paso(page)).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('extraordinariamente extensos');
      await tamano(page, t);
      await revisar(page, 'inicio');
      // D1: en una columna (menos de 56em) los términos están plegados.
      if (await boton(page, '¿Qué significa?').count()) await boton(page, '¿Qué significa?').click();
      else expect(ancho, 'solo en dos columnas no hay plegado').toBeGreaterThan(900);
      await boton(page, '¿Qué significa «lista»?').click();
      await revisar(page, 'definición extensa abierta');
      await boton(page, '¿Qué significa «lista»?').click();
      await ejecutar(page).click();
      await ejecutar(page).click();
      await revisar(page, 'pregunta');
      await boton(page, 'Pedir una pista').click();
      await opciones(page).getByRole('radio').first().check();
      await principal(page).click();
      await expect(boton(page, 'Volver a intentar')).toBeVisible();
      await page.locator('main details').filter({ hasText: 'Ver más' }).locator('summary').first().click();
      await revisar(page, 'respuesta con explicación adicional');
      await ejecutar(page).click();
      await revisar(page, 'lectura de un valor largo');
      await ejecutar(page).click();
      await expect(page.locator('[aria-label="Salida"] pre')).not.toBeEmpty();
      await revisar(page, 'cierre');
    });
  }
}

test('dist/ no contiene nada del banco', { tag: '@critico' }, async ({ page }) => {
  await page.goto('./#/caso/indices?modo=exploracion&v=01');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Índices de una lista');
  const textos = await page.evaluate(async () => {
    const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.endsWith('.js'));
    return (await Promise.all(urls.map((u) => fetch(u).then((r) => r.text())))).join('\n');
  });
  expect(textos).not.toContain('extraordinariamente extensos');
});

// El ejemplo mínimo de docs/guia-caso.md, recorrido entero como quien llega solo. Resultados comprobados con CPython 3.13.3:
// turno 1 → panes = 60 (int); turno 2 → ValueError; retos → 1000 y 2.
const opcion = (page: Page, v: (typeof ejemplo.variantes)[number], correcta: boolean) =>
  opciones(page).getByRole('radio', { name: v.prediccion.opciones.find((o) => o.correcta === correcta)!.texto, exact: true });

for (const [ancho, alto] of [[390, 844], [1280, 720]] as const) {
  for (const t of ['100', '140']) {
    test(`banco, caso nuevo ${ancho}×${alto} al ${t} %: del índice a la última variante y de vuelta`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto('./banco/#/');
      await expect(page.getByRole('link', { name: ejemplo.titulo })).toBeVisible();
      await expect(page.getByText(ejemplo.invitacion)).toBeVisible();
      await revisar(page, 'índice del banco');
      await page.getByRole('link', { name: ejemplo.titulo }).click();
      await expect(paso(page)).toBeVisible();
      await expect(page).toHaveURL(/#\/caso\/panaderia\?modo=exploracion&v=01$/);
      await tamano(page, t);
      for (const [n, v] of ejemplo.variantes.entries()) {
        await expect(page.locator('[data-linea]')).toHaveCount(4);
        await expect(paso(page)).toHaveValue('0');
        await revisar(page, `${v.id}: inicio`);
        for (let p = 1; p <= 3; p += 1) {
          await ejecutar(page).click();
          await expect(paso(page)).toHaveValue(String(p));
          await revisar(page, `${v.id}: paso ${p}`);
        }
        await expect(page.locator('[data-nombre="pedido"]')).toContainText(n ? "'dos'" : "'5'");
        await opcion(page, v, false).first().check();
        await comprobarRespuesta(page).click();
        await expect(region(page, 'Predicción')).toContainText('No es correcta.');
        await expect(region(page, 'Predicción')).toContainText(v.prediccion.justificacion);
        await revisar(page, `${v.id}: predicción errónea y explicación`);
        await boton(page, 'Volver a intentar').click();
        await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
        await opcion(page, v, true).check();
        await comprobarRespuesta(page).click();
        await expect(region(page, 'Predicción')).toContainText('Correcta.');
        await revisar(page, `${v.id}: acierto`);
        await ejecutar(page).click();
        await expect(paso(page)).toHaveValue('4');
        if (n) await expect(page.getByText("ValueError: invalid literal for int() with base 10: 'dos'").first()).toBeVisible();
        else await expect(page.locator('[data-nombre="panes"]')).toContainText('60');
        await expect(region(page, 'Explicación')).toContainText(v.cierre.idea);
        await revisar(page, `${v.id}: idea clave`);
        const reto = page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
        await reto.locator('summary').click();
        const bien = v.transferencia.opciones.find((o) => o.correcta)!;
        await reto.getByRole('radio', { name: bien.texto, exact: true }).check();
        await reto.getByRole('button', { name: 'Comprobar el reto' }).click();
        await expect(reto).toContainText(bien.explicacion);
        await revisar(page, `${v.id}: reto`);
        if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
        if (v.cierre.siguiente) {
          await expect(principal(page)).toHaveText(v.cierre.siguiente.texto);
          // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
          await page.waitForTimeout(750);
          await principal(page).click();
          await expect(page).toHaveURL(/#\/caso\/panaderia\?modo=exploracion&v=02$/);
        }
      }
      await expect(principal(page)).toHaveText('Elegir otro caso');
      await page.waitForTimeout(750);
      await principal(page).click();
      await expect(page.getByRole('link', { name: ejemplo.titulo })).toBeVisible();
      await revisar(page, 'salida al índice');
    });
  }
}

// Un caso es solo datos: ni su id ni los publicados aparecen en condiciones o selectores fuera del contenido.
const PUBLICADOS = capitulos.map((c) => c.id);
const IDS = [...new Set([...PUBLICADOS, ejemplo.id])];
const archivos = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(dir, e.name)) : [join(dir, e.name)]));

test('src/ no tiene selectores ni condiciones por caso, y dist/ no contiene el caso del banco', { tag: '@critico' }, () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  // Los datos de los casos: el catálogo y, si está aparte, el archivo `src/content/<id>.ts` de cada uno publicado.
  // `tipos.ts` son las interfaces del contenido, no el capítulo del mismo nombre: también se revisa.
  const datos = ['capitulos', ...PUBLICADOS.filter((id) => id !== 'tipos')].map((n) => `content${sep}${n}.ts`);
  const revisados = archivos(src).filter((f) => /\.(tsx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f) && !datos.some((d) => f.endsWith(d)));
  expect(revisados.length).toBeGreaterThan(20);
  const id = IDS.join('|');
  // En CSS, clase, id o valor de atributo; en TS, el id como cadena exacta (comparación, `case` o clave).
  const css = new RegExp(`[.#](${id})(?![\\w-])|\\[[^\\]]*=\\s*["']?(${id})["']?\\s*\\]`);
  const ts = new RegExp(`(["'\`])(${id})\\1|[{,]\\s*(${id})\\s*:`);
  const hallados = revisados.flatMap((f) =>
    readFileSync(f, 'utf8').split('\n').flatMap((l, i) => ((f.endsWith('.css') ? css : ts).test(l) ? [`${f}:${i + 1}: ${l.trim()}`] : [])),
  );
  expect(hallados).toEqual([]);

  const dist = process.env.E2E_DIST ?? fileURLToPath(new URL('../dist/', import.meta.url));
  const compilados = archivos(dist);
  expect(compilados.some((f) => f.endsWith('.js'))).toBe(true);
  // Si el ejemplo se publica siguiendo la guía, su sitio es dist/.
  if (PUBLICADOS.includes(ejemplo.id)) return;
  for (const f of compilados) expect(readFileSync(f, 'utf8'), f).not.toMatch(/panaderia|Pedidos de una panadería/);
});
