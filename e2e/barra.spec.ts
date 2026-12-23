// Con barra de desplazamiento visible (ventana de escritorio estrecha) quedan unos 15 px menos que en el modo sin
// interfaz, que la oculta.
import { abrir, boton, desplegar, expect, ruta, tamano, test } from './apoyo';

const conBarra = test.extend({
  // Se conserva lo que ya traiga la configuración (p. ej. executablePath).
  launchOptions: [async ({ launchOptions }, use) => use({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] }), { scope: 'worker' }],
});
conBarra.use({ bypassCSP: true, viewport: { width: 320, height: 640 } });

for (const [capitulo, variante] of [['tipos', 'texto'], ['indices', 'ultimo'], ['referencias', 'alias']] as const) {
  conBarra(`el selector de capítulo no recorta «${capitulo}» a 320px, 140 %, Verdana y barra visible`, async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }));
    await abrir(page, ruta(capitulo, variante));
    await page.addStyleTag({ content: 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }' });
    await tamano(page, '140');
    await desplegar(page);
    expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth), 'la barra ocupa sitio').toBeGreaterThan(0);
    for (const manual of [false, true]) {
      if (manual) {
        await boton(page, 'Copiar enlace').click();
        await expect(page.getByRole('textbox')).toBeVisible();
      }
      const falta = await page.getByRole('combobox', { name: 'Capítulo' }).evaluate((s: HTMLSelectElement) => {
        const copia = s.cloneNode(false) as HTMLSelectElement;
        copia.append(s.selectedOptions[0]!.cloneNode(true));
        for (const [k, val] of [['width', 'max-content'], ['max-width', 'none'], ['min-width', '0'], ['position', 'absolute'], ['flex', 'none']] as const) copia.style.setProperty(k, val);
        s.after(copia);
        const pide = copia.getBoundingClientRect().width;
        copia.remove();
        return pide - s.getBoundingClientRect().width;
      });
      expect.soft(falta, `píxeles que faltan ${manual ? 'con' : 'sin'} enlace manual`).toBeLessThan(0.5);
    }
  });
}
