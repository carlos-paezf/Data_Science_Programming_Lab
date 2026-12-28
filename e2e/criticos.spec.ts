// Recorridos críticos en raíz y subruta. Ninguno mide texto ni depende de la fuente del sistema.
import { abrir, BASES, boton, ejecutar, elegir, expect, iniciar, opciones, paso, principal, region, revelar, ruta, sinPausa, test, avanzar, avanzarA, contadorDe, esperarCodigo } from './apoyo';
import { textoOpcion } from './contenido';
import { evaluacion, TITULOS, variante } from './contrato';

for (const base of BASES) {
  test.describe(`${base ? 'subruta' : 'raíz'} críticos`, { tag: '@critico' }, () => {
    test('índice → seis casos → vuelta', async ({ page }) => {
      await page.goto(`./${base}`);
      for (const titulo of Object.values(TITULOS)) {
        await page.getByRole('link', { name: titulo, exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
        await page.getByRole('link', { name: 'Volver al índice' }).click();
      }
    });

    // Qué celda queda marcada en L3, y de qué lista.
    const MARCAS: Record<string, string> = { 'indices/ultimo': 'A2 lee', 'indices/primero': 'A0 lee', 'referencias/alias': 'A1 cambio', 'referencias/copia': 'B1 cambio' };
    for (const nombre of ['tipos/texto', 'tipos/invalido', 'indices/ultimo', 'indices/primero', 'indices/vacia', 'referencias/alias', 'referencias/copia', 'referencias/copia-fuera',
      'coordenadas/sur-vertical', 'coordenadas/sede-ausente', 'coordenadas/posicion-ausente', 'demoras/mayor', 'demoras/sin-datos', 'promedio/varias', 'promedio/ninguna']) {
      const v = variante(nombre);
      test(`ejecutar el programa: ${nombre}`, async ({ page }) => {
        await abrir(page, ruta(v.capitulo, v.variante, 'presentacion', base));
        await sinPausa(page);
        const fin = v.pasos;
        for (let p = 1; p <= fin; p += 1) {
          await avanzarA(page, v, p);
          if (p === 3 && MARCAS[nombre]) {
            const marcadas = () =>
              page.locator('[data-lista] [data-celda]:is(.lee, .cambio)').evaluateAll((celdas) =>
                celdas.map((c) => `${c.closest('[data-lista]')!.getAttribute('data-lista')}${c.getAttribute('data-celda')} ${c.classList.contains('lee') ? 'lee' : 'cambio'}`),
              );
            await expect.poll(marcadas).toEqual([MARCAS[nombre]]);
          }
        }
        await expect(paso(page)).toHaveAttribute('aria-valuetext', contadorDe(v, fin));
        await expect(avanzar(page)).toHaveCount(0);
        await expect(principal(page)).toBeEnabled();
        await expect(region(page, 'Salida')).toContainText(v.salida[0] ?? 'Sin salida');
        if (v.excepcion) await expect(page.getByText(v.excepcion.mensaje).first()).toBeVisible();
        await boton(page, 'Retroceder').click();
        await expect(paso(page)).toHaveValue(String(fin - 1));
      });
    }

    for (const nombre of ['tipos/entero', 'indices/fuera', 'referencias/copia', 'coordenadas/sede-ausente', 'demoras/mayor', 'promedio/ninguna']) {
      const v = variante(nombre);
      test(`autoevaluación por enlace: ${nombre}`, async ({ page }) => {
        await abrir(page, evaluacion(v.capitulo, v.version, base));
        await esperarCodigo(page, v.codigo);
        await elegir(page, textoOpcion(v.capitulo, v.variante));
        await expect(paso(page), 'abre en p*').toHaveValue(String(v.pausa));
        await boton(page, 'Comprobar mi respuesta').click();
        await expect(region(page, 'Predicción')).toContainText('Correcta.');
        await ejecutar(page).click();
        await expect(paso(page)).toHaveValue(String(v.pausa + 1));
      });
    }

    test('estudiar, autoevaluarse, recargar y volver a estudiar', async ({ page }) => {
      await abrir(page, ruta('referencias', 'copia', 'exploracion', base));
      await iniciar(page);
      await expect(paso(page), 'abre en p*').toHaveValue('2');
      await elegir(page, textoOpcion('referencias', 'copia', false));
      await page.reload();
      await expect(opciones(page).getByRole('radio', { name: textoOpcion('referencias', 'copia', false), exact: true })).toBeChecked();
      await expect(page).toHaveURL(/modo=evaluacion&v=02$/);
      await revelar(page);
      await boton(page, 'Volver a estudiar').click();
      await expect(page).toHaveURL(/modo=exploracion&v=02$/);
    });

    test('la ruta pedida gana: sin bloqueo ni aviso', async ({ page }) => {
      await abrir(page, evaluacion('referencias', '02', base));
      await page.evaluate(() => (location.hash = '#/caso/referencias?modo=evaluacion&v=04'));
      await expect(page.locator('[data-linea="L3"] code')).toHaveText('prueba[3] = 0');
      await expect(page.getByRole('link', { name: /en otra pestaña/ })).toHaveCount(0);
      await expect(page.getByText(/bloqueada/i)).toHaveCount(0);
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
