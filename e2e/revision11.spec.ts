// Una regresión por hallazgo de docs/hallazgos.md, «DSP-1.1 · Ronda 1» (diseño §8). R1-02, R1-03, R1-04 y R2-3
// son de texto y los cubren las pruebas unitarias.
import type { Locator, Page } from '@playwright/test';
import { abrir, boton, cursor, desplegar, ejecutar, expect, opciones, paso, region, revelar, ruta, sinPausa, tamano, test, VERSIONES } from './apoyo';
import { auditar } from './auditoria';
import { evaluacion, VARIANTES } from './contrato';

const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const dosFotogramas = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const sinFoco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return e === document.body || !e.checkVisibility();
  });

// R2-1: un parámetro mal escrito no puede abrir otra versión en silencio.
for (const modoCaso of ['evaluacion', 'presentacion', 'exploracion']) {
  for (const parametro of ['amp;v=03', 'V=03', 'version=03']) {
    test(`R2-1 «${parametro}» en ${modoCaso} es un error recuperable`, async ({ page }) => {
      await page.goto(`./#/caso/referencias?modo=${modoCaso}&${parametro}`);
      await expect(page.getByRole('alert')).toBeVisible();
      await expect(page.getByRole('slider')).toHaveCount(0);
      await page.getByRole('link', { name: /con los valores predeterminados/ }).click();
      await expect(paso(page)).toBeVisible();
    });
  }
}

// R2-2 (S12): la barra y el enlace copiado no nombran la variante en ningún modo.
for (const modoCaso of ['presentacion', 'exploracion']) {
  for (const v of VARIANTES) {
    test(`R2-2 la barra usa v y no nombra la variante: ${v.nombre} en ${modoCaso}`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const esperado = new RegExp(`#/caso/${v.capitulo}\\?modo=${modoCaso}&v=${v.version}$`);
      // El enlace antiguo se admite y se normaliza.
      await abrir(page, `./#/caso/${v.capitulo}?variante=${v.variante}&modo=${modoCaso}`);
      await expect(page).toHaveURL(esperado);
      await boton(page, 'Copiar enlace').click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(esperado);
      await page.reload();
      await expect(page.locator('[data-linea] code')).toHaveText(v.codigo);
      await expect(page).toHaveURL(esperado);
    });
  }
}

/** Posición en el documento, sin contar transformaciones ni el desplazamiento de contenedores. */
const sitios = (raiz: Locator, selector: string) =>
  raiz.evaluate((r, s) =>
    Object.fromEntries(
      [...r.querySelectorAll<HTMLElement>(s)].map((e) => {
        let y = e.getBoundingClientRect().top + window.scrollY;
        for (let a = e.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) y += a.scrollTop;
        return [`${e.tagName}.${e.closest('[aria-label]')?.getAttribute('aria-label') ?? ''}.${e.getAttribute('data-nombre') ?? e.getAttribute('data-caja') ?? ''}`, Math.round(y)];
      }),
    ), selector);
const recorrido = (historia: Record<string, number>[]) => {
  const fuera: string[] = [];
  for (const clave of new Set(historia.flatMap(Object.keys))) {
    const ys = historia.flatMap((h) => (clave in h ? [h[clave]!] : []));
    if (Math.max(...ys) - Math.min(...ys) > 1) fuera.push(`${clave}: salta ${Math.max(...ys) - Math.min(...ys)} px (${ys.join(', ')})`);
  }
  return fuera;
};

// R3-1: en móvil el diagrama no se mueve entre pasos, tampoco al entrar y salir de la pausa.
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const [capitulo, variante, lineas] of [['tipos', 'entero', 3], ['indices', 'ultimo', 4], ['referencias', 'alias', 4]] as const) {
    test(`R3-1 diagrama quieto entre pasos: ${capitulo} a ${ancho}px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(capitulo, variante));
      const historia = [];
      for (let p = 0; p <= lineas; p += 1) {
        await expect(paso(page)).toHaveValue(String(p));
        await dosFotogramas(page);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
        historia.push(await sitios(page.locator('body'), 'section[aria-label="Diagrama"], [data-nombre], [data-caja]'));
        await page.keyboard.press('ArrowRight');
      }
      expect(recorrido(historia)).toEqual([]);
    });
  }
}

// R3-4: lo mismo en la comparación.
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const t of ['100', '115', '140']) {
    test(`R3-4 la comparación no salta entre pasos a ${ancho}px al ${t} %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('referencias', 'alias'));
      await tamano(page, t);
      await sinPausa(page);
      await paso(page).fill('3');
      await boton(page, 'Comparar con copy()').click();
      const dialogo = page.locator('dialog:modal');
      const historia: Record<string, number>[] = [];
      const anotar = async () => {
        await dosFotogramas(page);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
        historia.push(await sitios(dialogo, 'section[aria-label], [data-nombre], [data-caja]'));
      };
      await anotar();
      for (const tecla of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
        await page.keyboard.press(tecla);
        await anotar();
      }
      expect(recorrido(historia)).toEqual([]);
    });
  }
}

// ---- Secuencia de L3 por fotogramas (R3-2 y R3-8) ----
type Mascara = number[];
/** Tinta del recuadro: píxeles que se apartan del tono dominante. `margen` recorta el borde. */
const tinta = (page: Page, png: Buffer, margen: number) =>
  page.evaluate(async ([b64, m]) => {
    const bytes = Uint8Array.from(atob(b64 as string), (c) => c.charCodeAt(0));
    const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const lienzo = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
    lienzo.drawImage(img, 0, 0);
    const dx = Math.round(img.width * (m as number));
    const dy = Math.round(img.height * (m as number));
    const d = lienzo.getImageData(dx, dy, img.width - 2 * dx, img.height - 2 * dy).data;
    const luz = [];
    for (let i = 0; i < d.length; i += 4) luz.push(0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!);
    const fondo = [...luz].sort((a, b) => a - b)[Math.floor(luz.length / 2)]!;
    return luz.map((v) => (Math.abs(v - fondo) > 60 ? 1 : 0));
  }, [png.toString('base64'), margen] as const) as Promise<Mascara>;
const distancia = (a: Mascara, b: Mascara) => a.reduce((s, v, i) => s + Math.abs(v - (b[i] ?? 0)), 0);
const cantidad = (a: Mascara) => a.reduce((s, v) => s + v, 0);

/** Posiciones de maqueta (sin transformaciones) del diagrama. */
const maqueta = (page: Page) =>
  region(page, 'Diagrama').evaluate((r) =>
    [...r.querySelectorAll<HTMLElement>('[data-caja], [data-nombre], [data-celda]:not([data-celda="fantasma"])')].map((e) => {
      let x = 0;
      let y = 0;
      for (let a: HTMLElement | null = e; a; a = a.offsetParent as HTMLElement | null) {
        x += a.offsetLeft;
        y += a.offsetTop;
      }
      // Tamaño de maqueta sin redondear: offsetWidth daría enteros y getBoundingClientRect incluye las transformaciones.
      const estilo = getComputedStyle(e);
      const lados = (p: string[]) => p.reduce((s, k) => s + parseFloat(estilo.getPropertyValue(k)), 0);
      const caja = estilo.boxSizing === 'border-box';
      const width = parseFloat(estilo.width) + (caja ? 0 : lados(['padding-left', 'padding-right', 'border-left-width', 'border-right-width']));
      const height = parseFloat(estilo.height) + (caja ? 0 : lados(['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']));
      return `${e.getAttribute('data-nombre') ?? e.getAttribute('data-caja') ?? e.getAttribute('data-celda')} ${x},${y} ${width.toFixed(2)}×${height.toFixed(2)}`;
    }),
  );

/** Lo que ya estaba dibujado sigue en su sitio y con su tamaño (L3 puede añadir un nombre). Solo se admite el
 * redondeo subpíxel. */
const inmovil = async (page: Page, antes: string[]) => {
  const ahora = await maqueta(page);
  const partes = (e: string) => {
    const [, sitio, ancho, alto] = /^(.* \d+,\d+) ([\d.]+)×([\d.]+)$/.exec(e)!;
    return { sitio: sitio!, ancho: Number(ancho), alto: Number(alto) };
  };
  return antes.filter((e) => {
    const a = partes(e);
    return !ahora.map(partes).some((b) => b.sitio === a.sitio && Math.abs(b.ancho - a.ancho) < 0.5 && Math.abs(b.alto - a.alto) < 0.5);
  });
};

/** Ejecuta L3, detiene las animaciones y entrega cada fotograma a `mirar`. */
async function fotogramasDeL3(page: Page, mirar: (t: number) => Promise<void>) {
  await ejecutar(page).evaluate(async (e: HTMLElement) => {
    e.click();
    await Promise.resolve();
    document.getAnimations().forEach((a) => a.pause());
  });
  await expect(paso(page)).toHaveValue('3');
  for (let t = 0; t <= 1200; t += 60) {
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
    await mirar(t);
  }
}
async function antesDeL3(page: Page, capitulo: string, variante: string) {
  await abrir(page, ruta(capitulo, variante));
  await sinPausa(page);
  await paso(page).fill('2');
  await dosFotogramas(page);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
}

for (const [variante, lista] of [['alias', 'A'], ['copia', 'B']] as const) {
  test(`R3-2 al escribir, la celda nunca queda vacía y el valor anterior sigue a la vista (${variante})`, async ({ page }) => {
    await antesDeL3(page, 'referencias', variante);
    const celda = page.locator(`[data-lista="${lista}"] [data-celda="1"] .valor`);
    const clip = (await celda.boundingBox())!;
    const foto = async () => tinta(page, await page.screenshot({ clip }), 0.22);
    const antes = await foto();
    const quieto = await maqueta(page);
    const muestras: { t: number; m: Mascara }[] = [];
    await fotogramasDeL3(page, async (t) => {
      muestras.push({ t, m: await foto() });
      expect.soft(await inmovil(page, quieto), `${t} ms: el diagrama no se mueve`).toEqual([]);
    });
    const despues = muestras.at(-1)!.m;
    const minimo = Math.min(cantidad(antes), cantidad(despues)) / 2;
    expect(minimo, 'la medida ve los dos valores').toBeGreaterThan(5);
    expect(muestras.filter((x) => cantidad(x.m) < minimo).map((x) => `${x.t} ms`), 'fotogramas con la celda vacía').toEqual([]);
    expect(distancia(muestras[0]!.m, antes), 'al empezar se ve el valor anterior').toBeLessThan(distancia(muestras[0]!.m, despues));
    // Primero el anterior, después el nuevo, y sin volver atrás.
    expect(muestras.map((x) => (distancia(x.m, antes) < distancia(x.m, despues) ? 'a' : 'n')).join('')).toMatch(/^a+n+$/);
  });
}

for (const [variante, celdaLeida] of [['ultimo', '2'], ['primero', '0']] as const) {
  test(`R3-8 al leer, la celda se resalta después de la comprobación y de n + i (${variante})`, async ({ page }) => {
    await antesDeL3(page, 'indices', variante);
    const celda = region(page, 'Diagrama').locator(`[data-celda="${celdaLeida}"] .valor`);
    const b = (await celda.boundingBox())!;
    const clip = { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 12 };
    const inicial = await tinta(page, await page.screenshot({ clip }), 0);
    const quieto = await maqueta(page);
    const muestras: { t: number; m: Mascara; comprobado: boolean }[] = [];
    await fotogramasDeL3(page, async (t) => {
      const comprobado = await region(page, 'Diagrama').evaluate((r, indiceNegativo) => {
        const opacidad = (e: Element | null): number => (e ? parseFloat(getComputedStyle(e).opacity) * opacidad(e.parentElement) : 1);
        const textos = [...r.querySelectorAll('p')].filter((p) => /se cumple|n \+ i/.test(p.textContent!) && !p.closest('.sr-only'));
        return textos.length >= (indiceNegativo ? 2 : 1) && textos.every((p) => opacidad(p) >= 0.9);
      }, variante === 'ultimo');
      muestras.push({ t, m: await tinta(page, await page.screenshot({ clip }), 0), comprobado });
      expect.soft(await inmovil(page, quieto), `${t} ms: el diagrama no se mueve`).toEqual([]);
    });
    const final = muestras.at(-1)!.m;
    expect(distancia(inicial, final), 'la medida distingue el resaltado').toBeGreaterThan(20);
    const resaltada = muestras.find((x) => distancia(x.m, inicial) > distancia(x.m, final));
    const comprobada = muestras.find((x) => x.comprobado);
    expect(comprobada, 'la comprobación llega a verse').toBeTruthy();
    expect(resaltada!.t, `resaltada a los ${resaltada!.t} ms; comprobación a los ${comprobada!.t} ms`).toBeGreaterThanOrEqual(comprobada!.t);
  });
}

// R3-3: con fuente ancha, el rótulo «nuevo» no tapa el nombre ni su valor.
test.describe('fuente ancha', () => {
  test.use({ bypassCSP: true });

  for (const [ancho, alto, variante] of [[1366, 768], [390, 844], [320, 640]].flatMap(([a, h]) => (['ultimo', 'primero', 'fuera'] as const).map((v) => [a!, h!, v] as const))) {
    test(`R3-3 «nuevo» y «lee» no tapan la i (${variante} ${ancho}px, 85–140 %)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('indices', variante));
      await page.addStyleTag({ content: ANCHA });
      await sinPausa(page);
      for (const t of ['85', '100', '115', '140']) {
        await tamano(page, t);
        for (const p of ['2', '3']) {
          await paso(page).fill(p);
          await dosFotogramas(page);
          await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
          const tapado = await page.locator('[data-nombre="i"]').evaluate((n) => {
            const texto = (e: Element) => {
              const r = document.createRange();
              r.selectNodeContents(e);
              return r.getBoundingClientRect();
            };
            return [...n.querySelectorAll('.rotulo')].flatMap((rotulo) => {
              const a = rotulo.getBoundingClientRect();
              return [...n.querySelectorAll('.identificador, .escalar code')].flatMap((e) => {
                const b = texto(e);
                const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                return x > 2 && y > 2 ? [`«${rotulo.textContent}» tapa «${e.textContent}» ${x.toFixed(0)}×${y.toFixed(0)} px`] : [];
              });
            });
          });
          expect.soft(tapado, `${t} %, línea ${p}`).toEqual([]);
        }
      }
    });
  }

  // R3-7: la revelada de referencias en L3 cabe en el alto de proyección.
  test('R3-7 referencias revelada en L3 con fuente ancha cabe a 1280×720', async ({ page }) => {
    await abrir(page, evaluacion('referencias', '01'));
    await page.addStyleTag({ content: ANCHA });
    await revelar(page);
    await boton(page, 'Comprobar paso a paso').click();
    await dosFotogramas(page);
    await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
    expect(await auditar(page)).toEqual([]);
  });
});

// R1-01: en referencias no hay una variable i.
for (const variante of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
  test(`R1-01 la comprobación dice «índice» y no nombra i (${variante})`, async ({ page }) => {
    await abrir(page, ruta('referencias', variante));
    await paso(page).fill('3');
    const comprobacion = region(page, 'Diagrama').getByText(/^\s*Comprobación/);
    await expect(comprobacion).toContainText('índice');
    await expect(comprobacion).not.toContainText(/(?<![\p{L}])i(?![\p{L}])/u);
  });
}

// R1-05: a 320 px las flechas no salen del panel del diagrama.
for (const [capitulo, variante] of [['indices', 'ultimo'], ['indices', 'primero'], ['indices', 'fuera'], ['referencias', 'alias'], ['referencias', 'copia']] as const) {
  test(`R1-05 las flechas quedan dentro del diagrama a 320px (${capitulo}/${variante})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir(page, ruta(capitulo, variante));
    await sinPausa(page);
    for (const t of ['85', '100', '115', '140']) {
      await tamano(page, t);
      for (const p of ['2', '3']) {
        await paso(page).fill(p);
        await dosFotogramas(page);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
        const fuera = await region(page, 'Diagrama').evaluate((s) => {
          const panel = s.getBoundingClientRect();
          return [...s.querySelectorAll<SVGPathElement>('path[data-flecha]')].flatMap((f) => {
            const r = f.getBoundingClientRect();
            const medio = parseFloat(getComputedStyle(f).strokeWidth) / 2;
            const sobra = Math.max(panel.left - (r.left - medio), r.right + medio - panel.right);
            return sobra > 0.5 ? [`${f.dataset.flecha}: ${sobra.toFixed(1)} px`] : [];
          });
        });
        expect.soft(fuera, `${t} %, línea ${p}`).toEqual([]);
      }
    }
  });
}

// R1-06 y R2-6: una tecla mantenida o un doble clic no cruzan la pausa.
for (const [capitulo, variante, pausa] of [['tipos', 'texto', 1], ['indices', 'ultimo', 2], ['referencias', 'copia', 2]] as const) {
  for (const tecla of ['ArrowRight', 'Enter', 'Space'] as const) {
    test(`R2-6 ${tecla} mantenida no cruza la pausa (${capitulo})`, async ({ page }) => {
      await abrir(page, ruta(capitulo, variante));
      if (tecla !== 'ArrowRight') await ejecutar(page).focus();
      for (let i = 0; i < 8; i += 1) await page.keyboard.down(tecla);
      await page.keyboard.up(tecla);
      await dosFotogramas(page);
      expect(await cursor(page)).toBeLessThanOrEqual(pausa);
      await expect(boton(page, 'Pausar')).toHaveCount(0);
    });
  }
  for (const clics of [2, 3]) {
    test(`R1-06 ${clics} clics seguidos en «Ejecutar línea» no cruzan la pausa (${capitulo})`, async ({ page }) => {
      await abrir(page, ruta(capitulo, variante));
      await paso(page).fill(String(pausa - 1));
      await ejecutar(page).click({ clickCount: clics, delay: 30 });
      await dosFotogramas(page);
      expect(await cursor(page)).toBe(pausa);
    });
  }
}

const VENTANAS = [[1920, 1080], [1366, 768], [1280, 720], [1024, 768], [390, 844]] as const;
/** Doble clic en el centro y junto al borde inferior, donde al cambiar la vista suele haber otro control. */
async function dobleClic(boton_: Locator, bajo: boolean) {
  // El ratón solo pulsa dentro de la ventana: primero se trae el botón a la vista.
  await boton_.scrollIntoViewIfNeeded();
  await expect(boton_).toBeInViewport({ ratio: 1 });
  const b = (await boton_.boundingBox())!;
  await boton_.page().mouse.dblclick(b.x + b.width / 2, bajo ? b.y + b.height - 3 : b.y + b.height / 2, { delay: 30 });
}

for (const [ancho, alto] of VENTANAS) {
  // R2-4
  test(`R2-4 doble clic en «Iniciar evaluación» deja el foco en la pregunta (${ancho}px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const [capitulo, bajo] of [['tipos', false], ['tipos', true], ['referencias', false], ['referencias', true]] as const) {
      await page.goto('./');
      await page.evaluate(() => sessionStorage.clear());
      await page.goto('about:blank');
      await abrir(page, ruta(capitulo));
      await desplegar(page);
      await dobleClic(boton(page, 'Iniciar evaluación'), bajo);
      await dosFotogramas(page);
      await expect.soft(page.locator(':focus'), `${capitulo} ${bajo ? 'borde' : 'centro'}`).toHaveClass(/pregunta-prediccion/);
      await expect.soft(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
    }
  });

  // R2-5
  test(`R2-5 doble clic en «Confirmar revelación» no abre las alternativas (${ancho}px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const bajo of [false, true]) {
      await page.goto('about:blank');
      await abrir(page, evaluacion('tipos', '01'));
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await opciones(page).getByRole('radio').first().check();
      await boton(page, 'Revelar respuesta').click();
      await dobleClic(boton(page, 'Confirmar revelación'), bajo);
      await dosFotogramas(page);
      await expect(boton(page, 'Nueva predicción')).toBeVisible();
      await expect.soft(region(page, 'Predicción').locator('details'), bajo ? 'borde' : 'centro').not.toHaveAttribute('open', '');
      await expect.soft(page.locator('summary:focus')).toHaveCount(0);
    }
  });

  // R2-4/5, misma regla: el segundo clic de «Salir» no vuelve a entrar ni toca otro control.
  test(`R2-4 doble clic en «Salir de la evaluación» no actúa sobre otro control (${ancho}px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const bajo of [false, true]) {
      await page.goto('about:blank');
      await abrir(page, evaluacion('indices', '01'));
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      await revelar(page);
      await desplegar(page);
      await dobleClic(boton(page, 'Salir de la evaluación'), bajo);
      await dosFotogramas(page);
      await expect.soft(page, bajo ? 'borde' : 'centro').toHaveURL(/modo=presentacion/);
      await expect.soft(page.locator('dialog:modal')).toHaveCount(0);
      await expect.soft(page.locator('select:focus')).toHaveCount(0);
    }
  });
}

// R2-7: tras revelar, el foco va a la elección y su causa; sin elección, a la respuesta.
for (const capitulo of ['tipos', 'indices', 'referencias'] as const) {
  for (const elige of [true, false]) {
    test(`R2-7 foco tras revelar ${elige ? 'con' : 'sin'} elección (${capitulo})`, async ({ page }) => {
      await abrir(page, evaluacion(capitulo, '01'));
      if (elige) await opciones(page).getByRole('radio').first().check();
      await revelar(page);
      await expect(page.locator(':focus')).toContainText(elige ? /^Elegiste:/ : /^Respuesta:/);
    });
  }
}

// R3-5: cerrar el enlace manual no pierde el foco.
for (const [ancho, alto] of [[390, 844], [320, 640], [1280, 720]] as const) {
  for (const gesto of ['botón', 'Escape'] as const) {
    test(`R3-5 foco tras cerrar el enlace manual con ${gesto} (${ancho}px)`, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
      });
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('tipos', 'texto'));
      await desplegar(page);
      await boton(page, 'Copiar enlace').click();
      await expect(page.getByRole('textbox')).toBeVisible();
      // Bajo 700 px se recoge el menú: el botón que abrió el enlace queda oculto.
      await desplegar(page, false);
      if (gesto === 'botón') await boton(page, 'Cerrar enlace').click();
      else await page.keyboard.press('Escape');
      await expect(page.getByRole('textbox')).toHaveCount(0);
      expect(await sinFoco(page)).toBe(false);
    });
  }
}

// R3-6: el selector de variante muestra el índice completo.
for (const t of ['100', '140']) {
  test(`R3-6 a 320px al ${t} % el selector no recorta la variante elegida`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const v of VARIANTES) {
      await page.goto('about:blank');
      await abrir(page, ruta(v.capitulo, v.variante));
      await tamano(page, t);
      await desplegar(page);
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
      expect.soft(falta, `${v.nombre} «${v.etiqueta}»: píxeles que faltan (VERSIONES ${VERSIONES[v.nombre]})`).toBeLessThan(0.5);
    }
  });
}
