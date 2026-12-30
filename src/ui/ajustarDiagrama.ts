/**
 * Disposición y escala del diagrama. Depende de capítulo, modo, ventana, texto y fuente, nunca del paso:
 * todo lo que mide está reservado por capítulo. Varias instancias conviven (comparación).
 */
export function ajustarDiagrama(marco: HTMLElement, base: HTMLElement) {
  // Para medir se deshace la disposición: el marco guarda su alto mientras tanto. Si se encogiera, la página
  // (o el diálogo) perdería desplazamiento a mitad de la medida y subiría sola.
  // `offsetHeight` redondea: un píxel de más evita que la página se acorte por una fracción y suba.
  marco.style.minHeight = `${marco.offsetHeight + 1}px`;
  disponer(marco, base);
  marco.style.minHeight = '';
}

function disponer(marco: HTMLElement, base: HTMLElement) {
  base.style.setProperty('--z', '1');
  base.classList.remove('apilado', 'dos-filas', 'fantasma-abajo', 'vertical', 'largo');
  // Las formas compuestas se miden como un bloque: no dependen del paso porque todos sus sitios están reservados.
  const estructura = base.querySelector<HTMLElement>(':scope > .estructura');
  if (estructura) {
    // Dentro de su marco («Fuera», la función) una etiqueta tiene menos que el lienzo entero.
    if (anchoDeEtiqueta(base) > base.clientWidth - MARCO) base.classList.add('largo');
    const necesario = estructura.offsetWidth;
    if (necesario > base.clientWidth + 0.5) {
      base.classList.add('apilado');
      // Con tabla, sus dos listas van juntas; si no caben, una bajo otra, y su alto se reserva desde el principio.
      const estilo = getComputedStyle(base);
      if (parseFloat(estilo.getPropertyValue('--ancho-pareja') || '0') * parseFloat(estilo.fontSize) > base.clientWidth) base.classList.add('dos-filas');
    }
    else ampliar(marco, base, necesario);
    return;
  }
  const nombres = base.querySelector<HTMLElement>('.nombres');
  if (!nombres) return;
  const listas = base.querySelector<HTMLElement>('.listas');
  const ancho = base.clientWidth;
  const separacion = parseFloat(getComputedStyle(base).columnGap) || 0;
  const necesario = nombres.offsetWidth + (listas ? listas.offsetWidth + separacion : 0);
  if (necesario > ancho + 0.5) {
    base.classList.add('apilado');
    // Apilada, una etiqueta de escalar dispone de todo el panel; si aun así no cabe, su valor baja.
    if (anchoDeEtiqueta(base) > marco.clientWidth) base.classList.add('largo');
    // Si los nombres no caben en una fila, se reservan dos desde el principio: lo de debajo no se mueve.
    const estiloBase = getComputedStyle(base);
    if (parseFloat(estiloBase.getPropertyValue('--fila-nombres')) * parseFloat(estiloBase.fontSize) > ancho) base.classList.add('dos-filas');
    // La celda que no existe baja a su fila; si aun así no cabe, las celdas se apilan.
    if (listas && listas.offsetWidth > ancho + 0.5) {
      base.classList.add('fantasma-abajo');
      if (listas.offsetWidth > ancho + 0.5) base.classList.add('vertical');
    }
    return;
  }
  ampliar(marco, base, necesario);
}

const MARCO = 36;

/** Lo que mediría en un renglón la etiqueta más ancha del capítulo, en píxeles. */
function anchoDeEtiqueta(base: HTMLElement): number {
  const estilo = getComputedStyle(base);
  return parseFloat(estilo.getPropertyValue('--etiqueta') || '0') * parseFloat(estilo.fontSize);
}

/** Solo en dos columnas y fuera de la comparación sobra sitio para ampliar. */
function ampliar(marco: HTMLElement, base: HTMLElement, necesario: number) {
  const ancho = base.clientWidth;
  const rejilla = marco.parentElement;
  if (!rejilla?.classList.contains('rejilla') || getComputedStyle(marco).gridColumnStart !== '2') return;
  const caso = rejilla.closest<HTMLElement>('.caso')!;
  const pregunta = rejilla.querySelector<HTMLElement>('.zona-pregunta');
  // Alto libre: la ventana menos lo que no cambia con el paso. Ni una definición abierta ni los renglones de
  // «Más términos» cuentan: la pregunta se mide como si estuvieran cerrados (la escala no interviene en ello).
  pregunta?.classList.add('como-cerrada');
  const altoPregunta = pregunta?.offsetHeight ?? 0;
  pregunta?.classList.remove('como-cerrada');
  let alto =
    window.innerHeight -
    (rejilla.getBoundingClientRect().top + window.scrollY) -
    altoPregunta -
    (caso.querySelector<HTMLElement>('.pie-controles')?.offsetHeight ?? 0) -
    3 * (parseFloat(getComputedStyle(rejilla).rowGap) || 0);
  const estilo = getComputedStyle(marco);
  alto -= parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
  for (const hijo of marco.children) {
    if (!(hijo instanceof HTMLElement) || hijo === base || getComputedStyle(hijo).position === 'absolute') continue;
    // Las notas cuentan por lo reservado, no por lo que muestre el paso.
    alto -= (hijo.classList.contains('notas') ? parseFloat(getComputedStyle(hijo).minHeight) || 0 : hijo.offsetHeight) + (parseFloat(estilo.rowGap) || 0);
  }
  const z = Math.max(1, Math.min(1.8, (ancho - 4) / necesario, alto / base.offsetHeight));
  base.style.setProperty('--z', (Math.floor(z * 100) / 100).toFixed(2));
}
