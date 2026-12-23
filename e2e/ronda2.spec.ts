// Una regresión por hallazgo de la ronda 2 (docs/hallazgos.md), con su variante vecina.
import type { Page, Route } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, boton, casos, combo, ERRORES_DEL_ABORTO, expect, panel, paso, region, ruta, test, PANELES, desplegar, tamano, ejecutar, sinPausa, comprobarSinComillas } from './apoyo';
import { auditar, terminarAnimaciones } from './auditoria';

const reposar = async (page: Page) => {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await terminarAnimaciones(page);
};
const foco = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return { cuerpo: e === document.body, deshabilitado: e.matches(':disabled') };
  });
const FOCO_UTIL = { cuerpo: false, deshabilitado: false };

// R1b-1: en la pausa solo están la pregunta y «Se ejecutó Ln. Observa el diagrama.», en las 11 variantes y en los dos modos.
for (const caso of casos) {
  test(`R1b-1 la pausa de predicción no adelanta nada: ${caso.nombre}`, async ({ page }) => {
    const capitulo = capitulos.find((c) => c.id === caso.capitulo)!;
    const { pregunta, pausaTras } = capitulo.variantes.find((v) => v.id === caso.variante)!.prediccion;
    for (const nombreModo of ['presentacion', 'exploracion']) {
      await page.goto('about:blank');
      await abrir(page, ruta(caso.capitulo, caso.variante, nombreModo));
      await paso(page).fill(pausaTras.slice(1));
      const texto = await region(page, 'Explicación').innerText();
      expect(texto, nombreModo).toContain(pregunta);
      // Literal completo de la decisión del director: además de la pregunta y el encabezado, nada más.
      const literal = `Se ejecutó ${pausaTras}. Observa el diagrama.`;
      expect(texto, nombreModo).toContain(literal);
      const resto = texto.replace(pregunta, '').replace(literal, '').replace(/predicci[oó]n/i, '');
      expect(resto.trim(), `${nombreModo}: texto añadido`).toBe('');
    }
  });
}

// R1b-2: la razón de L2 en `indices` no puede quedar desmentida por `1e3` o `True`.
for (const [variante, i] of [['ultimo', -1], ['primero', 0], ['fuera', 3], ['vacia', -1]] as const) {
  test(`R1b-2 «Por qué» de i en L2 es cierto (${variante})`, async ({ page }) => {
    await abrir(page, ruta('indices', variante));
    await sinPausa(page);
    await paso(page).fill('2');
    comprobarSinComillas(await region(page, 'Explicación').innerText(), i);
    // S6: el «Por qué» está en la guía y da la razón completa.
    await boton(page, 'Guía de repaso').click();
    const guia = await panel(page).innerText();
    const porque = guia.slice(guia.indexOf('Por qué'), guia.indexOf('Qué cambió'));
    expect(porque).toMatch(/d[ií]gitos.*entero|entero.*d[ií]gitos/i);
    comprobarSinComillas(porque, i);
  });
}

/** Posición y tamaño, en coordenadas del documento, de lo que el panel no debe mover. */
const escena = (page: Page) =>
  page
    .locator('[aria-label="Diagrama"], [aria-label="Explicación"], [data-caja], [data-nombre], [data-celda], path[data-flecha]')
    .evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        const quien = ['aria-label', 'data-caja', 'data-nombre', 'data-celda', 'data-flecha'].map((a) => e.getAttribute(a)).find((v) => v !== null);
        return `${quien} ${[r.x + scrollX, r.y + scrollY, r.width, r.height].map(Math.round).join(' ')}`;
      }),
    );

// R2b-1, R2b-2 y R2b-6: abrir un panel no recorta, no mueve ni cambia de tamaño la escena.
for (const [capitulo, variante, p] of [['indices', 'fuera', 3], ['referencias', 'copia', 3]] as const) {
  for (const [ancho, alto, valor] of [[1280, 720, '100'], [1280, 720, '115'], [1280, 720, '140'], [390, 844, '140']] as const) {
    test(`R2b-1/2/6 la escena no cambia con el panel: ${capitulo}/${variante} ${ancho}px al ${valor} %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(capitulo, variante));
      await tamano(page, valor);
      await paso(page).fill(String(p));
      // Bajo 700 px las herramientas están tras el menú: se despliega antes de medir, para que lo único que cambie sea el panel.
      await desplegar(page);
      await reposar(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      const antes = await escena(page);
      for (const nombre of PANELES) {
        await boton(page, nombre).click();
        await expect(panel(page)).toBeVisible();
        await reposar(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect.soft(await escena(page), `${nombre} abierto: geometría`).toEqual(antes);
        expect.soft(await auditar(page), `${nombre} abierto`).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(panel(page)).toHaveCount(0);
        await reposar(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect.soft(await escena(page), `${nombre} cerrado: geometría`).toEqual(antes);
        expect.soft(await auditar(page), `${nombre} cerrado`).toEqual([]);
      }
    });
  }
}

test('R2b-6 con el panel abierto a 1280×720 la explicación sigue dentro de la pantalla', async ({ page }) => {
  for (const variante of ['alias', 'copia']) {
    await page.goto('about:blank');
    await abrir(page, ruta('referencias', variante));
    await paso(page).fill('3');
    for (const nombre of PANELES) {
      await boton(page, nombre).click();
      await reposar(page);
      const caja = (await page.locator('[aria-label="Explicación"]').boundingBox())!;
      expect.soft(caja.y + caja.height, `${variante}, ${nombre}: borde inferior`).toBeLessThanOrEqual(720);
      await page.keyboard.press('Escape');
    }
  }
});

/** Puntos de cada flecha (cada 2 px) que caen dentro de una lista que no es la suya. */
const flechasAjenas = (page: Page) =>
  page.evaluate(() => {
    const cajas = [...document.querySelectorAll('[data-caja]')].map((e) => ({ id: e.getAttribute('data-caja')!, r: e.getBoundingClientRect() }));
    const fallos = new Set<string>();
    for (const p of document.querySelectorAll<SVGPathElement>('path[data-flecha]')) {
      const m = p.getScreenCTM()!;
      const largo = p.getTotalLength();
      const fin = p.getPointAtLength(largo).matrixTransform(m);
      const distancia = (r: DOMRect) => Math.hypot(Math.max(r.left - fin.x, 0, fin.x - r.right), Math.max(r.top - fin.y, 0, fin.y - r.bottom));
      const destino = cajas.reduce((a, b) => (distancia(b.r) < distancia(a.r) ? b : a));
      if (p.dataset.flecha === 'cupos' && destino.id !== 'A') fallos.add(`cupos termina en ${destino.id}`);
      for (let d = 0; d <= largo; d += 2) {
        const q = p.getPointAtLength(d).matrixTransform(m);
        for (const { id, r } of cajas) {
          if (id !== destino.id && q.x > r.left && q.x < r.right && q.y > r.top && q.y < r.bottom) fallos.add(`${p.dataset.flecha} entra en la caja ${id}`);
        }
      }
    }
    return [...fallos];
  });

for (const variante of ['copia', 'copia-fuera']) {
  for (const [ancho, alto] of [[1280, 720], [1100, 720], [390, 844]] as const) {
    test(`R2b-2 la flecha de cupos no entra en la caja B: ${variante} a ${ancho}px, 85–140 %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('referencias', variante));
      for (const valor of ['85', '100', '115', '140']) {
        await tamano(page, valor);
        for (const p of ['2', '3']) {
          await paso(page).fill(p);
          await reposar(page);
          await expect(page.locator('path[data-flecha="cupos"]')).toHaveCount(1);
          expect.soft(await flechasAjenas(page), `${valor} %, paso ${p}`).toEqual([]);
          await desplegar(page);
          await boton(page, 'Guía de repaso').click();
          await reposar(page);
          expect.soft(await flechasAjenas(page), `${valor} %, paso ${p}, panel abierto`).toEqual([]);
          await page.keyboard.press('Escape');
          await desplegar(page, false);
        }
      }
    });
  }
}

// R2b-3 con S3: entrar en evaluación es un gesto deliberado y deja un foco útil.
for (const [gesto, capitulo] of [['Enter', 'tipos'], ['Space', 'referencias'], ['clic', 'indices']] as const) {
  test(`R2b-3 «Iniciar evaluación» con ${gesto} (${capitulo}) conserva un foco útil`, async ({ page }) => {
    await abrir(page, ruta(capitulo));
    if (gesto === 'clic') await boton(page, 'Iniciar evaluación').click();
    else {
      await boton(page, 'Iniciar evaluación').focus();
      await page.keyboard.press(gesto);
    }
    await expect(boton(page, 'Revelar respuesta')).toBeVisible();
    await reposar(page);
    expect(await foco(page)).toEqual(FOCO_UTIL);
    await page.keyboard.press('Tab');
    expect(await foco(page), 'el recorrido con Tab continúa').toEqual(FOCO_UTIL);
  });
}

// R2b-4: recorrer variantes con flechas en evaluación no quita el foco del selector.
for (const capitulo of ['referencias', 'indices']) {
  for (const estado of ['revelada', 'bloqueada']) {
    test(`R2b-4 dos ↓ en Variante con la predicción ${estado} (${capitulo})`, async ({ page }) => {
      // Versión 1: quedan dos por debajo.
      await abrir(page, ruta(capitulo, capitulo === 'referencias' ? 'alias-fuera' : 'ultimo', 'evaluacion'));
      if (estado === 'revelada') {
        await boton(page, 'Revelar respuesta').click();
        await boton(page, 'Confirmar revelación').click();
        await expect(boton(page, 'Nueva predicción')).toBeVisible();
      }
      const selector = combo(page, 'Variante');
      await selector.focus();
      for (const indice of [1, 2]) {
        await page.keyboard.press('ArrowDown');
        await expect.poll(() => selector.evaluate((e: HTMLSelectElement) => e.selectedIndex)).toBe(indice);
        await reposar(page);
        await expect(selector).toBeFocused();
      }
    });
  }
}

// R3b-1: lo mismo con el selector de capítulo, que sí cambia de vista.
for (const [titulo, modoInicial] of [['presentación', 'presentacion'], ['evaluación bloqueada', 'evaluacion']] as const) {
  test(`R3b-1 ↓ dos veces en Capítulo llega al tercero y vuelve (${titulo})`, async ({ page }) => {
    await abrir(page, ruta('tipos', 'texto', modoInicial));
    const selector = combo(page, 'Capítulo');
    await selector.focus();
    for (const [tecla, destino] of [['ArrowDown', 1], ['ArrowDown', 2], ['ArrowUp', 1]] as const) {
      await page.keyboard.press(tecla);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(capitulos[destino]!.titulo);
      await reposar(page);
      await expect(selector).toBeFocused();
      await expect(selector).toHaveValue(capitulos[destino]!.id);
    }
  });
}

// R2b-5: al volver al paso en que se reveló se anuncia el estado, no la revelación otra vez.
// Revelar deja el cursor en el punto de la predicción: L1 en `tipos`, L2 en los otros capítulos.
for (const [capitulo, variante, base, gesto] of [
  ['tipos', 'texto', 1, 'botones'],
  ['referencias', 'alias', 2, 'teclado'],
  ['indices', 'ultimo', 2, 'botones'],
] as const) {
  test(`R2b-5 revelar, avanzar y retroceder (${capitulo}/${variante}, ${gesto})`, async ({ page }) => {
    await abrir(page, ruta(capitulo, variante, 'evaluacion'));
    await boton(page, 'Revelar respuesta').click();
    await boton(page, 'Confirmar revelación').click();
    const anuncio = page.locator('main p[aria-live="polite"]');
    await expect(anuncio).toContainText('Se reveló');
    const mover = async (nombre: 'Avanzar' | 'Retroceder') => {
      if (gesto === 'botones') await (nombre === 'Avanzar' ? ejecutar(page) : boton(page, nombre)).click();
      else {
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        await page.keyboard.press(nombre === 'Avanzar' ? 'ArrowRight' : 'ArrowLeft');
      }
    };
    await expect(paso(page)).toHaveValue(String(base));
    await mover('Avanzar');
    await expect(paso(page)).toHaveValue(String(base + 1));
    await expect(anuncio).toContainText(`Se ejecutó L${base + 1}`);
    await mover('Retroceder');
    await expect(paso(page)).toHaveValue(String(base));
    await expect(anuncio).not.toContainText('Se reveló');
    await expect(anuncio).toContainText(`Se ejecutó L${base}`);
  });
}

// R2b-7: el aviso temporal no queda encima de ningún control.
for (const [ancho, alto, valor] of [[1280, 720, '100'], [1280, 720, '140'], [390, 844, '100'], [390, 844, '140']] as const) {
  for (const aviso of ['enlace', 'pantalla completa']) {
    test(`R2b-7 el aviso de ${aviso} no tapa controles (${ancho}px al ${valor} %)`, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() } });
        Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
      });
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('tipos', 'texto'));
      await tamano(page, valor);
      if (aviso === 'enlace') {
        await desplegar(page);
        await boton(page, 'Copiar enlace').click();
      } else await page.keyboard.press('f');
      const mensaje = page.getByText(aviso === 'enlace' ? 'Enlace copiado.' : /La pantalla completa no está disponible/).first();
      await expect(mensaje).toBeVisible();
      const tapados = await mensaje.evaluate((nodo) => {
        const controles = [...document.querySelectorAll<HTMLElement>('select, button, .modos label, input[type="range"], a.volver')];
        const fallos: string[] = [];
        for (const c of controles) {
          if (!c.checkVisibility()) continue;
          c.scrollIntoView({ block: 'nearest' });
          const a = c.getBoundingClientRect();
          const b = nodo.getBoundingClientRect();
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
            fallos.push((c.closest('label')?.querySelector('span') ?? c).textContent!.trim());
          }
        }
        return fallos;
      });
      expect(tapados).toEqual([]);
    });
  }
}

// R3b-2: un fallo ocurrido después de salir del caso no se guarda para la visita siguiente.
test.describe('R3b-2 fallo de carga en segundo plano', () => {
  test.use({ tolerar: { patrones: ERRORES_DEL_ABORTO } });

  for (const destino of ['Tipos de datos', 'Índices de una lista']) {
    test(`se reintenta al abrir «${destino}» después`, async ({ page }) => {
      let pedidas = 0;
      let retenida: Route | undefined;
      await page.route(/assets\/VistaCaso-[^/]*\.js$/, (r) => {
        pedidas += 1;
        if (pedidas === 1) retenida = r;
        else void r.continue();
      });
      await page.goto('./');
      await page.getByRole('link', { name: 'Tipos de datos' }).click();
      await expect.poll(() => pedidas).toBe(1);
      await page.evaluate(() => (location.hash = '#/'));
      await expect(page.getByRole('link', { name: destino })).toBeVisible();
      const fallo = page.waitForEvent('requestfailed');
      await retenida!.abort();
      await fallo;
      await page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
      await page.getByRole('link', { name: destino }).click();
      await expect(paso(page)).toBeVisible();
      expect(pedidas).toBe(2);
    });
  }

  test('«Volver al índice» desde el error de carga deja entrar de nuevo', async ({ page }) => {
    let pedidas = 0;
    await page.route(/assets\/VistaCaso-[^/]*\.js$/, (r) => (pedidas++ ? r.continue() : r.abort()));
    await page.goto(ruta('tipos', 'texto'));
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('link', { name: 'Volver al índice' }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.getByRole('link', { name: 'Tipos de datos' }).click();
    await expect(paso(page)).toBeVisible();
    expect(pedidas).toBe(2);
  });
});

// Un doble clic no encadena «Revelar» con su confirmación.
for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
  test(`doble y triple clic en «Revelar respuesta» no revelan (${ancho}px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const clics of [2, 3]) {
      await page.goto('about:blank');
      await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
      await boton(page, 'Revelar respuesta').click({ clickCount: clics, delay: 20 });
      await reposar(page);
      await expect(region(page, 'Predicción').getByText('Justificación:')).toHaveCount(0);
      await expect(paso(page)).toHaveAttribute('max', '1');
    }
  });
}

test('«Cerrar enlace» cierra la alternativa manual y devuelve el foco', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
  });
  for (const modoCaso of ['presentacion', 'evaluacion']) {
    await page.goto('about:blank');
    await abrir(page, ruta('tipos', 'texto', modoCaso));
    await boton(page, 'Copiar enlace').click();
    await expect(page.getByRole('textbox')).toBeVisible();
    await boton(page, 'Cerrar enlace').click();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(boton(page, 'Copiar enlace')).toBeFocused();
  }
});

// Decisión 7: con un panel abierto, los atajos de la simulación no actúan y la reproducción se detiene.
// El cursor se lee por CSS: lo que queda detrás de un diálogo modal está inerte.
const deslizador = (page: Page) => page.locator('input[aria-label="Paso"]');

for (const [capitulo, variante] of [['referencias', 'alias'], ['indices', 'ultimo']] as const) {
  test(`con un panel abierto Espacio, ←, →, R y F no mueven la simulación (${capitulo}/${variante})`, async ({ page }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      Element.prototype.requestFullscreen = () => Promise.resolve();
    });
    await abrir(page, ruta(capitulo, variante));
    await paso(page).fill('2');
    for (const nombre of PANELES) {
      // Cada tecla por separado: una que actuara no puede ocultar lo que hace la siguiente.
      for (const tecla of ['Space', 'ArrowLeft', 'ArrowRight', 'r', 'R', 'f', 'F']) {
        await paso(page).fill('2');
        await boton(page, nombre).click();
        // Foco en el contenido del panel: sobre un botón, Espacio es la activación propia del botón.
        await panel(page).locator('h2, h3, p, dt').first().click();
        await page.keyboard.press(tecla);
        await page.clock.runFor(4000);
        expect.soft(await deslizador(page).inputValue(), `${nombre}: ${tecla}`).toBe('2');
        await page.keyboard.press('Escape');
        await expect(panel(page)).toHaveCount(0);
      }
      await paso(page).fill('2');
      await boton(page, nombre).click();
      // Sobre «Cerrar panel», Espacio cierra el panel y nada más.
      await boton(page, 'Cerrar panel').focus();
      await page.keyboard.press('Space');
      await expect(panel(page)).toHaveCount(0);
      await page.clock.runFor(4000);
      expect.soft(await paso(page).inputValue(), `${nombre}: Espacio en «Cerrar panel»`).toBe('2');
      expect.soft(await boton(page, 'Pausar').count(), `${nombre}: no empieza a reproducir`).toBe(0);
    }
  });

  test(`abrir un panel durante la reproducción la pausa (${capitulo}/${variante})`, async ({ page }) => {
    await page.clock.install();
    await abrir(page, ruta(capitulo, variante));
    for (const nombre of PANELES) {
      await paso(page).fill('0');
      await boton(page, 'Reproducir').click();
      await expect(boton(page, 'Pausar')).toBeVisible();
      await boton(page, nombre).click();
      const alAbrir = await deslizador(page).inputValue();
      await page.clock.runFor(10_000);
      expect.soft(await deslizador(page).inputValue(), `${nombre}: no avanza con el panel abierto`).toBe(alAbrir);
      await page.keyboard.press('Escape');
      await expect(panel(page)).toHaveCount(0);
      await page.clock.runFor(10_000);
      expect.soft(await paso(page).inputValue(), `${nombre}: no se reanuda al cerrar`).toBe(alAbrir);
      expect.soft(await boton(page, 'Pausar').count(), `${nombre}: queda en pausa`).toBe(0);
    }
  });
}
