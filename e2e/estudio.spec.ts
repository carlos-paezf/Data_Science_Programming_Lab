// Recorridos autónomos de DSP-1.2: una persona sola, sin docente, con toque o con teclado.
import type { Locator, Page } from '@playwright/test';
import { abrir, BASES, boton, comprobarRespuesta, copiarEnlace, cursor, ejecutar, elegir, expect, iniciar, modo, opciones, panel, paso, ponerModo, pregunta, principal, region, reposar, revelar, ruta, test, vigilarContexto } from './apoyo';
import { textoOpcion, varianteDe } from './contenido';
import { evaluacion, EXPLICACION_ALIAS, PISTA_ALIAS, RETO_CORRECTA, SIGUIENTE, SITUACIONES, TITULOS, variante } from './contrato';

const reto = (page: Page) => page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
const pista = (page: Page) => boton(page, 'Pedir una pista');

/** Estado limpio de una predicción pendiente: sin elección, sin juicio y con las pistas desde la primera. */
async function limpia(page: Page, p: number) {
  await expect(opciones(page)).toBeVisible();
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(paso(page)).toHaveValue(String(p));
  await expect(region(page, 'Predicción')).not.toContainText(/Correcta\.|No es correcta|Respuesta:|Elegiste:|Pista 1 de/);
}

/** Una persona lee entre toques: a menos de 500 ms y en el mismo punto sería un doble, y la acción que cambia
 *  de ejercicio exige llevar 700 ms en pantalla (E1). */
const otroGesto = (page: Page) => page.waitForTimeout(750);
const tocar = async (l: Locator) => {
  await otroGesto(l.page());
  await l.tap();
};

for (const base of BASES) {
  test.describe(base ? 'subruta' : 'raíz', () => {
    test.describe('solo con toque', () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

      test('primera visita sin saber Python: del índice a la última variante', { tag: '@critico' }, async ({ page }) => {
        test.slow();
        await page.goto(`./${base}`);
        await expect(page.getByText('Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos».')).toBeVisible();
        await tocar(page.getByRole('link', { name: TITULOS.tipos, exact: true }));
        // La tarjeta abre Presentación; desde Opciones se pasa a Estudiar, con la situación y el vocabulario desde el paso 0.
        await expect(page).toHaveURL(/modo=presentacion&v=01$/);
        await tocar(boton(page, 'Opciones'));
        await tocar(modo(page, 'Estudiar'));
        if (await panel(page).count()) await tocar(panel(page).getByRole('button', { name: /^Cerrar/ }));
        await expect(page).toHaveURL(/modo=exploracion&v=01$/);
        await expect(page.getByText(SITUACIONES.tipos)).toBeVisible();
        // D1: en una columna los términos se despliegan con un botón.
        await tocar(boton(page, '¿Qué significa?'));
        await tocar(page.getByRole('button', { name: '¿Qué significa «texto (str)»?' }));
        await expect(page.getByRole('button', { name: '¿Qué significa «texto (str)»?' })).toHaveAttribute('aria-expanded', 'true');
        await expect(region(page, 'Explicación')).toContainText('Qué vas a lograr');
        await expect(region(page, 'Explicación')).toContainText('Qué observar');

        let v = 'texto';
        for (let caso = 0; ; caso += 1) {
          const nombre = `tipos/${v}`;
          const datos = variante(nombre);
          await tocar(principal(page));
          await expect(paso(page)).toHaveValue(String(datos.pausa));
          await limpia(page, datos.pausa);
          // Primero falla; la respuesta explica sin cerrar la puerta a reintentar.
          await tocar(opciones(page).getByText(textoOpcion('tipos', v, false), { exact: true }));
          await tocar(comprobarRespuesta(page));
          await expect(region(page, 'Predicción')).toContainText('No es correcta');
          await expect(region(page, 'Predicción')).toContainText('Respuesta:');
          await tocar(boton(page, 'Volver a intentar'));
          await limpia(page, datos.pausa);
          await expect(pregunta(page)).toBeFocused();
          await tocar(pista(page));
          await expect(region(page, 'Predicción')).toContainText('Pista 1 de 3');
          await tocar(opciones(page).getByText(textoOpcion('tipos', v), { exact: true }));
          await tocar(comprobarRespuesta(page));
          await expect(region(page, 'Predicción')).toContainText('Correcta.');
          await expect(region(page, 'Predicción')).not.toContainText('No es correcta');
          await expect(region(page, 'Predicción')).toContainText('Elegiste:');
          await expect(region(page, 'Predicción')).toContainText('Qué observar:');

          while (await ejecutar(page).count()) {
            await tocar(ejecutar(page));
          }
          await expect(region(page, 'Explicación')).toContainText(datos.excepcion ? 'El programa se detuvo' : 'Programa terminado');
          if (datos.excepcion) await expect(region(page, 'Explicación')).toContainText(/excepci[oó]n/i);
          await expect(region(page, 'Explicación')).toContainText('Idea clave');
          await expect(region(page, 'Explicación')).toContainText(varianteDe('tipos', v).cierre.idea);

          await tocar(reto(page).locator('summary'));
          const correcta = varianteDe('tipos', v).transferencia.opciones.find((o) => o.correcta)!;
          expect(correcta.texto).toBe(RETO_CORRECTA[nombre]);
          await reto(page).getByRole('radio', { name: correcta.texto, exact: true }).check();
          await tocar(reto(page).getByRole('button', { name: 'Comprobar el reto' }));
          await expect(reto(page)).toContainText(correcta.explicacion);
          await tocar(reto(page).getByRole('button', { name: 'Repetir el reto' }));
          await expect(reto(page).getByRole('radio', { checked: true })).toHaveCount(0);

          if (await boton(page, 'Ver la idea clave').count()) await tocar(boton(page, 'Ver la idea clave'));
          const siguiente = SIGUIENTE[nombre];
          if (!siguiente) break;
          await expect(principal(page)).toHaveText(siguiente[1]);
          await tocar(principal(page));
          v = siguiente[0];
          await expect(page.locator('[data-linea] code')).toHaveText(variante(`tipos/${v}`).codigo);
          await expect(paso(page)).toHaveValue('0');
          await expect(pregunta(page)).toBeFocused();
          expect(await page.evaluate(() => scrollY)).toBe(0);
          expect(caso, 'la cadena termina').toBeLessThan(3);
        }
        expect(v).toBe('invalido');
        await expect(principal(page)).toHaveText('Elegir otro caso');
        await expect(region(page, 'Explicación').getByRole('link', { name: 'Elegir otro caso' })).toHaveCount(0);
        await tocar(principal(page));
        await expect(page.getByRole('link', { name: TITULOS.indices, exact: true })).toBeVisible();
      });
    });

    test.describe('solo con teclado', () => {
      /** Llega con Tab (nunca con el ratón) y comprueba que el foco se ve. */
      async function tabHasta(page: Page, destino: Locator) {
        for (let i = 0; i < 40; i += 1) {
          if (await destino.evaluate((e) => e === document.activeElement).catch(() => false)) {
            const contorno = await destino.evaluate((e) => parseFloat(getComputedStyle(e).outlineWidth));
            expect(contorno, 'foco visible').toBeGreaterThanOrEqual(2);
            return;
          }
          await page.keyboard.press('Tab');
        }
        throw new Error('no se alcanza con Tab');
      }
      async function activar(page: Page, destino: Locator) {
        await tabHasta(page, destino);
        await page.keyboard.press('Enter');
      }

      test('primera visita a 1280×720: acierto, pistas, explicación, cierre, reto y siguiente', { tag: '@critico' }, async ({ page }) => {
        test.slow();
        await page.goto(`./${base}`);
        await activar(page, page.getByRole('link', { name: TITULOS.referencias, exact: true }));
        await expect(paso(page)).toBeVisible();
        await expect(page).toHaveURL(/modo=presentacion&v=\d\d$/);
        // A Estudiar, también solo con teclado.
        await activar(page, boton(page, 'Opciones'));
        await tabHasta(page, modo(page, 'Presentación'));
        await page.keyboard.press('ArrowDown');
        if (await panel(page).count()) await page.keyboard.press('Escape');
        await expect(page).toHaveURL(/modo=exploracion&v=\d\d$/);
        await activar(page, principal(page));
        await activar(page, principal(page));
        await limpia(page, 2);
        for (let n = 1; n <= 3; n += 1) {
          await activar(page, pista(page));
          await expect(region(page, 'Predicción')).toContainText(`Pista ${n} de 3`);
          if (n === 1) await expect(region(page, 'Predicción')).toContainText(PISTA_ALIAS);
        }
        await expect(pista(page)).toHaveCount(0);
        // Elegir con las flechas del grupo solo marca.
        await tabHasta(page, opciones(page).getByRole('radio').first());
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
        await expect(paso(page)).toHaveValue('2');
        await expect(region(page, 'Predicción')).not.toContainText(/Correcta|Respuesta:/);
        await opciones(page).getByRole('radio', { name: textoOpcion('referencias', 'alias'), exact: true }).focus();
        await page.keyboard.press('Space');
        await activar(page, comprobarRespuesta(page));
        await expect(region(page, 'Predicción')).toContainText('Correcta.');
        await expect(region(page, 'Predicción')).toContainText(EXPLICACION_ALIAS);
        await expect(region(page, 'Predicción').getByText(/^Elegiste:/)).toBeVisible();

        await activar(page, boton(page, 'Volver a intentar'));
        await limpia(page, 2);
        await expect(pregunta(page)).toBeFocused();
        await activar(page, boton(page, 'Ver explicación'));
        await expect(region(page, 'Predicción')).toContainText('Viste la explicación sin responder.');
        await expect(region(page, 'Predicción')).toContainText('Respuesta:');
        await expect(region(page, 'Predicción')).not.toContainText(/Correcta\.|No es correcta/);

        await activar(page, principal(page));
        await activar(page, principal(page));
        await expect(region(page, 'Explicación')).toContainText('Programa terminado');
        await activar(page, reto(page).locator('summary'));
        await tabHasta(page, reto(page).getByRole('radio').first());
        await page.keyboard.press('Space');
        await activar(page, reto(page).getByRole('button', { name: 'Comprobar el reto' }));
        await expect(reto(page).getByRole('button', { name: 'Repetir el reto' })).toBeVisible();
        await expect(reto(page).locator('.eleccion')).toBeFocused();
        await activar(page, reto(page).getByRole('button', { name: 'Repetir el reto' }));
        await expect(reto(page).getByRole('radio').first()).toBeFocused();
        // El rótulo se lee con el foco ya puesto: tabular desplaza la página y C8 lo cambia.
        await tabHasta(page, principal(page));
        if ((await principal(page).textContent())!.includes('idea clave')) {
          await page.keyboard.press('Enter');
          const idea = page.locator('.caso [data-idea]');
          await expect(idea).toBeFocused();
          await expect(idea).toBeInViewport({ ratio: 1 });
        }
        // Vista la idea, se llega a la variante siguiente solo hacia delante, aunque la página se desplace.
        await tabHasta(page, principal(page));
        await expect(principal(page)).toHaveText(/^Probar con /);
        await otroGesto(page);
        await page.keyboard.press('Enter');
        await expect(page.locator('[data-linea="L3"] code')).toHaveText('prueba[3] = 0');
        await expect(pregunta(page)).toBeFocused();
      });
    });

    // §3 y C14: una entrada guardada por capítulo.
    test('abandonar en el teléfono y volver: atrás, adelante, recarga, otra versión y pestaña limpia', { tag: '@critico' }, async ({ page, context, baseURL }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`./${base}`);
      await page.getByRole('link', { name: TITULOS.indices, exact: true }).click();
      await ponerModo(page, 'Estudiar');
      await ejecutar(page).click();
      await ejecutar(page).click();
      await elegir(page, textoOpcion('indices', 'ultimo'));
      await pista(page).click();
      const direccion = page.url();
      expect(new URL(direccion).hash).toBe('#/caso/indices?modo=exploracion&v=01');
      const comoEstaba = async (momento: string) => {
        await expect(paso(page), momento).toHaveValue('2');
        await expect(opciones(page).getByRole('radio', { name: textoOpcion('indices', 'ultimo'), exact: true }), momento).toBeChecked();
        await expect(region(page, 'Predicción'), momento).toContainText('Pista 1 de 3');
      };
      await page.goBack();
      await expect(page.getByRole('link', { name: TITULOS.tipos, exact: true })).toBeVisible();
      await page.goForward();
      await comoEstaba('adelante');
      await page.reload();
      await comoEstaba('recarga');
      await page.getByRole('link', { name: 'Volver al índice' }).click();
      await page.evaluate((h) => (location.hash = h), new URL(direccion).hash);
      await comoEstaba('salir y volver al mismo ejercicio');
      await expect(page.getByRole('alert')).toHaveCount(0);

      // Otra pestaña no hereda nada.
      const otra = await context.newPage();
      const problemas = await vigilarContexto(context, baseURL!);
      await otra.goto(direccion);
      await expect(paso(otra)).toHaveValue('0');
      await otra.close();
      expect(problemas).toEqual([]);

      // Practicar otra versión empieza limpio y no reemplaza nada: la primera vuelve como estaba.
      await page.evaluate(() => (location.hash = '#/caso/indices?modo=exploracion&v=03'));
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
      await expect(paso(page)).toHaveValue('0');
      await ejecutar(page).click();
      await page.evaluate((h) => (location.hash = h), new URL(direccion).hash);
      await comoEstaba('volver desde otra versión');

      // La tarjeta del índice (sin versión) abre Presentación desde el paso 0; el intento queda para Estudiar.
      await page.getByRole('link', { name: 'Volver al índice' }).click();
      await page.getByRole('link', { name: TITULOS.indices, exact: true }).click();
      await expect(page).toHaveURL(/modo=presentacion&v=01$/);
      await expect(paso(page)).toHaveValue('0');
      await ponerModo(page, 'Estudiar');
      await comoEstaba('desde la tarjeta');
    });

    test('autoevaluación por enlace: responder, volver a estudiar antes y después', { tag: '@critico' }, async ({ page }) => {
      for (const responder of [false, true]) {
        await page.goto(`./${base}`);
        await page.evaluate(() => sessionStorage.clear());
        await abrir(page, evaluacion('referencias', '02', base));
        await expect(page.getByText('Autoevaluación · Versión 2')).toBeVisible();
        await expect(pregunta(page)).toHaveText(variante('referencias/copia').pregunta);
        // D5: abre en p* y pide elegir; antes de p*, sin elección, la principal ejecuta.
        await expect(paso(page)).toHaveValue('2');
        await boton(page, 'Retroceder').click();
        await boton(page, 'Retroceder').click();
        await ejecutar(page).click();
        await ejecutar(page).click();
        await expect(principal(page)).toHaveText(/^(Comprobar mi respuesta|Ir a las opciones)$/);
        if (responder) {
          await elegir(page, textoOpcion('referencias', 'copia'));
          await comprobarRespuesta(page).click();
          await expect(region(page, 'Predicción')).toContainText('Correcta.');
          await ejecutar(page).click();
        }
        await boton(page, 'Volver a estudiar').click();
        await expect(page).toHaveURL(/#\/caso\/referencias\?modo=exploracion&v=02$/);
        await expect(pregunta(page)).toBeFocused();
        if (responder) {
          await expect(paso(page)).toHaveValue('3');
          await abrirPredicho(page);
        } else await limpia(page, 2);
      }
      async function abrirPredicho(p: Page) {
        await boton(p, 'Retroceder').click();
        await expect(region(p, 'Predicción')).toContainText('Correcta.');
      }
    });

    test('autoevaluación desde Estudiar: «Volver a estudiar» restaura el origen', async ({ page }) => {
      await abrir(page, ruta('indices', 'ultimo', 'exploracion', base));
      await ejecutar(page).click();
      await ejecutar(page).click();
      await elegir(page, textoOpcion('indices', 'ultimo', false));
      await pista(page).click();
      for (const responder of [false, true]) {
        await iniciar(page);
        await expect(paso(page)).toHaveValue('2');
        await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
        await expect(region(page, 'Predicción')).not.toContainText('Pista 1 de 3');
        // C3: con opción marcada, «Comprobar» con cualquier cursor.
        if (responder) {
          await elegir(page, textoOpcion('indices', 'ultimo'));
          await boton(page, 'Retroceder').click();
          await expect(principal(page)).toHaveText('Comprobar mi respuesta');
          await principal(page).click();
          await expect(paso(page)).toHaveValue('2');
        }
        await boton(page, 'Volver a estudiar').click();
        await expect(paso(page)).toHaveValue('2');
        await expect(opciones(page).getByRole('radio', { name: textoOpcion('indices', 'ultimo', false), exact: true })).toBeChecked();
        await expect(region(page, 'Predicción')).toContainText('Pista 1 de 3');
      }
    });

    test('el enlace copiado de la autoevaluación abre la misma versión sin responder', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await abrir(page, evaluacion('tipos', '02', base));
      await copiarEnlace(page);
      const enlace = await page.evaluate(() => navigator.clipboard.readText());
      expect(enlace).toMatch(/#\/caso\/tipos\?modo=evaluacion&v=02$/);
      const nueva = await context.newPage();
      await nueva.goto(enlace);
      await expect(nueva.locator('[data-linea] code')).toHaveText(variante('tipos/invalido').codigo);
      await expect(opciones(nueva).getByRole('radio', { checked: true })).toHaveCount(0);
    });
  });
}

// Entradas repetidas: nunca resuelven ni cruzan la pregunta.
for (const [capitulo, v, p] of [['tipos', 'texto', 1], ['referencias', 'alias', 2]] as const) {
  const sinResolver = async (page: Page) => {
    await reposar(page);
    expect(await cursor(page)).toBeLessThanOrEqual(p);
    await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
    await expect(page.getByText(/Correcta\.|No es correcta|Respuesta:/)).toHaveCount(0);
  };

  for (const tecla of ['ArrowRight', 'Enter', 'Space'] as const) {
    test(`${tecla} mantenida no resuelve ni cruza (${capitulo})`, { tag: '@critico' }, async ({ page }) => {
      await abrir(page, ruta(capitulo, v, 'exploracion'));
      if (tecla !== 'ArrowRight') await ejecutar(page).focus();
      for (let i = 0; i < 10; i += 1) await page.keyboard.down(tecla);
      await page.keyboard.up(tecla);
      await sinResolver(page);
      // Con una opción ya elegida y el foco en «Comprobar», la repetición tampoco la cruza hacia la línea siguiente.
      await ejecutar(page).count().then(async (n) => { if (n) await ejecutar(page).click(); });
      await opciones(page).getByRole('radio').first().check();
      await comprobarRespuesta(page).focus();
      if (tecla !== 'ArrowRight') {
        for (let i = 0; i < 6; i += 1) await page.keyboard.down(tecla);
        await page.keyboard.up(tecla);
        await reposar(page);
        expect(await cursor(page), 'comprobar no encadena la ejecución').toBe(p);
      }
    });
  }

  for (const clics of [2, 3]) {
    test(`${clics} clics en la principal no cruzan la pregunta (${capitulo})`, { tag: '@critico' }, async ({ page }) => {
      for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
        await page.setViewportSize({ width: ancho, height: alto });
        await page.goto('about:blank');
        await abrir(page, ruta(capitulo, v, 'exploracion'));
        for (let i = 1; i < p; i += 1) await ejecutar(page).click();
        await ejecutar(page).click({ clickCount: clics, delay: 30 });
        await sinResolver(page);
        expect(await cursor(page)).toBe(p);
        await opciones(page).getByRole('radio').first().check();
        await comprobarRespuesta(page).click({ clickCount: clics, delay: 30 });
        await reposar(page);
        expect(await cursor(page), 'el segundo clic no ejecuta la línea siguiente').toBe(p);
        await page.evaluate(() => sessionStorage.clear());
      }
    });
  }

  test.describe(`toque (${capitulo})`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test('doble toque no resuelve ni cruza', { tag: '@critico' }, async ({ page }) => {
      await abrir(page, ruta(capitulo, v, 'exploracion'));
      for (let i = 1; i < p; i += 1) await ejecutar(page).tap();
      const b = (await ejecutar(page).boundingBox())!;
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(80);
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await sinResolver(page);
      expect(await cursor(page)).toBe(p);
    });
  });

  test(`deslizador y reproducción no resuelven ni cruzan (${capitulo})`, { tag: '@critico' }, async ({ page }) => {
    await page.clock.install({ time: 0 });
    await abrir(page, ruta(capitulo, v, 'exploracion'));
    await boton(page, 'Reproducir').click();
    // A tramos: cada paso programa el siguiente al pintarse.
    for (let i = 0; i < 30; i += 1) await page.clock.runFor(1_000);
    await sinResolver(page);
    expect(await cursor(page)).toBe(p);
    await paso(page).fill('0');
    await paso(page).fill(String(variante(`${capitulo}/${v}`).lineas));
    await sinResolver(page);
    await paso(page).focus();
    await page.keyboard.press('End');
    await paso(page).evaluate((e: HTMLInputElement) => {
      e.max = '9';
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, '9');
      e.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sinResolver(page);
  });
}

test.describe('si lo esencial no cabe (320×640)', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('«Ir a las opciones» lleva el foco al grupo sin resolver', async ({ page }) => {
    await abrir(page, ruta('referencias', 'alias', 'exploracion'));
    await ejecutar(page).click();
    await ejecutar(page).click();
    const rotulo = await principal(page).innerText();
    await principal(page).click();
    await expect(opciones(page).locator(':focus')).toHaveCount(1);
    if (rotulo === 'Ir a las opciones') await expect(opciones(page).getByRole('radio').nth(1)).toBeInViewport();
    else await expect(page.getByText('Elige una opción para comprobarla.')).toBeVisible();
    await expect(paso(page)).toHaveValue('2');
  });

  test('«Ver qué cambió» (C13) es secundario, no aparece en la pregunta y lleva al dato', async ({ page }) => {
    let vistas = 0;
    for (const [c, v, m] of (['presentacion', 'exploracion'] as const).flatMap((m) =>
      ([['referencias', 'copia'], ['indices', 'ultimo'], ['tipos', 'invalido']] as const).map(([c, v]) => [c, v, m] as const))) {
      await page.goto('about:blank');
      await abrir(page, ruta(c, v, m));
      const enlace = boton(page, 'Ver qué cambió');
      await expect(enlace, 'inicio').toHaveCount(0);
      for (let i = 0; i < variante(`${c}/${v}`).pasos; i += 1) {
        await page.keyboard.press('ArrowRight');
        await reposar(page);
        if (await boton(page, 'Ver explicación').count()) {
          await expect(enlace, 'pregunta').toHaveCount(0);
          await revelar(page);
        }
        if (await enlace.count()) {
          vistas += 1;
          await expect(enlace).not.toHaveClass(/principal/);
          await enlace.click();
          await expect(enlace).toHaveCount(0);
          await expect(region(page, 'Diagrama')).toBeFocused();
          await page.evaluate(() => scrollTo(0, 0));
        }
      }
    }
    expect(vistas, 'en 320×640 alguna salida queda fuera y se ofrece verla').toBeGreaterThan(0);
  });
});

// Los once retos, con la respuesta escrita a mano.
for (const [nombre, correcta] of Object.entries(RETO_CORRECTA)) {
  test(`reto de ${nombre}: la respuesta correcta es ${correcta}`, async ({ page }) => {
    const [capitulo, v] = nombre.split('/') as [string, string];
    // El reto es de la práctica: se llega en Estudiar, con la predicción resuelta.
    await abrir(page, ruta(capitulo, v, 'exploracion'));
    for (let i = 0; i < variante(nombre).pausa; i += 1) await page.keyboard.press('ArrowRight');
    await revelar(page);
    await paso(page).fill((await paso(page).getAttribute('max'))!);
    await reto(page).locator('summary').click();
    await reto(page).getByRole('radio', { name: correcta, exact: true }).check();
    await reto(page).getByRole('button', { name: 'Comprobar el reto' }).click();
    await expect(reto(page).locator('.veredicto')).toHaveText('Correcta.');
  });
}
