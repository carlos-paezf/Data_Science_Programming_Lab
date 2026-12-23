// Una regresión por hallazgo de docs/hallazgos.md, «DSP-1.1 · Ronda 2».
import type { Locator, Page } from '@playwright/test';
import { abrir, BASES, boton, desplegar, ejecutar, expect, opciones, paso, region, revelar, ruta, sinPausa, test } from './apoyo';
import { evaluacion, variante, VARIANTES } from './contrato';

const fotograma = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const reposar = async (page: Page) => {
  await fotograma(page);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await fotograma(page);
};

// ---- R1-07 y R1-08: flechas fotograma a fotograma (por píxeles, sea cual sea la técnica de animación) ----
type Punto = [number, number];
/** Puntos a lo largo de cada flecha, en coordenadas de la ventana. */
const puntos = (raiz: Locator) =>
  raiz.locator('path[data-flecha]').evaluateAll((trazos) =>
    (trazos as SVGPathElement[]).map((t) => {
      const m = t.getScreenCTM()!;
      const largo = t.getTotalLength();
      return {
        nombre: t.dataset.flecha!,
        puntos: [0.15, 0.3, 0.45, 0.6, 0.75].map((f) => {
          const p = t.getPointAtLength(largo * f).matrixTransform(m);
          return [p.x, p.y] as [number, number];
        }),
      };
    }),
  );
/** Para cada punto, si hay trazo cian a 3 px o menos. */
const encendidos = async (page: Page, lista: Punto[], conRealce = false) =>
  page.evaluate(async ([b64, ps, realce]) => {
    const bytes = Uint8Array.from(atob(b64 as string), (c) => c.charCodeAt(0));
    const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    return (ps as [number, number][]).map(([x, y]) => {
      const d = g.getImageData(Math.round(x) - 3, Math.round(y) - 3, 7, 7).data;
      for (let i = 0; i < d.length; i += 4) if (d[i]! < 150 && d[i + 1]! > 140 && d[i + 2]! > 140) return true;
        // Un realce claro que recorre el trazo también es flecha a la vista.
        else if (realce && d[i]! > 200 && d[i + 1]! > 200 && d[i + 2]! > 200) return true;
      return false;
    });
  }, [(await page.screenshot()).toString('base64'), lista, conRealce] as const);

/** Pulsa y detiene las animaciones antes de que avancen; entrega cada fotograma. */
async function fotogramas(page: Page, control: Locator, mirar: (t: number) => Promise<void>) {
  await control.evaluate(async (e: HTMLElement) => {
    e.click();
    await Promise.resolve();
    document.getAnimations().forEach((a) => a.pause());
  });
  for (let t = 0; t <= 1200; t += 60) {
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
    await mirar(t);
  }
}

/** Las flechas que ya existían deben verse en todos los fotogramas del paso. */
async function flechasQuietas(page: Page, raiz: Locator, control: Locator) {
  await reposar(page);
  const antes = await puntos(raiz);
  expect(antes.length, 'hay flechas antes del paso').toBeGreaterThan(0);
  const todos = antes.flatMap((f) => f.puntos);
  const base = await encendidos(page, todos);
  expect(base.filter(Boolean).length, 'la medida ve las flechas en reposo').toBeGreaterThanOrEqual(antes.length * 4);
  const perdidas: string[] = [];
  await fotogramas(page, control, async (t) => {
    const ahora = await encendidos(page, todos, true);
    let i = 0;
    for (const f of antes) {
      const deBase = f.puntos.map((_, k) => base[i + k]!);
      const vistos = f.puntos.filter((_, k) => deBase[k] && ahora[i + k]).length;
      if (vistos < deBase.filter(Boolean).length) perdidas.push(`${t} ms ${f.nombre}: ${vistos}/${deBase.filter(Boolean).length}`);
      i += f.puntos.length;
    }
  });
  expect(perdidas, 'fotogramas con la flecha incompleta').toEqual([]);
}

async function antesDe(page: Page, v: string, p: number) {
  await abrir(page, ruta('referencias', v));
  await sinPausa(page);
  await paso(page).fill(String(p));
  await reposar(page);
}

for (const v of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
  test(`R1-07 la flecha existente sigue a la vista durante L3 (${v})`, async ({ page }) => {
    await antesDe(page, v, 2);
    await flechasQuietas(page, region(page, 'Diagrama'), ejecutar(page));
    await expect(paso(page)).toHaveValue('3');
  });
}
for (const [v, otro] of [['alias', 'Comparar con copy()'], ['copia', 'Comparar con asignación']] as const) {
  test(`R1-07 la flecha sigue a la vista durante L3 en la comparación (desde ${v})`, async ({ page }) => {
    await antesDe(page, v, 3);
    await boton(page, otro).click();
    await boton(page, 'Volver a L2').click();
    const dialogo = page.locator('dialog:modal');
    await flechasQuietas(page, dialogo, dialogo.getByRole('button', { name: /^(Ejecutar línea 3|Avanzar)/ }).first());
  });
}

for (const v of ['alias', 'copia']) {
  for (const [linea, nombre] of [[1, 'cupos'], [2, 'prueba']] as const) {
    test(`R1-08 la flecha de ${nombre} no aparece antes que su nombre (L${linea}, ${v})`, async ({ page }) => {
      await antesDe(page, v, linea - 1);
      // Posición final de la flecha: se ejecuta, se mide en reposo y se retrocede.
      await ejecutar(page).click();
      await reposar(page);
      const destino = (await puntos(region(page, 'Diagrama'))).find((f) => f.nombre === nombre)!.puntos;
      await boton(page, 'Retroceder').click();
      await reposar(page);
      const ocupado = await encendidos(page, destino);
      const libres = destino.filter((_, i) => !ocupado[i]);
      expect(libres.length, 'quedan puntos propios de la flecha nueva').toBeGreaterThanOrEqual(2);
      const sueltos: string[] = [];
      await fotogramas(page, ejecutar(page), async (t) => {
        const flecha = (await encendidos(page, libres)).filter(Boolean).length;
        const opacidad = await region(page, 'Diagrama').locator(`[data-nombre="${nombre}"]`).evaluate((e) => {
          let o = 1;
          for (let a: Element | null = e; a; a = a.parentElement) o *= parseFloat(getComputedStyle(a).opacity);
          return o;
        });
        if (flecha > 0 && opacidad < 0.1) sueltos.push(`${t} ms: flecha visible con el nombre a ${opacidad.toFixed(2)}`);
      });
      expect(sueltos).toEqual([]);
    });
  }
}

// ---- R2-8: antes de ejecutar y en la pausa, las variantes con el mismo código no se distinguen ----
/** Variantes cuyo programa solo difiere en los datos. tipos/texto tiene otro código y queda fuera. */
const HERMANAS = [
  ['tipos/invalido', 'tipos/entero'],
  ['indices/ultimo', 'indices/fuera', 'indices/primero', 'indices/vacia'],
  ['referencias/alias', 'referencias/alias-fuera'],
  ['referencias/copia', 'referencias/copia-fuera'],
];
/** DOM sin lo que es propio del programa: código, datos, enunciados, nombres de versión y geometría de las flechas. */
const estructura = (page: Page, conDiagrama: boolean) =>
  page.locator('#root').evaluate((raiz, diagrama) => {
    const copia = raiz.cloneNode(true) as Element;
    const fuera = ['code', '.consigna', '.pregunta-prediccion', '.prediccion', '.sr-only', '.previstos ul', '.evidencia', 'option', '.version', '.rotulo-evaluacion', 'svg.flechas'];
    // En la pausa los datos ya están en el diagrama y su forma depende de ellos (una lista vacía no tiene celdas).
    if (!diagrama) fuera.push('.lienzo');
    copia.querySelectorAll(fuera.join(',')).forEach((e) => e.replaceChildren());
    copia.querySelectorAll('*').forEach((e) => {
      for (const a of [...e.attributes]) {
        if (['id', 'for', 'style', 'd', 'value', 'href', 'max', 'name', 'aria-describedby', 'aria-labelledby', 'aria-controls'].includes(a.name)) e.removeAttribute(a.name);
        else if (a.name === 'data-hueco' && e.closest('.evidencia')) e.removeAttribute(a.name);
      }
    });
    // Solo se neutralizan los datos citados y los números, dentro de textos y atributos; las palabras se comparan.
    const neutro = (t: string) => t.replace(/(["'])[^"']*\1/g, 'S').replace(/-?\d+/g, 'N');
    const textos = document.createTreeWalker(copia, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) textos.currentNode.textContent = neutro(textos.currentNode.textContent!);
    copia.querySelectorAll('*').forEach((e) => {
      // Los atributos de SVG no llevan datos y alterarlos (viewBox) es un error.
      if (e instanceof SVGElement) return;
      for (const a of [...e.attributes]) if (a.name !== 'class') e.setAttribute(a.name, neutro(a.value));
    });
    return copia.innerHTML.replace(/></g, '>\n<').split('\n');
  }, conDiagrama);
/** Tamaño de los huecos reservados. Se excluyen las cajas que miden según los datos (línea de código, enunciado,
 * diagrama): `paradas = []` ocupa menos que la lista llena. */
const cajas = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-linea] p, .pie, .notas, .resultados, .salida')].map((e, i) => {
        const r = e.getBoundingClientRect();
        return [`${i} ${e.closest('[data-linea]')?.getAttribute('data-linea') ?? ''} ${e.className}`, [r.width, r.height].map((n) => Math.round(n * 2) / 2)];
      }),
    ),
  );
const diferencias = (a: string[], b: string[]) => {
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length) && out.length < 4; i += 1) if (a[i] !== b[i]) out.push(`${a[i]}  ≠  ${b[i]}`);
  return out;
};

async function llevar(page: Page, nombre: string, modoCaso: string, enPausa: boolean, base = '') {
  const v = variante(nombre);
  await page.goto('about:blank');
  await abrir(page, modoCaso === 'evaluacion' ? evaluacion(v.capitulo, v.version, base) : ruta(v.capitulo, v.variante, modoCaso, base));
  // La evaluación bloqueada abre en la pausa: el paso se fija siempre.
  await paso(page).fill(String(enPausa ? v.pausa : 0));
  await reposar(page);
  // Guardar la sesión bloqueada impediría abrir la versión siguiente.
  if (modoCaso === 'evaluacion') await page.evaluate(() => sessionStorage.clear());
}

// Publicación: solo DOM, sin medidas ni fuentes.
for (const base of BASES) {
  for (const modoCaso of ['presentacion', 'exploracion', 'evaluacion']) {
    for (const enPausa of [false, true]) {
      test(`${base ? 'subruta' : 'raíz'}: R2-8 el DOM no distingue variantes hermanas (${modoCaso}, ${enPausa ? 'pausa' : 'paso 0'})`, { tag: '@critico' }, async ({ page }) => {
        for (const [primera, ...resto] of HERMANAS) {
          await llevar(page, primera!, modoCaso, enPausa, base);
          const patron = await estructura(page, !enPausa);
          for (const otra of resto) {
            await llevar(page, otra, modoCaso, enPausa, base);
            expect.soft(diferencias(patron, await estructura(page, !enPausa)), `${primera} / ${otra}`).toEqual([]);
          }
        }
      });
    }
  }
}

for (const [ancho, alto] of [[1280, 720], [390, 844], [320, 640]] as const) {
  for (const modoCaso of ['presentacion', 'exploracion', 'evaluacion']) {
    for (const enPausa of [false, true]) {
      test(`R2-8 las cajas miden igual entre hermanas (${modoCaso}, ${enPausa ? 'pausa' : 'paso 0'}, ${ancho}px)`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        for (const [primera, ...resto] of HERMANAS) {
          await llevar(page, primera!, modoCaso, enPausa);
          const patron = await cajas(page);
          for (const otra of resto) {
            await llevar(page, otra, modoCaso, enPausa);
            expect.soft(await cajas(page), `${primera} / ${otra}`).toEqual(patron);
          }
        }
      });
    }
  }
}

// ---- R3-9: tras revelar, el diagrama no se mueve desde p* hasta el final ----
const sitio = (page: Page) =>
  region(page, 'Diagrama').evaluate((r) => {
    const y = (e: Element) => Math.round(e.getBoundingClientRect().top + window.scrollY);
    return Object.fromEntries<number>([['diagrama', y(r)], ...[...r.querySelectorAll('h2, [data-nombre], [data-caja]')].map((e): [string, number] => [e.getAttribute('data-nombre') ?? e.getAttribute('data-caja') ?? e.textContent!, y(e)])]);
  });

for (const [ancho, alto] of [[1280, 720], [1366, 768], [1920, 1080]] as const) {
  for (const v of VARIANTES) {
    test(`R3-9 el diagrama no se mueve tras revelar: ${v.nombre} a ${ancho}px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, evaluacion(v.capitulo, v.version));
      await revelar(page);
      await reposar(page);
      const patron = await sitio(page);
      const fin = v.fallo ?? v.lineas;
      const movidos: string[] = [];
      const comparar = async () => {
        await reposar(page);
        const ahora = await sitio(page);
        for (const [clave, y] of Object.entries(patron)) if (clave in ahora && Math.abs(ahora[clave]! - y) > 1) movidos.push(`L${await paso(page).inputValue()} ${clave}: ${ahora[clave]! - y} px`);
      };
      await boton(page, 'Comprobar paso a paso').click();
      await comparar();
      for (let p = Number(await paso(page).inputValue()); p < fin; p += 1) {
        await ejecutar(page).click();
        await comparar();
      }
      expect(movidos).toEqual([]);
    });
  }
}

// ---- R2-9: los parámetros de rastreo se ignoran ----
for (const parametro of ['utm_source=correo', 'utm_medium=a&utm_campaign=b', 'fbclid=abc123', 'gclid=abc123']) {
  for (const modoCaso of ['presentacion', 'exploracion', 'evaluacion']) {
    test(`R2-9 «${parametro}» no invalida el enlace en ${modoCaso}`, async ({ page }) => {
      await abrir(page, `./#/caso/tipos?modo=${modoCaso}&v=02&${parametro}`);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(page.locator('[data-linea] code')).toHaveText(variante('tipos/invalido').codigo);
    });
  }
}

// ---- Gestos táctiles: R2-10 y R3-10 ----
test.describe('táctil', () => {
  test.use({ hasTouch: true });

  for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
    test(`R2-10 corregir enseguida a la opción contigua queda marcado (${ancho}px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const capitulo of ['tipos', 'indices', 'referencias'] as const) {
        await page.goto('about:blank');
        await abrir(page, evaluacion(capitulo, '01'));
        const etiquetas = opciones(page).locator('label');
        await etiquetas.nth(1).scrollIntoViewIfNeeded();
        const a = (await etiquetas.nth(0).boundingBox())!;
        const b = (await etiquetas.nth(1).boundingBox())!;
        const x = a.x + 14;
        await page.touchscreen.tap(x, a.y + a.height - 3);
        await page.touchscreen.tap(x, b.y + 3);
        expect(b.y + 3 - (a.y + a.height - 3), 'los dos toques son cercanos').toBeLessThan(30);
        await expect.soft(opciones(page).getByRole('radio').nth(1), capitulo).toBeChecked();
        await page.evaluate(() => sessionStorage.clear());
      }
    });
  }

  for (const [ancho, alto] of [[390, 844], [320, 640], [1280, 720]] as const) {
    for (const nombre of ['tipos/texto', 'indices/ultimo', 'referencias/copia']) {
      test(`R3-10 doble toque en la pausa ejecuta una sola línea: ${nombre} a ${ancho}px`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        const v = variante(nombre);
        await abrir(page, ruta(v.capitulo, v.variante));
        await paso(page).fill(String(v.pausa));
        await reposar(page);
        const b = (await ejecutar(page).boundingBox())!;
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForTimeout(80);
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
        await fotograma(page);
        await expect(paso(page)).toHaveValue(String(v.pausa + 1));
      });
    }
  }
});

// ---- R2-11: salir en móvil no pierde el foco ----
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const gesto of ['clic', 'Enter'] as const) {
    for (const estado of ['revelada', 'revelada y avanzada'] as const) {
      test(`R2-11 «Salir de la evaluación» con ${gesto} deja un foco útil (${estado}, ${ancho}px)`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, evaluacion('indices', '01'));
        await revelar(page);
        if (estado !== 'revelada') await boton(page, 'Comprobar paso a paso').click();
        await desplegar(page);
        const salir = boton(page, 'Salir de la evaluación');
        if (gesto === 'clic') await salir.click();
        else {
          await salir.focus();
          await page.keyboard.press('Enter');
        }
        await reposar(page);
        await expect(page).toHaveURL(/modo=presentacion/);
        expect(await page.evaluate(() => document.activeElement !== document.body && (document.activeElement as HTMLElement).checkVisibility())).toBe(true);
      });
    }
  }
}
