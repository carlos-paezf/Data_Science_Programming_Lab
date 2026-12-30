// Regresiones de docs/hallazgos.md, «DSP-1.1 · Ronda 3»: R3-11, R3-12 y R1-09.
// L-1 y L-2 (Linux con DejaVu) ya los cubren comparacion.spec.ts y revision11b.spec.ts.
import type { Page } from '@playwright/test';
import { abrir, abrirDetalles, BASES, boton, ejecutar, esDelBanco, expect, paso, pasosReferencia, region, revelar, ruta, tamano, test, todos, velocidad, avanzar } from './apoyo';
import { evaluacion, VARIANTES, VARIANTES_BANCO } from './contrato';
import { formaDe } from './contenido';

const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const reposar = (page: Page) =>
  page.evaluate(async () => {
    const dos = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await dos();
    document.getAnimations().forEach((a) => a.finish());
    await dos();
  });

/** Posición en el documento (compensa el desplazamiento de contenedores) de la salida y de cada pieza del diagrama. */
const sitio = (page: Page) =>
  region(page, 'Diagrama').evaluate((diagrama) => {
    const en = (e: Element): [number, number] => {
      const r = e.getBoundingClientRect();
      let x = r.left + window.scrollX;
      let y = r.top + window.scrollY;
      for (let a = e.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        x += a.scrollLeft;
        y += a.scrollTop;
      }
      return [x, y];
    };
    const piezas: [string, Element][] = [
      ['diagrama', diagrama],
      ['Salida', diagrama.querySelector('[aria-label="Salida"]')!],
      ...[...diagrama.querySelectorAll('h2, [data-nombre], [data-caja]')].map((e): [string, Element] => [e.getAttribute('data-nombre') ?? e.getAttribute('data-caja') ?? `título ${e.textContent}`, e]),
    ];
    return Object.fromEntries(piezas.map(([clave, e]) => [clave, en(e)]));
  });
type Sitio = Awaited<ReturnType<typeof sitio>>;
/** La misma exigencia para todo: más de 1 px es un salto. */
const saltos = (pasos: [string, Sitio][]) =>
  [...new Set(pasos.flatMap(([, s]) => Object.keys(s)))].flatMap((clave) => {
    const vistos = pasos.filter(([, s]) => clave in s);
    return ([0, 1] as const).flatMap((eje) => {
      const valores = vistos.map(([, s]) => s[clave]![eje]);
      const recorrido = Math.max(...valores) - Math.min(...valores);
      return recorrido > 1 ? [`${clave} ${eje ? 'y' : 'x'}: ${Math.round(recorrido)} px (${vistos.map(([n], i) => `${n}=${Math.round(valores[i]!)}`).join(' ')})`] : [];
    });
  });

/** Recorre hasta donde deje la compuerta. En una columna empieza en 1 (C9: del 0 al 1 el diagrama puede subir). */
async function recorrer(page: Page, etiqueta: string): Promise<[string, Sitio][]> {
  const maximo = Number(await paso(page).getAttribute('max'));
  const [codigo, diagrama] = [(await region(page, 'Código').boundingBox())!, (await region(page, 'Diagrama').boundingBox())!];
  const historia: [string, Sitio][] = [];
  for (let p = codigo.x + codigo.width <= diagrama.x + 1 ? 0 : 1; p <= maximo; p += 1) {
    await paso(page).fill(String(p));
    if (Number(await paso(page).inputValue()) !== p) break;
    await reposar(page);
    historia.push([`${etiqueta}${p}`, await sitio(page)]);
  }
  return historia;
}

for (const fuente of ['normal', 'ancha'] as const) {
  test.describe(`fuente ${fuente}`, () => {
    if (fuente === 'ancha') test.use({ bypassCSP: true });

    for (const [ancho, alto] of [[1280, 720], [1363, 936], [390, 844]] as const) {
      for (const t of ['100', '140']) {
        for (const modo of ['presentacion', 'exploracion', 'evaluacion'] as const) {
          // Las 11 variantes en la combinación base (100 %, fuente normal, proyección y móvil). Las medidas reservadas
          // salen del capítulo, así que el resto de combinaciones usa una variante por capítulo.
          const base = fuente === 'normal' && t === '100' && ancho !== 1363;
          const publicadas = base ? VARIANTES : VARIANTES.filter((x) => ['tipos/invalido', 'indices/vacia', 'referencias/copia'].includes(x.nombre));
          // El banco (R16.6): en sus ventanas, con la fuente del sistema.
          for (const v of [...publicadas, ...(fuente === 'normal' && ancho !== 1363 ? VARIANTES_BANCO : [])]) {
            test(`R3-11/12 salida y diagrama quietos: ${v.nombre}, ${modo}, ${ancho}×${alto}, ${t} %, ${fuente}`, async ({ page }) => {
              await page.setViewportSize({ width: ancho, height: alto });
              await abrir(page, modo === 'evaluacion' ? evaluacion(v.capitulo, v.version) : ruta(v.capitulo, v.variante, modo));
              if (fuente === 'ancha') await page.addStyleTag({ content: ANCHA });
              await tamano(page, t);
              expect.soft(saltos(await recorrer(page, 'L')), 'entre pasos').toEqual([]);
              if (modo === 'presentacion') return;
              await paso(page).fill(String(v.pausa));
              await revelar(page);
              await reposar(page);
              const despues: [string, Sitio][] = [['respondida', await sitio(page)]];
              despues.push(...(await recorrer(page, 'L')));
              expect.soft(saltos(despues), 'después de responder').toEqual([]);
            });
          }
        }
      }
    }
  });
}

// ---- R1-09: el contador de nombres no se adelanta al nombre ----
/** Píxeles que se apartan del tono dominante: sirve aunque el valor anterior se dibuje encima del nuevo. */
const tinta = (page: Page, png: Buffer) =>
  page.evaluate(async (b64) => {
    const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    const luz: number[] = [];
    for (let i = 0; i < d.length; i += 4) luz.push(0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!);
    const fondo = [...luz].sort((a, b) => a - b)[Math.floor(luz.length / 2)]!;
    return luz.map((v) => (Math.abs(v - fondo) > 60 ? 1 : 0));
  }, png.toString('base64'));
const distancia = (a: number[], b: number[]) => a.reduce((s, v, i) => s + Math.abs(v - (b[i] ?? 0)), 0);

for (const variante of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
  for (const v of ['1', '0.5'] as const) {
    test(`R1-09 el contador no se adelanta al nombre en L2 (${variante}, ${v}×)`, async ({ page }) => {
      await resuelta(page, 'referencias', variante);
      await velocidad(page, v);
      await abrirDetalles(page);
      await paso(page).fill('1');
      await reposar(page);
      const contador = page.locator('[data-metrica="nombres"]');
      await expect(contador).toBeAttached();
      await contador.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      let clip = (await contador.boundingBox())!;
      const foto = async () => tinta(page, await page.screenshot({ clip }));
      const antes = await foto();
      await ejecutar(page).evaluate(async (e: HTMLElement) => {
        e.click();
        await Promise.resolve();
        document.getAnimations().forEach((a) => a.pause());
      });
      await expect(paso(page)).toHaveValue('2');
      // D6: lo que crece encima puede mover el bloque con el clic; se recorta donde está ahora.
      await contador.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      clip = (await contador.boundingBox())!;
      const muestras: { t: number; m: number[]; nombre: number }[] = [];
      const total = v === '1' ? 1200 : 2400;
      for (let i = 0; i <= 20; i += 1) {
        const t = (total * i) / 20;
        await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
        const nombre = await region(page, 'Diagrama').locator('[data-nombre="prueba"]').evaluate((e) => {
          let o = 1;
          for (let a: Element | null = e; a; a = a.parentElement) o *= parseFloat(getComputedStyle(a).opacity);
          return o;
        });
        muestras.push({ t, m: await foto(), nombre });
      }
      const final = muestras.at(-1)!.m;
      expect(distancia(antes, final), 'la medida distingue el valor anterior del nuevo').toBeGreaterThan(5);
      const adelantados = muestras.filter((x) => x.nombre < 0.1 && distancia(x.m, final) < distancia(x.m, antes)).map((x) => `${x.t} ms`);
      expect(adelantados, 'fotogramas con el contador nuevo y sin el nombre').toEqual([]);
    });
  }
}

// ---- R1-10 (ronda 4): ningún contador visible enseña un valor que no sea el anterior o el actual ----
// Se mira por píxeles: cada fotograma ha de ser idéntico al reposo anterior o al reposo siguiente, en ese orden.
const SINGULARES = { nombres: 'nombre', listas: 'lista', tuplas: 'tupla', diccionarios: 'diccionario', impresiones: 'impresión' } as const;
type Metrica = keyof typeof SINGULARES;
/** Los programas con diccionario cuentan diccionarios y tuplas en lugar de listas; los de escalares y los de arreglos y tablas no cuentan listas. */
const metricasDe = (capitulo: string): readonly Metrica[] =>
  todos.some((c) => c.capitulo === capitulo && c.visitas.some((_, i) => Object.keys(pasosReferencia(capitulo, c.variante)[i]?.diccionarios ?? {}).length))
    ? ['nombres', 'diccionarios', 'tuplas', 'impresiones']
    : todos.some((c) => c.capitulo === capitulo && !['escalares', 'datos'].includes(formaDe(c.capitulo, c.variante)))
      ? ['nombres', 'listas', 'impresiones']
      : ['nombres', 'impresiones'];
/** Valores reales tras `p` pasos, de la referencia CPython. Los nombres locales también se cuentan. */
const cuentas = (capitulo: string, variante: string, p: number): Record<Metrica, number> => {
  const e = p === 0 ? null : pasosReferencia(capitulo, variante)[p - 1]!;
  const cuantos = (o: object | undefined) => Object.keys(o ?? {}).length;
  return {
    nombres: e ? e.nombres.length + (e.local?.nombres.length ?? 0) : 0,
    listas: cuantos(e?.listas),
    tuplas: cuantos(e?.tuplas),
    diccionarios: cuantos(e?.diccionarios),
    impresiones: e ? e.salida.length : 0,
  };
};
type Caja = { x: number; y: number; width: number; height: number };
const tintas = async (page: Page, clip: Caja, cajas: Caja[]) =>
  page.evaluate(
    async ([b64, marco, partes]) => {
      const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64 as string), (c) => c.charCodeAt(0))], { type: 'image/png' }));
      const g = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0);
      return (partes as Caja[]).map((c) => {
        // Se descarta el borde de la tarjeta.
        const d = g.getImageData(Math.round(c.x - (marco as Caja).x) + 2, Math.round(c.y - (marco as Caja).y) + 2, Math.round(c.width) - 4, Math.round(c.height) - 4).data;
        const luz: number[] = [];
        for (let i = 0; i < d.length; i += 4) luz.push(0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!);
        const fondo = [...luz].sort((a, b) => a - b)[Math.floor(luz.length / 2)]!;
        return luz.map((v) => (Math.abs(v - fondo) > 60 ? 1 : 0));
      });
    },
    [(await page.screenshot({ clip })).toString('base64'), clip, cajas] as const,
  );

async function marco(page: Page, capitulo: string) {
  const lista = page.locator('.metricas');
  // Al centro: «si hace falta» puede dejarlos bajo la barra fija, que entonces sale en la foto.
  await lista.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const clip = (await lista.boundingBox())!;
  const cajas = await Promise.all(metricasDe(capitulo).map(async (m) => (await page.locator(`[data-metrica="${m}"]`).boundingBox())!));
  return { clip, cajas };
}
/** El texto en reposo (que también es el accesible) coincide con la referencia. */
async function textoReal(page: Page, capitulo: string, esperado: ReturnType<typeof cuentas>) {
  for (const m of metricasDe(capitulo)) {
    await expect.soft(page.locator(`[data-metrica="${m}"] dd`)).toHaveText(String(esperado[m]));
    await expect.soft(page.locator(`[data-metrica="${m}"] dt`)).toHaveText(esperado[m] === 1 ? SINGULARES[m] : m);
  }
}

type Gesto = 'avanzar' | 'retroceder' | number;
async function transicion(page: Page, capitulo: string, variante: string, gesto: Gesto, velocidadActual: '1' | '0.5', fallos: string[]) {
  await reposar(page);
  const desde = Number(await paso(page).inputValue());
  const hasta = gesto === 'avanzar' ? desde + 1 : gesto === 'retroceder' ? desde - 1 : gesto;
  const nombreGesto = `${typeof gesto === 'number' ? 'salto' : gesto} ${desde}→${hasta}`;
  const reposo = await marco(page, capitulo);
  const antes = await tintas(page, reposo.clip, reposo.cajas);
  const control = typeof gesto === 'number' ? paso(page) : gesto === 'avanzar' ? avanzar(page) : boton(page, 'Retroceder');
  await control.evaluate(async (e: HTMLElement, valor) => {
    if (valor === null) e.click();
    else {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, String(valor));
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await Promise.resolve();
    document.getAnimations().forEach((a) => a.pause());
  }, typeof gesto === 'number' ? gesto : null);
  await expect(paso(page)).toHaveValue(String(hasta));
  // Se vuelve a situar el bloque: el gesto puede haberlo movido.
  const { clip, cajas } = await marco(page, capitulo);
  const total = velocidadActual === '1' ? 1200 : 2400;
  const muestras: { t: number; cajas: number[][] }[] = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = (total * i) / 20;
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
    muestras.push({ t, cajas: await tintas(page, clip, cajas) });
  }
  await reposar(page);
  await textoReal(page, capitulo, cuentas(capitulo, variante, hasta));
  const despues = await tintas(page, clip, cajas);
  const previo = cuentas(capitulo, variante, desde);
  const real = cuentas(capitulo, variante, hasta);
  metricasDe(capitulo).forEach((m, k) => {
    const igual = (a: number[], b: number[]) => distancia(a, b) <= 3;
    if (previo[m] !== real[m] && igual(antes[k]!, despues[k]!)) fallos.push(`${nombreGesto} ${m}: la medida no distingue ${previo[m]} de ${real[m]}`);
    let llego = false;
    const malos: string[] = [];
    for (const x of muestras) {
      if (igual(x.cajas[k]!, despues[k]!)) llego ||= previo[m] !== real[m];
      else if (!igual(x.cajas[k]!, antes[k]!)) malos.push(`${x.t} ms otro valor`);
      else if (llego) malos.push(`${x.t} ms vuelve atrás`);
    }
    if (malos.length) fallos.push(`${nombreGesto} ${m} (${previo[m]}→${real[m]}): ${malos[0]}, ${malos.length} fotogramas`);
  });
}

/** Los contadores solo existen con la predicción resuelta: se resuelve en Estudiar y se vuelve al paso 0. */
async function resuelta(page: Page, capitulo: string, variante: string, base = '') {
  await abrir(page, ruta(capitulo, variante, 'exploracion', base));
  const p = todos.find((c) => c.capitulo === capitulo && c.variante === variante)!.pausa;
  for (let i = 0; i < p; i += 1) await ejecutar(page).click();
  await revelar(page);
  await paso(page).fill('0');
}
async function preparar(page: Page, capitulo: string, variante: string, v: '1' | '0.5', base = '') {
  await resuelta(page, capitulo, variante, base);
  if (v !== '1') await velocidad(page, v);
  await abrirDetalles(page);
  // Mismo suavizado de texto en reposo y en el relevo: sin esto, el mismo «0» difiere en unos píxeles de borde.
  await page.addStyleTag({ content: '.metricas { transform: translateZ(0); }' });
  await textoReal(page, capitulo, cuentas(capitulo, variante, 0));
}

test.describe('R1-10', () => {
  // Solo para la hoja de estilo que iguala el suavizado.
  test.use({ bypassCSP: true });

  for (const c of todos) {
    // El banco, solo a 1×: el recorrido animado es lento y la velocidad ya se cubre con los publicados.
    for (const v of esDelBanco(c.capitulo) ? (['1'] as const) : (['1', '0.5'] as const)) {
      test(`R1-10 contadores siempre reales: ${c.nombre} a ${v}×`, async ({ page }) => {
        // El recorrido fotografía cada transición en los dos sentidos: el plazo crece con los pasos (16 en demoras).
        test.setTimeout(60_000 + 30_000 * c.pasos);
        await preparar(page, c.capitulo, c.variante, v);
        const fin = c.pasos;
        const fallos: string[] = [];
        const hacer = (g: Gesto) => transicion(page, c.capitulo, c.variante, g, v, fallos);
        for (let p = 0; p < fin; p += 1) await hacer('avanzar');
        for (let p = fin; p > 0; p -= 1) await hacer('retroceder');
        for (const destino of [fin, 0, fin - 1, 1, fin]) await hacer(destino);
        expect(fallos).toEqual([]);
      });
    }
  }

  for (const base of BASES) {
    test(`${base ? 'subruta' : 'raíz'}: R1-10 los contadores no bajan en L3 de referencias/alias`, { tag: '@critico' }, async ({ page }) => {
      await preparar(page, 'referencias', 'alias', '1', base);
      await paso(page).fill('2');
      const fallos: string[] = [];
      await transicion(page, 'referencias', 'alias', 'avanzar', '1', fallos);
      expect(fallos).toEqual([]);
    });
  }

  // ---- R1-11: el contador cambia en el mismo fotograma en que aparece lo que cuenta ----
  const elementos = (page: Page) =>
    region(page, 'Diagrama').evaluate((r) => [
      ...[...r.querySelectorAll('[data-nombre]')].map((e) => `nombres|[data-nombre="${e.getAttribute('data-nombre')}"]`),
      // Lo que aún no existe guarda su sitio sin dibujarse.
      ...[...r.querySelectorAll('[data-lista]')].filter((e) => !e.closest('.sitio-lista.ausente')).map((e) => `listas|[data-lista="${e.getAttribute('data-lista')}"]`),
      ...[...r.querySelectorAll('.tupla[data-caja]')].map((e) => `tuplas|.tupla[data-caja="${e.getAttribute('data-caja')}"]`),
      ...(r.querySelector('.caja-dic:not(.ausente)') ? ['diccionarios|.caja-dic'] : []),
      ...(r.querySelector('[aria-label="Salida"] pre') ? ['impresiones|[aria-label="Salida"] pre'] : []),
    ]);
  const opacidad = (page: Page, selector: string) =>
    region(page, 'Diagrama').locator(selector).evaluate((e) => {
      let o = 1;
      for (let a: Element | null = e; a; a = a.parentElement) {
        const estilo = getComputedStyle(a);
        o *= estilo.visibility === 'hidden' || estilo.display === 'none' ? 0 : parseFloat(estilo.opacity);
      }
      return o;
    });

  for (const c of todos) {
    for (const v of esDelBanco(c.capitulo) ? (['1'] as const) : (['1', '0.5'] as const)) {
      test(`R1-11 el contador cambia cuando aparece su elemento: ${c.nombre} a ${v}×`, async ({ page }) => {
        test.slow();
        await preparar(page, c.capitulo, c.variante, v);
        const total = v === '1' ? 1200 : 2400;
        const fallos: string[] = [];
        let vistos = 0;
        for (let p = 1; p <= c.pasos; p += 1) {
          await reposar(page);
          const habia = await elementos(page);
          await avanzar(page).evaluate(async (e: HTMLElement) => {
            e.click();
            await Promise.resolve();
            document.getAnimations().forEach((a) => a.pause());
          });
          await expect(paso(page)).toHaveValue(String(p));
          // Un capítulo solo cuenta sus métricas: el de diccionario no tiene contador de listas.
          const nuevos = (await elementos(page)).filter((e) => !habia.includes(e)).map((e) => e.split('|') as [Metrica, string])
            .filter(([m]) => metricasDe(c.capitulo).includes(m));
          if (!nuevos.length) continue;
          const { clip, cajas } = await marco(page, c.capitulo);
          const muestras: { t: number; cajas: number[][]; o: number[] }[] = [];
          // Entre fronteras (t = 0,025·k + 0,0125 del total) para no caer en el instante exacto del cambio.
          for (let i = 0; i <= 40; i += 1) {
            const t = i === 40 ? total : total * (0.025 * i + 0.0125);
            await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
            const o: number[] = [];
            for (const [, selector] of nuevos) o.push(await opacidad(page, selector));
            muestras.push({ t, cajas: await tintas(page, clip, cajas), o });
          }
          await reposar(page);
          const despues = await tintas(page, clip, cajas);
          nuevos.forEach(([metrica, selector], n) => {
            const k = metricasDe(c.capitulo).indexOf(metrica);
            const aparece = muestras.find((m) => m.o[n]! > 0.01);
            const cambia = muestras.find((m) => distancia(m.cajas[k]!, despues[k]!) <= 3);
            vistos += 1;
            if (aparece?.t !== cambia?.t) fallos.push(`L${p} ${selector}: aparece a los ${aparece?.t} ms y «${metrica}» cambia a los ${cambia?.t} ms`);
          });
        }
        expect(vistos, 'se observó alguna aparición').toBeGreaterThan(0);
        expect(fallos).toEqual([]);
      });
    }
  }
});

// ---- R3-15: con T8 los paneles van plegados; al abrirlos, título y primera fila se pueden ver sobre la barra ----
for (const c of todos) {
  test(`R3-15 los detalles abiertos no quedan bajo la barra: ${c.nombre} a 1280×720`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante, 'presentacion'));
    await paso(page).fill(String(c.pasos));
    await abrirDetalles(page);
    for (const nombre of ['Inspector', 'Antes y después', 'Historial']) {
      const fila = region(page, nombre).locator('tbody tr, ol li').first();
      await fila.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      const [f, barra] = [(await fila.boundingBox())!, (await boton(page, 'Retroceder').boundingBox())!];
      expect.soft(f.y + f.height, nombre).toBeLessThanOrEqual(barra.y + 0.5);
      expect.soft(f.y, nombre).toBeGreaterThanOrEqual(0);
    }
  });
}
