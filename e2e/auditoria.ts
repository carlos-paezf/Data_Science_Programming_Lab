// Auditoría visual compartida por visual.spec.ts y las regresiones de paneles.
import type { Page } from '@playwright/test';

/** Recorre el texto visible: recortes, solapes, tamaños y contraste. Devuelve solo los problemas. */
export function auditar(page: Page) {
  return page.evaluate(() => {
    type Color = [number, number, number, number];
    const lienzo = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const color = (css: string): Color => {
      lienzo.clearRect(0, 0, 1, 1);
      lienzo.fillStyle = css;
      lienzo.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = lienzo.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const sobre = (f: Color, d: Color): Color => [0, 1, 2].map((i) => f[i]! * f[3] + d[i]! * (1 - f[3])).concat(1) as Color;
    const fondo = (e: Element | null): Color => {
      if (!e) return color('#080c12');
      const c = color(getComputedStyle(e).backgroundColor);
      return c[3] === 1 ? c : sobre(c, fondo(e.parentElement));
    };
    const luz = (c: Color) => {
      const [r, g, b] = c.slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const razon = (a: Color, b: Color) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);
    const inactivo = (e: Element) => Boolean(e.closest(':disabled, [aria-disabled="true"]'));
    const oculto = (e: Element) => Boolean(e.closest('.sr-only, option, noscript, script, style')) || !e.checkVisibility({ visibilityProperty: true });

    const problemas = new Set<string>();
    const textos: { e: Element; t: string; r: DOMRect }[] = [];
    const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
      const e = n.parentElement!;
      const t = n.textContent!.trim();
      if (!t || oculto(e)) continue;
      const rango = document.createRange();
      rango.selectNodeContents(n);
      const rects = [...rango.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
      if (!rects.length) continue;
      const estilo = getComputedStyle(e);
      const px = parseFloat(estilo.fontSize);
      const principal = e.closest('h1, .pregunta-vigente, .identificador, .celda:not(.fantasma) .valor, .escalar > code, [data-linea] > code, .salida pre, .pregunta:not(.secundario), .pregunta-prediccion');
      if (px < (principal ? 14 : 12) - 0.01) problemas.add(`fuente ${px.toFixed(1)}px < ${principal ? 14 : 12}: «${t}»`);
      for (const r of rects) {
        textos.push({ e, t, r });
        if (r.left < -1 || r.right > document.documentElement.clientWidth + 1) problemas.add(`fuera del ancho: «${t}»`);
        for (let a: Element | null = e; a && a !== document.body; a = a.parentElement) {
          const s = getComputedStyle(a);
          if (s.overflow === 'visible') continue;
          const m = a.getBoundingClientRect();
          if (r.right > m.right + 1 || r.left < m.left - 1 || (s.overflowY !== 'auto' && (r.bottom > m.bottom + 1 || r.top < m.top - 1))) {
            problemas.add(`recortado por ${a.tagName}.${a.className}: «${t}»`);
          }
        }
      }
      if (!inactivo(e)) {
        let alfa = 1;
        for (let a: Element | null = e; a; a = a.parentElement) alfa *= parseFloat(getComputedStyle(a).opacity);
        const c = color(estilo.color);
        const base = fondo(e);
        const valor = razon(sobre([c[0], c[1], c[2], c[3] * alfa], base), base);
        if (valor < 4.5) problemas.add(`contraste de texto ${valor.toFixed(2)}: «${t}»`);
      }
    }

    // Un diálogo y una barra fija están en otra capa: lo que tapan no es un solape.
    // La capa fija se mira por la posición real: con texto grande a 320 px solo parte de la barra queda fija.
    // Un contenedor con `display: contents` declara `sticky` pero no tiene caja: no fija nada.
    const fija = (s: CSSStyleDeclaration) => s.display !== 'contents' && /^(fixed|sticky)$/.test(s.position);
    const fijo = (e: Element | null): boolean => Boolean(e) && (fija(getComputedStyle(e!)) || fijo(e!.parentElement));
    const capa = (e: Element) => (e.closest('dialog') ? 2 : fijo(e) || e.closest('.cajon') ? 1 : 0);
    // Solapes entre textos de elementos distintos. La barra fija se comprueba aparte.
    for (let i = 0; i < textos.length; i += 1) {
      for (let j = i + 1; j < textos.length; j += 1) {
        const a = textos[i]!;
        const b = textos[j]!;
        if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (capa(a.e) !== capa(b.e)) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 2 && y > Math.min(a.r.height, b.r.height) * 0.3) problemas.add(`solape: «${a.t}» con «${b.t}»`);
      }
    }
    // Trazos de flecha que cruzan texto.
    for (const p of document.querySelectorAll<SVGPathElement>('path[data-flecha]')) {
      const m = p.getScreenCTM()!;
      for (let d = 0; d <= p.getTotalLength(); d += 3) {
        const q = p.getPointAtLength(d).matrixTransform(m);
        const bajo = textos.find((x) => x.e.closest('.lienzo') && q.x > x.r.left + 2 && q.x < x.r.right - 2 && q.y > x.r.top + 3 && q.y < x.r.bottom - 3);
        if (bajo) problemas.add(`flecha ${p.dataset.flecha} cruza «${bajo.t}»`);
      }
    }

    // Gráficos esenciales: 3:1 contra lo que tienen detrás.
    const grafico = (selector: string, propiedad: 'stroke' | 'borderTopColor' | 'color') => {
      for (const e of document.querySelectorAll(selector)) {
        if (inactivo(e) || !e.checkVisibility()) continue;
        const css = getComputedStyle(e)[propiedad];
        const c = color(css);
        const detras = fondo(propiedad === 'borderTopColor' ? e.parentElement : e);
        const valor = razon(sobre(c, detras), detras);
        if (valor < 3) problemas.add(`contraste gráfico ${valor.toFixed(2)}: ${selector}`);
      }
    };
    grafico('path[data-flecha]', 'stroke');
    grafico('.celdas', 'borderTopColor');
    grafico('.celda .valor', 'borderTopColor');
    grafico('.nombre', 'borderTopColor');
    grafico('[data-linea][aria-current="step"]', 'borderTopColor');
    grafico('.icono', 'color');
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) problemas.add('desplazamiento horizontal');
    return [...problemas];
  });
}

/** Lleva las animaciones a su estado final sin esperar al reloj (una cancelada rechazaría `finished`). */
export const terminarAnimaciones = (page: Page) => page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));

/** Valores de celda dibujados en más de un renglón (diseno-2 R16.5): se miden los rectángulos del texto, no la caja. */
export function valoresPartidos(page: Page) {
  return page.evaluate(() => {
    const celdas = [...document.querySelectorAll('.lienzo .celda:not(.fantasma) .valor')].filter((e) => e.checkVisibility({ visibilityProperty: true }));
    const partidos = celdas.flatMap((celda) => {
      const textos = document.createTreeWalker(celda, NodeFilter.SHOW_TEXT);
      const cajas: DOMRect[] = [];
      while (textos.nextNode()) {
        const t = textos.currentNode;
        if (!t.textContent!.trim() || t.parentElement!.closest('.sr-only')) continue;
        const rango = document.createRange();
        rango.selectNodeContents(t);
        cajas.push(...[...rango.getClientRects()].filter((r) => r.width > 0));
      }
      // Un renglón nuevo empieza por debajo del anterior.
      const renglones = cajas.sort((a, b) => a.top - b.top).filter((r, i, todas) => i === 0 || r.top >= todas[i - 1]!.bottom - 1);
      return renglones.length > 1 ? [`«${celda.textContent}» en ${renglones.length} renglones, celda de ${Math.round(celda.getBoundingClientRect().width)} px`] : [];
    });
    return { medidos: celdas.length, partidos };
  });
}
