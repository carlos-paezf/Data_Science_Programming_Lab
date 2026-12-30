// diseno-2 R13: en una columna, lo que cambia se ve. Más la franja de señales y las flechas de diccionario.
import type { Locator, Page } from '@playwright/test';
import {
  abrir, boton, type Caso, casos, caso, enBanco, esDelBanco, esperarSalida, expect, nuevosYBanco, todos, opciones, paso, pasosReferencia, principal, region, reposar, revelar, ruta, tamano, test, velocidad,
} from './apoyo';
import { terminosDe } from './contrato';
import { capituloDe, formaDe, lineasDe, varianteDe } from './contenido';
import { formaDePrograma } from '../src/domain';

const COMPUESTAS = ['diccionario', 'ciclo', 'funcion', 'datos'];
/** La forma sale del programa; R13.2 comprueba que es la que se dibuja. */
const esCompuesta = (c: Caso) => COMPUESTAS.includes(formaDePrograma(varianteDe(c.capitulo, c.variante).instrucciones));
/** Un recorrido por forma, para lo que no hace falta repetir en todas las variantes. */
const UNO_POR_FORMA = ['coordenadas/sur-vertical', 'demoras/mayor', 'promedio/varias', 'seleccion/desde-80'];
/** Marcas de lo que un paso lee o cambia (diseno-2 R13.3: salen del diagrama). */
const MARCAS = '.lee, .nuevo, .cambio, .rotulo-lee, .rotulo-cambio, .celda.fantasma, .excepcion';

/** Nombres y listas que CPython vio nacer o cambiar entre los pasos p-1 y p: no dependen de las marcas. */
function cambiados(c: Caso, p: number, desde: number): string[] {
  if (p < 1 || Math.abs(p - desde) !== 1) return [];
  const estado = (n: number) => (n ? pasosReferencia(c.capitulo, c.variante)[n - 1] : undefined);
  const todos = (n: number) => [...(estado(n)?.nombres ?? []), ...((estado(n)?.local?.nombres ?? []) as { nombre: string }[])];
  const previos = new Map(todos(p - 1).map((x) => [x.nombre, JSON.stringify(x)]));
  return todos(p).filter((x) => previos.get(x.nombre) !== JSON.stringify(x)).map((x) => `[data-nombre="${x.nombre}"]`);
}

interface Caja { que: string; arriba: number; abajo: number }
/** Cajas en coordenadas del documento, la banda útil (hasta la barra) y el desplazamiento. */
const medir = (page: Page, extra: string[]) =>
  page.evaluate(
    ([marcas, otros]) => {
      const escena = document.querySelector('.caso > main .rejilla > .escenario')!;
      const selector = [...(marcas as string).split(', '), ...(otros as string[])].map((s) => `:scope ${s}`).join(', ');
      const cajas = [...escena.querySelectorAll(selector)]
        .filter((e) => !(e instanceof SVGElement) && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height > 1)
        .map((e) => {
          const r = e.getBoundingClientRect();
          const que = `${e.getAttribute('data-nombre') ?? e.getAttribute('data-senal') ?? e.getAttribute('class')}`;
          return { que, arriba: r.top + scrollY, abajo: r.bottom + scrollY };
        });
      const linea = document.querySelector('.caso > main .codigo li.activa')?.getBoundingClientRect();
      const caja = (que: string, s: string) => {
        const r = document.querySelector(s)?.getBoundingClientRect();
        return r ? { que, arriba: r.top + scrollY, abajo: r.bottom + scrollY } : null;
      };
      // Las flechas no son marcas (R13.3); en su lugar, el nombre del que sale una flecha nueva debe estar entre ellas.
      const sinNombre = [...escena.querySelectorAll('path.nuevo[data-flecha]')]
        .map((e) => e.getAttribute('data-flecha')!)
        .filter((n) => !cajas.some((c) => c.que === n));
      return {
        sinNombre,
        pregunta: caja('pregunta', '.caso > main .pregunta-vigente'),
        opciones: caja('opciones', '.caso > main [role="radiogroup"]'),
        y: scrollY,
        maximo: document.documentElement.scrollHeight - innerHeight,
        banda: document.querySelector('.caso .barra')!.getBoundingClientRect().top,
        cajas,
        linea: linea ? { que: 'línea activa', arriba: linea.top + scrollY, abajo: linea.bottom + scrollY } : null,
      };
    },
    [MARCAS, extra] as const,
  );

const dentro = (c: Caja, y: number, banda: number) => c.arriba - y >= -1.5 && c.abajo - y <= banda + 1.5;
const medidas = (c: readonly Caja[], y: number, banda: number) =>
  `banda 0–${Math.round(banda)}, scrollY ${Math.round(y)}; fuera: ` +
  c.filter((x) => !dentro(x, y, banda)).map((x) => `${x.que} ${Math.round(x.arriba - y)}–${Math.round(x.abajo - y)}`).join(', ');

const union = (c: readonly Caja[]) => ({ arriba: Math.min(...c.map((x) => x.arriba)), abajo: Math.max(...c.map((x) => x.abajo)) });
const cabe = (c: readonly Caja[], banda: number) => union(c).abajo - union(c).arriba <= banda + 1;
/**
 * Dónde debe quedar la página (diseno-2 R13.3): quieta si el grupo ya está en la banda; si no, lo mínimo más un
 * respiro de hasta 4 px, la mitad del sitio que sobre como mucho.
 */
function destinoMinimo(grupo: readonly Caja[], y: number, banda: number, maximo: number): number {
  if (!grupo.length) return y;
  const { arriba, abajo } = union(grupo);
  const respiro = Math.max(0, Math.min(4, (banda - (abajo - arriba)) / 2));
  const destino = arriba - y < -1 ? arriba - respiro : abajo - y > banda + 1 ? abajo - banda + respiro : y;
  return Math.max(0, Math.min(destino, maximo));
}

type Via = 'botón' | 'tecla' | 'deslizador';
/** Da un paso como lo haría la persona y comprueba R13.3. */
async function gesto(page: Page, c: Caso, via: Via, destino: number, fallos: string[], exigir: 'todo' | 'primero' = 'todo', llegada = false) {
  const desde = Number(await paso(page).inputValue());
  const control: Locator =
    via === 'deslizador' ? paso(page) : destino > desde ? principal(page) : boton(page, 'Retroceder');
  if (via === 'tecla') await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  else await control.focus();
  const dibujo = () => page.evaluate(() => [scrollY, document.querySelector('.caso > main .rejilla > .escenario .lienzo')!.getBoundingClientRect().top] as const);
  const [antes, arribaAntes] = await dibujo();
  await page.evaluate(() => ((window as unknown as { foco: Element | null }).foco = document.activeElement));
  if (via === 'tecla') await page.keyboard.press(destino > desde ? 'ArrowRight' : 'ArrowLeft');
  else if (via === 'botón') await control.click();
  else await control.fill(String(destino));
  await expect(paso(page)).toHaveValue(String(destino));
  await reposar(page);
  const rotulo = `${via} ${desde}→${destino}`;

  const foco = await page.evaluate(() => {
    const previo = (window as unknown as { foco: Element | null }).foco;
    const ahora = document.activeElement;
    return previo === ahora ? null : `${previo?.tagName} «${previo?.textContent?.slice(0, 30)}» → ${ahora?.tagName} «${ahora?.textContent?.slice(0, 30)}»`;
  });
  // En la pausa y en el cierre la acción cambia de sitio y el foco va con la pregunta o la explicación.
  if (foco && destino !== c.pausa && destino !== c.pasos) fallos.push(`${rotulo}: el foco se movió, ${foco}`);

  const m = await medir(page, cambiados(c, destino, desde));
  const banda = m.banda;
  // Si lo de arriba cambia de alto, el navegador ajusta scrollY para que nada se mueva en pantalla: hay
  // movimiento solo cuando cambian el desplazamiento y además el sitio del dibujo.
  const [, arriba] = await dibujo();
  const movida = Math.abs(m.y - antes) > 1 && Math.abs(arriba - arribaAntes) > 1;
  const cambio = `scrollY ${Math.round(antes)}→${Math.round(m.y)}, dibujo ${Math.round(arribaAntes)}→${Math.round(arriba)}`;
  const marcas = [...m.cajas].sort((x, y) => x.arriba - y.arriba);
  if (m.sinNombre.length) fallos.push(`${rotulo}: flecha nueva cuyo nombre no está marcado: ${m.sinNombre.join(', ')}`);
  const y0 = Math.min(antes, m.maximo);

  if (esCompuesta(c)) {
    if (llegada) {
      const base = [m.pregunta!, ...(m.linea ? [m.linea] : [])];
      const juntas = [...base, ...marcas];
      let grupo = cabe(juntas, banda) ? juntas : base;
      if (!cabe(base, banda)) {
        // Solo puede pasar a 320 px con el texto al 140 %: manda la pregunta entera y la línea queda bajo ella.
        const grande = page.viewportSize()!.width === 320 && (await page.locator('.caso.t-140').count()) === 1;
        const u = union(base);
        if (!grande) fallos.push(`${rotulo} (pausa): pregunta y línea no caben (${Math.round(u.abajo - u.arriba)} de ${Math.round(banda)}) fuera de 320 px al 140 %`);
        const l = m.linea!;
        if (l.arriba < m.pregunta!.abajo - 1 || l.abajo > m.opciones!.arriba + 1) fallos.push(`${rotulo} (pausa): la línea no está entre la pregunta y las opciones`);
        grupo = [m.pregunta!];
      }
      if (exigir === 'primero') {
        // A 320 px las marcas pueden no caber: se ven bajando antes de llegar a las opciones.
        const inalcanzables = marcas.filter((x) => x.abajo > m.opciones!.arriba + 1 || x.arriba < m.pregunta!.arriba || x.abajo - x.arriba > banda);
        if (inalcanzables.length) fallos.push(`${rotulo} (pausa): marcas que no están entre la pregunta y las opciones: ${inalcanzables.map((x) => x.que).join(', ')}`);
      } else if (!cabe(juntas, banda)) {
        const u = union(juntas);
        fallos.push(`${rotulo} (pausa): pregunta, línea y marcas miden ${Math.round(u.abajo - u.arriba)} y la banda ${Math.round(banda)}`);
      }
      const y = destinoMinimo(grupo, y0, banda, m.maximo);
      if (!grupo.every((x) => dentro(x, m.y, banda))) fallos.push(`${rotulo} (pausa): ${medidas(grupo, m.y, banda)}`);
      if (Math.abs(m.y - y) > 1) fallos.push(`${rotulo} (pausa): scrollY ${Math.round(antes)}→${m.y.toFixed(1)}; el destino era ${y.toFixed(1)}`);
      return;
    }
    // Paso corriente: las marcas (o la primera) y la línea activa si caben juntas.
    let grupo: Caja[] = marcas.length && !cabe(marcas, banda) ? [marcas[0]!] : marcas;
    if (m.linea && cabe([...grupo, m.linea], banda)) grupo = [...grupo, m.linea];
    if (exigir === 'primero') {
      if (marcas.length && !dentro(marcas[0]!, m.y, banda)) fallos.push(`${rotulo}: ${medidas([marcas[0]!], m.y, banda)}`);
      return;
    }
    const y = destinoMinimo(grupo, y0, banda, m.maximo);
    if (!grupo.every((x) => dentro(x, m.y, banda))) fallos.push(`${rotulo}: ${medidas(grupo, m.y, banda)}`);
    if (Math.abs(m.y - y) > 1) fallos.push(`${rotulo}: scrollY ${Math.round(antes)}→${m.y.toFixed(1)}; el destino era ${y.toFixed(1)}`);
    return;
  }

  // DSP-1 «sigue igual»: lo marcado está a la vista y, si ya lo estaba, nada se mueve.
  if (!marcas.length) {
    if (movida && antes <= m.maximo) fallos.push(`${rotulo}: sin marcas y la página se movió (${cambio})`);
    return;
  }
  const exigidas = cabe(marcas, banda) ? marcas : [marcas[0]!];
  if (!exigidas.every((x) => dentro(x, m.y, banda))) fallos.push(`${rotulo}: ${medidas(exigidas, m.y, banda)}`);
  // «Ya se veía»: con el dibujo donde estaba, todo lo marcado habría quedado sobre la barra.
  const quieto = m.y + arriba - arribaAntes;
  if (antes <= m.maximo && marcas.every((x) => dentro(x, quieto, banda - 2)) && movida) fallos.push(`${rotulo}: ya se veía y la página se movió (${cambio})`);
}

/** Hasta la pausa con «botón», ver la explicación y seguir hasta el final. */
async function recorrer(page: Page, c: Caso, fallos: string[], exigir: 'todo' | 'primero' = 'todo') {
  for (let p = 1; p <= c.pausa; p += 1) await gesto(page, c, 'botón', p, fallos, exigir, p === c.pausa);
  await revelar(page);
  for (let p = c.pausa + 1; p <= c.pasos; p += 1) await gesto(page, c, 'botón', p, fallos, exigir);
}

test.describe('R13 a 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const c of todos) {
    const critico = UNO_POR_FORMA.includes(c.nombre) ? { tag: '@critico' } : {};
    test(`R13.3 lo leído o cambiado queda a la vista (botón, tecla y deslizador): ${c.nombre}`, critico, async ({ page }) => {
      test.setTimeout(30_000 + 8_000 * c.pasos);
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      const fallos: string[] = [];
      await recorrer(page, c, fallos);
      for (let p = c.pasos - 1; p >= 0; p -= 1) await gesto(page, c, 'botón', p, fallos);
      for (let p = 1; p <= c.pasos; p += 1) await gesto(page, c, 'tecla', p, fallos);
      for (let p = c.pasos - 1; p >= 0; p -= 1) await gesto(page, c, 'tecla', p, fallos);
      for (let p = 1; p <= c.pasos; p += 1) await gesto(page, c, 'deslizador', p, fallos);
      for (let p = c.pasos - 1; p >= 0; p -= 1) await gesto(page, c, 'deslizador', p, fallos);
      expect(fallos).toEqual([]);
    });
  }

  // La llegada a la pausa pendiente se coloca igual con las tres vías, no solo con el botón.
  for (const c of todos) {
    for (const via of ['tecla', 'deslizador'] as const) {
      test(`R13.3 llegada a la pausa pendiente con ${via}: ${c.nombre}`, async ({ page }) => {
        await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
        const fallos: string[] = [];
        for (let p = 1; p < c.pausa; p += 1) await gesto(page, c, 'botón', p, fallos);
        await gesto(page, c, via, c.pausa, fallos, 'todo', true);
        await expect(opciones(page)).toBeVisible();
        expect(fallos).toEqual([]);
      });
    }
  }

  for (const c of nuevosYBanco.filter(esCompuesta)) {
    test(`R13.2 el diagrama entero cabe en la banda útil con un desplazamiento: ${c.nombre}`, async ({ page }) => {
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      const lienzo = region(page, 'Diagrama').locator('.lienzo');
      expect(await lienzo.evaluate((e, f) => f.some((x) => e.classList.contains(x)), COMPUESTAS)).toBe(true);
      const comprobar = async (p: number) => {
        // Un solo desplazamiento: el diagrama arriba del todo.
        await lienzo.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top));
        const [caja, barra] = await Promise.all([lienzo.boundingBox(), page.locator('.caso .barra').boundingBox()]);
        expect.soft(caja!.y, `paso ${p}: borde superior`).toBeGreaterThanOrEqual(-1);
        expect.soft(caja!.y + caja!.height, `paso ${p}: alto ${Math.round(caja!.height)}, barra en ${Math.round(barra!.y)}`).toBeLessThanOrEqual(barra!.y + 1);
      };
      await comprobar(0);
      for (let p = 1; p <= c.pasos; p += 1) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        await comprobar(p);
      }
    });
  }

  test.describe('movimiento reducido', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });
    for (const nombre of UNO_POR_FORMA) {
      test(`R13 sin animación y con el destino ya puesto: ${nombre}`, async ({ page }) => {
        const c = caso(nombre);
        await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
        expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
        for (let p = 1; p <= c.pausa; p += 1) {
          await principal(page).click();
          await expect(paso(page)).toHaveValue(String(p));
          const y = await page.evaluate(() => [scrollY, document.getAnimations().filter((a) => a.playState === 'running').length]);
          await reposar(page);
          expect.soft(y, `paso ${p}: desplazamiento inmediato y sin animaciones`).toEqual([await page.evaluate(() => scrollY), 0]);
        }
      });
    }
  });

  for (const nombre of UNO_POR_FORMA) {
    test(`R13 la reproducción automática se detiene en la pausa sin revelar nada: ${nombre}`, async ({ page }) => {
      const c = caso(nombre);
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      await velocidad(page, '2');
      await boton(page, 'Reproducir').click();
      await expect(opciones(page)).toBeVisible({ timeout: 20_000 });
      await reposar(page);
      await expect(paso(page)).toHaveValue(String(c.pausa));
      await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
      await expect(region(page, 'Predicción')).not.toContainText('Correcta.');
      await esperarSalida(page, c, c.pausa);
    });
  }

  test('R13 la pausa pendiente se coloca igual en las dos reglas de demoras', async ({ page }) => {
    const vista: unknown[] = [];
    for (const nombre of ['demoras/mayor', 'demoras/mayor-igual']) {
      const c = caso(nombre);
      await page.goto('about:blank');
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      for (let p = 1; p <= c.pausa; p += 1) await gesto(page, c, 'botón', p, []);
      vista.push(await page.evaluate(() => [scrollY, ...[...document.querySelectorAll('.senal dd')].map((e) => e.textContent!.replace('>=', '>'))]));
      await expect(opciones(page)).toBeVisible();
    }
    expect(vista[1]).toEqual(vista[0]);
  });
});

for (const t of ['100', '140']) {
  test.describe(`R13 a 320×640 al ${t} %`, () => {
    test.use({ viewport: { width: 320, height: 640 } });
    for (const c of nuevosYBanco.filter(esCompuesta)) {
      test(`primera marca en cada paso; pregunta y línea en la pausa: ${c.nombre}`, async ({ page }) => {
        test.setTimeout(30_000 + 4_000 * c.pasos);
        await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
        if (t !== '100') await tamano(page, t);
        const fallos: string[] = [];
        await recorrer(page, c, fallos, 'primero');
        expect(fallos).toEqual([]);
      });
    }
    for (const c of nuevosYBanco.filter(esCompuesta)) {
      for (const via of ['tecla', 'deslizador'] as const) {
        test(`llegada a la pausa pendiente con ${via}: ${c.nombre}`, async ({ page }) => {
          await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
          if (t !== '100') await tamano(page, t);
          const fallos: string[] = [];
          for (let p = 1; p < c.pausa; p += 1) await gesto(page, c, 'botón', p, fallos, 'primero');
          await gesto(page, c, via, c.pausa, fallos, 'primero', true);
          expect(fallos).toEqual([]);
        });
      }
    }
  });
}

// ---- Franja de señales: sin empezar, vuelta en curso y ciclo terminado (o sin vueltas) ----
const NADA = '—no aplica';
type Fila = [leido: string, condicion: string, agregado: string];
const SIN_EMPEZAR: Fila = ['aún sin empezar', NADA, NADA];
/** A mano, desde el programa; las líneas de cada paso las comprueba dsp2.spec.ts contra CPython. */
function esperadas(datos: number[], op: '>' | '>='): Fila[] {
  const filas: Fila[] = [SIN_EMPEZAR, SIN_EMPEZAR, SIN_EMPEZAR];
  datos.forEach((n, i) => {
    const leido = `minutos = ${n} · vuelta ${i + 1}`;
    const si = op === '>' ? n > 10 : n >= 10;
    filas.push([leido, `${n} ${op} 10 · sin evaluar`, 'sin decidir']);
    filas.push([leido, `${n} ${op} 10 → ${si ? 'verdadero' : 'falso'}`, si ? 'todavía no' : 'ninguno en esta vuelta']);
    if (si) filas.push([leido, `${n} ${op} 10 → verdadero`, `${n} en aceptados`]);
  });
  return filas;
}
const FIN: Fila = ['ciclo terminado', NADA, NADA];
const VACIO: Fila = ['ciclo terminado sin vueltas', NADA, NADA];
/** Una fila por paso, incluido el 0, con una columna por señal que el ciclo tenga (R14.2). */
const SENALES: Record<string, string[][]> = {
  'demoras/mayor': [...esperadas([12, 8, 10, 15], '>'), FIN, FIN],
  'demoras/mayor-igual': [...esperadas([12, 8, 10, 15], '>='), FIN, FIN],
  'demoras/sin-datos': [SIN_EMPEZAR, SIN_EMPEZAR, SIN_EMPEZAR, VACIO, VACIO],
};
for (const c of casos.filter((x) => formaDe(x.capitulo, x.variante) === 'ciclo')) {
  test(`franja de señales en cada paso, solo con las del ciclo: ${c.nombre}`, async ({ page }) => {
    const filas = SENALES[c.nombre];
    expect(filas, `Caso ${c.nombre}: escribe sus señales por paso en SENALES (e2e/dsp2-vista.spec.ts)`).toBeDefined();
    expect(filas!.length, 'una fila por paso, incluido el 0').toBe(c.pasos + 1);
    const ops = lineasDe(c.capitulo, c.variante).map((i) => i.op);
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const franja = page.locator('.caso > main .decision');
    await expect(franja.locator('dt')).toHaveText(['Registro leído', ...(ops.includes('si') ? ['Condición'] : []), ...(ops.includes('agregar') ? ['Elemento agregado'] : [])]);
    for (let p = 0; p <= c.pasos; p += 1) {
      if (p) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
      }
      await expect(paso(page)).toHaveValue(String(p));
      await expect.soft(franja.locator('dd'), `paso ${p}`).toHaveText(filas![p]!);
    }
  });
}

// ---- Flechas: dentro del panel en móvil; la de sedes a la cabecera y la de punto a su tupla ----
const geometria = (page: Page) =>
  page.evaluate(() => {
    const escena = document.querySelector('.caso > main .rejilla > .escenario')!;
    const panel = escena.getBoundingClientRect();
    const svg = escena.querySelector('svg.flechas')!.getBoundingClientRect();
    const fuera: string[] = [];
    const puntas: Record<string, { x: number; y: number }> = {};
    for (const path of escena.querySelectorAll<SVGPathElement>('path[data-flecha]')) {
      const nombre = path.getAttribute('data-flecha')!;
      const r = path.getBoundingClientRect();
      if (r.left < panel.left - 0.5 || r.right > panel.right + 0.5 || r.top < panel.top - 0.5 || r.bottom > panel.bottom + 0.5)
        fuera.push(`${nombre}: trazo ${Math.round(r.left)}–${Math.round(r.right)} fuera del panel ${Math.round(panel.left)}–${Math.round(panel.right)}`);
      const fin = path.getPointAtLength(path.getTotalLength());
      puntas[nombre] = { x: svg.left + fin.x, y: svg.top + fin.y };
    }
    const caja = (s: string) => escena.querySelector(s)?.getBoundingClientRect().toJSON() as DOMRect | undefined;
    return { fuera, puntas, cabecera: caja('.caja-dic > .titulo-lista'), tuplas: [...escena.querySelectorAll('.celdas.tupla[data-caja]')].map((e) => e.getBoundingClientRect().toJSON() as DOMRect) };
  });

for (const [ancho, alto] of [[390, 844], [320, 640], [1280, 720]] as const) {
  for (const c of nuevosYBanco.filter((x) => esCompuesta(x) && (!esDelBanco(x.capitulo) || enBanco(ancho, alto)))) {
    test(`flechas dentro del panel y en su destino, ${ancho}×${alto}: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      for (let p = 1; p <= c.pasos; p += 1) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        const g = await geometria(page);
        expect.soft(g.fuera, `paso ${p}`).toEqual([]);
        const ref = pasosReferencia(c.capitulo, c.variante)[p - 1]!;
        // Lo que apunta al diccionario entra por su cabecera; lo que apunta a una tupla, a una de ellas.
        for (const n of ref.nombres as { nombre: string; diccionario?: string; tupla?: string }[]) {
          if (!n.diccionario && !n.tupla) continue;
          const { x, y } = g.puntas[n.nombre]!;
          const punta = `paso ${p}: punta de ${n.nombre} (${Math.round(x)},${Math.round(y)})`;
          if (n.diccionario) {
            const h = g.cabecera!;
            expect.soft(y >= h.top - 2 && y <= h.bottom + 2 && Math.abs(x - h.left) <= 12, `${punta} en la cabecera ${Math.round(h.left)},${Math.round(h.top)}–${Math.round(h.bottom)}`).toBe(true);
          } else {
            expect.soft(g.tuplas.some((t) => y >= t.top && y <= t.bottom && Math.abs(x - t.left) <= 6), `${punta} en una tupla`).toBe(true);
          }
        }
      }
    });
  }
}

// ---- Código recogido: «⋯» y «sigue», con las líneas de la referencia (ciclo y función) ----
for (const c of nuevosYBanco.filter((x) => ['ciclo', 'funcion'].includes(formaDe(x.capitulo, x.variante)))) {
  test(`código recogido: «⋯» solo entre líneas separadas y «sigue» si no es la de debajo: ${c.nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const codigo = page.locator('.caso > main .codigo');
    const vistas = codigo.locator('li[data-linea]:visible');
    for (let p = 0; p <= c.pasos; p += 1) {
      if (p) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
      }
      await expect(paso(page)).toHaveValue(String(p));
      const activa = p ? c.visitas[p - 1]!.linea : null;
      const sigue = p && p < c.pasos ? c.visitas[p]!.linea : null;
      const total = c.codigo.length;
      const par = activa === null ? [1, 2]
        : sigue !== null && sigue !== activa ? [activa, sigue].sort((a, b) => a - b)
        : [Math.min(activa, total - 1), Math.min(activa, total - 1) + 1];
      await expect.soft(vistas, `paso ${p}: líneas visibles`).toHaveCount(2);
      expect.soft(await vistas.evaluateAll((els) => els.map((e) => e.getAttribute('data-linea'))), `paso ${p}`).toEqual(par.map((n) => `L${n}`));
      await expect.soft(codigo.locator('li.salto:visible'), `paso ${p}: «⋯»`).toHaveCount(par[1]! - par[0]! > 1 ? 1 : 0);
      const rotulo = codigo.locator('li[data-linea]:visible .marca-sigue');
      const esperado = activa !== null && sigue !== null && sigue !== activa + 1 && sigue !== activa;
      await expect.soft(rotulo, `paso ${p}: «sigue»`).toHaveCount(esperado ? 1 : 0);
      if (esperado) await expect.soft(codigo.locator(`li[data-linea="L${sigue}"] .marca-sigue`), `paso ${p}: en la línea ${sigue}`).toBeVisible();
    }
  });
}

// ---- Términos en escritorio ----
// La fila única se exige donde los términos declaran `lineas`. En los demás la zona no cambia de alto entre pasos
// (revision11c no lo mide a 1024×768) y, plegados o no, todos se alcanzan.
for (const [ancho, alto] of [[1024, 768], [1280, 720]] as const) {
  for (const c of todos.filter((x) => !esDelBanco(x.capitulo) || enBanco(ancho, alto))) {
    const porLinea = capituloDe(c.capitulo).terminos.some((t) => t.lineas);
    test(`términos ${porLinea ? 'en una fila' : 'sin cambiar de alto'}, ${ancho}×${alto}: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      const lista = page.locator('.caso > main .terminos ul[id$="-lista"]');
      const botones = lista.getByRole('button', { name: /^¿Qué significa «/ });
      const mas = lista.getByRole('button', { name: 'Más términos', exact: true });
      const nombrados = async () => {
        const hayMas = (await mas.count()) > 0;
        if (hayMas) await mas.click();
        const nombres = (await botones.allInnerTexts()).sort();
        if (hayMas) await boton(page, 'Menos términos').click();
        return nombres;
      };
      const completos = await nombrados();
      expect(completos.join(' | ')).toBeTruthy();
      for (const t of terminosDe(c.capitulo, c.variante)) expect(completos.join(' | '), t).toContain(`${t}`);
      const altos: number[] = [];
      for (let p = 0; p <= c.pasos; p += 1) {
        if (p) {
          if (p === c.pausa + 1) await revelar(page);
          await page.keyboard.press('ArrowRight');
        }
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        if (!porLinea) {
          altos.push(Math.round((await page.locator('.caso > main .terminos').boundingBox())!.height));
          expect.soft(await nombrados(), `paso ${p}: todos a la vista`).toEqual(completos);
          continue;
        }
        const centros = await lista.locator(':scope > li:visible').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }));
        expect.soft(Math.max(...centros) - Math.min(...centros), `paso ${p}: una sola fila`).toBeLessThanOrEqual(4);
        expect.soft(await nombrados(), `paso ${p}: todos alcanzables`).toEqual(completos);
      }
      expect([...new Set(altos)].length, `alto de la zona entre pasos: ${altos.join(', ')}`).toBeLessThanOrEqual(1);
    });
  }
}

// ---- La clave rotula su tupla: se lee clave y después valor, como en el programa ----
for (const [ancho, alto] of [[1280, 720], [1366, 768], [390, 844]] as const) {
  for (const c of todos.filter((x) => (!esDelBanco(x.capitulo) || enBanco(ancho, alto)) && formaDePrograma(varianteDe(x.capitulo, x.variante).instrucciones) === 'diccionario')) {
    test(`la clave encabeza su tupla a ${ancho}×${alto}: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante));
      let vistas = 0;
      for (let p = 0; p <= c.pasos; p += 1) {
        await paso(page).fill(String(p));
        await expect(paso(page)).toHaveValue(String(p));
        await reposar(page);
        const entradas = await region(page, 'Diagrama').locator('.caja-dic > .entrada').evaluateAll((els) =>
          els.flatMap((e) => {
            const clave = e.querySelector('.clave')!;
            if (!clave.textContent || !clave.checkVisibility({ visibilityProperty: true })) return [];
            // Con clave ausente no hay tupla: el marco y su primer elemento son la caja «no existe».
            const marco = e.querySelector('.fila-tupla .tupla') ?? e.querySelector('.fila-tupla .valor')!;
            const primero = marco.querySelector('.valor') ?? marco;
            const [k, m, v] = [clave, marco, primero].map((x) => x.getBoundingClientRect());
            return [{
              clave: clave.textContent,
              izquierda: k!.left - v!.left,
              arriba: k!.top - v!.top,
              separacion: Math.hypot(Math.max(0, m!.left - k!.right, k!.left - m!.right), Math.max(0, m!.top - k!.bottom, k!.top - m!.bottom)),
              sangria: Math.abs(k!.left - m!.left),
              antes: Boolean(clave.compareDocumentPosition(marco) & Node.DOCUMENT_POSITION_FOLLOWING),
            }];
          }),
        );
        for (const x of entradas) {
          vistas += 1;
          expect.soft(x.izquierda, `paso ${p}, ${x.clave}: empieza a la izquierda del primer elemento`).toBeLessThanOrEqual(0.5);
          expect.soft(x.arriba, `paso ${p}, ${x.clave}: no por debajo de él`).toBeLessThanOrEqual(0.5);
          expect.soft(x.separacion, `paso ${p}, ${x.clave}: junto al marco`).toBeLessThanOrEqual(12);
          expect.soft(x.sangria, `paso ${p}, ${x.clave}: en el borde izquierdo`).toBeLessThanOrEqual(12);
          expect.soft(x.antes, `paso ${p}, ${x.clave}: la clave va antes en el DOM`).toBe(true);
        }
      }
      expect(vistas).toBeGreaterThan(0);
    });
  }
}
