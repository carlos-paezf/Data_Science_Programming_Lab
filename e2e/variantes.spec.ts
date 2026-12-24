// Las 11 variantes de punta a punta. Los valores esperados salen de la referencia CPython.
import type { Page } from '@playwright/test';
import { abrirDetalles, BASES, boton, casos, expect, paso, pasosReferencia, principal, ruta, test, type PasoReferencia, ejecutar } from './apoyo';

const repr = (v: unknown): string =>
  typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(repr).join(', ')}]` : String(v);

/** `pendiente`: con la predicción sin resolver no hay contadores (sus valores en esos pasos, en revision11c.spec.ts). */
function esperado(r: PasoReferencia | undefined, indexado: boolean, pendiente: boolean) {
  const nombres = r?.nombres ?? [];
  return {
    linea: r ? [`L${r.linea}`] : [],
    escalares: nombres.filter((n) => n.tipo !== 'list').map((n) => [n.nombre, repr(n.valor), n.tipo]),
    referencias: nombres.filter((n) => n.tipo === 'list').map((n) => n.nombre),
    listas: Object.entries(r?.listas ?? {}).map(([id, l]) => [
      id,
      l.elementos.map((e, i) => [String(i), repr(e.valor), indexado ? String(i - l.elementos.length) : '']),
    ]),
    flechas: nombres.filter((n) => n.tipo === 'list').map((n) => [n.nombre, n.lista]),
    salida: r?.salida.join('\n') ?? '',
    excepcion: r?.excepcion ? `${r.excepcion.clase}: ${r.excepcion.mensaje}` : '',
    metricas: pendiente ? [] : [nombres.length, Object.keys(r?.listas ?? {}).length, r?.salida.length ?? 0],
  };
}

/** Lee lo dibujado. Cada flecha se resuelve por geometría: en qué contenedor termina su trazo. */
const leer = (page: Page) =>
  page.evaluate(() => {
    const todos = (s: string, en: ParentNode = document) => [...en.querySelectorAll<HTMLElement>(s)];
    const texto = (e: Element | null) => e?.textContent ?? '';
    const flechas = [...document.querySelectorAll<SVGPathElement>('path[data-flecha]')].map((p) => {
      const fin = p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM()!);
      const destino = todos('[data-caja]').find((c) => {
        const r = c.getBoundingClientRect();
        return fin.x >= r.left - 6 && fin.x <= r.right + 6 && fin.y >= r.top - 6 && fin.y <= r.bottom + 6;
      });
      return [p.dataset.flecha, destino?.dataset.caja ?? 'sin destino'];
    });
    return {
      linea: todos('[data-linea][aria-current="step"]').map((e) => e.dataset.linea),
      escalares: todos('[data-nombre]')
        .filter((e) => e.querySelector('.escalar'))
        .map((e) => [e.dataset.nombre, texto(e.querySelector('.escalar code')), texto(e.querySelector('.escalar .tipo'))]),
      referencias: todos('[data-nombre]').filter((e) => !e.querySelector('.escalar')).map((e) => e.dataset.nombre),
      listas: todos('[data-lista]').map((l) => [
        l.dataset.lista,
        todos('[data-celda]:not([data-celda="fantasma"])', l).map((c) => [
          c.dataset.celda,
          texto(c.querySelector('.valor')),
          // El rótulo negativo puede conservar su sitio oculto: solo cuenta si se ve.
          [...c.querySelectorAll(':scope > span:not(.valor):not(.rotulo)')].slice(1)
            .filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            .map((e) => e.textContent).join(''),
        ]),
      ]),
      flechas,
      salida: texto(document.querySelector('[aria-label="Salida"] pre')),
      excepcion: texto(document.querySelector('.excepcion code')),
      metricas: todos('[data-metrica] dd').map((d) => Number(d.textContent)),
    };
  });

for (const base of BASES) {
  test.describe(base ? 'subruta /cursos/dsp/' : 'raíz /', () => {
    for (const caso of casos) {
      test(`${caso.nombre}: cada paso, retroceso y salto`, async ({ page }) => {
        const referencia = pasosReferencia(caso.capitulo, caso.variante);
        // Presentación no tiene compuerta. En la subruta se contrasta además el inspector, abriendo los detalles.
        await page.goto(ruta(caso.capitulo, caso.variante, 'presentacion', base));
        await expect(paso(page)).toHaveAttribute('max', String(caso.codigo.length));
        await expect(page.locator('[data-linea] code')).toHaveText(caso.codigo);

        const comprobar = async (p: number) => {
          await expect(paso(page)).toHaveValue(String(p));
          await expect.poll(() => leer(page), { message: `paso ${p}` }).toEqual(esperado(referencia[p - 1], caso.capitulo !== 'tipos' && p >= 3, p <= caso.pausa));
          const r = referencia[p - 1];
          if (base && r) {
            await abrirDetalles(page);
            const inspector = page.getByRole('region', { name: 'Inspector', exact: true });
            const filas = await inspector.locator('tbody tr').evaluateAll((fs) => fs.map((f) => [...f.children].map((c) => c.textContent)));
            expect(filas, `inspector en el paso ${p}`).toEqual([
              ...r.nombres.map((n) => (n.tipo === 'list' ? [n.nombre, 'list', `lista ${n.lista}`] : [n.nombre, n.tipo, repr(n.valor)])),
              ...Object.entries(r.listas).map(([id, l]) => [`lista ${id}`, 'list', repr(l.elementos.map((e) => e.valor))]),
            ]);
          }
        };

        await comprobar(0);
        for (let p = 1; p <= caso.pasos; p += 1) {
          await ejecutar(page).click();
          await comprobar(p);
        }
        await expect(ejecutar(page)).toHaveCount(0);
        await expect(principal(page)).toBeEnabled();
        await expect(page.getByRole('region', { name: 'Explicación', exact: true })).toContainText(caso.excepcion ? 'El programa se detuvo' : 'Programa terminado');
        await expect(boton(page, 'Repetir')).toBeEnabled();
        if (caso.excepcion) await expect(page.getByText('Excepción del programa de ejemplo')).toBeVisible();
        for (let p = caso.pasos - 1; p >= 0; p -= 1) {
          await boton(page, 'Retroceder').click();
          await comprobar(p);
        }
        await paso(page).fill(String(caso.codigo.length));
        await comprobar(caso.pasos);
        await boton(page, 'Reiniciar').click();
        await comprobar(0);
      });
    }
  });
}

test('índices: comprobación de límite, n + i y celda que no existe', async ({ page }) => {
  const limite = page.locator('.limite');
  const rango = page.locator('summary').filter({ hasText: 'Ver la comprobación del rango' });
  for (const [variante, textos, fantasma] of [
    ['ultimo', ['-3 <= -1 < 3', 'se cumple', '3 + (-1) = 2'], 0],
    ['primero', ['-3 <= 0 < 3', 'se cumple'], 0],
    ['fuera', ['-3 <= 3 < 3', 'no se cumple'], 1],
    ['vacia', ['0 <= -1 < 0', 'no se cumple'], 1],
  ] as const) {
    await page.goto(ruta('indices', variante));
    await paso(page).fill('2');
    await expect(limite, 'sin decisión de límite antes de leer').toHaveCount(0);
    await expect(page.locator('[data-celda="fantasma"]')).toHaveCount(0);
    await paso(page).fill('3');
    await expect(limite).toBeVisible();
    await expect(limite.getByText(textos[0]), 'la fórmula está plegada').toBeHidden();
    await rango.click();
    for (const t of textos) await expect(limite).toContainText(t);
    await expect(page.locator('[data-celda="fantasma"]')).toHaveCount(fantasma);
    if (fantasma) await expect(page.locator('[data-celda="fantasma"]')).toContainText('no existe');
  }
});

test('alias y copia: retroceder de L3 a L2 restaura el 1 sin perder las flechas', async ({ page }) => {
  for (const [variante, listas] of [['alias', ['A']], ['copia', ['A', 'B']]] as const) {
    await page.goto(ruta('referencias', variante));
    const destinos = async () => (await leer(page)).flechas;
    const celda = (id: string) => page.locator(`[data-lista="${id}"] [data-celda="1"] .valor`);
    await paso(page).fill('2');
    const antes = await destinos();
    expect(antes).toEqual([['cupos', 'A'], ['prueba', listas.at(-1)]]);
    await ejecutar(page).click();
    await expect(celda(listas.at(-1)!)).toHaveText('0');
    await expect(page.locator('.rotulo-cambio').filter({ hasText: 'cambió 1 → 0' })).toHaveCount(1);
    if (variante === 'copia') await expect(celda('A')).toHaveText('1');
    await boton(page, 'Retroceder').click();
    for (const id of listas) await expect(celda(id)).toHaveText('1');
    await expect.poll(destinos).toEqual(antes);
    await expect(page.locator('[data-lista]')).toHaveCount(listas.length);
  }
});

test('cambiar de capítulo por el índice y de variante desde el selector', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Tipos de datos' }).click();
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await page.getByRole('link', { name: 'Índices de una lista' }).click();
  await expect(page).toHaveURL(/#\/caso\/indices\?modo=exploracion&v=01$/);
  await page.getByRole('combobox', { name: 'Variante', exact: true }).selectOption({ label: 'Lista vacía, índice -1' });
  await expect(page).toHaveURL(/modo=exploracion&v=02$/);
  await expect(page.locator('[data-linea="L1"] code')).toHaveText('paradas = []');
});
