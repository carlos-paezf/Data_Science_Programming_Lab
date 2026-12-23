// Bloque E: caso real de cruce, matriz de tamaños con fuente normal y ancha, y lo visible sin desplazarse.
import type { Page } from '@playwright/test';
import { abrir, boton, ejecutar, expect, lineaActiva, opciones, region, reposar, revelar, ruta, sinPausa, tamano, test } from './apoyo';
import { auditar } from './auditoria';
import { evaluacion, OPCIONES_REF1 } from './contrato';

const VENTANAS = [[1280, 720], [1363, 936], [1366, 768], [1920, 1080], [390, 844], [320, 640]] as const;
const TAMANOS = ['85', '100', '115', '140'];
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';

for (const variante of ['copia', 'alias'] as const) {
  for (const orden of ['texto antes', 'texto después', 'ventana antes', 'ventana después'] as const) {
    test(`1363×936 revelada ${variante}, ${orden}: «cambió» no cruza la comprobación`, async ({ page }) => {
      const final = { width: 1363, height: 936 };
      await page.setViewportSize(orden.startsWith('ventana') ? { width: 1280, height: 720 } : final);
      await abrir(page, evaluacion('referencias', variante === 'copia' ? '02' : '03'));
      await opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] }).check();
      if (orden !== 'texto después') await tamano(page, '140');
      if (orden === 'ventana antes') await page.setViewportSize(final);
      await revelar(page);
      for (let i = 0; i < 3 && (await lineaActiva(page))[0] !== 'L3'; i += 1) await boton(page, 'Comprobar paso a paso').click();
      if (orden === 'texto después') await tamano(page, '140');
      if (orden === 'ventana después') await page.setViewportSize(final);
      await reposar(page);
      await expect(region(page, 'Diagrama')).toContainText('cambió 1 → 0');
      expect(await auditar(page)).toEqual([]);
    });
  }
}

/** Recorre los estados críticos auditando cada uno. */
async function estados(page: Page, t: string, ancha: boolean) {
  const comprobar = async (nombre: string) => {
    await reposar(page);
    expect.soft(await auditar(page), nombre).toEqual([]);
  };
  const ir = async (url: string) => {
    await page.goto('about:blank');
    await abrir(page, url);
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    if (ancha) await page.addStyleTag({ content: ANCHA });
    await tamano(page, t);
  };
  const avanzar = async (n: number) => {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  };
  await ir(ruta('referencias', 'copia'));
  await comprobar('paso cero');
  await avanzar(2);
  await comprobar('pausa');
  await avanzar(1);
  await comprobar('escritura');
  await ir(ruta('indices', 'vacia', 'exploracion'));
  await avanzar(3);
  await comprobar('fallo');
  await ir(ruta('tipos', 'invalido'));
  await avanzar(2);
  await comprobar('conversión fallida');
  await ir(evaluacion('referencias', '02'));
  await comprobar('bloqueada');
  await revelar(page);
  await comprobar('revelada');
  // Lo que puede pasar por detrás de la parte fija tiene que quedar libre al recibir el foco.
  const tapados = await page.locator('footer button:visible, footer input:visible').evaluateAll((els) =>
    (els as HTMLElement[]).filter((e) => {
      (document.activeElement as HTMLElement | null)?.blur();
      e.focus();
      const r = e.getBoundingClientRect();
      const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !(encima && (e === encima || e.contains(encima) || e.closest('label')?.contains(encima)));
    }).map((e) => e.textContent!.trim() || e.getAttribute('aria-label')),
  );
  expect.soft(tapados, 'controles tapados al enfocarlos').toEqual([]);
}

for (const ancha of [false, true]) {
  test.describe(ancha ? 'fuente ancha' : 'fuente normal', () => {
    // La fuente ancha se inyecta desde la prueba; la CSP del producto se comprueba en el resto.
    test.use({ bypassCSP: ancha });
    for (const [ancho, alto] of VENTANAS) {
      for (const t of TAMANOS) {
        test(`${ancho}×${alto} al ${t} %: sin solapes, recortes ni desplazamiento horizontal`, async ({ page }) => {
          await page.setViewportSize({ width: ancho, height: alto });
          await estados(page, t, ancha);
        });
      }
    }
  });
}

/** Dentro de la ventana y sin nada encima. */
async function aLaVista(selector: ReturnType<Page['locator']>, nombre: string) {
  await expect(selector.first(), nombre).toBeVisible();
  const ok = await selector.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { dentro: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, libre: Boolean(encima && (e === encima || e.contains(encima) || encima.contains(e))) };
  });
  expect.soft(ok, nombre).toEqual({ dentro: true, libre: true });
}

for (const [capitulo, variante, pausa, consigna, pregunta, clave] of [
  ['tipos', 'texto', 1, /asterisco cuando unidades/, /aplicar \* 3/, '[data-nombre="resultado"]'],
  ['tipos', 'invalido', 1, /aplicar int\(\) a "7x"/, /aplicar int\(\) antes/, '[data-nombre="unidades"]'],
  ['indices', 'ultimo', 2, /consultar paradas\[-1\]/, /qué celda leerá/, '[data-celda="2"]'],
  ['indices', 'fuera', 2, /consultar paradas\[3\]/, /qué celda leerá/, '[data-celda="fantasma"]'],
  ['referencias', 'alias', 2, /prueba recibe cupos\./, /cambiará cupos/, '[data-celda="1"]'],
  ['referencias', 'copia', 2, /cupos\.copy\(\)/, /cambiará cupos/, '[data-lista="B"] [data-celda="1"]'],
] as const) {
  test(`390×844 al 100 %: consigna, línea, dato y acción juntos (${capitulo}/${variante})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta(capitulo, variante));
    const diagrama = region(page, 'Diagrama');
    await aLaVista(page.getByText(consigna), 'consigna al abrir');
    await aLaVista(page.locator('[data-linea="L1"]'), 'línea 1');
    await aLaVista(page.getByText('Datos de entrada'), 'datos de entrada');
    await aLaVista(ejecutar(page), 'acción');
    // Con teclado: ningún clic de Playwright desplaza la página por nosotros.
    for (let i = 0; i < pausa; i += 1) await page.keyboard.press('ArrowRight');
    await reposar(page);
    await aLaVista(page.getByText(pregunta), 'pregunta en p*');
    await aLaVista(page.locator(`[data-linea="L${pausa}"]`), 'línea en p*');
    await aLaVista(diagrama.locator('[data-nombre]'), 'dato en p*');
    await aLaVista(ejecutar(page), 'acción en p*');
    await page.keyboard.press('ArrowRight');
    await reposar(page);
    await aLaVista(page.locator(`[data-linea="L${pausa + 1}"]`), 'línea clave');
    await aLaVista(diagrama.locator(clave), 'dato tras la línea clave');
    await aLaVista(ejecutar(page), 'acción tras la línea clave');
  });
}

test.describe('fuente ancha: alto de la revelada en L3 y comparación en móvil', () => {
  test.use({ bypassCSP: true });
  const ensanchar = (page: Page) => page.addStyleTag({ content: ANCHA });

  for (const [variante, v] of [['alias-fuera', '01'], ['copia', '02'], ['alias', '03'], ['copia-fuera', '04']] as const) {
    test(`1280×720 revelada en L3 sin desplazamiento vertical (${variante})`, async ({ page }) => {
      await abrir(page, evaluacion('referencias', v));
      await ensanchar(page);
      await revelar(page);
      await boton(page, 'Comprobar paso a paso').click();
      await reposar(page);
      expect(await lineaActiva(page)).toEqual(['L3']);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'píxeles de más').toBeLessThanOrEqual(0);
      expect(await auditar(page)).toEqual([]);
    });
  }

  for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
    for (const t of TAMANOS) {
      test(`comparación ${ancho}×${alto} al ${t} %`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, ruta('referencias', 'alias'));
        await ensanchar(page);
        await tamano(page, t);
        await sinPausa(page);
        await page.locator('input[type="range"]').fill('3');
        await boton(page, 'Comparar con copy()').click();
        for (const nombre of ['L3', 'L2']) {
          await reposar(page);
          expect.soft(await auditar(page), nombre).toEqual([]);
          if (nombre === 'L3') await boton(page, 'Volver a L2').click();
        }
      });
    }
  }
});

test('1280×720 al 100 %: la escena cabe sin desplazarse en pausa y en el último paso', async ({ page }) => {
  for (const [c, v] of [['tipos', 'entero'], ['indices', 'ultimo'], ['referencias', 'copia']] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta(c, v));
    await sinPausa(page);
    for (let i = 0; i < 5; i += 1) {
      expect.soft(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), `${c} línea ${i}`).toBeLessThanOrEqual(0);
      await page.keyboard.press('ArrowRight');
    }
  }
});
