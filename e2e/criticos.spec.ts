// Recorridos críticos en raíz y subruta. Ninguno mide texto ni depende de la fuente del sistema.
import { abrir, BASES, boton, ejecutar, expect, iniciar, modo, opciones, paso, region, revelar, ruta, sinPausa, test } from './apoyo';
import { evaluacion, OPCIONES_REF1, TITULOS, variante } from './contrato';

for (const base of BASES) {
  test.describe(`${base ? 'subruta' : 'raíz'} críticos`, { tag: '@critico' }, () => {
    test('índice → tres casos → vuelta', async ({ page }) => {
      await page.goto(`./${base}`);
      for (const titulo of Object.values(TITULOS)) {
        await page.getByRole('link', { name: titulo, exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
        await page.getByRole('link', { name: 'Volver al índice' }).click();
      }
    });

    // Qué celda queda marcada en L3, y de qué lista.
    const MARCAS: Record<string, string> = { 'indices/ultimo': 'A2 lee', 'indices/primero': 'A0 lee', 'referencias/alias': 'A1 cambio', 'referencias/copia': 'B1 cambio' };
    for (const nombre of ['tipos/texto', 'tipos/invalido', 'indices/ultimo', 'indices/primero', 'indices/vacia', 'referencias/alias', 'referencias/copia', 'referencias/copia-fuera']) {
      const v = variante(nombre);
      test(`ejecutar el programa: ${nombre}`, async ({ page }) => {
        await abrir(page, ruta(v.capitulo, v.variante, 'presentacion', base));
        await sinPausa(page);
        const fin = v.fallo ?? v.lineas;
        for (let p = 1; p <= fin; p += 1) {
          await ejecutar(page).click();
          if (p === 3 && MARCAS[nombre]) {
            const marcadas = () =>
              page.locator('[data-lista] [data-celda]:is(.lee, .cambio)').evaluateAll((celdas) =>
                celdas.map((c) => `${c.closest('[data-lista]')!.getAttribute('data-lista')}${c.getAttribute('data-celda')} ${c.classList.contains('lee') ? 'lee' : 'cambio'}`),
              );
            await expect.poll(marcadas).toEqual([MARCAS[nombre]]);
          }
        }
        await expect(paso(page)).toHaveAttribute('aria-valuetext', `Línea ${fin} de ${v.lineas}`);
        await expect(ejecutar(page)).toBeDisabled();
        await expect(region(page, 'Salida')).toContainText(v.salida[0] ?? 'Sin salida');
        if (v.excepcion) await expect(page.getByText(v.excepcion.mensaje).first()).toBeVisible();
        await boton(page, 'Retroceder').click();
        await expect(paso(page)).toHaveValue(String(fin - 1));
      });
    }

    for (const nombre of ['tipos/entero', 'indices/fuera', 'referencias/copia']) {
      const v = variante(nombre);
      test(`evaluación por enlace: ${nombre}`, async ({ page }) => {
        await abrir(page, evaluacion(v.capitulo, v.version, base));
        await expect(page.locator('[data-linea] code')).toHaveText(v.codigo);
        await expect(paso(page)).toHaveAttribute('max', String(v.pausa));
        await opciones(page).getByRole('radio').first().check();
        await revelar(page);
        await expect(region(page, 'Predicción')).toContainText('Respuesta:');
        await boton(page, 'Comprobar paso a paso').click();
        await expect(paso(page)).toHaveValue(String(v.pausa + 1));
      });
    }

    test('iniciar, bloquear, recargar y salir', async ({ page }) => {
      await abrir(page, ruta('referencias', 'copia', 'presentacion', base));
      await iniciar(page);
      await opciones(page).getByRole('radio', { name: OPCIONES_REF1[1] }).check();
      await page.reload();
      await expect(opciones(page).getByRole('radio', { name: OPCIONES_REF1[1] })).toBeChecked();
      await expect(page).toHaveURL(/modo=evaluacion&v=02$/);
      await revelar(page);
      await boton(page, 'Salir de la evaluación').click();
      await expect(modo(page, 'Presentación')).toBeChecked();
    });

    test('conflicto de versión', async ({ page }) => {
      await abrir(page, evaluacion('referencias', '02', base));
      await page.evaluate(() => (location.hash = '#/caso/referencias?modo=evaluacion&v=04'));
      await expect(page.getByRole('link', { name: 'Abrir la evaluación de la Versión 4 en otra pestaña' })).toBeVisible();
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
    });

    test('comparación', async ({ page }) => {
      await abrir(page, ruta('referencias', 'alias', 'presentacion', base));
      await sinPausa(page);
      await paso(page).fill('3');
      await boton(page, 'Comparar con copy()').click();
      await expect(region(page, 'Copia superficial')).toBeVisible();
      await page.keyboard.press('ArrowRight');
      await expect(region(page, 'Copia superficial').locator('pre')).toHaveText('[2, 1, 3]');
      await page.keyboard.press('Escape');
      await expect(paso(page)).toHaveValue('3');
    });

    test('ruta no válida y recuperación', async ({ page }) => {
      await page.goto(`./${base}#/caso/tipos?v=9`);
      await expect(page.getByRole('alert')).toBeVisible();
      await page.getByRole('link', { name: /con los valores predeterminados/ }).click();
      await expect(paso(page)).toBeVisible();
    });
  });
}
