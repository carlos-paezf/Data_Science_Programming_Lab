// Con barra de desplazamiento visible (ventana de escritorio estrecha) quedan unos 15 px menos que en el modo sin
// interfaz, que la oculta. El selector de capítulo desapareció (T8): se vigila el de variante y la cabecera.
import { abrir, copiarEnlace, cerrar, expect, ruta, tamano, test } from './apoyo';
import { VARIANTES } from './contrato';

const conBarra = test.extend({
  // Se conserva lo que ya traiga la configuración (p. ej. executablePath).
  launchOptions: [async ({ launchOptions }, use) => use({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] }), { scope: 'worker' }],
});
conBarra.use({ bypassCSP: true, viewport: { width: 320, height: 640 } });

for (const t of ['100', '140']) {
  conBarra(`320px al ${t} %, fuente ancha y barra visible: el selector no recorta la variante y la cabecera no desborda`, async ({ page }) => {
    // Recorre las 31 variantes en una sola página.
    conBarra.slow();
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }));
    for (const v of VARIANTES) {
      await page.goto('about:blank');
      await abrir(page, ruta(v.capitulo, v.variante));
      await page.addStyleTag({ content: 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }' });
      await tamano(page, t);
      expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth), 'la barra ocupa sitio').toBeGreaterThan(0);
      const falta = await page.getByRole('combobox', { name: 'Variante', exact: true }).evaluate((s: HTMLSelectElement) => {
        // Ancho que pediría el mismo selector con solo la opción elegida.
        const copia = s.cloneNode(false) as HTMLSelectElement;
        copia.append(s.selectedOptions[0]!.cloneNode(true));
        for (const [k, val] of [['width', 'max-content'], ['max-width', 'none'], ['min-width', '0'], ['position', 'absolute'], ['flex', 'none']] as const) copia.style.setProperty(k, val);
        s.after(copia);
        const pide = copia.getBoundingClientRect().width;
        copia.remove();
        return pide - s.getBoundingClientRect().width;
      });
      expect.soft(falta, `${v.nombre} «${v.etiqueta}»: píxeles que faltan`).toBeLessThan(0.5);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${v.nombre}: desborde`).toBeLessThanOrEqual(0);
    }
    // El campo manual cabe dentro del diálogo.
    await copiarEnlace(page);
    const campo = page.getByRole('textbox');
    await expect(campo).toBeVisible();
    const c = (await campo.boundingBox())!;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(320);
    await cerrar(page);
  });
}
