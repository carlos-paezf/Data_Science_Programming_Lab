// Bloque E: caso real de cruce, matriz de tamaños con fuente normal y ancha, y lo visible sin desplazarse.
import type { Page } from '@playwright/test';
import { abrir, abrirDetalles, abrirOpciones, boton, cerrar, ejecutar, expect, lineaActiva, opciones, panel, paso, region, reposar, revelar, ruta, tamano, test } from './apoyo';
import { auditar } from './auditoria';
import { evaluacion, OPCIONES_REF1 } from './contrato';

const VENTANAS = [[1280, 720], [1363, 936], [1366, 768], [1920, 1080], [844, 390], [390, 844], [320, 640]] as const;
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
      for (let i = 0; i < 3 && (await lineaActiva(page))[0] !== 'L3'; i += 1) await ejecutar(page).click();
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
  await comprobar('explicación del paso 2');
  await avanzar(1);
  await comprobar('escritura');
  await ir(ruta('referencias', 'copia', 'exploracion'));
  await avanzar(2);
  await comprobar('pausa');
  await revelar(page);
  await avanzar(1);
  await comprobar('escritura tras la pregunta');
  // Donde la segunda opción no se ve entera sobre la barra, la principal lleva a las opciones.
  const exigirIr = async (momento: string) => {
    await reposar(page);
    const seVe = await page.locator('.panel-fase .opcion').nth(1).evaluate(
      (e) => e.getBoundingClientRect().bottom <= document.querySelector('.caso .barra')!.getBoundingClientRect().top + 1,
    );
    if (!seVe) await expect.soft(page.locator('.barra .principal'), `${momento}: la segunda opción no se ve`).toHaveText('Ir a las opciones');
  };
  await ir(ruta('indices', 'vacia', 'exploracion'));
  await avanzar(2);
  await comprobar('pregunta');
  await exigirIr('pregunta');
  await revelar(page);
  await avanzar(1);
  await expect(paso(page), 'se llega al fallo').toHaveValue('3');
  await expect(region(page, 'Explicación')).toContainText('El programa se detuvo');
  await comprobar('fallo');
  await ir(ruta('tipos', 'invalido'));
  await avanzar(2);
  await comprobar('conversión fallida');
  await ir(evaluacion('referencias', '02'));
  await avanzar(2);
  await comprobar('pendiente');
  await exigirIr('pendiente');
  await revelar(page);
  await comprobar('respuesta');
  await avanzar(2);
  await expect(paso(page)).toHaveValue('4');
  await comprobar('cierre');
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

test.describe('fuente ancha: alto de la revelada en L3 y comparación en móvil', () => {
  test.use({ bypassCSP: true });
  const ensanchar = (page: Page) => page.addStyleTag({ content: ANCHA });

  for (const [variante, v] of [['alias-fuera', '01'], ['copia', '02'], ['alias', '03'], ['copia-fuera', '04']] as const) {
    test(`1280×720 respuesta en L3 sin solapes (${variante})`, async ({ page }) => {
      await abrir(page, evaluacion('referencias', v));
      await ensanchar(page);
      await revelar(page);
      await ejecutar(page).click();
      await reposar(page);
      expect(await lineaActiva(page)).toEqual(['L3']);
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
        await page.locator('input[type="range"]').fill('3');
        await boton(page, 'Comparar con copy()').click();
        for (const nombre of ['L3', 'L2']) {
          await reposar(page);
          expect.soft(await auditar(page), nombre).toEqual([]);
          if (nombre === 'L3') await boton(page, 'Volver a la línea 2').click();
        }
      });
    }
  }
});

// Objetivos táctiles: botones, selectores, summary y opciones miden al menos 44×44 px.
async function pequenos(page: Page) {
  await reposar(page);
  return page.evaluate(() => {
    const raiz = document.querySelector('dialog:modal') ?? document.body;
    return [...raiz.querySelectorAll<HTMLElement>('button, select, summary, label:has(input)')].flatMap((e) => {
      const r = e.getBoundingClientRect();
      if (!e.checkVisibility({ visibilityProperty: true }) || e.closest('.sr-only') || r.width <= 1) return [];
      if (r.width >= 43.9 && r.height >= 43.9) return [];
      const nombre = (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      return [`${e.tagName.toLowerCase()} «${nombre}» ${Math.round(r.width)}×${Math.round(r.height)}`];
    });
  });
}

for (const [ancho, alto] of [[390, 844], [320, 640], [844, 390]] as const) {
  test.describe(`táctil ${ancho}×${alto}`, () => {
    test.use({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true });
    test('botones, selectores, summary y opciones miden al menos 44 px', async ({ page }) => {
      const medir = async (momento: string) => expect.soft(await pequenos(page), momento).toEqual([]);
      const flechas = async (n: number) => {
        for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
      };
      await abrir(page, ruta('referencias', 'alias', 'exploracion'));
      await medir('inicio');
      const terminos = boton(page, '¿Qué significa?');
      if (await terminos.isVisible()) await terminos.click();
      await medir('términos desplegados');
      await flechas(2);
      await medir('pregunta');
      await boton(page, 'Pedir una pista').click();
      await medir('pista');
      await revelar(page);
      await page.locator('.panel-fase summary').click();
      await medir('respuesta');
      await flechas(2);
      await page.locator('.reto summary').click();
      await abrirDetalles(page);
      await medir('cierre, reto y detalles');
      for (const nombre of ['Opciones', 'Ayuda']) {
        if (nombre === 'Opciones') await abrirOpciones(page);
        else await boton(page, nombre).click();
        await expect(panel(page)).toHaveCount(1);
        await medir(nombre);
        await cerrar(page);
      }
    });
  });
}
