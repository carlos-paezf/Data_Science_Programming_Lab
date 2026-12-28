// diseno-2 R16.5: ningún valor se parte dentro de su celda, ni en lo publicado ni en el banco.
import { abrir, expect, paso, reposar, ruta, tamano, test, todos } from './apoyo';
import { valoresPartidos } from './auditoria';

const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';

for (const ancha of [false, true]) {
  test.describe(`celdas, fuente ${ancha ? 'ancha' : 'del sistema'}`, () => {
    // La fuente ancha se inyecta desde la prueba; la CSP del producto se comprueba en el resto.
    test.use({ bypassCSP: ancha });
    for (const [ancho, alto] of [[320, 640], [390, 844], [1280, 720]] as const) {
      for (const t of ['100', '140']) {
        for (const c of todos) {
          test(`valores enteros a ${ancho}×${alto} al ${t} %: ${c.nombre}`, async ({ page }) => {
            await page.setViewportSize({ width: ancho, height: alto });
            await abrir(page, ruta(c.capitulo, c.variante));
            if (ancha) await page.addStyleTag({ content: ANCHA });
            await tamano(page, t);
            let medidos = 0;
            const partidos = new Set<string>();
            for (let p = 0; p <= c.pasos; p += 1) {
              await paso(page).fill(String(p));
              await reposar(page);
              const r = await valoresPartidos(page);
              medidos += r.medidos;
              for (const x of r.partidos) partidos.add(`paso ${p}: ${x}`);
            }
            // Una lista o un diccionario con datos tiene que haberse medido: la prueba no puede pasar en vacío.
            if (c.codigo.some((l) => /[[{][^\]}]+[\]}]/.test(l) && /=\s*[[{]/.test(l))) expect(medidos, 'celdas medidas').toBeGreaterThan(0);
            expect([...partidos]).toEqual([]);
          });
        }
      }
    }
  });
}
