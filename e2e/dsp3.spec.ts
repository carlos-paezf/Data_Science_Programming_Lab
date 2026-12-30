// DSP-3: arreglos, matrices y tablas. Los enlaces dibujados son la procedencia de NumPy y pandas, la salida es la
// real y «Sigue» se ve en todos los pasos. Los casos salen de tests/fixtures/, sin nombrar ninguno en las reglas.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { matriz3, referencia3 } from '../tests/apoyo';
import { abrir, casos, casosBanco, conDatos, esperarSalida, expect, paso, principal, region, reposar, ruta, tamano, test } from './apoyo';
import { auditar } from './auditoria';

const VENTANAS = [[1280, 720], [390, 844]] as const;
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const almacenado = (page: Page) => page.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), Object.entries(sessionStorage).sort()]));
/** «N1[0,2]» de la referencia es «N1:0,2» en los atributos; un número sin objeto es «total» y «:». */
const enRef = (rotulo: string) => (rotulo === 'total' ? ':' : rotulo.replace(/\[(.*)\]$/, ':$1'));

/** Lo que se ve: enlaces de cada celda, desbordes de texto y sitio de «Sigue» y del diagrama. */
const medir = (page: Page) =>
  page.evaluate(() => {
    const visible = (e: Element) => e.checkVisibility({ visibilityProperty: true });
    const lienzo = document.querySelector('.lienzo')!;
    const estructura = lienzo.querySelector('.estructura')!;
    const caja = lienzo.getBoundingClientRect();
    const dentro = [...estructura.querySelectorAll('*')].filter(visible).map((e) => e.getBoundingClientRect());
    const sigue = [...document.querySelectorAll('.panel-fase .sigue-linea')].filter(visible).at(-1)?.getBoundingClientRect();
    const barra = document.querySelector('.barra')!.getBoundingClientRect();
    return {
      enlaces: Object.fromEntries([...estructura.querySelectorAll('[data-de]')].filter(visible).map((e) => [e.getAttribute('data-ref')!, e.getAttribute('data-de')!.split(' ')])),
      grupos: [...estructura.querySelectorAll('[data-grupo]')].filter(visible).map((e) => e.getAttribute('data-grupo')!.split(' ')),
      cambiadas: [...estructura.querySelectorAll('.celda.cambio')].map((e) => e.getAttribute('data-ref')!).sort(),
      leidas: [...estructura.querySelectorAll('.celda.lee')].map((e) => e.getAttribute('data-ref')!).sort(),
      sobraDerecha: Math.max(...dentro.map((r) => r.right)) - caja.right,
      sobraAbajo: Math.max(...dentro.map((r) => r.bottom)) - caja.bottom,
      // Rótulos de fila y columna a menos de 4 px del canto de su grupo (el borde mide 2).
      pegados: [...estructura.querySelectorAll('.matriz .eje')].filter(visible).flatMap((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const t = r.getBoundingClientRect();
        return [...estructura.querySelectorAll('.grupo')].map((g) => g.getBoundingClientRect())
          .filter((g) => t.right > g.left && t.left < g.right && t.bottom > g.top && t.top < g.bottom)
          .filter((g) => t.left - g.left < 4 || g.right - t.right < 4 || t.top - g.top < 2)
          .map((g) => `${e.textContent}: ${[t.left - g.left, g.right - t.right, t.top - g.top].map(Math.round)}`);
      }),
      // Un operador está dentro de un grupo o fuera, nunca sobre su canto lateral.
      sobreCanto: [...estructura.querySelectorAll('.matriz .operador')].filter(visible).flatMap((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const t = r.getBoundingClientRect();
        return [...estructura.querySelectorAll('.grupo')].map((g) => g.getBoundingClientRect())
          .filter((g) => t.bottom > g.top && t.top < g.bottom && [g.left, g.right].some((x) => t.left < x + 1 && t.right > x - 1))
          .map((g) => `${e.textContent}: ${[t.left, t.right, g.left, g.right].map(Math.round)}`);
      }),
      cortados: [...estructura.querySelectorAll<HTMLElement>('.celda, .celda .valor, .nombre')].filter((e) => visible(e) && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      pagina: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      sigue: sigue ? { arriba: sigue.top, hueco: barra.top - sigue.bottom } : null,
      renglones: Math.max(...[...document.querySelectorAll('[data-linea] code')].map((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.bottom / 6))).size;
      })),
    };
  });

/** Los enlaces que tiene que haber tras el paso `p`: los de la referencia, acumulados. */
const enlacesDe = (nombre: string, p: number) =>
  Object.fromEntries(
    referencia3.variantes.find((v) => `${v.capitulo}/${v.variante}` === nombre)!.pasos.slice(0, p)
      .flatMap((x) => Object.entries(x.procedencia).map(([destino, origenes]) => [enRef(destino), origenes.map(enRef)] as const)),
  );

test('nueve casos y 31 variantes en el índice, los enlaces, la matriz y la referencia', { tag: '@critico' }, async ({ page }) => {
  expect(capitulos).toHaveLength(9);
  expect(casos).toHaveLength(31);
  const publicadas = capitulos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`)).sort();
  expect(casos.map((c) => c.nombre).sort()).toEqual(publicadas);
  expect(matriz3.map((m) => `${m.capitulo}/${m.variante}`).sort()).toEqual(referencia3.variantes.map((v) => `${v.capitulo}/${v.variante}`).sort());
  expect(conDatos).toHaveLength(9);
  await page.goto('./');
  await expect(page.locator('.tarjetas > li')).toHaveCount(9);
  const tema = page.getByRole('region', { name: 'Arreglos, matrices y tablas', exact: true });
  await expect(tema.locator('.tarjetas > li')).toHaveCount(3);
  for (const c of capitulos) {
    await page.goto(`./#/caso/${c.id}`);
    await expect(page.getByRole('heading', { level: 1, name: c.titulo, exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Variante', exact: true }).locator('option')).toHaveCount(c.variantes.length);
  }
});

// Una por caso, y la serie vacía.
const ESENCIALES = ['vector/arreglo-doble', 'ejes/eje-0', 'seleccion/desde-80', 'seleccion/desde-95'];
for (const [ancho, alto] of VENTANAS) {
  for (const ancha of [false, true]) {
    test.describe(`${ancho}×${alto}${ancha ? ' con fuente ancha' : ''}`, () => {
      test.use({ viewport: { width: ancho, height: alto }, bypassCSP: ancha });
      for (const c of conDatos) {
        test(`enlaces, salida, geometría y «Sigue» en cada paso: ${c.nombre}`, { tag: ESENCIALES.includes(c.nombre) ? '@critico' : [] }, async ({ page }) => {
          await abrir(page, ruta(c.capitulo, c.variante));
          if (ancha) await page.addStyleTag({ content: ANCHA });
          const antes = await almacenado(page);
          for (let p = 0; p <= c.pasos; p += 1) {
            if (p) await principal(page).click();
            await expect(paso(page)).toHaveValue(String(p));
            await reposar(page);
            const m = await medir(page);
            const donde = `paso ${p}`;
            const enlaces = enlacesDe(c.nombre, p);
            expect.soft(m.enlaces, `${donde}: enlaces`).toEqual(enlaces);
            const actual = p ? referencia3.variantes.find((v) => v.capitulo === c.capitulo && v.variante === c.variante)!.pasos[p - 1]!.procedencia : {};
            expect.soft(m.cambiadas, `${donde}: celdas escritas`).toEqual(Object.keys(actual).map(enRef).sort());
            expect.soft(m.leidas, `${donde}: celdas leídas`).toEqual([...new Set(Object.values(actual).flat().map(enRef))].sort());
            // Los grupos de una suma son los orígenes de cada resultado.
            if (m.grupos.length) expect.soft(m.grupos, `${donde}: grupos`).toEqual(Object.values(enlaces));
            expect.soft(m.sobraDerecha, `${donde}: cabe a lo ancho`).toBeLessThanOrEqual(0.5);
            expect.soft(m.sobraAbajo, `${donde}: cabe a lo alto`).toBeLessThanOrEqual(0.5);
            expect.soft(m.cortados, `${donde}: valores enteros`).toEqual([]);
            expect.soft(m.sobreCanto, `${donde}: operadores fuera del canto de un grupo`).toEqual([]);
            expect.soft(m.pegados, `${donde}: rótulos separados del borde de su grupo`).toEqual([]);
            expect.soft(m.pagina, `${donde}: sin desplazamiento horizontal`).toBeLessThanOrEqual(0);
            if (!ancha) expect.soft(m.renglones, `${donde}: cada línea, en dos renglones como mucho`).toBeLessThanOrEqual(2);
            if (p > 0 && p < c.pasos) {
              expect.soft(m.sigue, `${donde}: hay «Sigue»`).not.toBeNull();
              expect.soft(m.sigue!.arriba, `${donde}: «Sigue» a la vista`).toBeGreaterThanOrEqual(0);
              expect.soft(m.sigue!.hueco, `${donde}: «Sigue» sobre la barra`).toBeGreaterThanOrEqual(0);
            }
            await esperarSalida(page, c, p);
            await expect(page.locator('input[name="prediccion"], [role="radiogroup"]'), `${donde}: sin preguntas`).toHaveCount(0);
            expect.soft(await auditar(page), `${donde}: contraste`).toEqual([]);
          }
          expect(await almacenado(page), 'Presentación no guarda ni borra').toBe(antes);
        });
      }
    });
  }
}

for (const ancha of [false, true]) test.describe(`texto al 140 % en teléfono${ancha ? ' con fuente ancha' : ''}`, () => {
  test.use({ viewport: { width: 390, height: 844 }, bypassCSP: ancha });
  for (const c of conDatos) {
    test(`«Sigue» a la vista y sin desborde: ${c.nombre}`, async ({ page }) => {
      await abrir(page, ruta(c.capitulo, c.variante));
      if (ancha) await page.addStyleTag({ content: ANCHA });
      await tamano(page, '140');
      for (let p = 1; p <= c.pasos; p += 1) {
        await principal(page).click();
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        const m = await medir(page);
        expect.soft(m.pagina, `paso ${p}`).toBeLessThanOrEqual(0);
        expect.soft(m.sobraDerecha, `paso ${p}: cabe a lo ancho`).toBeLessThanOrEqual(0.5);
        expect.soft(m.cortados, `paso ${p}: valores enteros`).toEqual([]);
        expect.soft(m.sobreCanto, `paso ${p}: operadores fuera del canto de un grupo`).toEqual([]);
        expect.soft(m.pegados, `paso ${p}: rótulos separados del borde de su grupo`).toEqual([]);
        if (p < c.pasos) {
          expect.soft(m.sigue!.arriba, `paso ${p}: «Sigue» a la vista`).toBeGreaterThanOrEqual(0);
          expect.soft(m.sigue!.hueco, `paso ${p}: «Sigue» sobre la barra`).toBeGreaterThanOrEqual(0);
        }
      }
    });
  }
});

for (const c of conDatos) {
  test(`el lector de pantalla recibe los mismos enlaces en texto, sin los rótulos del dibujo: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante));
    await expect(page.locator('.lienzo')).toHaveAttribute('aria-hidden', 'true');
    const texto = region(page, 'Diagrama').locator('> .sr-only');
    const pasos = referencia3.variantes.find((v) => v.capitulo === c.capitulo && v.variante === c.variante)!.pasos;
    let anterior = '';
    for (let p = 1; p <= c.pasos; p += 1) {
      await principal(page).click();
      await expect(paso(page)).toHaveValue(String(p));
      const ahora = (await texto.textContent())!;
      expect(ahora, `paso ${p}: el texto cambia con el estado`).not.toBe(anterior);
      anterior = ahora;
      // Cada resultado de una operación, con su valor según NumPy o pandas.
      for (const d of pasos[p - 1]!.datos) for (const x of [...(d.valores ?? d.celdas ?? []), ...(d.columnas ?? []).flatMap((k) => k.valores)]) {
        const escrito = typeof x === 'boolean' ? (x ? 'True' : 'False') : String(x);
        expect(ahora, `paso ${p}: ${escrito}`).toContain(escrito);
      }
    }
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    await cdp.detach();
    const leidos = nodes.filter((n) => !n.ignored).map((n) => String(n.name?.value ?? ''));
    // Los títulos de panel (`Rotulo`) son de todos los casos; el diagrama no añade ninguna otra palabra en mayúsculas.
    const titulos = (await page.locator('.rotulo-seccion').allTextContents()).map((t) => t.toUpperCase());
    expect(leidos.filter((t) => /(?<!\p{L})\p{Lu}{4,}(?!\p{L})/u.test(t) && !titulos.includes(t.replace(/\.$/, ''))), 'nada más llega en mayúsculas').toEqual([]);
  });
}

// Los ejemplares del banco llevan cada medida a su tope (LIMITES_DATOS): lo que cabe aquí cabe en cualquier caso admitido.
const conArreglosEnBanco = casosBanco.filter((c) => c.codigo.some((l) => l.startsWith('import ')) && !c.capitulo.startsWith('barrido-'));
for (const [ancho, alto] of [...VENTANAS, [320, 640]] as const) {
  for (const c of conArreglosEnBanco) {
    test(`en los topes, valores y nombres enteros y sin desborde a ${ancho}×${alto}: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante));
      for (let p = 1; p <= c.pasos; p += 1) {
        await principal(page).click();
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        const m = await medir(page);
        expect.soft(m.cortados, `paso ${p}: valores enteros`).toEqual([]);
        expect.soft(m.pagina, `paso ${p}: sin desplazamiento horizontal`).toBeLessThanOrEqual(0);
        expect.soft(m.sobraDerecha, `paso ${p}: cabe a lo ancho`).toBeLessThanOrEqual(0.5);
        expect.soft(m.sobraAbajo, `paso ${p}: cabe a lo alto`).toBeLessThanOrEqual(0.5);
        await esperarSalida(page, c, p);
      }
    });
  }
}

for (const [ancho, alto] of VENTANAS) for (const letra of ['', ' con letra fija ancha']) {
  test(`índice a ${ancho}×${alto}${letra}: el ejemplo de una tarjeta no parte líneas en escritorio ni, con arreglos o tablas, pasa de dos renglones`, { tag: '@critico' }, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('./');
    await expect(page.locator('.previa')).toHaveCount(capitulos.length);
    // La letra fija de Linux es más ancha que la de Windows: sin esto, el fallo solo se ve al publicar.
    if (letra) await page.evaluate((mono) => {
      for (const e of [document.documentElement, ...document.querySelectorAll<HTMLElement>('.dspl')]) e.style.setProperty('--mono', mono);
    }, '"DejaVu Sans Mono", "Courier New", monospace');
    await reposar(page);
    const tarjetas = await page.locator('.previa').evaluateAll((es) => es.map((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const alturas = [...r.getClientRects()].filter((x) => x.width > 0).map((x) => x.top + x.height / 2).sort((a, b) => a - b);
      return { texto: e.textContent!, lineas: e.querySelectorAll('code').length, renglones: alturas.filter((y, i) => !i || y - alturas[i - 1]! > 6).length };
    }));
    for (const [i, t] of tarjetas.entries()) {
      if (conDatos.some((c) => c.capitulo === capitulos[i]!.id)) expect.soft(t.renglones, t.texto).toBeLessThanOrEqual(2);
      if (ancho === 1280) expect.soft(t.renglones, `${t.texto}: una línea, un renglón`).toBe(t.lineas);
    }
  });
}

test('una línea de código partida continúa con sangría, menor que la de un bloque y sin tocar el primer renglón', async ({ page }) => {
  const bordes = (l: string) => page.locator(`[data-linea="${l}"] > code`).evaluate((e) => {
    const r = document.createRange();
    r.selectNodeContents(e);
    const cajas = [...r.getClientRects()].filter((x) => x.width > 0);
    const inicio = Math.min(...cajas.filter((x) => Math.abs(x.top - cajas[0]!.top) < 6).map((x) => x.left));
    const resto = cajas.filter((x) => x.top - cajas[0]!.top > 6).map((x) => x.left);
    return { inicio, continua: resto.length ? Math.min(...resto) : null };
  });
  for (const c of conDatos) {
    await abrir(page, ruta(c.capitulo, c.variante));
    for (const [i] of c.codigo.entries()) {
      const { inicio, continua } = await bordes(`L${i + 1}`);
      expect(Math.abs(inicio - (await bordes('L1')).inicio), `${c.nombre} L${i + 1}: arranca donde las demás`).toBeLessThan(1);
      if (continua !== null) expect(continua - inicio, `${c.nombre} L${i + 1}`).toBeGreaterThan(12);
    }
  }
  // Un bloque de verdad sigue entrando más que una continuación.
  const conBloque = casos.find((c) => c.codigo.some((l) => l.startsWith('    ')))!;
  await abrir(page, ruta(conBloque.capitulo, conBloque.variante));
  const dentro = conBloque.codigo.findIndex((l) => l.startsWith('    ')) + 1;
  expect((await bordes(`L${dentro}`)).inicio - (await bordes('L1')).inicio).toBeGreaterThan(35);
});

// La letra fija del sistema cambia de ancho: 0,586 em la de Windows, 0,6 em o algo más en Linux y macOS.
for (const c of conDatos) {
  test(`390×844 con letra fija de 0,6 em: cada línea, en dos renglones como mucho: ${c.nombre}`, { tag: ESENCIALES.includes(c.nombre) ? '@critico' : [] }, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta(c.capitulo, c.variante));
    await page.evaluate(() => document.documentElement.style.setProperty('--mono', '"Courier New", monospace'));
    await page.locator('.dspl').first().evaluate((e: HTMLElement) => e.style.setProperty('--mono', '"Courier New", monospace'));
    for (let p = 1; p <= c.pasos; p += 1) {
      await principal(page).click();
      await expect(paso(page)).toHaveValue(String(p));
      await reposar(page);
      expect.soft((await medir(page)).renglones, `paso ${p}`).toBeLessThanOrEqual(2);
    }
    await expect(page.locator('[data-linea="L1"] code')).toHaveCSS('font-family', /Courier New/);
  });
}
